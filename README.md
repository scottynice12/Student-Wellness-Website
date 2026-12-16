Something important
# 🌿 Student Wellness Source

Welcome to the Student Wellness Source! This is a gentle, Scripture-rooted web application designed to give students a quiet corner of the internet to breathe, reflect, and find encouragement. 

*(Note: This is currently a front-end demo project built to practice HTML/CSS/JS and deployment. A more robust version is in the works!)*

**Live site:** [studentwellness.devs.li](https://studentwellness.devs.li) 

## ✨ Features

*   **🏡 Home:** A verse of the day (the same for everyone, changes at midnight) with save and copy buttons, a time-of-day greeting, and mood buttons. Tap how you feel to get a matching verse, a practical tip, and a link to the right tool. Your check-ins build a private "Your week" view.
*   **🕊️ Be Still:** One page for calming down, with quick links to jump between its two parts:
    *   **Breathe:** A Breathing Buddy with four patterns (Calm 4-4-4, Box, Sleepy 4-7-8, Slow 5-5), 1/3/5-minute sessions, start/pause, and a progress bar. Plus an interactive 5-4-3-2-1 grounding exercise.
    *   **Verses:** Filter verses by feeling (including angry and happy), search by word or reference, and save favorites with ♡ to a "Saved" tab.
*   **💭 Thoughts:** One page with quick links to its two parts, plus a "Back to journal" button:
    *   **Self-love journal:** 16 prompts (pick one or tap "New prompt"), optional mood tags, draft autosave, search, and a Download button to keep a copy of your entries.
    *   **Get help:** Crisis options first (988, 911, GCU Public Safety), then help at Grand Canyon University (Office of Student Care counseling, Public Safety, Spiritual Life, the campus health clinic, RAs and Life Leaders, Title IX, and options for online students), then 24/7 support lines including Arizona's EMPACT and Warm Line. The 🆘 Get help tab in the menu jumps straight here, and crisis numbers are also in every page's footer.
*   **⏳ Memory Time Capsule:** Write a memory, add an optional photo, and seal it until a future date. Sealed memories show a live countdown, then open to show the note and photo. Everything, photos included, is saved in your browser, with buttons to download a copy and restore it on another device. You can remove a photo before sealing, or later without losing the note. Find it under ⏳ Time Capsule in the menu.
*   **🌱 Get Involved page:** Share anonymous feedback, or apply to be a coding contributor or advisor (links to Google Forms).
*   **🌗 Light and dark mode:** Tap the sun/moon button in the top bar. The site follows your device setting until you pick one, then remembers your choice.
*   **📱 Mobile friendly:** A bottom tab bar on phones, large tap targets, and support for reduced motion.

## 🛠️ Tech Stack

This project is intentionally lightweight—no frameworks, no build tools, just the fundamentals:
*   **HTML5** (Semantic structure)
*   **CSS3** (Custom styling with a hand-painted, "oil painting" aesthetic using CSS gradients and blend modes)
*   **Vanilla JavaScript** (DOM manipulation, timers, `localStorage` for the journal, and IndexedDB for Time Capsule photos)
*   **Font Awesome** (Icons)
*   **Google Fonts** (Cormorant Garamond for headings and verses, Nunito for body text)
### Optional: Time Capsule Python API

The live site doesn't need this. `time_capsule.py` is an optional **Python + FastAPI + SQLite** back end that could turn the Time Capsule into a shared board one day, where everyone's memories open on the same page. The site doesn't call it today. To try it on your own computer:

```bash
python -m venv .venv
.venv\Scripts\activate          # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn time_capsule:app --reload   # API on http://127.0.0.1:8000 (docs at /docs)
```

It has `POST /capsules` (note, unlock date, optional photo), `GET /capsules` (locked notes and photos stay hidden until their unlock time), `GET /health`, and `GET /admin/export`, a zip backup that only works when `CAPSULE_ADMIN_KEY` is set. Hosting it would need its own server and lasting storage.

### Getting your Time Capsule photos as files

The browser keeps Time Capsule photos in its own storage, not as files on your computer. To get them as normal picture files:

1. On the Time Capsule page, click **Download a copy**. A file like `time-capsules-2026-12-16.json` saves to your Downloads folder.
2. Open **PowerShell** (Windows) and run:

```powershell
$file = Get-ChildItem "$HOME\Downloads\time-capsules-*.json" | Sort-Object LastWriteTime -Descending | Select-Object -First 1
$out = "$HOME\Downloads\time-capsule-photos"
New-Item -ItemType Directory -Force $out | Out-Null
$backup = Get-Content $file.FullName -Raw | ConvertFrom-Json
$i = 0
$notes = foreach ($c in $backup.capsules) {
  $i++
  if ($c.photo -match '^data:image/(\w+);base64,(.+)$') {
    $ext = if ($Matches[1] -eq 'jpeg') { 'jpg' } else { $Matches[1] }
    [IO.File]::WriteAllBytes("$out\memory-$i.$ext", [Convert]::FromBase64String($Matches[2]))
  }
  "Memory $i  (unlocks $($c.unlockAt))`r`n$($c.note)`r`n"
}
$notes | Set-Content "$out\memories.txt" -Encoding UTF8
explorer $out
```

This uses your newest backup and creates a `time-capsule-photos` folder in Downloads with `memory-1.jpg`, `memory-2.jpg`, and so on, plus `memories.txt` holding every note in the same order. Memories without a photo only appear in the text file.

- It unpacks **sealed** memories too, so skip opening those if you want to keep the surprise.
- A backup only holds the memories saved in the browser where you clicked **Download a copy**. Each phone or computer needs its own download.

## 🔒 Privacy Note

The journal, saved verses, and mood check-ins use your browser's `localStorage`. **No data is ever sent to a server or database.** Everything you write stays completely private and local to your device. If you clear your browser data, the entries will be deleted. The Memory Time Capsule works the same way: memories and photos are stored in your browser's IndexedDB and never uploaded.

## 🤝 Contributing

Students: your honest feedback is the most helpful thing right now, and no coding is needed! See [CONTRIBUTING.md](CONTRIBUTING.md) for how to share your thoughts. The project also has **two coding contributor spots** (chosen by the maintainer) and welcomes counselors, chaplains, and ministry leaders as advisors.

### 🙌 Contributors

*   **[@scottynice12](https://github.com/scottynice12)**: project maintainer; site design, Time Capsule page, and the optional Python API.
*   **CJ Ficklen**: Memory Time Capsule (`time-capsule.html`, `time-capsule.js`, `time_capsule.py`): built the front-end JavaScript (photo validation and preview, capsule submission, locked/unlocked memory cards) and did his own research into the feature.

> This site offers encouragement and simple wellness tools. It is not a substitute for professional counseling, medical care, or emergency help. If you're struggling, call or text **988**.

## 🚀 Deployment

This site is hosted using **GitHub Pages**. If you are using a free custom domain like **DEVS.LI**, you can route it by adding a `CNAME` record to your repository and pointing the DNS target to your GitHub Pages URL (`username.github.io`).

---
*"He heals the brokenhearted and binds up their wounds." — Psalm 147:3*
