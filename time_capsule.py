from contextlib import asynccontextmanager
from datetime import datetime, timezone
import io
import json
import os
import secrets
from pathlib import Path
import sqlite3
from typing import Annotated
from uuid import uuid4
import zipfile

from fastapi import APIRouter, FastAPI, File, Form, Header, HTTPException, UploadFile
from fastapi.responses import Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

BASE_DIR = Path(__file__).resolve().parent
UPLOAD_DIR = Path(os.getenv("CAPSULE_UPLOAD_DIR", BASE_DIR / "uploads"))
DB_PATH = Path(os.getenv("CAPSULE_DB_PATH", BASE_DIR / "capsules.db"))
MAX_FILE_BYTES = 5 * 1024 * 1024  # 5 MB

ALLOWED_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}

DEFAULT_ORIGINS = [
    "https://studentwellness.devs.li",
    "http://localhost:5500",
    "http://127.0.0.1:5500",
]


def get_allowed_origins() -> list[str]:
    env_origins = os.getenv("CAPSULE_ALLOWED_ORIGINS", "").strip()
    if not env_origins:
        return DEFAULT_ORIGINS
    return [origin.strip() for origin in env_origins.split(",") if origin.strip()]


def get_db() -> sqlite3.Connection:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_capsule_db() -> None:
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    with get_db() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS capsules (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                note TEXT NOT NULL,
                image_path TEXT,
                unlock_at TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )


def looks_like(content_type: str, data: bytes) -> bool:
    if content_type == "image/jpeg":
        return data.startswith(b"\xff\xd8\xff")
    if content_type == "image/png":
        return data.startswith(b"\x89PNG\r\n\x1a\n")
    if content_type == "image/webp":
        return data[:4] == b"RIFF" and data[8:12] == b"WEBP"
    return False


def parse_unlock_datetime(raw: str) -> datetime:
    try:
        dt = datetime.fromisoformat(raw.replace("Z", "+00:00"))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="Invalid unlock_at timestamp.") from exc
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


router = APIRouter(tags=["time-capsules"])


@router.post("/capsules", status_code=201)
async def create_capsule(
    note: Annotated[str, Form(min_length=1, max_length=2000)],
    unlock_at: Annotated[str, Form()],
    photo: Annotated[UploadFile | None, File()] = None,
):
    clean_note = note.strip()
    if not clean_note:
        raise HTTPException(status_code=400, detail="Your note can't be blank.")

    unlock_dt = parse_unlock_datetime(unlock_at)
    now_dt = datetime.now(timezone.utc)
    if unlock_dt <= now_dt:
        raise HTTPException(status_code=400, detail="unlock_at must be in the future.")

    saved_filename: str | None = None
    if photo and photo.filename:
        if photo.content_type not in ALLOWED_TYPES:
            raise HTTPException(
                status_code=400,
                detail="Unsupported photo type. Use JPG, PNG, or WebP.",
            )
        # Read one byte past the limit so a huge upload isn't loaded whole
        content = await photo.read(MAX_FILE_BYTES + 1)
        if len(content) > MAX_FILE_BYTES:
            raise HTTPException(status_code=400, detail="Photo exceeds 5 MB limit.")
        # The browser sets content_type, so also check the file's real signature
        if not looks_like(photo.content_type, content):
            raise HTTPException(status_code=400, detail="That file isn't a valid JPG, PNG, or WebP image.")
        ext = ALLOWED_TYPES[photo.content_type]
        saved_filename = f"{uuid4().hex}{ext}"
        (UPLOAD_DIR / saved_filename).write_bytes(content)

    created_iso = now_dt.isoformat()
    unlock_iso = unlock_dt.isoformat()

    with get_db() as conn:
        cursor = conn.execute(
            """
            INSERT INTO capsules (note, image_path, unlock_at, created_at)
            VALUES (?, ?, ?, ?)
            """,
            (clean_note, saved_filename, unlock_iso, created_iso),
        )
        capsule_id = cursor.lastrowid

    return {
        "id": capsule_id,
        "unlock_at": unlock_iso,
        "unlocked": False,
    }


@router.get("/capsules")
def list_capsules():
    now_dt = datetime.now(timezone.utc)
    with get_db() as conn:
        rows = conn.execute(
            "SELECT id, note, image_path, unlock_at, created_at FROM capsules ORDER BY id DESC"
        ).fetchall()

    items = []
    for row in rows:
        unlock_dt = parse_unlock_datetime(row["unlock_at"])
        unlocked = now_dt >= unlock_dt
        image_url = (
            f"/uploads/{row['image_path']}"
            if unlocked and row["image_path"]
            else None
        )
        items.append(
            {
                "id": row["id"],
                "unlock_at": row["unlock_at"],
                "created_at": row["created_at"],
                "unlocked": unlocked,
                "note": row["note"] if unlocked else None,
                "image_url": image_url,
            }
        )
    return items


@router.get("/health")
def health():
    return {"ok": True}


@router.get("/admin/export")
def export_capsules(x_admin_key: Annotated[str | None, Header()] = None):
    """Download every capsule (locked ones too) and every photo as a zip.

    Off unless CAPSULE_ADMIN_KEY is set. Send the key in the X-Admin-Key header.
    """
    admin_key = os.getenv("CAPSULE_ADMIN_KEY", "")
    if not admin_key or not x_admin_key or not secrets.compare_digest(x_admin_key, admin_key):
        raise HTTPException(status_code=404, detail="Not Found")

    with get_db() as conn:
        rows = [
            dict(row)
            for row in conn.execute(
                "SELECT id, note, image_path, unlock_at, created_at FROM capsules ORDER BY id"
            ).fetchall()
        ]

    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as archive:
        archive.writestr("capsules.json", json.dumps(rows, indent=2))
        for row in rows:
            if row["image_path"]:
                photo_path = UPLOAD_DIR / row["image_path"]
                if photo_path.is_file():
                    archive.write(photo_path, f"photos/{row['image_path']}")

    stamp = datetime.now(timezone.utc).strftime("%Y%m%d-%H%M%S")
    return Response(
        content=buffer.getvalue(),
        media_type="application/zip",
        headers={"Content-Disposition": f'attachment; filename="capsules-{stamp}.zip"'},
    )


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_capsule_db()
    yield


app = FastAPI(title="Student Memory Time Capsule API", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=get_allowed_origins(),
    allow_methods=["*"],
    allow_headers=["*"],
)
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")
app.include_router(router)
