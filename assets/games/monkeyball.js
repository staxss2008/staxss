/* 滚球吃香蕉 —— 倾斜滚球（致敬 16 位机时代的滚球游戏，关卡与美术为原创） */
ARCADE.register({
  id: 'monkeyball',
  name: '滚球吃香蕉',
  icon: '🍌',
  cat: '休闲',
  desc: '60 秒内把小球滚到香蕉上，别掉进洞里。鼠标、键盘、触屏都能控制。',
  tags: ['鼠标', '键盘', '触屏'],
  hint: '朝想去的方向按住鼠标（或按方向键 / WASD），小球会朝那边加速滚。',
  mount(root, api) {
    const W = 560, H = 560;
    const { canvas, ctx } = api.canvas(W, H);
    const PAD = 34;
    const L = PAD, R = W - PAD, T = PAD, B = H - PAD;
    const BR = 15;

    let ball, vx, vy, holes, bananas, lives, score, left, acc, over, invuln, target, keys;

    function freeSpot(minDist) {
      for (let tries = 0; tries < 200; tries++) {
        const x = L + 30 + Math.random() * (R - L - 60);
        const y = T + 30 + Math.random() * (B - T - 60);
        let ok = Math.hypot(x - ball.x, y - ball.y) > minDist;
        if (ok) for (const h of holes) if (Math.hypot(x - h.x, y - h.y) < h.r + 26) { ok = false; break; }
        if (ok) for (const b of bananas) if (Math.hypot(x - b.x, y - b.y) < 34) { ok = false; break; }
        if (ok) return { x, y };
      }
      return { x: W / 2, y: T + 40 };
    }

    function buildBoard() {
      holes = [];
      const n = 5;
      for (let i = 0; i < n; i++) {
        holes.push({
          x: L + 60 + Math.random() * (R - L - 120),
          y: T + 60 + Math.random() * (B - T - 120),
          r: 22 + Math.random() * 14
        });
      }
      bananas = [];
      for (let i = 0; i < 7; i++) {
        const p = freeSpot(90);
        bananas.push({ x: p.x, y: p.y, got: false, ph: Math.random() * 6.28 });
      }
    }

    function resetBall() {
      ball = { x: (L + R) / 2, y: B - 70 };
      // 避免出生点压洞
      for (const h of holes) {
        while (Math.hypot(ball.x - h.x, ball.y - h.y) < h.r + 40) {
          ball.x += 40;
          if (ball.x > R - 30) { ball.x = L + 40; ball.y -= 40; }
        }
      }
      vx = 0; vy = 0;
      invuln = 700;
    }

    function reset() {
      ball = { x: W / 2, y: B - 70 };
      vx = 0; vy = 0;
      lives = 3; score = 0; left = 60000; acc = 0; over = false; invuln = 700;
      target = null; keys = {};
      buildBoard();
      resetBall();
      api.setScore(0);
      api.setStatus('香蕉 0 · 命 3 · 60 秒');
    }

    function fall() {
      lives--;
      api.sfx('lose');
      if (lives <= 0) {
        over = true;
        api.setStatus('球全掉光了 · 香蕉 ' + score / 10 + ' 根');
      } else {
        resetBall();
        api.setStatus('香蕉 ' + score / 10 + ' 根 · 命 ' + lives);
      }
    }

    function update(dt) {
      if (over) return;
      const f = dt / 1000;
      left -= dt;
      invuln = Math.max(0, invuln - dt);
      if (left <= 0) {
        over = true;
        api.setStatus('时间到 · 香蕉 ' + score / 10 + ' 根 · 得分 ' + score);
        api.sfx('win');
        api.commit(score);
        return;
      }

      // 加速度来源：键盘 / 触屏方向键 / 鼠标
      let ax = 0, ay = 0;
      if (keys.left) ax -= 1;
      if (keys.right) ax += 1;
      if (keys.up) ay -= 1;
      if (keys.down) ay += 1;
      if (!ax && !ay && target) {
        const dx = target.x - ball.x, dy = target.y - ball.y;
        const d = Math.hypot(dx, dy);
        if (d > 6) { ax = dx / d; ay = dy / d; }
      }
      const ACC = 560;
      vx += ax * ACC * f;
      vy += ay * ACC * f;

      // 阻尼
      const damp = 1 - 2.6 * f;
      vx *= Math.max(0, damp);
      vy *= Math.max(0, damp);

      const sp = Math.hypot(vx, vy);
      const MAX = 340;
      if (sp > MAX) { vx = vx / sp * MAX; vy = vy / sp * MAX; }

      ball.x += vx * f;
      ball.y += vy * f;

      // 撞墙
      if (ball.x - BR < L) { ball.x = L + BR; vx = Math.abs(vx) * 0.45; }
      if (ball.x + BR > R) { ball.x = R - BR; vx = -Math.abs(vx) * 0.45; }
      if (ball.y - BR < T) { ball.y = T + BR; vy = Math.abs(vy) * 0.45; }
      if (ball.y + BR > B) { ball.y = B - BR; vy = -Math.abs(vy) * 0.45; }

      // 掉洞
      if (invuln <= 0) {
        for (const h of holes) {
          if (Math.hypot(ball.x - h.x, ball.y - h.y) < h.r - 2) { fall(); return; }
        }
      }

      // 吃香蕉
      for (const b of bananas) {
        if (b.got) continue;
        if (Math.hypot(ball.x - b.x, ball.y - b.y) < BR + 16) {
          b.got = true;
          score += 10;
          api.setScore(score);
          api.commit(score);
          api.sfx('eat');
          // 原位补一根新的
          const p = freeSpot(80);
          bananas.push({ x: p.x, y: p.y, got: false, ph: Math.random() * 6.28 });
        }
      }
      bananas = bananas.filter(b => !b.got);

      acc += dt;
      if (acc > 240) {
        acc = 0;
        api.setStatus('香蕉 ' + score / 10 + ' 根 · 命 ' + Math.max(lives, 0) + ' · ' + Math.ceil(left / 1000) + ' 秒');
      }
    }

    function draw() {
      ctx.fillStyle = '#070b14';
      ctx.fillRect(0, 0, W, H);

      // 台面
      const g = ctx.createLinearGradient(L, T, R, B);
      g.addColorStop(0, '#16324a');
      g.addColorStop(0.5, '#1b4155');
      g.addColorStop(1, '#123243');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(L, T, R - L, B - T, 22);
      ctx.fill();

      // 网格纹理
      ctx.strokeStyle = 'rgba(103,232,249,.08)';
      ctx.lineWidth = 1;
      for (let x = L + 28; x < R; x += 28) {
        ctx.beginPath(); ctx.moveTo(x, T); ctx.lineTo(x, B); ctx.stroke();
      }
      for (let y = T + 28; y < B; y += 28) {
        ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(R, y); ctx.stroke();
      }

      // 边框
      ctx.strokeStyle = 'rgba(103,232,249,.35)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(L + 2, T + 2, R - L - 4, B - T - 4, 20);
      ctx.stroke();

      // 洞
      for (const h of holes) {
        const hg = ctx.createRadialGradient(h.x, h.y, 2, h.x, h.y, h.r + 6);
        hg.addColorStop(0, '#000');
        hg.addColorStop(0.72, '#04070d');
        hg.addColorStop(1, 'rgba(4,7,13,0)');
        ctx.fillStyle = hg;
        ctx.beginPath(); ctx.arc(h.x, h.y, h.r + 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#000';
        ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(148,163,184,.18)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2); ctx.stroke();
      }

      // 香蕉
      const t = performance.now() / 500;
      for (const b of bananas) {
        const bob = Math.sin(t + b.ph) * 3;
        ctx.save();
        ctx.translate(b.x, b.y + bob);
        ctx.fillStyle = 'rgba(0,0,0,.35)';
        ctx.beginPath(); ctx.ellipse(0, 14, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, -6, 13, Math.PI * 0.18, Math.PI * 0.85);
        ctx.stroke();
        ctx.restore();
      }

      // 小球（带影子与高光）
      ctx.fillStyle = 'rgba(0,0,0,.4)';
      ctx.beginPath(); ctx.ellipse(ball.x + 3, ball.y + 6, BR * 1.05, BR * 0.85, 0, 0, Math.PI * 2); ctx.fill();
      const bg = ctx.createRadialGradient(ball.x - 5, ball.y - 6, 2, ball.x, ball.y, BR);
      bg.addColorStop(0, '#a5f3fc');
      bg.addColorStop(0.6, '#22d3ee');
      bg.addColorStop(1, '#0e7490');
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.arc(ball.x, ball.y, BR, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.75)';
      ctx.beginPath(); ctx.arc(ball.x - 4.5, ball.y - 5.5, 4, 0, Math.PI * 2); ctx.fill();

      // HUD
      ctx.fillStyle = 'rgba(6,10,20,.6)';
      ctx.fillRect(12, 8, 250, 22);
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 13px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('🍌 ' + score / 10, 22, 24);
      ctx.fillStyle = '#f472b6';
      ctx.fillText('♥'.repeat(Math.max(lives, 0)) || '—', 92, 24);
      ctx.fillStyle = '#67e8f9';
      ctx.textAlign = 'right';
      ctx.fillText(Math.ceil(left / 1000) + 's', 250, 24);

      if (over) {
        ctx.fillStyle = 'rgba(4,8,16,.74)';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 26px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText(left <= 0 ? '时间到' : '球掉光了', W / 2, H / 2 - 12);
        ctx.fillStyle = '#8ea0c4';
        ctx.font = '14px system-ui';
        ctx.fillText('香蕉 ' + score / 10 + ' 根 · 得分 ' + score + ' · 回车重开', W / 2, H / 2 + 22);
      }
    }

    canvas.addEventListener('pointermove', e => {
      const rect = canvas.getBoundingClientRect();
      target = {
        x: (e.clientX - rect.left) / rect.width * W,
        y: (e.clientY - rect.top) / rect.height * H
      };
    });
    canvas.addEventListener('pointerdown', e => {
      if (over) { reset(); return; }
      const rect = canvas.getBoundingClientRect();
      target = {
        x: (e.clientX - rect.left) / rect.width * W,
        y: (e.clientY - rect.top) / rect.height * H
      };
    });
    canvas.addEventListener('pointerleave', () => { target = null; });

    reset();

    return {
      tick(dt) { update(dt); draw(); },
      key(e) {
        const k = e.key.toLowerCase();
        if (k === 'arrowleft' || k === 'a') keys.left = true;
        if (k === 'arrowright' || k === 'd') keys.right = true;
        if (k === 'arrowup' || k === 'w') keys.up = true;
        if (k === 'arrowdown' || k === 's') keys.down = true;
        if (k === 'enter' && over) reset();
      },
      keyup(e) {
        const k = e.key.toLowerCase();
        if (k === 'arrowleft' || k === 'a') keys.left = false;
        if (k === 'arrowright' || k === 'd') keys.right = false;
        if (k === 'arrowup' || k === 'w') keys.up = false;
        if (k === 'arrowdown' || k === 's') keys.down = false;
      },
      destroy() {}
    };
  }
});