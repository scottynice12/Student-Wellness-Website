/*
 * Student Memory Time Capsule (front end)
 * Original form, preview, submit, and render logic by CJ Ficklen.
 * Adapted to the shared API contract and site helpers by the Student Wellness team.
 *
 * Talks to the FastAPI back end in time_capsule.py:
 *   POST {API_BASE}/capsules  (multipart: note, unlock_at, photo?)
 *   GET  {API_BASE}/capsules  (locked capsules come back with note/image_url = null)
 */
(function () {
  // ---------------------------------------------------------------
  // Config: where the API lives.
  // Local dev: uvicorn time_capsule:app --reload  (http://127.0.0.1:8000)
  // Live site: the Render URL below (empty = form shows "coming soon").
  // ---------------------------------------------------------------
  const PROD_API_BASE = '';
  const isLocal = ['localhost', '127.0.0.1', ''].includes(location.hostname);
  const API_BASE = (window.CAPSULE_API_BASE || (isLocal ? 'http://127.0.0.1:8000' : PROD_API_BASE)).replace(/\/$/, '');
  const API_URL = API_BASE + '/capsules';

  const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
  const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

  const form = document.getElementById('capsule-form');
  const noteInput = document.getElementById('capsule-note');
  const unlockInput = document.getElementById('capsule-unlock-at');
  const photoInput = document.getElementById('capsule-photo');
  const previewImg = document.getElementById('capsule-preview');
  const statusEl = document.getElementById('capsule-status');
  const listEl = document.getElementById('capsule-list');
  const submitBtn = form.querySelector('button[type="submit"]');

  const escapeHtml = (window.wellnessUtils && window.wellnessUtils.escapeHtml) || function (s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
  };

  let capsules = [];
  let previewUrl = null;

  // ---------------------------------------------------------------
  // Status messages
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

  // ---------------------------------------------------------------
  // MILESTONE 1: photo validation and preview
  // ---------------------------------------------------------------
  function clearPreview() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = null;
    previewImg.removeAttribute('src');
    previewImg.hidden = true;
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
  });

  // ---------------------------------------------------------------
  // MILESTONE 2: validate, then POST with FormData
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

  // FastAPI sends { detail: "text" } or { detail: [{ msg }] }
  async function readError(response) {
    try {
      const body = await response.json();
      if (typeof body.detail === 'string') return body.detail;
      if (Array.isArray(body.detail) && body.detail[0] && body.detail[0].msg) return body.detail[0].msg;
    } catch (e) { /* not JSON */ }
    return 'Could not seal the time capsule. Please try again.';
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!API_BASE) return;

    const problem = validateForm();
    if (problem) {
      setStatus(problem.msg, 'error');
      problem.el.focus();
      return;
    }

    const formData = new FormData();
    formData.append('note', noteInput.value.trim());
    // Send a real UTC timestamp so the server doesn't misread local time
    formData.append('unlock_at', new Date(unlockInput.value).toISOString());
    if (photoInput.files[0]) formData.append('photo', photoInput.files[0]);

    submitBtn.disabled = true;
    setStatus('Sealing your memory…');
    try {
      const response = await fetch(API_URL, { method: 'POST', body: formData });
      if (!response.ok) throw new Error(await readError(response));
      const created = await response.json();

      form.reset();
      clearPreview();
      refreshMinUnlock();
      setStatus('Sealed! It unlocks ' + formatDate(created.unlock_at) + '.', 'ok');
      if (window.wellnessUtils) window.wellnessUtils.toast('Memory sealed ✨');
      await loadCapsules();
    } catch (error) {
      setStatus(error instanceof TypeError
        ? 'Could not reach the time capsule server. Is it running?'
        : error.message, 'error');
    } finally {
      submitBtn.disabled = false;
    }
  });

  // ---------------------------------------------------------------
  // MILESTONE 3: GET and render locked / unlocked cards
  // (the server decides what is unlocked; locked notes never reach the browser)
  // ---------------------------------------------------------------
  async function loadCapsules() {
    if (!capsules.length) {
      // The free server sleeps when idle and can take up to a minute to wake
      listEl.innerHTML = '<p class="empty-state">Loading memories… this can take up to a minute the first time.</p>';
    }
    try {
      const response = await fetch(API_URL);
      if (!response.ok) throw new Error('Could not load time capsules.');
      capsules = await response.json();
      renderCapsules();
    } catch (error) {
      listEl.innerHTML = '<p class="empty-state">Time capsules could not be loaded right now.</p>';
    }
  }

  function renderCapsules() {
    if (!capsules.length) {
      listEl.innerHTML = '<p class="empty-state">No time capsules yet. Seal the first one above!</p>';
      return;
    }
    listEl.innerHTML = capsules.map(c => {
      if (c.unlocked) {
        const img = c.image_url
          ? '<img src="' + escapeHtml(API_BASE + c.image_url) + '" alt="Photo shared with this memory" loading="lazy">'
          : '';
        return '<article class="wellness-card capsule-card unlocked">' +
          '<h3><i class="fas fa-lock-open" aria-hidden="true"></i> An opened memory</h3>' +
          img +
          '<p class="note">' + escapeHtml(c.note || '') + '</p>' +
          '<p class="when">Unlocked ' + formatDate(c.unlock_at) + '</p>' +
          '</article>';
      }
      return '<article class="wellness-card capsule-card locked" data-unlock="' + escapeHtml(c.unlock_at) + '">' +
        '<h3><i class="fas fa-lock" aria-hidden="true"></i> A sealed memory</h3>' +
        '<p>This memory is sealed until ' + formatDate(c.unlock_at) + '.</p>' +
        '<span class="countdown">' + formatCountdown(c.unlock_at) + '</span>' +
        '</article>';
    }).join('');
  }

  // ---------------------------------------------------------------
  // MILESTONE 4: date and countdown formatting
  // ---------------------------------------------------------------
  function formatDate(iso) {
    const d = new Date(iso);
    return d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  }

  function formatCountdown(iso) {
    let ms = new Date(iso) - new Date();
    if (ms <= 0) return 'Unlocking…';
    const mins = Math.floor(ms / 60000);
    const days = Math.floor(mins / 1440);
    const hours = Math.floor((mins % 1440) / 60);
    const m = mins % 60;
    if (days > 0) return 'Unlocks in ' + days + 'd ' + hours + 'h';
    if (hours > 0) return 'Unlocks in ' + hours + 'h ' + m + 'm';
    return 'Unlocks in ' + Math.max(m, 1) + 'm';
  }

  // Tick countdowns; when one reaches its time, ask the server for the note
  setInterval(() => {
    let due = false;
    listEl.querySelectorAll('.capsule-card.locked').forEach(card => {
      const iso = card.dataset.unlock;
      card.querySelector('.countdown').textContent = formatCountdown(iso);
      if (new Date(iso) <= new Date()) due = true;
    });
    if (due) loadCapsules();
  }, 30000);

  // ---------------------------------------------------------------
  // Start
  // ---------------------------------------------------------------
  refreshMinUnlock();
  if (!API_BASE) {
    // The API isn't hosted yet, so don't pretend the form works on the live site
    form.querySelectorAll('input, textarea, button').forEach(el => { el.disabled = true; });
    setStatus('Time capsules are coming soon.');
    listEl.innerHTML = '<p class="empty-state">The time capsule board opens soon. Check back!</p>';
  } else {
    loadCapsules();
  }
})();
