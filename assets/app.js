/* ===== ARCADE VAULT 核心 ===== */
window.ARCADE = (function () {
  'use strict';

  const games = [];
  const st = { current: null, id: null, best: 0, score: 0, bestMode: 'max' };
  let loopHandle = null, lastT = 0;
  let soundOn = true;

  /* ---------- 声音 ---------- */
  let actx = null;
  function beep(freq, dur, type, gain) {
    if (!soundOn) return;
    try {
      if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'square';
      o.frequency.value = freq;
      g.gain.value = gain == null ? 0.05 : gain;
      o.connect(g); g.connect(actx.destination);
      const now = actx.currentTime;
      g.gain.setValueAtTime(g.gain.value, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o.start(now); o.stop(now + dur + 0.02);
    } catch (e) { /* 静默 */ }
  }
  const SFX = {
    click: () => beep(520, 0.06, 'triangle', 0.04),
    eat: () => beep(780, 0.08, 'square', 0.05),
    hit: () => beep(220, 0.12, 'sawtooth', 0.05),
    win: () => { beep(660, 0.1); setTimeout(() => beep(880, 0.14), 90); },
    lose: () => { beep(300, 0.12); setTimeout(() => beep(180, 0.2), 110); },
    flag: () => beep(440, 0.05, 'triangle', 0.04)
  };

  /* ---------- 存储 ---------- */
  const KEY = 'arcade.v1.';
  function bestOf(id) {
    const v = parseInt(localStorage.getItem(KEY + 'best.' + id) || '0', 10);
    return isNaN(v) ? 0 : v;
  }
  function saveBest(id, v) {
    try { localStorage.setItem(KEY + 'best.' + id, String(v)); } catch (e) {}
  }

  /* ---------- DOM 小工具 ---------- */
  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function $(sel) { return document.querySelector(sel); }

  /* ---------- 画布 ---------- */
  function makeCanvas(container, w, h) {
    const c = document.createElement('canvas');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
    c.style.width = '100%';
    c.style.maxWidth = w + 'px';
    c.style.aspectRatio = w + ' / ' + h;
    container.appendChild(c);
    const ctx = c.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { canvas: c, ctx: ctx, w: w, h: h };
  }

  /* ---------- 虚拟方向键 ---------- */
  const PAD_LABEL = { up: '▲', down: '▼', left: '◀', right: '▶', act: '●' };
  function makePad(container, cb, opts) {
    opts = opts || {};
    const touch = window.matchMedia('(pointer: coarse)').matches;
    if (!touch && !opts.force) return null;
    const wrap = el('div', 'pad');
    const layout = [
      ['', opts.up ? 'up' : '', ''],
      [opts.left ? 'left' : '', '', opts.right ? 'right' : ''],
      [opts.act ? 'act' : '', opts.down ? 'down' : '', '']
    ];
    layout.forEach(row => row.forEach(k => {
      if (!k) { wrap.appendChild(el('button', 'sp')); return; }
      const b = el('button', '', PAD_LABEL[k]);
      b.type = 'button';
      b.dataset.k = k;
      wrap.appendChild(b);
    }));
    let timer = null;
    const start = (k) => {
      cb(k);
      if (k === 'down' || k === 'left' || k === 'right') {
        clearInterval(timer);
        timer = setInterval(() => cb(k), 110);
      }
    };
    const stop = () => { clearInterval(timer); timer = null; };
    wrap.addEventListener('pointerdown', e => {
      const k = e.target && e.target.dataset ? e.target.dataset.k : null;
      if (k) { e.preventDefault(); start(k); }
    });
    wrap.addEventListener('pointerup', stop);
    wrap.addEventListener('pointercancel', stop);
    wrap.addEventListener('pointerleave', stop);
    container.appendChild(wrap);
    return wrap;
  }

  /* ---------- 注册 ---------- */
  function register(g) { games.push(g); }
  function getGame(id) { return games.find(g => g.id === id); }

  /* ---------- 网格渲染 ---------- */
  let filterCat = '全部', keyword = '';

  function renderGrid() {
    const grid = $('#grid');
    grid.innerHTML = '';
    const list = games.filter(g => {
      const byCat = filterCat === '全部' || g.cat === filterCat;
      const kw = keyword.trim().toLowerCase();
      const byKw = !kw || (g.name + g.desc + g.cat + (g.tags || []).join('')).toLowerCase().includes(kw);
      return byCat && byKw;
    });
    list.forEach(g => {
      const card = el('a', 'card');
      card.href = '#/g/' + g.id;
      card.appendChild(el('div', 'card-icon', g.icon));
      card.appendChild(el('h3', '', g.name));
      card.appendChild(el('p', '', g.desc));
      const foot = el('div', 'card-foot');
      const tags = el('div', 'tags');
      tags.appendChild(el('span', 'tag', g.cat));
      (g.tags || []).forEach(t => tags.appendChild(el('span', 'tag', t)));
      foot.appendChild(tags);
      const b = bestOf(g.id);
      const best = el('span', 'best' + (b ? '' : ' none'), b ? '最佳 ' + b : '未挑战');
      foot.appendChild(best);
      card.appendChild(foot);
      grid.appendChild(card);
    });
    $('#emptyTip').hidden = list.length > 0;
  }

  function renderFilters() {
    const cats = ['全部', ...new Set(games.map(g => g.cat))];
    const box = $('#filters');
    box.innerHTML = '';
    cats.forEach(c => {
      const chip = el('button', 'chip' + (c === filterCat ? ' on' : ''), c);
      chip.type = 'button';
      chip.addEventListener('click', () => { filterCat = c; renderFilters(); renderGrid(); SFX.click(); });
      box.appendChild(chip);
    });
  }

  function renderStats() {
    const played = games.filter(g => bestOf(g.id) > 0).length;
    const box = $('#heroStats');
    if (!box) return;
    box.innerHTML = '';
    const items = [
      ['游戏', games.length],
      ['已挑战', played],
      ['需要下载', '0 个文件'],
      ['广告', '没有']
    ];
    items.forEach(([k, v]) => {
      const s = el('span', 'stat');
      const b = el('b', '', String(v));
      s.appendChild(b); s.appendChild(document.createTextNode(' ' + k));
      box.appendChild(s);
    });
  }

  /* ---------- 视图切换 ---------- */
  function showView(name) {
    ['home', 'about', 'play'].forEach(v => {
      const n = document.getElementById('view-' + v);
      if (n) n.classList.toggle('hidden', v !== name);
    });
    document.querySelectorAll('.nav a').forEach(a => {
      const t = a.getAttribute('data-nav');
      a.classList.toggle('active', (name === 'play' && t === 'home') || t === name);
    });
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }

  /* ---------- 游戏生命周期 ---------- */
  function makeApi(g) {
    return {
      el: el,
      canvas: (w, h) => makeCanvas($('#stage'), w, h),
      pad: (cb, opts) => makePad($('#stage'), cb, opts),
      setScore: (n) => {
        st.score = n;
        $('#playScore').textContent = String(n);
      },
      setStatus: (t) => { $('#playStatus').textContent = t || ''; },
      setHint: (t) => { $('#playHint').textContent = t || ''; },
      best: () => st.best,
      commit: (n) => {
        const better = st.bestMode === 'min' ? (st.best === 0 || n < st.best) : n > st.best;
        if (better) { st.best = n; saveBest(g.id, n); $('#playBest').textContent = String(n); }
      },
      sfx: (name) => { if (SFX[name]) SFX[name](); },
      beep: beep,
      restart: () => startGame(g.id, true)
    };
  }

  function stopLoop() { if (loopHandle) { cancelAnimationFrame(loopHandle); loopHandle = null; } }

  function startGame(id, isRestart) {
    const g = getGame(id);
    if (!g) { location.hash = '#/'; return; }
    if (st.current && st.current.destroy) { try { st.current.destroy(); } catch (e) {} }
    st.current = null; st.id = id;
    st.bestMode = g.bestMode || 'max';
    st.best = bestOf(id);
    st.score = 0;

    showView('play');
    $('#playTitle').textContent = g.name;
    $('#playStatus').textContent = '';
    $('#playScore').textContent = '0';
    $('#playBest').textContent = String(st.best || 0);
    $('#playHint').textContent = g.hint || '';
    const stage = $('#stage');
    stage.innerHTML = '';

    const api = makeApi(g);
    try {
      st.current = g.mount(stage, api) || {};
    } catch (err) {
      stage.appendChild(el('p', 'hint', '这个游戏加载出错了：' + err.message));
      console.error(err);
      return;
    }
    if (!isRestart) SFX.click();

    lastT = performance.now();
    stopLoop();
    const frame = (t) => {
      const dt = Math.min(t - lastT, 60);
      lastT = t;
      if (st.current && st.current.tick) {
        try { st.current.tick(dt); } catch (e) { console.error(e); }
      }
      loopHandle = requestAnimationFrame(frame);
    };
    loopHandle = requestAnimationFrame(frame);
  }

  function leaveGame() {
    if (st.current && st.current.destroy) { try { st.current.destroy(); } catch (e) {} }
    st.current = null; st.id = null;
    stopLoop();
    $('#stage').innerHTML = '';
    renderGrid();
    renderStats();
  }

  /* ---------- 路由 ---------- */
  function route() {
    const h = location.hash || '#/';
    if (h.startsWith('#/g/')) {
      startGame(h.slice(4));
      return;
    }
    if (h === '#/about') { leaveGame(); showView('about'); return; }
    leaveGame();
    showView('home');
  }

  /* ---------- 启动 ---------- */
  function boot() {
    renderFilters();
    renderGrid();
    renderStats();

    const search = $('#search');
    if (search) {
      search.addEventListener('input', () => { keyword = search.value; renderGrid(); });
    }
    const restart = $('#btnRestart');
    if (restart) restart.addEventListener('click', () => { if (st.id) startGame(st.id, true); });

    const snd = $('#soundToggle');
    const savedSound = localStorage.getItem(KEY + 'sound');
    soundOn = savedSound !== '0';
    if (snd) {
      snd.setAttribute('aria-pressed', String(soundOn));
      snd.textContent = soundOn ? '🔊' : '🔇';
      snd.addEventListener('click', () => {
        soundOn = !soundOn;
        localStorage.setItem(KEY + 'sound', soundOn ? '1' : '0');
        snd.setAttribute('aria-pressed', String(soundOn));
        snd.textContent = soundOn ? '🔊' : '🔇';
        if (soundOn) SFX.click();
      });
    }

    window.addEventListener('hashchange', route);
    document.addEventListener('keydown', e => {
      if (!st.current) return;
      const k = e.key;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Spacebar'].includes(k)) e.preventDefault();
      if (st.current.key) {
        try { st.current.key(e); } catch (err) { console.error(err); }
      }
    });
    document.addEventListener('keyup', e => {
      if (st.current && st.current.keyup) {
        try { st.current.keyup(e); } catch (err) { console.error(err); }
      }
    });

    // 页面失焦时降低帧负担：回来后重置时间基准，避免 dt 暴涨
    document.addEventListener('visibilitychange', () => { lastT = performance.now(); });

    if (!location.hash) location.replace('#/');
    route();
  }

  return {
    register, boot, el, makeCanvas, makePad, SFX,
    get games() { return games; }
  };
})();