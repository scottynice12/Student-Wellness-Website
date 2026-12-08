(function () {
  /* ---------- helpers ---------- */
  function escapeHtml(unsafe) {
    return String(unsafe)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
  }

  function readStore(key, fallback) {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
    catch (e) { return fallback; }
  }
  function writeStore(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
  }

  function todayKey(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  let toastTimer;
  function toast(msg) {
    let el = document.getElementById('toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast'; el.className = 'toast'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  /* ---------- moods ---------- */
  const moods = {
    anxious:  { label: 'Anxious',  emoji: '😰', accent: 'var(--m-anxious)',
      keywords: ['anxiety', 'anxious', 'worry', 'afraid', 'trust', 'be still', 'peace'],
      tip: 'Try slowing your breath: breathe in for 4, out for 6. A longer exhale tells your body it is safe.',
      action: { href: 'relax.html', label: 'Breathe with me', icon: 'fa-wind' } },
    sad:      { label: 'Sad',      emoji: '😔', accent: 'var(--m-sad)',
      keywords: ['brokenhearted', 'downcast', 'weep', 'comfort', 'crushed', 'heals'],
      tip: 'Sadness is not weakness. Name the feeling, drink some water, and let one trusted person know how you are.',
      action: { href: 'self-love.html?prompt=1', label: 'Write it out', icon: 'fa-feather' } },
    lonely:   { label: 'Lonely',   emoji: '🫂', accent: 'var(--m-lonely)',
      keywords: ['lonely', 'forsake', 'with you', 'families'],
      tip: 'Send one small text today — even just “thinking of you.” Connection often starts with one tiny step.',
      action: { href: 'self-love.html?prompt=10', label: 'Reflect on it', icon: 'fa-feather' } },
    tired:    { label: 'Tired',    emoji: '😴', accent: 'var(--m-tired)',
      keywords: ['weary', 'rest', 'renew', 'faint', 'give up', 'burdened', 'sleep'],
      tip: 'Rest is holy, not lazy. A 20-minute nap or an earlier bedtime tonight can change tomorrow.',
      action: { href: 'relax.html', label: 'Take a pause', icon: 'fa-moon' } },
    grateful: { label: 'Grateful', emoji: '🙏', accent: 'var(--m-grateful)',
      keywords: ['joy', 'thank', 'rejoice', 'cheerful', 'faithfulness'],
      tip: 'Write down three specific things you are thankful for. Gratitude grows when you notice it.',
      action: { href: 'self-love.html?prompt=0', label: 'Capture it', icon: 'fa-feather' } },
    hopeful:  { label: 'Hopeful',  emoji: '🌱', accent: 'var(--m-hopeful)',
      keywords: ['hope', 'future', 'anchor', 'plans', 'new every morning', 'new creation', 'works for the good'],
      tip: 'Hold onto this! Write down what you are hoping for so you can look back on it on harder days.',
      action: { href: 'self-love.html?prompt=4', label: 'Save the hope', icon: 'fa-feather' } },
    loved:    { label: 'Loved',    emoji: '💗', accent: 'var(--m-loved)',
      keywords: ['love', 'children of god', 'wonderfully made', 'delight', 'handiwork'],
      tip: 'Pass it on — tell someone what they mean to you today.',
      action: { href: 'verses.html?topic=loved', label: 'More verses on love', icon: 'fa-book-open' } },
    grieving: { label: 'Grieving', emoji: '🕊️', accent: 'var(--m-grieving)',
      keywords: ['mourn', 'wipe every tear', 'jesus wept', 'bind up', 'brokenhearted'],
      tip: 'Grief has no timeline. Be gentle with yourself, and consider talking with a counselor or pastor.',
      action: { href: 'help.html', label: 'Find support', icon: 'fa-hands-holding' } },
    weak:     { label: 'Weak',     emoji: '🫶', accent: 'var(--m-weak)',
      keywords: ['weak', 'grace', 'sufficient', 'strength', 'power'],
      tip: 'You do not have to carry everything at once. Pick one small thing to do next, and let the rest wait.',
      action: { href: 'self-love.html?prompt=7', label: 'Reflect on it', icon: 'fa-feather' } },
    fearful:  { label: 'Fearful',  emoji: '😨', accent: 'var(--m-fearful)',
      keywords: ['fear no', 'do not fear', 'courageous', 'not be afraid', 'refuge', 'fight for you'],
      tip: 'Try grounding: name 5 things you see, 4 you can touch, 3 you hear, 2 you smell, 1 you taste.',
      action: { href: 'relax.html#grounding', label: 'Ground yourself', icon: 'fa-seedling' } },
    angry:    { label: 'Angry',    emoji: '😠', accent: 'var(--m-angry)',
      keywords: ['anger', 'angry', 'wrath', 'slow to', 'quick-tempered', 'gentle answer', 'patient'],
      tip: 'Anger is a normal feeling, not a sin. Before you respond, step away for a few minutes, unclench your hands, and take five slow breaths.',
      action: { href: 'relax.html', label: 'Cool down', icon: 'fa-wind' } },
    happy:    { label: 'Happy',    emoji: '😊', accent: 'var(--m-happy)',
      keywords: ['rejoice', 'glad', 'filled with joy', 'joyful', 'fill me with joy', 'good and perfect gift', 'cheerful'],
      tip: 'Soak it in! Notice what made today good, and share the joy with someone else.',
      action: { href: 'self-love.html?prompt=15', label: 'Remember this day', icon: 'fa-feather' } }
  };

  function versesForMood(mood) {
    if (typeof versesData === 'undefined') return [];
    const m = moods[mood];
    if (!m) return versesData.slice();
    return versesData.filter(v => {
      const hay = (v.text + ' ' + v.ref).toLowerCase();
      return m.keywords.some(k => hay.includes(k.toLowerCase()));
    });
  }

  function getRandomVerse() {
    if (typeof versesData === 'undefined' || !versesData.length) return null;
    return versesData[Math.floor(Math.random() * versesData.length)];
  }

  function getVerseByMood(mood, avoidRef) {
    let list = versesForMood(mood);
    if (avoidRef && list.length > 1) list = list.filter(v => v.ref !== avoidRef);
    if (!list.length) return getRandomVerse();
    return list[Math.floor(Math.random() * list.length)];
  }

  // Same verse for everyone all day, changes at midnight
  function getVerseOfTheDay() {
    if (typeof versesData === 'undefined' || !versesData.length) return null;
    const k = todayKey();
    let h = 0;
    for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) >>> 0;
    return versesData[h % versesData.length];
  }

  function renderVerseInto(textId, refId, verse) {
    const v = verse || getRandomVerse();
    if (!v) return;
    const textEl = document.getElementById(textId);
    const refEl = document.getElementById(refId);
    if (textEl) {
      textEl.textContent = '“' + v.text + '”';
      textEl.classList.remove('fade-swap'); void textEl.offsetWidth; textEl.classList.add('fade-swap');
    }
    if (refEl) refEl.textContent = '— ' + v.ref;
  }

  /* ---------- favorites ---------- */
  const FAV_KEY = 'wellnessFavoriteVerses';
  function getFavorites() { return readStore(FAV_KEY, []); }
  function isFavorite(ref) { return getFavorites().includes(ref); }
  function toggleFavorite(ref) {
    const favs = getFavorites();
    const i = favs.indexOf(ref);
    if (i >= 0) favs.splice(i, 1); else favs.unshift(ref);
    writeStore(FAV_KEY, favs);
    return i < 0;
  }

  function copyVerse(v) {
    const text = '“' + v.text + '” — ' + v.ref;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => toast('Verse copied ✨'), () => toast('Could not copy'));
    } else {
      toast('Copy is not supported in this browser');
    }
  }

  /* ---------- mood log ---------- */
  const MOOD_KEY = 'wellnessMoodLog';
  function logMood(mood, dateKey) {
    const log = readStore(MOOD_KEY, {});
    log[dateKey || todayKey()] = mood;
    // keep about 60 days
    const keys = Object.keys(log).sort();
    while (keys.length > 60) delete log[keys.shift()];
    writeStore(MOOD_KEY, log);
  }
  function getMoodLog() { return readStore(MOOD_KEY, {}); }
  function clearMood(dateKey) {
    const log = readStore(MOOD_KEY, {});
    delete log[dateKey];
    writeStore(MOOD_KEY, log);
  }

  /* ---------- shared nav + footer ---------- */
  const navItems = [
    { href: 'index.html',     icon: '🏡', label: 'Home' },
    { href: 'relax.html',     icon: '🕊️', label: 'Be Still', also: ['verses.html'] },
    { href: 'self-love.html', icon: '💗', label: 'Journal' },
    { href: 'get-involved.html', icon: '🌱', label: 'Join in' },
    { href: 'help.html',      icon: '🆘', label: 'Get help', cls: 'help-link' }
  ];

  function renderChrome() {
    const page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    const nav = document.getElementById('site-nav');
    if (nav) {
      nav.className = 'nav-container';
      nav.innerHTML =
        '<a class="skip-link" href="#main">Skip to content</a>' +
        '<nav class="nav-links" aria-label="Main">' +
          '<a class="logo" href="index.html"><i class="fas fa-leaf" aria-hidden="true"></i> wellness hub</a>' +
          '<div class="nav-menu">' +
            navItems.map(n => {
              const active = page === n.href || (page === '' && n.href === 'index.html') || (n.also || []).includes(page);
              return '<a href="' + n.href + '" class="' + (n.cls || '') + (active ? ' active' : '') + '"' +
                (active ? ' aria-current="page"' : '') + '><span class="nav-ico" aria-hidden="true">' + n.icon + '</span>' + n.label + '</a>';
            }).join('') +
          '</div>' +
          '<button type="button" class="theme-toggle" id="themeToggle"></button>' +
        '</nav>';
      setupThemeToggle();
    }
    // "Be Still" holds two pages: breathing tools and the verse library
    const stillPages = [
      { href: 'relax.html',  icon: 'fa-wind',      label: 'Breathe' },
      { href: 'verses.html', icon: 'fa-book-open', label: 'Verses' }
    ];
    const main = document.getElementById('main');
    if (main && stillPages.some(p => p.href === page)) {
      main.insertAdjacentHTML('afterbegin',
        '<nav class="section-switch" aria-label="Be Still">' +
          stillPages.map(p => '<a href="' + p.href + '"' + (p.href === page ? ' class="active" aria-current="page"' : '') +
            '><i class="fas ' + p.icon + '" aria-hidden="true"></i> ' + p.label + '</a>').join('') +
        '</nav>');
    }
    const foot = document.getElementById('site-footer');
    if (foot) {
      foot.innerHTML =
        '<div><i class="fas fa-leaf" aria-hidden="true"></i> Student Wellness Source · made with care · everything you save stays in your browser</div>' +
        '<div class="footer-links"><a href="get-involved.html#feedback">Share feedback</a> · <a href="get-involved.html#contribute">Join the team</a></div>' +
        '<div class="footer-disclaimer">This site offers encouragement and simple wellness tools. It is not a substitute for professional counseling, medical care, or emergency help.</div>' +
        '<div class="footer-crisis">In crisis? Call or text <a href="tel:988">988</a> · Text HOME to <a href="sms:741741">741741</a> · <a href="help.html">More help</a></div>';
    }
  }

  /* ---------- light / dark theme ---------- */
  // The page <head> sets data-theme before first paint; this keeps it in sync.
  const THEME_KEY = 'sw-theme';
  const themeColors = { dark: '#1a2a2a', light: '#f4eee4' };
  function savedTheme() {
    try { const t = localStorage.getItem(THEME_KEY); return t === 'light' || t === 'dark' ? t : null; } catch (e) { return null; }
  }
  const systemLight = window.matchMedia ? matchMedia('(prefers-color-scheme: light)') : null;
  function currentTheme() { return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'; }
  function applyTheme(t) {
    document.documentElement.dataset.theme = t;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', themeColors[t]);
    const btn = document.getElementById('themeToggle');
    if (btn) {
      const next = t === 'light' ? 'dark' : 'light';
      btn.innerHTML = '<i class="fas ' + (t === 'light' ? 'fa-moon' : 'fa-sun') + '" aria-hidden="true"></i>';
      btn.setAttribute('aria-label', 'Switch to ' + next + ' mode');
      btn.title = 'Switch to ' + next + ' mode';
    }
  }
  function setupThemeToggle() {
    applyTheme(savedTheme() || (systemLight && systemLight.matches ? 'light' : 'dark'));
    document.getElementById('themeToggle').addEventListener('click', () => {
      const t = currentTheme() === 'light' ? 'dark' : 'light';
      try { localStorage.setItem(THEME_KEY, t); } catch (e) {}
      applyTheme(t);
    });
    // Follow the device setting until the person picks a theme themselves
    if (systemLight && systemLight.addEventListener) {
      systemLight.addEventListener('change', e => { if (!savedTheme()) applyTheme(e.matches ? 'light' : 'dark'); });
    }
  }

  document.addEventListener('DOMContentLoaded', renderChrome);

  window.wellnessUtils = {
    escapeHtml, readStore, writeStore, todayKey, toast,
    moods, versesForMood, getRandomVerse, getVerseByMood, getVerseOfTheDay, renderVerseInto,
    renderDailyVerse: (t, r) => renderVerseInto(t, r, getVerseOfTheDay()),
    showMoodVerse: (mood, t, r) => { const v = getVerseByMood(mood); renderVerseInto(t, r, v); return v; },
    getFavorites, isFavorite, toggleFavorite, copyVerse,
    logMood, getMoodLog, clearMood
  };
})();
