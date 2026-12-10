/* 打砖块 */
ARCADE.register({
  id: 'breakout',
  name: '打砖块',
  icon: '🧨',
  cat: '动作',
  desc: '控制挡板接住小球，把上方的砖块一块块敲碎。',
  tags: ['鼠标', '键盘', '触屏'],
  hint: '移动鼠标或按 ← → 控制挡板，空格发射小球。',
  mount(root, api) {
    const W = 480, H = 560;
    const { canvas, ctx } = api.canvas(W, H);

    const COLS = 8, ROWS = 5, BW = 54, BH = 20, GAP = 6, TOP = 60, LEFT = (W - COLS * BW - (COLS - 1) * GAP) / 2;
    const PADDLE = { w: 96, h: 12, y: H - 34 };
    const COLORS = ['#f472b6', '#fb923c', '#fbbf24', '#a3e635', '#22d3ee'];

    let paddleX, ball, bricks, lives, score, level, launched, dead, won, acc, pointerX;

    function resetBall() {
      paddleX = (W - PADDLE.w) / 2;
      ball = { x: W / 2, y: PADDLE.y - 12, r: 7, vx: 0, vy: 0, speed: 5.2 };
      launched = false;
    }

    function buildBricks() {
      bricks = [];
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        bricks.push({
          x: LEFT + c * (BW + GAP),
          y: TOP + r * (BH + GAP),
          w: BW, h: BH, alive: true, color: COLORS[r % COLORS.length]
        });
      }
    }

    function reset() {
      paddleX = (W - PADDLE.w) / 2;
      ball = { x: W / 2, y: PADDLE.y - 12, r: 7, vx: 0, vy: 0, speed: 5.2 };
      launched = false; dead = false; won = false;
      lives = 3; score = 0; level = 1; acc = 0;
      buildBricks();
      api.setScore(0);
      api.setStatus('球 ' + lives + ' · 第 1 关');
    }

    function launch() {
      if (dead || won) { reset(); return; }
      if (launched) return;
      launched = true;
      const ang = (-60 - Math.random() * 60) * Math.PI / 180;
      ball.vx = Math.cos(ang) * ball.speed;
      ball.vy = Math.sin(ang) * ball.speed;
      api.sfx('click');
    }

    function update(dt) {
      if (!launched) {
        ball.x = paddleX + PADDLE.w / 2;
        ball.y = PADDLE.y - ball.r - 2;
        return;
      }
      const steps = Math.min(3, Math.ceil(ball.speed / 4));
      for (let s = 0; s < steps; s++) {
        ball.x += ball.vx / steps;
        ball.y += ball.vy / steps;
        if (ball.x - ball.r < 0) { ball.x = ball.r; ball.vx = Math.abs(ball.vx); }
        if (ball.x + ball.r > W) { ball.x = W - ball.r; ball.vx = -Math.abs(ball.vx); }
        if (ball.y - ball.r < 0) { ball.y = ball.r; ball.vy = Math.abs(ball.vy); }

        // 挡板
        if (ball.vy > 0 && ball.y + ball.r >= PADDLE.y && ball.y + ball.r <= PADDLE.y + PADDLE.h + 8 &&
            ball.x >= paddleX - 6 && ball.x <= paddleX + PADDLE.w + 6) {
          const hit = (ball.x - (paddleX + PADDLE.w / 2)) / (PADDLE.w / 2);
          const ang = (-90 + hit * 55) * Math.PI / 180;
          const sp = Math.min(9, ball.speed + 0.06);
          ball.speed = sp;
          ball.vx = Math.cos(ang) * sp;
          ball.vy = Math.sin(ang) * sp;
          ball.y = PADDLE.y - ball.r - 1;
          api.sfx('hit');
        }

        // 砖块
        for (const b of bricks) {
          if (!b.alive) continue;
          if (ball.x + ball.r > b.x && ball.x - ball.r < b.x + b.w &&
              ball.y + ball.r > b.y && ball.y - ball.r < b.y + b.h) {
            b.alive = false;
            score += 10;
            api.setScore(score);
            api.commit(score);
            api.sfx('eat');
            const overlapX = Math.min(ball.x + ball.r - b.x, b.x + b.w - (ball.x - ball.r));
            const overlapY = Math.min(ball.y + ball.r - b.y, b.y + b.h - (ball.y - ball.r));
            if (overlapX < overlapY) ball.vx = -ball.vx; else ball.vy = -ball.vy;
            break;
          }
        }

        if (ball.y - ball.r > H) {
          lives--;
          api.sfx('lose');
          if (lives <= 0) {
            dead = true;
            api.setStatus('球用完了 · 得分 ' + score);
          } else {
            resetBall();
            api.setStatus('球 ' + lives + ' · 第 ' + level + ' 关');
          }
          return;
        }
      }

      if (bricks.every(b => !b.alive)) {
        level++;
        score += 50;
        api.setScore(score);
        api.commit(score);
        api.sfx('win');
        ball.speed += 0.5;
        buildBricks();
        resetBall();
        api.setStatus('球 ' + lives + ' · 第 ' + level + ' 关（加速）');
      }
    }

    function draw() {
      ctx.fillStyle = '#070b14';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(120,160,255,.08)';
      ctx.strokeRect(0.5, 0.5, W - 1, H - 1);

      bricks.forEach(b => {
        if (!b.alive) return;
        ctx.fillStyle = b.color;
        ctx.globalAlpha = 0.9;
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.globalAlpha = 1;
        ctx.fillStyle = 'rgba(255,255,255,.22)';
        ctx.fillRect(b.x, b.y, b.w, 4);
      });

      // 挡板
      const g = ctx.createLinearGradient(paddleX, 0, paddleX + PADDLE.w, 0);
      g.addColorStop(0, '#22d3ee');
      g.addColorStop(1, '#60a5fa');
      ctx.fillStyle = g;
      ctx.fillRect(paddleX, PADDLE.y, PADDLE.w, PADDLE.h);
      ctx.shadowColor = '#22d3ee'; ctx.shadowBlur = 16;
      ctx.fillRect(paddleX, PADDLE.y, PADDLE.w, PADDLE.h);
      ctx.shadowBlur = 0;

      // 球
      ctx.beginPath();
      ctx.fillStyle = '#f8fafc';
      ctx.shadowColor = '#e2e8f0'; ctx.shadowBlur = 14;
      ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // 状态文字
      ctx.fillStyle = '#8ea0c4';
      ctx.font = '13px system-ui';
      ctx.textAlign = 'left';
      ctx.fillText('球 ' + lives, 14, 26);
      ctx.textAlign = 'right';
      ctx.fillText('第 ' + level + ' 关', W - 14, 26);

      if (!launched && !dead) {
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(226,232,240,.85)';
        ctx.font = '14px system-ui';
        ctx.fillText('按空格或点画面发射', W / 2, PADDLE.y - 40);
      }
      if (dead || won) {
        ctx.fillStyle = 'rgba(4,8,16,.75)'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 26px system-ui'; ctx.textAlign = 'center';
        ctx.fillText('游戏结束', W / 2, H / 2 - 10);
        ctx.fillStyle = '#8ea0c4'; ctx.font = '14px system-ui';
        ctx.fillText('得分 ' + score + ' · 点画面重开', W / 2, H / 2 + 22);
      }
    }

    canvas.addEventListener('pointermove', e => {
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width * W;
      paddleX = Math.max(0, Math.min(W - PADDLE.w, x - PADDLE.w / 2));
    });
    canvas.addEventListener('pointerdown', e => {
      const rect = canvas.getBoundingClientRect();
      paddleX = Math.max(0, Math.min(W - PADDLE.w, (e.clientX - rect.left) / rect.width * W - PADDLE.w / 2));
      launch();
    });

    reset();

    return {
      tick(dt) {
        update(dt);
        draw();
      },
      key(e) {
        const k = e.key.toLowerCase();
        if (k === ' ') { launch(); return; }
        if (k === 'arrowleft' || k === 'a') paddleX = Math.max(0, paddleX - 26);
        if (k === 'arrowright' || k === 'd') paddleX = Math.min(W - PADDLE.w, paddleX + 26);
      },
      destroy() {}
    };
  }
});