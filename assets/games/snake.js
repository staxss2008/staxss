/* 贪吃蛇 */
ARCADE.register({
  id: 'snake',
  name: '贪吃蛇',
  icon: '🐍',
  cat: '动作',
  desc: '吃掉食物不断变长，别撞墙也别咬到自己。',
  tags: ['键盘', '触屏'],
  hint: '方向键 / WASD 转向，空格暂停。手机上可直接在画面里滑动。',
  mount(root, api) {
    const N = 20, CELL = 24, W = N * CELL, H = N * CELL;
    const { canvas, ctx } = api.canvas(W, H);

    let snake, dir, queue, food, acc, stepMs, score, dead, paused, started;

    function reset() {
      snake = [{ x: 9, y: 10 }, { x: 8, y: 10 }, { x: 7, y: 10 }];
      dir = { x: 1, y: 0 };
      queue = [];
      acc = 0; stepMs = 150; score = 0; dead = false; paused = false; started = false;
      placeFood();
      api.setScore(0); api.setStatus('按方向键开始');
      draw();
    }

    function placeFood() {
      const free = [];
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        if (!snake.some(s => s.x === x && s.y === y)) free.push({ x, y });
      }
      food = free[Math.floor(Math.random() * free.length)] || { x: 0, y: 0 };
    }

    function step() {
      if (queue.length) {
        const nd = queue.shift();
        if (nd.x !== -dir.x || nd.y !== -dir.y) dir = nd;
      }
      const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
      if (head.x < 0 || head.y < 0 || head.x >= N || head.y >= N ||
          snake.some(s => s.x === head.x && s.y === head.y)) {
        dead = true;
        api.sfx('lose');
        api.setStatus('撞了 · 得分 ' + score);
        api.commit(score);
        return;
      }
      snake.unshift(head);
      if (head.x === food.x && head.y === food.y) {
        score += 10;
        api.setScore(score);
        api.sfx('eat');
        stepMs = Math.max(65, stepMs - 3);
        placeFood();
      } else {
        snake.pop();
      }
    }

    function rr(x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }

    function draw() {
      ctx.fillStyle = '#070b14';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(120,160,255,.07)';
      ctx.lineWidth = 1;
      for (let i = 1; i < N; i++) {
        ctx.beginPath(); ctx.moveTo(i * CELL, 0); ctx.lineTo(i * CELL, H); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i * CELL); ctx.lineTo(W, i * CELL); ctx.stroke();
      }
      // 食物
      const pulse = 0.75 + Math.sin(performance.now() / 220) * 0.2;
      ctx.fillStyle = 'rgba(244,114,182,' + pulse + ')';
      ctx.shadowColor = '#f472b6'; ctx.shadowBlur = 14;
      rr(food.x * CELL + 5, food.y * CELL + 5, CELL - 10, CELL - 10, 6);
      ctx.fill();
      ctx.shadowBlur = 0;
      // 蛇身
      snake.forEach((s, i) => {
        const t = i / Math.max(snake.length - 1, 1);
        ctx.fillStyle = i === 0 ? '#67e8f9' : 'rgba(34,211,238,' + (0.85 - t * 0.45) + ')';
        rr(s.x * CELL + 2, s.y * CELL + 2, CELL - 4, CELL - 4, i === 0 ? 8 : 5);
        ctx.fill();
      });
      if (dead) {
        ctx.fillStyle = 'rgba(4,8,16,.72)';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 26px system-ui'; ctx.textAlign = 'center';
        ctx.fillText('游戏结束', W / 2, H / 2 - 8);
        ctx.fillStyle = '#8ea0c4'; ctx.font = '15px system-ui';
        ctx.fillText('得分 ' + score + ' · 点画面或按回车重开', W / 2, H / 2 + 24);
      } else if (paused) {
        ctx.fillStyle = 'rgba(4,8,16,.6)'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 22px system-ui'; ctx.textAlign = 'center';
        ctx.fillText('已暂停', W / 2, H / 2);
      }
    }

    function turn(k) {
      if (dead) { reset(); return; }
      started = true;
      const map = {
        up: { x: 0, y: -1 }, down: { x: 0, y: 1 },
        left: { x: -1, y: 0 }, right: { x: 1, y: 0 }
      };
      if (map[k]) {
        queue.push(map[k]);
        if (queue.length > 2) queue.shift();
      }
      if (k === 'act') { paused = !paused; }
    }

    // 滑动手势
    let sx = 0, sy = 0, touching = false;
    canvas.addEventListener('pointerdown', e => { touching = true; sx = e.clientX; sy = e.clientY; });
    canvas.addEventListener('pointerup', e => {
      if (!touching) return;
      touching = false;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) < 18 && Math.abs(dy) < 18) {
        if (dead) reset(); else turn('act');
        return;
      }
      turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
    });

    api.pad(k => turn(k), { up: 1, down: 1, left: 1, right: 1, act: 1 });
    reset();

    return {
      tick(dt) {
        if (dead || paused || !started) { draw(); return; }
        acc += dt;
        while (acc >= stepMs) { acc -= stepMs; step(); if (dead) break; }
        draw();
      },
      key(e) {
        const k = e.key.toLowerCase();
        if (k === 'arrowup' || k === 'w') turn('up');
        else if (k === 'arrowdown' || k === 's') turn('down');
        else if (k === 'arrowleft' || k === 'a') turn('left');
        else if (k === 'arrowright' || k === 'd') turn('right');
        else if (k === ' ') turn('act');
        else if (k === 'enter' && dead) reset();
      },
      destroy() {}
    };
  }
});