/* 2048 */
ARCADE.register({
  id: 'g2048',
  name: '2048',
  icon: '🔢',
  cat: '益智',
  desc: '上下左右合并相同数字，凑出 2048 那块金色方块。',
  tags: ['键盘', '触屏'],
  hint: '方向键 / WASD 滑动所有方块，手机上直接在棋盘上划。',
  mount(root, api) {
    const wrap = ARCADE.el('div', 'board-wrap');
    const board = ARCADE.el('div', 'board-grid g2048');
    wrap.appendChild(board);
    const bar = ARCADE.el('div', 'subbar');
    const tip = ARCADE.el('span', 'chip', '合并到 2048 即通关，可继续玩');
    bar.appendChild(tip);
    wrap.appendChild(bar);
    root.appendChild(wrap);

    let grid = new Array(16).fill(0);
    let score = 0, over = false, won = false;
    const tiles = [];
    for (let i = 0; i < 16; i++) {
      const t = ARCADE.el('div', 'tile');
      board.appendChild(t);
      tiles.push(t);
    }

    const COLOR = [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048];

    function render() {
      for (let i = 0; i < 16; i++) {
        const v = grid[i], t = tiles[i];
        t.className = 'tile' + (v ? ' on t' + Math.min(v, 2048) : '');
        t.textContent = v ? String(v) : '';
      }
    }

    function spawn() {
      const empty = [];
      grid.forEach((v, i) => { if (!v) empty.push(i); });
      if (!empty.length) return;
      const i = empty[Math.floor(Math.random() * empty.length)];
      grid[i] = Math.random() < 0.9 ? 2 : 4;
      tiles[i].classList.add('pop');
      setTimeout(() => tiles[i].classList.remove('pop'), 160);
    }

    function line(idx) {
      return idx.map(i => grid[i]);
    }

    function putLine(idx, vals) {
      idx.forEach((i, k) => { grid[i] = vals[k]; });
    }

    function slide(arr) {
      const nums = arr.filter(v => v);
      const out = [];
      let gained = 0;
      for (let i = 0; i < nums.length; i++) {
        if (nums[i] === nums[i + 1]) {
          const v = nums[i] * 2;
          out.push(v);
          gained += v;
          i++;
        } else out.push(nums[i]);
      }
      while (out.length < 4) out.push(0);
      return { out, gained };
    }

    const LINES = {
      left: [[0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11], [12, 13, 14, 15]],
      right: [[3, 2, 1, 0], [7, 6, 5, 4], [11, 10, 9, 8], [15, 14, 13, 12]],
      up: [[0, 4, 8, 12], [1, 5, 9, 13], [2, 6, 10, 14], [3, 7, 11, 15]],
      down: [[12, 8, 4, 0], [13, 9, 5, 1], [14, 10, 6, 2], [15, 11, 7, 3]]
    };

    function move(dir) {
      if (over) return;
      let moved = false, gained = 0;
      LINES[dir].forEach(idx => {
        const before = line(idx);
        const r = slide(before);
        gained += r.gained;
        if (r.out.some((v, k) => v !== before[k])) moved = true;
        putLine(idx, r.out);
      });
      if (!moved) return;
      score += gained;
      api.setScore(score);
      if (gained) api.sfx('eat'); else api.sfx('click');
      spawn();
      render();
      if (!won && grid.some(v => v >= 2048)) {
        won = true;
        api.setStatus('已达成 2048');
        api.sfx('win');
      }
      api.commit(score);
      if (!canMove()) {
        over = true;
        api.setStatus('无路可走 · 得分 ' + score);
        api.sfx('lose');
      }
    }

    function canMove() {
      if (grid.some(v => !v)) return true;
      for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
        if (grid[r * 4 + c] === grid[r * 4 + c + 1]) return true;
      }
      for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) {
        if (grid[r * 4 + c] === grid[(r + 1) * 4 + c]) return true;
      }
      return false;
    }

    function reset() {
      grid = new Array(16).fill(0);
      score = 0; over = false; won = false;
      api.setScore(0);
      api.setStatus('合并到 2048');
      spawn(); spawn();
      render();
    }

    // 滑动手势
    let sx = 0, sy = 0, has = false;
    board.addEventListener('pointerdown', e => { has = true; sx = e.clientX; sy = e.clientY; });
    board.addEventListener('pointerup', e => {
      if (!has) return;
      has = false;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) < 22 && Math.abs(dy) < 22) return;
      if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 'right' : 'left');
      else move(dy > 0 ? 'down' : 'up');
    });

    reset();

    return {
      key(e) {
        const k = e.key.toLowerCase();
        if (k === 'arrowleft' || k === 'a') move('left');
        else if (k === 'arrowright' || k === 'd') move('right');
        else if (k === 'arrowup' || k === 'w') move('up');
        else if (k === 'arrowdown' || k === 's') move('down');
      },
      destroy() {}
    };
  }
});