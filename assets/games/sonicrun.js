/* 极速冲刺 —— 高速横版跑酷（致敬 16 位机时代的蓝色刺猬，角色与美术均为原创绘制） */
ARCADE.register({
  id: 'sonicrun',
  name: '极速冲刺',
  icon: '💠',
  cat: '动作',
  desc: '自动向前狂奔，跳过断崖与尖刺，踩掉机器人，一路吃金环。',
  tags: ['键盘', '触屏', '跑酷'],
  hint: '空格 / ↑ 起跳，↓ 缩身加速。踩敌人、吃金环，掉坑或撞刺会掉一条命。',
  mount(root, api) {
    const W = 760, H = 380;
    const { canvas, ctx } = api.canvas(W, H);

    const GROUND_Y = 300;
    const GRAV = 1900;
    const JUMP = -640;
    const PLAYER_SCREEN_X = 170;
    const R = 15;

    let worldX, speed, px, py, vy, onGround, segs, rings, spikes, foes, lives, score, ringCount, acc, dead, genX, roll;

    function genUntil(x) {
      while (genX < x) {
        const last = segs[segs.length - 1];
        const gap = Math.random() < 0.55 ? Math.floor(40 + Math.random() * 90) : 0;
        const width = Math.floor(380 + Math.random() * 420);
        const y = Math.max(232, Math.min(318, (last ? last.y : GROUND_Y) + Math.floor((Math.random() - 0.5) * 110)));
        const seg = { x0: genX + gap, x1: genX + gap + width, y: y };
        segs.push(seg);

        // 金环：贴着地面一段弧线
        const n = 3 + Math.floor(Math.random() * 4);
        for (let i = 0; i < n; i++) {
          rings.push({ x: seg.x0 + 90 + i * 46, y: seg.y - 62 - Math.sin(i / n * Math.PI) * 46, got: false });
        }
        // 尖刺
        if (Math.random() < 0.5 && width > 460) {
          spikes.push({ x: seg.x0 + width * 0.55, y: seg.y, w: 42 });
        }
        // 敌人
        if (Math.random() < 0.62 && width > 420) {
          foes.push({ x: seg.x0 + width * 0.72, y: seg.y, alive: true, dir: -1 });
        }
        genX = seg.x1;
      }
    }

    function respawn() {
      // 找当前位置之后最近的落脚点
      const wx = worldX + PLAYER_SCREEN_X;
      const seg = segs.find(s => s.x1 > wx + 30) || segs[segs.length - 1];
      worldX = Math.max(0, seg.x0 + 60 - PLAYER_SCREEN_X);
      py = seg.y - R;
      vy = 0;
      onGround = true;
      speed = 300;
    }

    function reset() {
      worldX = 0; speed = 300; px = PLAYER_SCREEN_X; py = GROUND_Y - R; vy = 0; onGround = true;
      segs = [{ x0: -200, x1: 1100, y: GROUND_Y }];
      genX = 1100;
      rings = []; spikes = []; foes = [];
      lives = 3; score = 0; ringCount = 0; acc = 0; dead = false; roll = false;
      genUntil(3200);
      api.setScore(0);
      api.setStatus('金环 0 · 命 3');
    }

    function loseLife() {
      lives--;
      api.sfx('hit');
      ringCount = 0;
      if (lives <= 0) {
        dead = true;
        api.setStatus('游戏结束 · 得分 ' + score);
        api.sfx('lose');
      } else {
        respawn();
        api.setStatus('金环 0 · 命 ' + lives + '（掉环了）');
      }
    }

    function update(dt) {
      if (dead) return;
      const f = dt / 1000;
      speed = Math.min(620, speed + 26 * f);
      worldX += speed * f;
      if (roll) worldX += 130 * f;

      vy += GRAV * f;
      py += vy * f;

      const wx = worldX + PLAYER_SCREEN_X;

      // 落地判定
      let landed = false;
      for (const s of segs) {
        if (wx + R * 0.5 > s.x0 && wx - R * 0.5 < s.x1) {
          if (py + R >= s.y && py + R <= s.y + 26 && vy >= 0) {
            py = s.y - R;
            vy = 0;
            if (!onGround) api.sfx('click');
            onGround = true;
            landed = true;
          }
        }
      }
      if (!landed) onGround = false;

      if (py - R > H + 40) { loseLife(); return; }

      genUntil(worldX + 2600);
      segs = segs.filter(s => s.x1 > worldX - 300);
      rings = rings.filter(r => r.x > worldX - 200);
      spikes = spikes.filter(s => s.x > worldX - 200);
      foes = foes.filter(o => o.x > worldX - 200);

      // 金环
      for (const r of rings) {
        if (r.got) continue;
        if (Math.hypot(r.x - wx, r.y - py) < R + 13) {
          r.got = true;
          ringCount++;
          score += 10;
          api.setScore(score);
          api.commit(score);
          api.sfx('eat');
        }
      }

      // 尖刺
      for (const s of spikes) {
        if (Math.abs(s.x - wx) < 22 + R * 0.4 && py + R > s.y - 16 && py + R < s.y + 18) {
          loseLife();
          return;
        }
      }

      // 敌人
      for (const o of foes) {
        if (!o.alive) continue;
        o.x += o.dir * 40 * f;
        const dx = Math.abs(o.x - wx), dy = o.y - (py + R);
        if (dx < 26 && dy > -6 && dy < 26 && vy > 60) {
          o.alive = false;
          score += 50;
          api.setScore(score);
          api.commit(score);
          api.sfx('eat');
          vy = JUMP * 0.62;
        } else if (dx < 24 && Math.abs(dy) < 22) {
          loseLife();
          return;
        }
      }

      acc += dt;
      if (acc > 200) {
        acc = 0;
        api.setStatus('金环 ' + ringCount + ' · 命 ' + lives + ' · ' + Math.floor(worldX / 10) + ' m');
      }
    }

    function draw() {
      // 天空
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#0b1a33');
      sky.addColorStop(0.55, '#123a63');
      sky.addColorStop(1, '#1b5c7a');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // 远景山脉（视差）
      ctx.fillStyle = 'rgba(60,120,170,.35)';
      for (let i = -1; i < 8; i++) {
        const bx = i * 260 - (worldX * 0.18) % 260;
        ctx.beginPath();
        ctx.moveTo(bx, 250);
        ctx.lineTo(bx + 120, 120);
        ctx.lineTo(bx + 250, 250);
        ctx.closePath();
        ctx.fill();
      }

      // 地面块
      for (const s of segs) {
        const x0 = s.x0 - worldX, x1 = s.x1 - worldX;
        if (x1 < -40 || x0 > W + 40) continue;
        const w = x1 - x0;
        ctx.fillStyle = '#2f6b3c';
        ctx.fillRect(x0, s.y, w, H - s.y);
        ctx.fillStyle = '#57c96b';
        ctx.fillRect(x0, s.y, w, 8);
        ctx.fillStyle = 'rgba(0,0,0,.16)';
        for (let gx = Math.ceil(x0 / 40) * 40; gx < x1; gx += 40) {
          ctx.fillRect(gx, s.y + 14, 24, 6);
          ctx.fillRect(gx + 12, s.y + 30, 24, 6);
        }
      }

      // 尖刺
      ctx.fillStyle = '#cfd8e6';
      for (const s of spikes) {
        const sx = s.x - worldX;
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.moveTo(sx + i * 14, s.y);
          ctx.lineTo(sx + i * 14 + 7, s.y - 16);
          ctx.lineTo(sx + i * 14 + 14, s.y);
          ctx.closePath();
          ctx.fill();
        }
      }

      // 金环
      for (const r of rings) {
        if (r.got) continue;
        const x = r.x - worldX;
        if (x < -20 || x > W + 20) continue;
        const sq = Math.abs(Math.cos((performance.now() / 240) + r.x * 0.01));
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(x, r.y, 8 * sq + 1.5, 9, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 敌人
      for (const o of foes) {
        if (!o.alive) continue;
        const x = o.x - worldX;
        if (x < -40 || x > W + 40) continue;
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.arc(x, o.y - 12, 11, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#7f1d1d';
        ctx.fillRect(x - 12, o.y - 4, 24, 4);
        ctx.fillStyle = '#fef2f2';
        ctx.beginPath(); ctx.arc(x - 4, o.y - 15, 3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(x + 4, o.y - 15, 3, 0, Math.PI * 2); ctx.fill();
      }

      // 玩家
      const drawX = PLAYER_SCREEN_X;
      ctx.save();
      ctx.translate(drawX, py);
      if (roll) ctx.rotate(((performance.now() / 90) % (Math.PI * 2)));
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath(); ctx.arc(0, 0, R, Math.PI * 0.15, Math.PI * 0.85); ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath(); ctx.arc(5, -5, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(7, -5, 2.4, 0, Math.PI * 2); ctx.fill();
      // 鞋子
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.ellipse(6, R - 3, 9, 5, 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // HUD
      ctx.fillStyle = 'rgba(6,10,20,.55)';
      ctx.fillRect(12, 12, 168, 30);
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 15px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('◯ ' + ringCount, 24, 33);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText('♥'.repeat(Math.max(lives, 0)), 96, 33);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#93c5fd';
      ctx.fillText(Math.floor(worldX / 10) + ' m', W - 18, 33);

      if (dead) {
        ctx.fillStyle = 'rgba(4,8,16,.78)';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 28px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText('游戏结束', W / 2, H / 2 - 12);
        ctx.fillStyle = '#8ea0c4';
        ctx.font = '14px system-ui';
        ctx.fillText('金环 ' + ringCount + ' · 得分 ' + score + ' · 回车重开', W / 2, H / 2 + 22);
      }
    }

    function jump() {
      if (dead) { reset(); return; }
      if (onGround) {
        vy = JUMP;
        onGround = false;
        api.sfx('click');
      }
    }

    canvas.addEventListener('pointerdown', e => {
      const rect = canvas.getBoundingClientRect();
      const y = (e.clientY - rect.top) / rect.height * H;
      if (y < H * 0.6) jump(); else { roll = true; }
    });
    canvas.addEventListener('pointerup', () => { roll = false; });
    canvas.addEventListener('pointerleave', () => { roll = false; });

    reset();

    return {
      tick(dt) { update(dt); draw(); },
      key(e) {
        const k = e.key.toLowerCase();
        if (k === ' ' || k === 'arrowup' || k === 'w') jump();
        if (k === 'arrowdown' || k === 's') roll = true;
        if (k === 'enter' && dead) reset();
      },
      keyup(e) {
        const k = e.key.toLowerCase();
        if (k === 'arrowdown' || k === 's') roll = false;
      },
      destroy() {}
    };
  }
});