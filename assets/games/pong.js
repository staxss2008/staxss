/* 乒乓 */
ARCADE.register({
  id: 'pong',
  name: '乒乓',
  icon: '🏓',
  cat: '动作',
  desc: '和电脑对拉，球越打越快，先得 7 分者胜。',
  tags: ['鼠标', '键盘', '触屏'],
  hint: '移动鼠标或按 ↑ ↓ 控制左侧挡板。',
  mount(root, api) {
    const W = 640, H = 400;
    const { canvas, ctx } = api.canvas(W, H);

    const PH = 76, PW = 12;
    const TARGET = 7;

    let playerY, aiY, ball, pScore, aScore, dead, acc, rally;

    function resetBall(dir) {
      ball = {
        x: W / 2, y: H / 2, r: 8,
        vx: (dir || (Math.random() < 0.5 ? -1 : 1)) * 4.6,
        vy: (Math.random() * 2 - 1) * 2.6
      };
      rally = 0;
    }

    function reset() {
      playerY = H / 2 - PH / 2;
      aiY = H / 2 - PH / 2;
      pScore = 0; aScore = 0; dead = false; acc = 0;
      resetBall();
      api.setScore(0);
      api.setStatus('你 0 : 0 电脑');
    }

    function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

    function update(dt) {
      if (dead) return;
      const f = dt / 16.67;
      ball.x += ball.vx * f;
      ball.y += ball.vy * f;
      if (ball.y - ball.r < 0) { ball.y = ball.r; ball.vy = Math.abs(ball.vy); }
      if (ball.y + ball.r > H) { ball.y = H - ball.r; ball.vy = -Math.abs(ball.vy); }

      // 挡板碰撞
      if (ball.vx < 0 && ball.x - ball.r < 26 + PW && ball.x > 20 &&
          ball.y > playerY && ball.y < playerY + PH) {
        const hit = (ball.y - (playerY + PH / 2)) / (PH / 2);
        const ang = hit * 0.9;
        const sp = Math.min(11, Math.hypot(ball.vx, ball.vy) * 1.05);
        ball.vx = Math.abs(sp * Math.cos(ang));
        ball.vy = sp * Math.sin(ang);
        ball.x = 26 + PW + ball.r;
        rally++;
        api.sfx('hit');
      }
      if (ball.vx > 0 && ball.x + ball.r > W - 26 - PW && ball.x < W - 20 &&
          ball.y > aiY && ball.y < aiY + PH) {
        const hit = (ball.y - (aiY + PH / 2)) / (PH / 2);
        const ang = hit * 0.9;
        const sp = Math.min(11, Math.hypot(ball.vx, ball.vy) * 1.05);
        ball.vx = -Math.abs(sp * Math.cos(ang));
        ball.vy = sp * Math.sin(ang);
        ball.x = W - 26 - PW - ball.r;
        api.sfx('click');
      }

      // AI：跟随球，速度有限，带一点误差
      const target = ball.y - PH / 2 + Math.sin(performance.now() / 900) * 22;
      const diff = target - aiY;
      aiY = clamp(aiY + clamp(diff, -4.2 * f, 4.2 * f), 0, H - PH);

      // 得分
      if (ball.x < -20 || ball.x > W + 20) {
        if (ball.x < 0) {
          aScore++;
          api.sfx('lose');
        } else {
          pScore++;
          api.sfx('eat');
        }
        api.setStatus('你 ' + pScore + ' : ' + aScore + ' 电脑');
        api.setScore(pScore);
        api.commit(pScore);
        if (pScore >= TARGET || aScore >= TARGET) {
          dead = true;
          api.setStatus((pScore > aScore ? '你赢了' : '电脑赢了') + ' · ' + pScore + ' : ' + aScore);
          api.sfx(pScore > aScore ? 'win' : 'lose');
        } else {
          resetBall(ball.x < 0 ? 1 : -1);
        }
      }
    }

    function draw() {
      ctx.fillStyle = '#070b14';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(120,160,255,.18)';
      ctx.setLineDash([8, 12]);
      ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = 'rgba(34,211,238,.9)';
      ctx.fillRect(26, playerY, PW, PH);
      ctx.fillStyle = 'rgba(244,114,182,.9)';
      ctx.fillRect(W - 26 - PW, aiY, PW, PH);

      ctx.beginPath();
      ctx.fillStyle = '#f8fafc';
      ctx.shadowColor = '#e2e8f0'; ctx.shadowBlur = 16;
      ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.font = 'bold 40px ui-monospace, monospace';
      ctx.fillStyle = 'rgba(226,232,240,.16)';
      ctx.textAlign = 'center';
      ctx.fillText(String(pScore), W / 2 - 70, 70);
      ctx.fillText(String(aScore), W / 2 + 70, 70);

      if (dead) {
        ctx.fillStyle = 'rgba(4,8,16,.75)'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 26px system-ui';
        ctx.fillText(pScore > aScore ? '你赢了' : '电脑赢了', W / 2, H / 2 - 8);
        ctx.fillStyle = '#8ea0c4'; ctx.font = '14px system-ui';
        ctx.fillText('点画面或按回车重开', W / 2, H / 2 + 24);
      }
    }

    canvas.addEventListener('pointermove', e => {
      const rect = canvas.getBoundingClientRect();
      playerY = clamp((e.clientY - rect.top) / rect.height * H - PH / 2, 0, H - PH);
    });
    canvas.addEventListener('pointerdown', e => {
      if (dead) { reset(); return; }
      const rect = canvas.getBoundingClientRect();
      playerY = clamp((e.clientY - rect.top) / rect.height * H - PH / 2, 0, H - PH);
    });

    reset();

    return {
      tick(dt) { update(dt); draw(); },
      key(e) {
        const k = e.key.toLowerCase();
        if (k === 'arrowup' || k === 'w') playerY = clamp(playerY - 30, 0, H - PH);
        if (k === 'arrowdown' || k === 's') playerY = clamp(playerY + 30, 0, H - PH);
        if (k === 'enter' && dead) reset();
      },
      destroy() {}
    };
  }
});