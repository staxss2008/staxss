/* 俄罗斯方块 */
ARCADE.register({
  id: 'tetris',
  name: '俄罗斯方块',
  icon: '🧱',
  cat: '动作',
  desc: '七种方块落下堆叠，消行越多越快，经典永不过时。',
  tags: ['键盘', '触屏'],
  hint: '左右键移动，上键旋转，下键加速，空格瞬降，P 暂停。',
  mount(root, api) {
    const COLS = 10, ROWS = 20, CELL = 24, W = COLS * CELL, H = ROWS * CELL;
    const { canvas, ctx } = api.canvas(W, H);

    const SHAPES = {
      I: { c: '#22d3ee', m: [[1, 1, 1, 1]] },
      J: { c: '#60a5fa', m: [[1, 0, 0], [1, 1, 1]] },
      L: { c: '#fbbf24', m: [[0, 0, 1], [1, 1, 1]] },
      O: { c: '#facc15', m: [[1, 1], [1, 1]] },
      S: { c: '#a3e635', m: [[0, 1, 1], [1, 1, 0]] },
      T: { c: '#a78bfa', m: [[0, 1, 0], [1, 1, 1]] },
      Z: { c: '#f472b6', m: [[1, 1, 0], [0, 1, 1]] }
    };
    const TYPES = Object.keys(SHAPES);

    let board, piece, next, acc, dropMs, score, lines, level, dead, paused, bag;

    function emptyBoard() {
      return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    }

    function newBag() {
      const b = TYPES.slice();
      for (let i = b.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const t = b[i]; b[i] = b[j]; b[j] = t;
      }
      return b;
    }

    function makePiece(type) {
      const s = SHAPES[type];
      const m = s.m.map(r => r.slice());
      return { type: type, color: s.c, m: m, x: Math.floor((COLS - m[0].length) / 2), y: 0 };
    }

    function nextPiece() {
      if (!bag.length) bag = newBag();
      const t = bag.pop();
      piece = makePiece(t);
      if (collide(piece, 0, 0)) {
        dead = true;
        api.sfx('lose');
        api.setStatus('堆到顶了 · 得分 ' + score);
        api.commit(score);
      }
    }

    function collide(p, dx, dy, m) {
      const mm = m || p.m;
      for (let y = 0; y < mm.length; y++) for (let x = 0; x < mm[y].length; x++) {
        if (!mm[y][x]) continue;
        const nx = p.x + x + dx, ny = p.y + y + dy;
        if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
        if (ny >= 0 && board[ny][nx]) return true;
      }
      return false;
    }

    function rotateMatrix(m) {
      const rows = m.length, cols = m[0].length;
      const out = Array.from({ length: cols }, () => Array(rows).fill(0));
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) out[x][rows - 1 - y] = m[y][x];
      return out;
    }

    function doRotate() {
      const m = rotateMatrix(piece.m);
      const kicks = [0, -1, 1, -2, 2];
      for (let i = 0; i < kicks.length; i++) {
        const k = kicks[i];
        if (!collide(piece, k, 0, m)) { piece.m = m; piece.x += k; return; }
      }
    }

    function lock() {
      piece.m.forEach((row, y) => row.forEach((v, x) => {
        if (!v) return;
        const ny = piece.y + y, nx = piece.x + x;
        if (ny >= 0) board[ny][nx] = piece.color;
      }));
      api.sfx('click');
      clearLines();
      nextPiece();
    }

    function clearLines() {
      let cleared = 0;
      for (let y = ROWS - 1; y >= 0; y--) {
        if (board[y].every(c => c)) {
          board.splice(y, 1);
          board.unshift(Array(COLS).fill(null));
          cleared++;
          y++;
        }
      }
      if (!cleared) return;
      const table = [0, 100, 300, 500, 800];
      score += table[cleared] * level;
      lines += cleared;
      level = Math.floor(lines / 10) + 1;
      dropMs = Math.max(90, 620 - (level - 1) * 55);
      api.setScore(score);
      api.setStatus('等级 ' + level + ' · 消行 ' + lines);
      api.sfx(cleared >= 3 ? 'win' : 'eat');
      api.commit(score);
    }

    function drop() {
      if (!collide(piece, 0, 1)) piece.y++;
      else lock();
    }

    function hardDrop() {
      let n = 0;
      while (!collide(piece, 0, 1)) { piece.y++; n++; }
      score += n * 2;
      api.setScore(score);
      lock();
    }

    function reset() {
      board = emptyBoard();
      bag = newBag();
      next = bag.pop();
      score = 0; lines = 0; level = 1; dropMs = 620; acc = 0;
      dead = false; paused = false;
      piece = makePiece(next);
      if (!bag.length) bag = newBag();
      next = bag.pop();
      api.setScore(0);
      api.setStatus('等级 1 · 消行 0');
      draw();
    }

    function cell(x, y, color) {
      ctx.fillStyle = color;
      ctx.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2);
      ctx.fillStyle = 'rgba(255,255,255,.18)';
      ctx.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, 4);
    }

    function draw() {
      ctx.fillStyle = '#070b14';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(120,160,255,.06)';
      for (let x = 1; x < COLS; x++) {
        ctx.beginPath(); ctx.moveTo(x * CELL, 0); ctx.lineTo(x * CELL, H); ctx.stroke();
      }
      for (let y = 1; y < ROWS; y++) {
        ctx.beginPath(); ctx.moveTo(0, y * CELL); ctx.lineTo(W, y * CELL); ctx.stroke();
      }
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        if (board[y][x]) cell(x, y, board[y][x]);
      }
      if (!dead) {
        let d = 0;
        while (!collide(piece, 0, d + 1)) d++;
        piece.m.forEach((row, y) => row.forEach((v, x) => {
          if (!v) return;
          ctx.strokeStyle = 'rgba(255,255,255,.22)';
          ctx.strokeRect((piece.x + x) * CELL + 2, (piece.y + d + y) * CELL + 2, CELL - 4, CELL - 4);
        }));
        piece.m.forEach((row, y) => row.forEach((v, x) => {
          if (v) cell(piece.x + x, piece.y + y, piece.color);
        }));
      }
      if (dead) {
        ctx.fillStyle = 'rgba(4,8,16,.75)'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 24px system-ui'; ctx.textAlign = 'center';
        ctx.fillText('游戏结束', W / 2, H / 2 - 10);
        ctx.fillStyle = '#8ea0c4'; ctx.font = '14px system-ui';
        ctx.fillText('得分 ' + score + ' · 回车重开', W / 2, H / 2 + 20);
      } else if (paused) {
        ctx.fillStyle = 'rgba(4,8,16,.62)'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 20px system-ui'; ctx.textAlign = 'center';
        ctx.fillText('已暂停', W / 2, H / 2);
      }
    }

    function act(k) {
      if (dead) { if (k === 'act') reset(); return; }
      if (k === 'pause') { paused = !paused; return; }
      if (paused) return;
      if (k === 'left' && !collide(piece, -1, 0)) piece.x--;
      else if (k === 'right' && !collide(piece, 1, 0)) piece.x++;
      else if (k === 'down') { drop(); score += 1; api.setScore(score); }
      else if (k === 'rotate') doRotate();
      else if (k === 'act') hardDrop();
    }

    api.pad(k => act(k), { up: 1, down: 1, left: 1, right: 1, act: 1 });
    reset();

    return {
      tick(dt) {
        if (dead || paused) { draw(); return; }
        acc += dt;
        while (acc >= dropMs) { acc -= dropMs; drop(); }
        draw();
      },
      key(e) {
        const k = e.key.toLowerCase();
        if (k === 'arrowleft' || k === 'a') act('left');
        else if (k === 'arrowright' || k === 'd') act('right');
        else if (k === 'arrowdown' || k === 's') act('down');
        else if (k === 'arrowup' || k === 'w') act('rotate');
        else if (k === ' ') act('act');
        else if (k === 'p') act('pause');
        else if (k === 'enter' && dead) reset();
      },
      destroy() {}
    };
  }
});