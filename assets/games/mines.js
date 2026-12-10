/* 扫雷 */
ARCADE.register({
  id: 'mines',
  name: '扫雷',
  icon: '💣',
  cat: '益智',
  desc: '左键翻开、右键插旗，用数字推理出所有地雷的位置。',
  tags: ['鼠标', '触屏'],
  bestMode: 'min',
  hint: '左键翻开格子，右键插旗；手机上长按格子插旗。首次点击一定安全。',
  mount(root, api) {
    const LEVELS = {
      easy: { n: 9, mines: 10, name: '初级 9×9' },
      mid: { n: 16, mines: 40, name: '中级 16×16' }
    };
    let level = 'easy';

    const wrap = ARCADE.el('div', 'board-wrap');
    const bar = ARCADE.el('div', 'subbar');
    const barText = ARCADE.el('span', 'chip', '');
    bar.appendChild(barText);
    Object.keys(LEVELS).forEach(k => {
      const b = ARCADE.el('button', 'chip' + (k === level ? ' on' : ''), LEVELS[k].name);
      b.type = 'button';
      b.addEventListener('click', () => {
        level = k;
        Array.from(bar.querySelectorAll('.chip')).forEach(c => c.classList.toggle('on', c.textContent === LEVELS[k].name));
        reset();
      });
      bar.appendChild(b);
    });
    wrap.appendChild(bar);
    const board = ARCADE.el('div', 'board-grid mines');
    wrap.appendChild(board);
    root.appendChild(wrap);

    let n = 9, mineCount = 10, cells = [], started = false, over = false, flags = 0, opened = 0, sec = 0, acc = 0;

    function idx(x, y) { return y * n + x; }

    function neighbors(i) {
      const x = i % n, y = Math.floor(i / n), out = [];
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < n && ny < n) out.push(idx(nx, ny));
      }
      return out;
    }

    function plant(safeIndex) {
      const safe = new Set([safeIndex, ...neighbors(safeIndex)]);
      const pool = [];
      for (let i = 0; i < n * n; i++) if (!safe.has(i)) pool.push(i);
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const t = pool[i]; pool[i] = pool[j]; pool[j] = t;
      }
      pool.slice(0, mineCount).forEach(i => { cells[i].mine = true; });
      for (let i = 0; i < n * n; i++) {
        cells[i].num = neighbors(i).filter(j => cells[j].mine).length;
      }
    }

    function reset() {
      const cfg = LEVELS[level];
      n = cfg.n; mineCount = cfg.mines;
      cells = Array.from({ length: n * n }, () => ({ mine: false, num: 0, open: false, flag: false }));
      started = false; over = false; flags = 0; opened = 0; sec = 0; acc = 0;
      board.style.setProperty('--n', n);
      board.innerHTML = '';
      for (let i = 0; i < n * n; i++) {
        const c = ARCADE.el('div', 'cell');
        c.dataset.i = i;
        board.appendChild(c);
      }
      api.setScore(0);
      api.setStatus('雷 ' + mineCount + ' · 旗 ' + flags);
      draw();
    }

    function draw() {
      const nodes = board.children;
      for (let i = 0; i < n * n; i++) {
        const cell = cells[i], node = nodes[i];
        node.className = 'cell';
        node.textContent = '';
        if (cell.open) {
          node.classList.add('open');
          if (cell.mine) { node.textContent = '💥'; node.classList.add('boom'); }
          else if (cell.num) { node.textContent = String(cell.num); node.classList.add('n' + cell.num); }
        } else if (cell.flag) {
          node.classList.add('flag');
          node.textContent = '⚑';
        }
      }
    }

    function reveal(i) {
      const cell = cells[i];
      if (cell.open || cell.flag || over) return;
      cell.open = true;
      opened++;
      if (cell.mine) {
        over = true;
        api.sfx('lose');
        api.setStatus('踩雷了');
        cells.forEach(c => { if (c.mine) c.open = true; });
        draw();
        return;
      }
      if (!cell.num) neighbors(i).forEach(reveal);
    }

    function checkWin() {
      if (opened === n * n - mineCount) {
        over = true;
        api.sfx('win');
        api.setStatus('扫清了 · 用时 ' + sec + ' 秒');
        api.commit(sec);
        return true;
      }
      return false;
    }

    function tap(i) {
      if (over) return;
      if (!started) { started = true; plant(i); }
      const cell = cells[i];
      if (cell.flag) return;
      if (cell.open && cell.num) {
        // 快捷展开
        const nb = neighbors(i);
        if (nb.filter(j => cells[j].flag).length === cell.num) {
          nb.forEach(j => { if (!cells[j].flag) reveal(j); });
        }
      } else {
        reveal(i);
      }
      api.sfx('click');
      draw();
      if (!over) checkWin();
    }

    function flag(i) {
      if (over) return;
      const cell = cells[i];
      if (cell.open) return;
      cell.flag = !cell.flag;
      flags += cell.flag ? 1 : -1;
      api.sfx('flag');
      api.setStatus('雷 ' + mineCount + ' · 旗 ' + flags);
      draw();
    }

    board.addEventListener('click', e => {
      const t = e.target.closest('.cell');
      if (t) tap(Number(t.dataset.i));
    });
    board.addEventListener('contextmenu', e => {
      e.preventDefault();
      const t = e.target.closest('.cell');
      if (t) flag(Number(t.dataset.i));
    });
    let pressTimer = null, longPressed = false;
    board.addEventListener('pointerdown', e => {
      const t = e.target.closest('.cell');
      if (!t) return;
      longPressed = false;
      const i = Number(t.dataset.i);
      pressTimer = setTimeout(() => { longPressed = true; flag(i); if (navigator.vibrate) navigator.vibrate(20); }, 420);
    });
    board.addEventListener('pointerup', e => {
      clearTimeout(pressTimer);
      if (longPressed) { longPressed = false; e.preventDefault(); }
    });
    board.addEventListener('pointercancel', () => clearTimeout(pressTimer));

    reset();

    return {
      tick(dt) {
        if (started && !over) {
          acc += dt;
          if (acc >= 1000) {
            acc -= 1000;
            sec++;
            api.setScore(sec);
          }
        }
      },
      destroy() { clearTimeout(pressTimer); }
    };
  }
});