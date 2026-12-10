/* 太空射击 */
ARCADE.register({
  id: 'shooter',
  name: '太空射击',
  icon: '🚀',
  cat: '动作',
  desc: '操控战机扫清一波波下压的敌机，别让它们冲到底线。',
  tags: ['键盘', '触屏'],
  hint: '← → 或 A / D 移动，自动开火。',
  mount(root, api) {
    const W = 480, H = 600;
    const { canvas, ctx } = api.canvas(W, H);

    const PW = 36, PH = 20;
    let player, bullets, enemies, eDir, eSpeed, eStep, lives, score, wave, dead, cool, stars, acc;

    function initStars() {
      stars = Array.from({ length: 70 }, () => ({
        x: Math.random() * W, y: Math.random() * H,
        s: 0.4 + Math.random() * 1.4
      }));
    }

    function spawnWave() {
      enemies = [];
      const cols = 6, rows = 3 + Math.min(2, wave - 1);
      const gapX = 62, gapY = 46, startX = (W - (cols - 1) * gapX) / 2;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        enemies.push({
          x: startX + c * gapX, y: 60 + r * gapY,
          w: 30, h: 22, alive: true,
          color: ['#f472b6', '#a78bfa', '#22d3ee', '#a3e635', '#fbbf24'][r % 5]
        });
      }
      eDir = 1;
      eSpeed = 0.55 + wave * 0.18;
      eStep = 0;
    }

    function reset() {
      player = { x: W / 2 - PW / 2, y: H - 46 };
      bullets = [];
      lives = 3; score = 0; wave = 1; dead = false; cool = 0; acc = 0;
      initStars();
      spawnWave();
      api.setScore(0);
      api.setStatus('生命 3 · 第 1 波');
    }

    function fire() {
      bullets.push({ x: player.x + PW / 2 - 2, y: player.y - 6, w: 4, h: 12, vy: -9 });
      api.beep(880, 0.04, 'square', 0.03);
    }

    function update(dt) {
      const f = dt / 16.67;
      stars.forEach(s => { s.y += s.s * f * 1.6; if (s.y > H) { s.y = 0; s.x = Math.random() * W; } });
      if (dead) return;

      cool -= dt;
      if (cool <= 0) { fire(); cool = 260; }

      bullets.forEach(b => { b.y += b.vy * f; });
      bullets = bullets.filter(b => b.y > -20);

      // 敌群整体移动
      const alive = enemies.filter(e => e.alive);
      if (!alive.length) {
        wave++;
        score += 100;
        api.setScore(score);
        api.commit(score);
        api.sfx('win');
        spawnWave();
        api.setStatus('生命 ' + lives + ' · 第 ' + wave + ' 波');
        return;
      }
      eStep += eSpeed * f;
      if (eStep > 1) {
        const step = Math.floor(eStep);
        eStep -= step;
        for (let s = 0; s < step; s++) {
          const minX = Math.min(...alive.map(e => e.x));
          const maxX = Math.max(...alive.map(e => e.x + e.w));
          if ((eDir > 0 && maxX + 8 > W - 10) || (eDir < 0 && minX - 8 < 10)) {
            eDir *= -1;
            alive.forEach(e => { e.y += 16; });
            break;
          }
          alive.forEach(e => { e.x += eDir * 8; });
        }
      }

      // 子弹命中
      bullets.forEach(b => {
        enemies.forEach(e => {
          if (!e.alive) return;
          if (b.x < e.x + e.w && b.x + b.w > e.x && b.y < e.y + e.h && b.y + b.h > e.y) {
            e.alive = false;
            b.dead = true;
            score += 20;
            api.setScore(score);
            api.commit(score);
            api.sfx('eat');
          }
        });
      });
      bullets = bullets.filter(b => !b.dead);

      // 敌机到底线
      if (alive.some(e => e.y + e.h > player.y)) {
        lives = 0;
      }
      if (lives <= 0) {
        dead = true;
        api.sfx('lose');
        api.setStatus('阵地失守 · 得分 ' + score);
        return;
      }
    }

    function draw() {
      ctx.fillStyle = '#050912';
      ctx.fillRect(0, 0, W, H);
      stars.forEach(s => {
        ctx.fillStyle = 'rgba(200,220,255,' + (0.25 + s.s * 0.3) + ')';
        ctx.fillRect(s.x, s.y, 1.6, 1.6);
      });

      // 玩家
      ctx.fillStyle = '#67e8f9';
      ctx.beginPath();
      ctx.moveTo(player.x + PW / 2, player.y);
      ctx.lineTo(player.x + PW, player.y + PH);
      ctx.lineTo(player.x + PW * 0.62, player.y + PH);
      ctx.lineTo(player.x + PW * 0.62, player.y + PH - 6);
      ctx.lineTo(player.x + PW * 0.38, player.y + PH - 6);
      ctx.lineTo(player.x + PW * 0.38, player.y + PH);
      ctx.lineTo(player.x, player.y + PH);
      ctx.closePath();
      ctx.fill();

      bullets.forEach(b => {
        ctx.fillStyle = '#fde68a';
        ctx.fillRect(b.x, b.y, b.w, b.h);
      });

      enemies.forEach(e => {
        if (!e.alive) return;
        ctx.fillStyle = e.color;
        ctx.globalAlpha = 0.92;
        ctx.fillRect(e.x, e.y + 4, e.w, e.h - 8);
        ctx.fillRect(e.x + 6, e.y, e.w - 12, e.h);
        ctx.globalAlpha = 1;
      });

      // 底线
      ctx.strokeStyle = 'rgba(244,114,182,.35)';
      ctx.setLineDash([6, 8]);
      ctx.beginPath(); ctx.moveTo(0, player.y + PH + 4); ctx.lineTo(W, player.y + PH + 4); ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#8ea0c4';
      ctx.font = '13px system-ui';
      ctx.textAlign = 'left';
      ctx.fillText('生命 ' + Math.max(lives, 0), 14, 24);
      ctx.textAlign = 'right';
      ctx.fillText('第 ' + wave + ' 波', W - 14, 24);

      if (dead) {
        ctx.fillStyle = 'rgba(4,8,16,.78)'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 26px system-ui'; ctx.textAlign = 'center';
        ctx.fillText('游戏结束', W / 2, H / 2 - 10);
        ctx.fillStyle = '#8ea0c4'; ctx.font = '14px system-ui';
        ctx.fillText('得分 ' + score + ' · 回车重开', W / 2, H / 2 + 22);
      }
    }

    function move(dir) {
      player.x = Math.max(10, Math.min(W - PW - 10, player.x + dir * 22));
    }

    canvas.addEventListener('pointermove', e => {
      const rect = canvas.getBoundingClientRect();
      player.x = Math.max(10, Math.min(W - PW - 10, (e.clientX - rect.left) / rect.width * W - PW / 2));
    });
    canvas.addEventListener('pointerdown', e => {
      if (dead) { reset(); return; }
      const rect = canvas.getBoundingClientRect();
      player.x = Math.max(10, Math.min(W - PW - 10, (e.clientX - rect.left) / rect.width * W - PW / 2));
    });

    api.pad(k => move(k === 'left' ? -1 : 1), { left: 1, right: 1 });
    reset();

    return {
      tick(dt) { update(dt); draw(); },
      key(e) {
        const k = e.key.toLowerCase();
        if (k === 'arrowleft' || k === 'a') move(-1);
        if (k === 'arrowright' || k === 'd') move(1);
        if (k === 'enter' && dead) reset();
      },
      destroy() {}
    };
  }
});