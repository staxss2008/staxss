/* 街头怒火 —— 横版格斗（致敬 16 位机时代的街头清版动作游戏，角色为原创几何造型） */
ARCADE.register({
  id: 'brawler',
  name: '街头怒火',
  icon: '🥊',
  cat: '动作',
  desc: '一个人在夜街上硬拼一波波打手，出拳接着出拳就能打出连招。',
  tags: ['键盘', '鼠标', '格斗'],
  hint: '← → 移动，空格 / J 或点击出拳。0.8 秒内连着打是连招，第 3 段是重击。',
  mount(root, api) {
    const W = 760, H = 400;
    const { canvas, ctx } = api.canvas(W, H);
    const GROUND = 340;

    let player, foes, wave, score, over, waveDelay, spawnLeft, acc, sparks, combo, comboT, comboBest, shake;

    function newPlayer() {
      return { x: 180, hp: 100, max: 100, face: 1, atk: 0, cd: 0, hurt: 0, walk: 0 };
    }

    function spawnWave(n) {
      const count = 2 + n;
      foes = [];
      for (let i = 0; i < count; i++) {
        foes.push({
          x: 560 + i * 62 + Math.random() * 20,
          hp: 40 + n * 12,
          max: 40 + n * 12,
          speed: 42 + n * 8 + Math.random() * 12,
          cd: 600 + Math.random() * 800,
          face: -1,
          hurt: 0,
          dead: false,
          palette: i % 2 ? '#f59e0b' : '#a78bfa',
          swing: 0
        });
      }
      api.setStatus('第 ' + n + ' 波 · 剩 ' + count + ' 人');
    }

    function reset() {
      player = newPlayer();
      wave = 1;
      score = 0;
      over = false;
      waveDelay = 0;
      acc = 0;
      sparks = [];
      combo = 0; comboT = 0; comboBest = 0; shake = 0;
      spawnWave(1);
      api.setScore(0);
    }

    function punch() {
      if (over) { reset(); return; }
      if (player.cd > 0) return;

      // 连招：0.8 秒内接着出拳就累计，1-2-3 段循环，第 3 段是终结重击
      combo = comboT > 0 ? combo + 1 : 1;
      comboT = 800;
      comboBest = Math.max(comboBest, combo);
      const step = ((combo - 1) % 3) + 1;
      const dmg = step === 3 ? 32 : step === 2 ? 18 : 13;
      const range = step === 3 ? 94 : 76;
      const push = step === 3 ? 46 : 16;
      player.cd = step === 3 ? 380 : 225;
      player.atk = 140;
      let hitAny = false;

      // 出拳自动对准最近的目标，避免背对贴身敌人互相空挥
      let near = null, nd = 1e9;
      for (const f of foes) {
        if (f.dead) continue;
        const d = Math.abs(f.x - player.x);
        if (d < nd) { nd = d; near = f; }
      }
      if (near && nd < range) player.face = near.x - player.x >= 0 ? 1 : -1;

      for (const f of foes) {
        if (f.dead) continue;
        const dx = f.x - player.x;
        if (Math.sign(dx) === player.face || Math.abs(dx) < 20) {
          if (Math.abs(dx) < range) {
            f.hp -= dmg;
            f.hurt = 170;
            sparks.push({ x: f.x, y: GROUND - 74, t: step === 3 ? 260 : 170, big: step === 3 });
            f.x += player.face * push;
            hitAny = true;
            if (step === 3) { shake = 9; api.sfx('win'); } else { api.sfx('hit'); }
            if (f.hp <= 0) {
              f.dead = true;
              score += 100 + combo * 10;
              api.setScore(score);
              api.commit(score);
              api.sfx('eat');
            }
          }
        }
      }

      // 空挥不涨连招
      if (!hitAny) { combo = 0; comboT = 0; }
    }

    function update(dt) {
      if (over) return;
      const f = dt / 16.67;

      player.cd = Math.max(0, player.cd - dt);
      player.atk = Math.max(0, player.atk - dt);
      player.hurt = Math.max(0, player.hurt - dt);
      sparks.forEach(s => { s.t -= dt; });
      sparks = sparks.filter(s => s.t > 0);
      if (comboT > 0) {
        comboT -= dt;
        if (comboT <= 0) { comboT = 0; combo = 0; }
      }
      if (shake > 0) shake = Math.max(0, shake - dt * 0.05);
      player.x = Math.max(40, Math.min(W - 40, player.x));

      for (const e of foes) {
        if (e.dead) continue;
        e.hurt = Math.max(0, e.hurt - dt);
        e.swing = Math.max(0, e.swing - dt);
        e.cd -= dt;
        const dx = player.x - e.x;
        e.face = dx > 0 ? 1 : -1;
        if (Math.abs(dx) > 52) {
          e.x += Math.sign(dx) * e.speed / 60 * f;
        } else if (e.cd <= 0) {
          e.cd = 900 + Math.random() * 500;
          e.swing = 200;
          player.hp -= 9;
          player.hurt = 260;
          player.x += -Math.sign(dx) * 14;
          api.sfx('hit');
          if (player.hp <= 0) {
            player.hp = 0;
            over = true;
            api.setStatus('你被放倒了 · 得分 ' + score);
            api.sfx('lose');
            return;
          }
        }
      }

      if (foes.every(e => e.dead)) {
        waveDelay += dt;
        if (waveDelay > 900) {
          waveDelay = 0;
          wave++;
          score += 200;
          api.setScore(score);
          api.commit(score);
          player.hp = Math.min(player.max, player.hp + 25);
          api.sfx('win');
          spawnWave(wave);
        }
      }

      acc += dt;
      if (acc > 250) {
        acc = 0;
        if (!foes.every(e => e.dead)) {
          api.setStatus('第 ' + wave + ' 波 · 剩 ' + foes.filter(e => !e.dead).length + ' 人');
        } else {
          api.setStatus('第 ' + wave + ' 波清空 · 下一波准备');
        }
      }
    }

    function drawFigure(x, hp, maxHp, face, swinging, palette, isPlayer, hurt) {
      const tilt = swinging ? Math.sin((200 - swinging) / 40) * 0.5 : 0;
      ctx.save();
      ctx.translate(x, GROUND);
      // 影子
      ctx.fillStyle = 'rgba(0,0,0,.4)';
      ctx.beginPath(); ctx.ellipse(0, 2, 22, 6, 0, 0, Math.PI * 2); ctx.fill();

      ctx.scale(face, 1);
      // 腿
      ctx.fillStyle = isPlayer ? '#1f3a68' : '#2b2b3a';
      ctx.fillRect(-9, -34, 8, 34);
      ctx.fillRect(3, -34, 8, 34);
      // 身体
      ctx.fillStyle = isPlayer ? '#3b82f6' : palette;
      ctx.fillRect(-12, -72, 24, 40);
      // 手臂
      ctx.fillStyle = isPlayer ? '#60a5fa' : palette;
      ctx.save();
      ctx.translate(8, -66);
      ctx.rotate(-0.9 - tilt);
      ctx.fillRect(0, -5, 26, 10);
      ctx.restore();
      // 头
      ctx.fillStyle = '#f5d0b5';
      ctx.beginPath(); ctx.arc(0, -84, 12, 0, Math.PI * 2); ctx.fill();
      // 头发 / 头巾
      ctx.fillStyle = isPlayer ? '#0f172a' : '#7f1d1d';
      ctx.beginPath();
      ctx.arc(0, -88, 12, Math.PI, Math.PI * 2);
      ctx.fill();
      // 受击闪白
      if (hurt > 0) {
        ctx.globalAlpha = 0.55 * (hurt / 260);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-13, -96, 26, 62);
        ctx.globalAlpha = 1;
      }
      ctx.restore();

      // 血条
      const w = 44, h = 5;
      const x0 = x - w / 2, y0 = GROUND - 114;
      ctx.fillStyle = 'rgba(2,6,14,.85)';
      ctx.fillRect(x0 - 1, y0 - 1, w + 2, h + 2);
      ctx.strokeStyle = 'rgba(255,255,255,.22)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x0 - 0.5, y0 - 0.5, w + 1, h + 1);
      ctx.fillStyle = hp / maxHp > 0.5 ? '#a3e635' : hp / maxHp > 0.22 ? '#fbbf24' : '#ef4444';
      ctx.fillRect(x0, y0, w * Math.max(0, hp / maxHp), h);
    }

    function draw() {
      ctx.save();
      if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

      // 夜空
      const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
      sky.addColorStop(0, '#0a0f1f');
      sky.addColorStop(0.6, '#16203a');
      sky.addColorStop(1, '#2a1f3a');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, GROUND);

      // 月亮
      ctx.fillStyle = 'rgba(226,232,240,.85)';
      ctx.beginPath(); ctx.arc(640, 70, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(22,32,58,.9)';
      ctx.beginPath(); ctx.arc(628, 62, 24, 0, Math.PI * 2); ctx.fill();

      // 楼房
      let bx = 0, seed = 7;
      while (bx < W) {
        seed = (seed * 9301 + 49297) % 233280;
        const r = seed / 233280;
        const h = 90 + r * 130;
        const w = 70 + r * 50;
        ctx.fillStyle = 'rgba(10,16,30,.95)';
        ctx.fillRect(bx, GROUND - h, w, h);
        ctx.fillStyle = 'rgba(251,191,36,.5)';
        for (let wy = GROUND - h + 14; wy < GROUND - 16; wy += 22) {
          for (let wx = bx + 10; wx < bx + w - 12; wx += 20) {
            if (((wx * 7 + wy * 13) % 5) < 2) ctx.fillRect(wx, wy, 7, 9);
          }
        }
        bx += w + 12;
      }

      // 路面
      ctx.fillStyle = '#11151f';
      ctx.fillRect(0, GROUND, W, H - GROUND);
      ctx.fillStyle = 'rgba(148,163,184,.35)';
      ctx.fillRect(0, GROUND, W, 3);
      ctx.fillStyle = 'rgba(148,163,184,.14)';
      for (let lx = 20; lx < W; lx += 90) ctx.fillRect(lx, GROUND + 34, 44, 5);

      foes.forEach(e => { if (!e.dead) drawFigure(e.x, e.hp, e.max, e.face, e.swing, e.palette, false, e.hurt); });
      if (!over || player.hp > 0) drawFigure(player.x, player.hp, player.max, player.face, player.atk, '#3b82f6', true, player.hurt);

      // 命中火花
      for (const s of sparks) {
        const maxT = s.big ? 260 : 170;
        const a = Math.max(0, s.t / maxT);
        ctx.strokeStyle = s.big
          ? 'rgba(255,214,120,' + a.toFixed(3) + ')'
          : 'rgba(255,246,200,' + a.toFixed(3) + ')';
        ctx.lineWidth = s.big ? 3 : 2;
        const R = (s.big ? 16 : 9) + (1 - a) * (s.big ? 28 : 17);
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(s.x + Math.cos(ang) * R * 0.35, s.y + Math.sin(ang) * R * 0.35);
          ctx.lineTo(s.x + Math.cos(ang) * R, s.y + Math.sin(ang) * R);
          ctx.stroke();
        }
      }

      // 玩家血条
      ctx.fillStyle = 'rgba(6,10,20,.6)';
      ctx.fillRect(14, 14, 220, 40);
      ctx.fillStyle = '#8ea0c4';
      ctx.font = '11px system-ui';
      ctx.textAlign = 'left';
      ctx.fillText('生命', 24, 28);
      ctx.fillStyle = 'rgba(255,255,255,.12)';
      ctx.fillRect(24, 34, 190, 9);
      ctx.fillStyle = player.hp / player.max > 0.5 ? '#22d3ee' : player.hp / player.max > 0.22 ? '#fbbf24' : '#ef4444';
      ctx.fillRect(24, 34, 190 * Math.max(0, player.hp / player.max), 9);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#93c5fd';
      ctx.font = 'bold 14px ui-monospace, monospace';
      ctx.fillText('WAVE ' + wave, W - 20, 34);

      // 连招计数
      if (combo >= 2 && !over) {
        const pulse = 1 + Math.max(0, comboT - 600) / 600 * 0.22;
        ctx.save();
        ctx.translate(W - 22, 66);
        ctx.scale(pulse, pulse);
        ctx.textAlign = 'right';
        ctx.fillStyle = combo >= 6 ? '#f472b6' : combo >= 3 ? '#fbbf24' : '#93c5fd';
        ctx.font = 'bold 22px ui-monospace, monospace';
        ctx.fillText(combo + ' HIT', 0, 0);
        ctx.fillStyle = 'rgba(226,232,240,.55)';
        ctx.font = '10px system-ui';
        ctx.fillText('COMBO', 0, 14);
        ctx.restore();
      }

      if (over) {
        ctx.fillStyle = 'rgba(4,8,16,.76)';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 28px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText('你被放倒了', W / 2, H / 2 - 12);
        ctx.fillStyle = '#8ea0c4';
        ctx.font = '14px system-ui';
        ctx.fillText('打到第 ' + wave + ' 波 · ' + (comboBest >= 2 ? '最高连招 ' + comboBest + ' HIT · ' : '') + '得分 ' + score, W / 2, H / 2 + 22);
        ctx.fillStyle = '#5b6a88';
        ctx.font = '12px system-ui';
        ctx.fillText('回车重开', W / 2, H / 2 + 44);
      }
      ctx.restore();
    }

    function move(dir) {
      if (over) return;
      player.face = dir;
      player.x += dir * 16;
      player.walk += 1;
    }

    canvas.addEventListener('pointerdown', e => {
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width * W;
      if (x < player.x - 40) player.face = -1;
      else if (x > player.x + 40) player.face = 1;
      punch();
    });

    api.pad(k => { if (k === 'left' || k === 'right') move(k === 'left' ? -1 : 1); else if (k === 'act') punch(); }, { left: 1, right: 1, act: 1 });

    reset();

    return {
      tick(dt) { update(dt); draw(); },
      key(e) {
        const k = e.key.toLowerCase();
        if (k === 'arrowleft' || k === 'a') move(-1);
        if (k === 'arrowright' || k === 'd') move(1);
        if (k === ' ' || k === 'j') punch();
        if (k === 'enter' && over) reset();
      },
      destroy() {}
    };
  }
});