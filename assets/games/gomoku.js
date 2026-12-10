/* 五子棋 */
ARCADE.register({
  id: 'gomoku',
  name: '五子棋',
  icon: '♟️',
  cat: '益智',
  desc: '和电脑对弈，先连成五子者获胜。电脑会堵也会攻。',
  tags: ['鼠标', '触屏', '策略'],
  hint: '你执黑先手，点交叉点落子。点空白处可继续下一局。',
  mount(root, api) {
    const N = 15;
    const CELL = 34;
    const PAD = 34;
    const SIZE = PAD * 2 + CELL * (N - 1);
    const { canvas, ctx } = api.canvas(SIZE, SIZE);

    let grid, turn, over, wins, loses, thinking, lastMove;

    function reset() {
      grid = Array.from({ length: N }, () => new Array(N).fill(0));
      turn = 1; over = false; thinking = false; lastMove = null;
      wins = 0; loses = 0;
      api.setScore(0);
      api.setStatus('你 0 : 0 电脑 · 轮到你');
    }

    function inside(x, y) { return x >= 0 && y >= 0 && x < N && y < N; }

    function checkWin(x, y, who) {
      const dirs = [[1, 0], [0, 1], [1, 1], [1, -1]];
      for (const [dx, dy] of dirs) {
        let cnt = 1;
        for (const s of [1, -1]) {
          let i = 1;
          while (true) {
            const nx = x + dx * i * s, ny = y + dy * i * s;
            if (!inside(nx, ny) || grid[ny][nx] !== who) break;
            cnt++; i++;
          }
        }
        if (cnt >= 5) return true;
      }
      return false;
    }

    function evalPoint(x, y, who) {
      const dirs = [[1, 0], [0, 1], [1, 1], [1, -1]];
      let total = 0;
      for (const [dx, dy] of dirs) {
        let cnt = 1, open = 0;
        for (const s of [1, -1]) {
          let i = 1;
          while (true) {
            const nx = x + dx * i * s, ny = y + dy * i * s;
            if (!inside(nx, ny)) break;
            if (grid[ny][nx] === who) { cnt++; i++; continue; }
            if (grid[ny][nx] === 0) open++;
            break;
          }
        }
        if (cnt >= 5) total += 10000000;
        else if (cnt === 4) total += open === 2 ? 1000000 : open === 1 ? 120000 : 0;
        else if (cnt === 3) total += open === 2 ? 22000 : open === 1 ? 1600 : 0;
        else if (cnt === 2) total += open === 2 ? 900 : open === 1 ? 120 : 0;
        else total += open === 2 ? 50 : open === 1 ? 12 : 0;
      }
      return total;
    }

    function hasNeighbor(x, y, r) {
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        const nx = x + dx, ny = y + dy;
        if (inside(nx, ny) && grid[ny][nx]) return true;
      }
      return false;
    }

    function aiMove() {
      let best = null, bestScore = -1;
      const cand = [];
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        if (grid[y][x]) continue;
        if (!hasNeighbor(x, y, 2)) continue;
        cand.push([x, y]);
      }
      if (!cand.length) cand.push([Math.floor(N / 2), Math.floor(N / 2)]);
      for (const [x, y] of cand) {
        const atk = evalPoint(x, y, 2);
        const def = evalPoint(x, y, 1);
        const jitter = Math.random() * 30;
        const s = atk * 1.18 + def + jitter;
        if (s > bestScore) { bestScore = s; best = [x, y]; }
      }
      return best;
    }

    function place(x, y, who) {
      grid[y][x] = who;
      lastMove = [x, y];
      if (checkWin(x, y, who)) {
        over = true;
        if (who === 1) {
          wins++;
          api.setScore(wins);
          api.commit(wins);
          api.setStatus('你赢了 · ' + wins + ' : ' + loses);
          api.sfx('win');
        } else {
          loses++;
          api.setStatus('电脑赢了 · ' + wins + ' : ' + loses);
          api.sfx('lose');
        }
        return true;
      }
      return false;
    }

    function playerMove(x, y) {
      if (over || thinking || grid[y][x]) return;
      if (place(x, y, 1)) return;
      turn = 2;
      thinking = true;
      api.setStatus('电脑思考中…');
      api.sfx('click');
      setTimeout(() => {
        const mv = aiMove();
        if (mv) {
          if (!place(mv[0], mv[1], 2)) {
            turn = 1;
            api.setStatus('轮到你 · ' + wins + ' : ' + loses);
          }
        }
        thinking = false;
      }, 220);
    }

    function pos(e) {
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width * SIZE;
      const y = (e.clientY - rect.top) / rect.height * SIZE;
      const gx = Math.round((x - PAD) / CELL);
      const gy = Math.round((y - PAD) / CELL);
      if (!inside(gx, gy)) return null;
      if (Math.hypot(x - (PAD + gx * CELL), y - (PAD + gy * CELL)) > CELL * 0.62) return null;
      return [gx, gy];
    }

    canvas.addEventListener('pointerdown', e => {
      const p = pos(e);
      if (!p) return;
      if (over) { reset(); return; }
      playerMove(p[0], p[1]);
    });

    function draw() {
      ctx.fillStyle = '#0a1020';
      ctx.fillRect(0, 0, SIZE, SIZE);

      ctx.strokeStyle = 'rgba(140,170,220,.28)';
      ctx.lineWidth = 1;
      for (let i = 0; i < N; i++) {
        ctx.beginPath();
        ctx.moveTo(PAD, PAD + i * CELL); ctx.lineTo(SIZE - PAD, PAD + i * CELL); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(PAD + i * CELL, PAD); ctx.lineTo(PAD + i * CELL, SIZE - PAD); ctx.stroke();
      }
      // 星位
      [[3, 3], [11, 3], [3, 11], [11, 11], [7, 7]].forEach(([x, y]) => {
        ctx.beginPath();
        ctx.fillStyle = 'rgba(150,180,230,.5)';
        ctx.arc(PAD + x * CELL, PAD + y * CELL, 3, 0, Math.PI * 2);
        ctx.fill();
      });

      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        if (!grid[y][x]) continue;
        const cx = PAD + x * CELL, cy = PAD + y * CELL;
        const g = ctx.createRadialGradient(cx - 4, cy - 5, 2, cx, cy, CELL * 0.42);
        if (grid[y][x] === 1) { g.addColorStop(0, '#4b5563'); g.addColorStop(1, '#0b1220'); }
        else { g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#b9c6da'); }
        ctx.beginPath();
        ctx.fillStyle = g;
        ctx.arc(cx, cy, CELL * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }

      if (lastMove) {
        ctx.beginPath();
        ctx.strokeStyle = grid[lastMove[1]][lastMove[0]] === 1 ? '#67e8f9' : '#f472b6';
        ctx.lineWidth = 2;
        ctx.arc(PAD + lastMove[0] * CELL, PAD + lastMove[1] * CELL, CELL * 0.46, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (over) {
        ctx.fillStyle = 'rgba(4,8,16,.7)';
        ctx.fillRect(0, 0, SIZE, SIZE);
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 24px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText(wins > loses ? '你赢了' : '电脑赢了', SIZE / 2, SIZE / 2 - 6);
        ctx.fillStyle = '#8ea0c4';
        ctx.font = '14px system-ui';
        ctx.fillText('点画面再来一局', SIZE / 2, SIZE / 2 + 26);
      }
    }

    reset();

    return {
      tick() { draw(); },
      destroy() {}
    };
  }
});