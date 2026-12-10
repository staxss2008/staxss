/* 极速冲刺 —— 高速横版跑酷（连续斜面版；角色与美术为原创绘制） */
ARCADE.register({
  id: 'sonicrun',
  name: '极速冲刺',
  icon: '💠',
  cat: '动作',
  desc: '自动向前狂奔，冲上陡坡、越过断崖、踩掉机器人，一路吃金环。',
  tags: ['键盘', '触屏', '跑酷'],
  hint: '空格 / ↑ 起跳，↓ 缩身加速。坡道又陡又滑，提前起跳。',
  mount(root, api) {
    const W = 760, H = 380;
    const { canvas, ctx } = api.canvas(W, H);

    const GROUND_Y = 300;
    const GRAV = 2100;
    const JUMP = -700;
    const PLAYER_SCREEN_X = 170;
    const R = 15;
    const TOP_LIMIT = 150;
    const BOT_LIMIT = 336;

    let worldX, speed, py, vy, onGround, slopeAngle, segs, rings, spikes, foes,
        lives, score, ringCount, acc, dead, genX, roll, lastGroundY, invuln;

    function surfY(seg, x) {
      const t = (x - seg.x0) / (seg.x1 - seg.x0);
      return seg.y0 + (seg.y1 - seg.y0) * Math.max(0, Math.min(1, t));
    }

    function genUntil(x) {
      while (genX < x) {
        const last = segs[segs.length - 1];
        const gap = Math.random() < 0.42 ? 34 + Math.random() * 86 : 0;
        const width = 340 + Math.random() * 400;
        const startY = last ? last.y1 : GROUND_Y;

        // 更陡：常规坡度 ±170，25% 概率出现 ±260 的陡坡
        let delta = (Math.random() * 2 - 1) * 170;
        if (Math.random() < 0.25) delta *= 1.55;
        let endY = Math.max(TOP_LIMIT, Math.min(BOT_LIMIT, startY + delta));
        // 落差不足时给个小起伏，避免全程平坦
        if (Math.abs(endY - startY) < 40) endY = Math.max(TOP_LIMIT, Math.min(BOT_LIMIT, startY + (endY > startY ? 70 : -70)));

        const seg = { x0: genX + gap, x1: genX + gap + width, y0: startY, y1: endY };
        segs.push(seg);

        // 金环：沿斜面起伏排布
        const n = 3 + Math.floor(Math.random() * 4);
        for (let i = 0; i < n; i++) {
          const rx = seg.x0 + 90 + i * 46;
          rings.push({ x: rx, y: surfY(seg, rx) - 34 - Math.sin((i / n) * Math.PI) * 40, got: false });
        }

        // 尖刺
        if (Math.random() < 0.52 && width > 430) {
          const sx = seg.x0 + width * 0.56;
          spikes.push({ x: sx, y: surfY(seg, sx), w: 42 });
        }

        // 敌人
        if (Math.random() < 0.6 && width > 400) {
          const fx = seg.x0 + width * 0.74;
          foes.push({ x: fx, y: surfY(seg, fx), alive: true, dir: -1 });
        }

        genX = seg.x1;
      }
    }

    function respawn() {
      const wx = worldX + PLAYER_SCREEN_X;
      const seg = segs.find(s => s.x1 > wx + 40) || segs[segs.length - 1];
      worldX = Math.max(0, seg.x0 + 70 - PLAYER_SCREEN_X);
      const sy = surfY(seg, seg.x0 + 70);
      py = sy - R;
      vy = 0;
      onGround = true;
      speed = 300;
      invuln = 1200;
      api.setStatus('金环 ' + ringCount + ' · 命 ' + lives + ' · 复位');
    }

    function reset() {
      worldX = 0; speed = 300; py = GROUND_Y - R; vy = 0; onGround = true; slopeAngle = 0;
      segs = [{ x0: -300, x1: 1200, y0: GROUND_Y, y1: GROUND_Y }];
      genX = 1200;
      rings = []; spikes = []; foes = [];
      lives = 3; score = 0; ringCount = 0; acc = 0; dead = false; roll = false; invuln = 0;
      genUntil(3400);
      api.setScore(0);
      api.setStatus('金环 0 · 命 3');
    }

    function loseLife() {
      lives--;
      api.sfx('hit');
      ringCount = 0;
      if (lives <= 0) {
        dead = true;
        api.setStatus('游戏结束 · 得分 ' + score + ' · 距离 ' + Math.floor(worldX / 10) + ' m');
        api.sfx('lose');
      } else {
        respawn();
      }
    }

    function update(dt) {
      if (dead) return;
      const f = dt / 1000;
      invuln = Math.max(0, invuln - dt);
      speed = Math.min(660, speed + 30 * f);
      worldX += speed * f;
      if (roll) worldX += 140 * f;

      vy += GRAV * f;
      py += vy * f;

      const wx = worldX + PLAYER_SCREEN_X;

      // 找到脚下的斜面
      let seg = null;
      for (const s of segs) {
        if (wx >= s.x0 && wx <= s.x1) { seg = s; break; }
      }

      if (seg) {
        const sy = surfY(seg, wx);
        const slope = Math.atan2(seg.y1 - seg.y0, seg.x1 - seg.x0);
        // 落地
        if (py + R >= sy - 2 && py + R <= sy + 40 && vy >= 0) {
          if (!onGround && vy > 220) api.sfx('click');
          py = sy - R;
          vy = 0;
          onGround = true;
          slopeAngle = slope;
        } else if (onGround && py + R > sy - 12 && py + R < sy + 26) {
          // 沿坡面吸附（上下坡都跟住）
          py = sy - R;
          vy = 0;
          slopeAngle = slope;
        } else if (vy >= 0 && py + R > sy + 26) {
          // 高速撞进上坡的坡体：贴着坡面顶上去，避免穿模后坠落
          py = sy - R;
          vy = 0;
          onGround = true;
          slopeAngle = slope;
        } else {
          onGround = false;
        }
      } else {
        onGround = false;
      }

      if (py - R > H + 60) { loseLife(); return; }

      genUntil(worldX + 2800);
      segs = segs.filter(s => s.x1 > worldX - 400);
      rings = rings.filter(r => r.x > worldX - 240);
      spikes = spikes.filter(s => s.x > worldX - 240);
      foes = foes.filter(o => o.x > worldX - 240);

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
        if (invuln > 0) break;
        if (Math.abs(s.x - wx) < 22 + R * 0.4 && py + R > s.y - 18 && py + R < s.y + 20) {
          loseLife();
          return;
        }
      }

      // 敌人
      for (const o of foes) {
        if (!o.alive) continue;
        o.x += o.dir * 40 * f;
        const dx = Math.abs(o.x - wx), dy = o.y - (py + R);
        if (dx < 28 && dy > -8 && dy < 28 && vy > 60) {
          o.alive = false;
          score += 50;
          api.setScore(score);
          api.commit(score);
          api.sfx('eat');
          vy = JUMP * 0.6;
        } else if (dx < 24 && Math.abs(dy) < 24 && invuln <= 0) {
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
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#0b1a33');
      sky.addColorStop(0.5, '#123a63');
      sky.addColorStop(1, '#1b5c7a');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // 远景山脊
      ctx.fillStyle = 'rgba(60,120,170,.32)';
      for (let i = -1; i < 9; i++) {
        const bx = i * 250 - (worldX * 0.16) % 250;
        ctx.beginPath();
        ctx.moveTo(bx, 260);
        ctx.lineTo(bx + 118, 110);
        ctx.lineTo(bx + 244, 260);
        ctx.closePath();
        ctx.fill();
      }

      // 地面：连续斜面多边形
      for (const s of segs) {
        const x0 = s.x0 - worldX, x1 = s.x1 - worldX;
        if (x1 < -60 || x0 > W + 60) continue;
        ctx.beginPath();
        ctx.moveTo(x0, s.y0);
        ctx.lineTo(x1, s.y1);
        ctx.lineTo(x1, H);
        ctx.lineTo(x0, H);
        ctx.closePath();
        ctx.fillStyle = '#2f6b3c';
        ctx.fill();
        // 草皮（沿斜面走一条粗线）
        ctx.beginPath();
        ctx.moveTo(x0, s.y0);
        ctx.lineTo(x1, s.y1);
        ctx.strokeStyle = '#57c96b';
        ctx.lineWidth = 8;
        ctx.lineCap = 'butt';
        ctx.stroke();
      }

      // 尖刺
      ctx.fillStyle = '#cfd8e6';
      for (const s of spikes) {
        const sx = s.x - worldX;
        if (sx < -40 || sx > W + 40) continue;
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.moveTo(sx + i * 14, s.y + 2);
          ctx.lineTo(sx + i * 14 + 7, s.y - 16);
          ctx.lineTo(sx + i * 14 + 14, s.y + 2);
          ctx.closePath();
          ctx.fill();
        }
      }

      // 金环
      for (const r of rings) {
        if (r.got) continue;
        const x = r.x - worldX;
        if (x < -20 || x > W + 20) continue;
        const sq = Math.abs(Math.cos(performance.now() / 240 + r.x * 0.01));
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

      // 玩家（跟随坡度轻微倾斜）
      ctx.save();
      ctx.translate(PLAYER_SCREEN_X, py);
      if (roll) ctx.rotate(((performance.now() / 90) % (Math.PI * 2)));
      else if (onGround) ctx.rotate(Math.max(-0.45, Math.min(0.45, slopeAngle)));
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath(); ctx.arc(0, 0, R, Math.PI * 0.15, Math.PI * 0.85); ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath(); ctx.arc(5, -5, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(7, -5, 2.4, 0, Math.PI * 2); ctx.fill();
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
      if (y < H * 0.6) jump(); else roll = true;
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