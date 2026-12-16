/*
 * Student Memory Time Capsule
 * Original form, photo preview, submit, and locked/unlocked card logic by CJ Ficklen.
 * Adapted by the Student Wellness team.
 *
 * Everything is saved in this browser (IndexedDB), like the journal.
 * No server and no account: nothing leaves the device unless the person
 * downloads a backup file themselves.
 */
(function () {
  const DB_NAME = 'sw-time-capsule';
  const STORE = 'capsules';
  const MAX_PHOTO_BYTES = 5 * 1024 * 1024;   // what someone can pick
  const MAX_PHOTO_SIDE = 1600;               // photos are shrunk to this before saving
  const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

  const form = document.getElementById('capsule-form');
  const noteInput = document.getElementById('capsule-note');
  const unlockInput = document.getElementById('capsule-unlock-at');
  const photoInput = document.getElementById('capsule-photo');
  const previewImg = document.getElementById('capsule-preview');
  const removePhotoBtn = document.getElementById('capsule-remove-photo');
  const statusEl = document.getElementById('capsule-status');
  const listEl = document.getElementById('capsule-list');
  const submitBtn = form.querySelector('button[type="submit"]');
  const backupBtn = document.getElementById('capsule-backup');
  const restoreBtn = document.getElementById('capsule-restore');
  const restoreInput = document.getElementById('capsule-restore-file');

  const utils = window.wellnessUtils || {};
  const escapeHtml = utils.escapeHtml || (s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;'));
  const toast = utils.toast || (() => {});

  let capsules = [];
  let previewUrl = null;
  let cardUrls = [];

  // ---------------------------------------------------------------
  // Browser storage (IndexedDB holds photos as real files, unlike localStorage)
  // ---------------------------------------------------------------
  let dbPromise;
  function openDb() {
    if (!dbPromise) {
      dbPromise = new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    }
    return dbPromise;
  }
  async function tx(mode, run) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const t = db.transaction(STORE, mode);
      const req = run(t.objectStore(STORE));
      t.oncomplete = () => resolve(req ? req.result : undefined);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error || new Error('Storage is full or unavailable.'));
    });
  }
  const getAll = () => tx('readonly', s => s.getAll());
  const putCapsule = c => tx('readwrite', s => { s.put(c); });
  const deleteCapsule = id => tx('readwrite', s => { s.delete(id); });

  function newId() {
    return crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
  }

  // ---------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------
  function setStatus(message, kind) {
    statusEl.textContent = message || '';
    statusEl.className = kind || '';
  }

  // datetime-local wants "YYYY-MM-DDTHH:MM" in local time
  function toLocalInputValue(d) {
    const pad = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function refreshMinUnlock() {
    unlockInput.min = toLocalInputValue(new Date(Date.now() + 60 * 1000));
  }

  function formatDate(iso) {
    return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  }

  function formatCountdown(iso) {
    const ms = new Date(iso) - new Date();
    if (ms <= 0) return 'Unlocking…';
    const mins = Math.floor(ms / 60000);
    const days = Math.floor(mins / 1440);
    const hours = Math.floor((mins % 1440) / 60);
    const m = mins % 60;
    if (days > 0) return 'Unlocks in ' + days + 'd ' + hours + 'h';
    if (hours > 0) return 'Unlocks in ' + hours + 'h ' + m + 'm';
    return 'Unlocks in ' + Math.max(m, 1) + 'm';
  }

  const isUnlocked = c => new Date(c.unlockAt) <= new Date();

  // Shrink big phone photos so the browser doesn't run out of space
  async function shrinkPhoto(file) {
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, MAX_PHOTO_SIDE / Math.max(bitmap.width, bitmap.height));
      if (scale === 1 && file.size < 1024 * 1024) return file;
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', 0.85));
      return blob || file;
    } catch (e) {
      return file; // the browser can't decode it here; keep the original
    }
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = () => reject(r.error);
      r.readAsDataURL(blob);
    });
  }

  // ---------------------------------------------------------------
  // MILESTONE 1: photo validation and preview
  // ---------------------------------------------------------------
  function clearPreview() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = null;
    previewImg.removeAttribute('src');
    previewImg.hidden = true;
    removePhotoBtn.hidden = true;
  }

  function photoError(file) {
    if (!file) return '';
    if (!ALLOWED_TYPES.includes(file.type)) return 'Please choose a JPG, PNG, or WebP photo.';
    if (file.size > MAX_PHOTO_BYTES) return 'That photo is over the 5 MB limit.';
    return '';
  }

  photoInput.addEventListener('change', () => {
    const file = photoInput.files[0];
    clearPreview();
    if (!file) { setStatus(''); return; }
    const err = photoError(file);
    if (err) {
      setStatus(err, 'error');
      photoInput.value = '';
      return;
    }
    setStatus('');
    previewUrl = URL.createObjectURL(file);
    previewImg.src = previewUrl;
    previewImg.hidden = false;
    removePhotoBtn.hidden = false;
  });

  // Remove the chosen photo before sealing
  removePhotoBtn.addEventListener('click', () => {
    photoInput.value = '';
    clearPreview();
    setStatus('');
    photoInput.focus();
  });

  // ---------------------------------------------------------------
  // MILESTONE 2: validate and save
  // ---------------------------------------------------------------
  function validateForm() {
    if (!noteInput.value.trim()) return { msg: 'Please write your memory.', el: noteInput };
    if (!unlockInput.value) return { msg: 'Please pick an unlock date and time.', el: unlockInput };
    const unlock = new Date(unlockInput.value);
    if (isNaN(unlock) || unlock <= new Date()) return { msg: 'The unlock time needs to be in the future.', el: unlockInput };
    const err = photoError(photoInput.files[0]);
    if (err) return { msg: err, el: photoInput };
    return null;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const problem = validateForm();
    if (problem) {
      setStatus(problem.msg, 'error');
      problem.el.focus();
      return;
    }

    submitBtn.disabled = true;
    setStatus('Sealing your memory…');
    try {
      const file = photoInput.files[0];
      const capsule = {
        id: newId(),
        note: noteInput.value.trim(),
        unlockAt: new Date(unlockInput.value).toISOString(),
        createdAt: new Date().toISOString(),
        photo: file ? await shrinkPhoto(file) : null
      };
      await putCapsule(capsule);

      form.reset();
      clearPreview();
      refreshMinUnlock();
      setStatus('Sealed! It unlocks ' + formatDate(capsule.unlockAt) + '.', 'ok');
      toast('Memory sealed ✨');
      await loadCapsules();
    } catch (error) {
      setStatus('Could not save this memory. Your browser may be out of space or in private mode.', 'error');
    } finally {
      submitBtn.disabled = false;
    }
  });

  // ---------------------------------------------------------------
  // MILESTONE 3: render sealed / opened cards
  // ---------------------------------------------------------------
  async function loadCapsules() {
    try {
      capsules = await getAll();
    } catch (e) {
      capsules = [];
      listEl.innerHTML = '<p class="empty-state">This browser can\'t save time capsules (private browsing can block it).</p>';
      return;
    }
    capsules.sort((a, b) => new Date(a.unlockAt) - new Date(b.unlockAt));
    renderCapsules();
  }

  function renderCapsules() {
    cardUrls.forEach(u => URL.revokeObjectURL(u));
    cardUrls = [];
    backupBtn.disabled = !capsules.length;

    if (!capsules.length) {
      listEl.innerHTML = '<p class="empty-state">No time capsules yet. Seal your first memory above!</p>';
      return;
    }

    // Opened memories first (most recently opened first), then sealed ones (soonest first)
    const opened = capsules.filter(isUnlocked).reverse();
    const sealed = capsules.filter(c => !isUnlocked(c));

    listEl.innerHTML = opened.concat(sealed).map(c => {
      const id = escapeHtml(c.id);
      const del = '<div class="capsule-actions">' +
        (c.photo ? '<button type="button" class="btn small ghost capsule-remove-photo" data-id="' + id + '">' +
          '<i class="fas fa-image" aria-hidden="true"></i> Remove photo</button>' : '') +
        '<button type="button" class="btn small ghost capsule-delete" data-id="' + id + '">' +
        '<i class="far fa-trash-alt" aria-hidden="true"></i> Delete</button></div>';
      if (isUnlocked(c)) {
        let img = '';
        if (c.photo) {
          const url = URL.createObjectURL(c.photo);
          cardUrls.push(url);
          img = '<img src="' + url + '" alt="Photo saved with this memory" loading="lazy">';
        }
        return '<article class="wellness-card capsule-card unlocked">' +
          '<h3><i class="fas fa-lock-open" aria-hidden="true"></i> An opened memory</h3>' +
          img +
          '<p class="note">' + escapeHtml(c.note) + '</p>' +
          '<p class="when">Sealed ' + formatDate(c.createdAt) + ' · opened ' + formatDate(c.unlockAt) + '</p>' +
          del +
          '</article>';
      }
      return '<article class="wellness-card capsule-card locked" data-unlock="' + escapeHtml(c.unlockAt) + '">' +
        '<h3><i class="fas fa-lock" aria-hidden="true"></i> A sealed memory</h3>' +
        '<p>Sealed until ' + formatDate(c.unlockAt) + (c.photo ? ' · includes a photo' : '') + '.</p>' +
        '<span class="countdown">' + formatCountdown(c.unlockAt) + '</span>' +
        del +
        '</article>';
    }).join('');
  }

  listEl.addEventListener('click', async (event) => {
    const removeBtn = event.target.closest('.capsule-remove-photo');
    if (removeBtn) {
      const capsule = capsules.find(c => c.id === removeBtn.dataset.id);
      if (!capsule || !confirm('Remove the photo from this memory? The note stays. The photo can\'t be brought back unless you downloaded a copy.')) return;
      await putCapsule(Object.assign({}, capsule, { photo: null }));
      toast('Photo removed');
      loadCapsules();
      return;
    }
    const btn = event.target.closest('.capsule-delete');
    if (!btn) return;
    if (!confirm('Delete this memory? It can\'t be brought back unless you downloaded a copy.')) return;
    await deleteCapsule(btn.dataset.id);
    toast('Memory deleted');
    loadCapsules();
  });

  // ---------------------------------------------------------------
  // MILESTONE 4: countdowns
  // ---------------------------------------------------------------
  setInterval(() => {
    let due = false;
    listEl.querySelectorAll('.capsule-card.locked').forEach(card => {
      const iso = card.dataset.unlock;
      card.querySelector('.countdown').textContent = formatCountdown(iso);
      if (new Date(iso) <= new Date()) due = true;
    });
    if (due) renderCapsules();
  }, 30000);

  // ---------------------------------------------------------------
  // Backup: download a copy / restore from a file (photos included)
  // ---------------------------------------------------------------
  backupBtn.addEventListener('click', async () => {
    const items = [];
    for (const c of capsules) {
      items.push({
        id: c.id, note: c.note, unlockAt: c.unlockAt, createdAt: c.createdAt,
        photo: c.photo ? await blobToDataUrl(c.photo) : null
      });
    }
    const file = new Blob([JSON.stringify({ app: 'student-wellness-time-capsule', version: 1, capsules: items })], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = 'time-capsules-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('Copy downloaded');
  });

  restoreBtn.addEventListener('click', () => restoreInput.click());
  restoreInput.addEventListener('change', async () => {
    const file = restoreInput.files[0];
    restoreInput.value = '';
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!data || data.app !== 'student-wellness-time-capsule' || !Array.isArray(data.capsules)) throw new Error('bad file');
      let added = 0;
      for (const c of data.capsules) {
        if (!c || typeof c.note !== 'string' || isNaN(new Date(c.unlockAt))) continue;
        let photo = null;
        if (typeof c.photo === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(c.photo)) {
          photo = await (await fetch(c.photo)).blob();
        }
        await putCapsule({
          id: typeof c.id === 'string' && c.id ? c.id : newId(),
          note: c.note.slice(0, 2000),
          unlockAt: new Date(c.unlockAt).toISOString(),
          createdAt: isNaN(new Date(c.createdAt)) ? new Date().toISOString() : new Date(c.createdAt).toISOString(),
          photo
        });
        added++;
      }
      toast(added ? 'Restored ' + added + ' ' + (added === 1 ? 'memory' : 'memories') : 'No memories found in that file');
      loadCapsules();
    } catch (e) {
      toast('That file isn\'t a time capsule backup');
    }
  });

  // ---------------------------------------------------------------
  // Start
  // ---------------------------------------------------------------
  refreshMinUnlock();
  if (!window.indexedDB) {
    form.querySelectorAll('input, textarea, button').forEach(el => { el.disabled = true; });
    setStatus('This browser can\'t save time capsules.', 'error');
  } else {
    loadCapsules();
  }
})();
