/* 太空巡逻 —— 横版卷轴射击（致敬 16 位机时代的横版太空射击，机体与美术为原创） */
ARCADE.register({
  id: 'patrol',
  name: '太空巡逻',
  icon: '🛰️',
  cat: '动作',
  desc: '驾驶巡逻机横穿陨石带，捡升级舱把火力从单发升到三向散射。',
  tags: ['键盘', '触屏', '射击'],
  hint: '↑ ↓ ← → 移动，空格开火。打掉敌人攒升级舱，吃了火力变强。',
  mount(root, api) {
    const W = 760, H = 420;
    const { canvas, ctx } = api.canvas(W, H);

    let ship, bullets, ebullets, enemies, powerups, stars, lives, score, level,
        over, cool, spawnAcc, acc, invuln, kills, dead, holding;

    function makeStars() {
      return Array.from({ length: 90 }, () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        s: 0.6 + Math.random() * 2.4,
        z: 0.3 + Math.random() * 0.9
      }));
    }

    function reset() {
      ship = { x: 110, y: H / 2, r: 14 };
      bullets = []; ebullets = []; enemies = []; powerups = [];
      stars = makeStars();
      level = 1; over = false; cool = 0;
      lives = 3; score = 0;
      spawnAcc = 0; acc = 0; invuln = 0; kills = 0; dead = false; holding = false;
      api.setScore(0);
      api.setStatus('火力 1 · 命 3');
    }

    function spawnEnemy() {
      const kind = Math.random();
      const y = 50 + Math.random() * (H - 110);
      const hp = kind < 0.2 ? 2 : 1;
      enemies.push({
        x: W + 40, y: y, r: 15,
        vx: -(1.9 + Math.random() * 1.4),
        vy: (Math.random() * 2 - 1) * 0.5,
        hp: hp, max: hp,
        fireCd: 800 + Math.random() * 1400,
        spin: Math.random() * 6.28
      });
    }

    function fire() {
      if (over) { reset(); return; }
      if (cool > 0) return;
      cool = level >= 3 ? 130 : 160;
      api.beep(level >= 3 ? 1300 : 1050, 0.03, 'square', 0.03);
      const bx = ship.x + 18;
      if (level === 1) {
        bullets.push({ x: bx, y: ship.y, vx: 10, vy: 0 });
      } else if (level === 2) {
        bullets.push({ x: bx, y: ship.y - 9, vx: 10, vy: 0 });
        bullets.push({ x: bx, y: ship.y + 9, vx: 10, vy: 0 });
      } else {
        bullets.push({ x: bx, y: ship.y, vx: 10, vy: 0 });
        bullets.push({ x: bx, y: ship.y - 10, vx: 9.4, vy: -1.5 });
        bullets.push({ x: bx, y: ship.y + 10, vx: 9.4, vy: 1.5 });
      }
    }

    function hurt() {
      if (invuln > 0) return;
      lives--;
      level = Math.max(1, level - 1);
      api.sfx('hit');
      if (lives <= 0) {
        over = true; dead = true;
        api.setStatus('巡逻失败 · 得分 ' + score);
        api.sfx('lose');
        return;
      }
      ship.x = 110; ship.y = H / 2;
      invuln = 1400;
      enemies = enemies.filter(e => e.x > W * 0.45);
      ebullets = [];
      api.setStatus('火力 ' + level + ' · 命 ' + lives);
    }

    function update(dt) {
      const f = dt / 16.67;

      // 星空滚动（始终动）
      stars.forEach(s => {
        s.x -= s.z * 2.6 * f;
        if (s.x < 0) { s.x = W; s.y = Math.random() * H; }
      });

      if (over) return;
      cool = Math.max(0, cool - dt);
      invuln = Math.max(0, invuln - dt);

      bullets.forEach(b => { b.x += b.vx * f; b.y += b.vy * f; });
      bullets = bullets.filter(b => b.x < W + 20 && b.y > -20 && b.y < H + 20);

      ebullets.forEach(b => { b.x += b.vx * f; b.y += b.vy * f; });
      ebullets = ebullets.filter(b => b.x > -20 && b.x < W + 40);

      // 敌机
      spawnAcc += dt;
      const gap = Math.max(420, 1000 - Math.floor(kills / 6) * 60);
      if (spawnAcc > gap) {
        spawnAcc = 0;
        spawnEnemy();
        if (kills > 14 && Math.random() < 0.35) spawnEnemy();
      }

      for (const e of enemies) {
        e.x += e.vx * f;
        e.y += e.vy * f;
        if (e.y < 40 || e.y > H - 40) e.vy = -e.vy;
        e.fireCd -= dt;
        if (e.fireCd <= 0 && e.x < W - 30) {
          e.fireCd = 1400 + Math.random() * 1600;
          const dx = ship.x - e.x, dy = ship.y - e.y;
          const d = Math.hypot(dx, dy) || 1;
          ebullets.push({ x: e.x, y: e.y, vx: dx / d * 4.2, vy: dy / d * 4.2 });
        }
      }
      enemies = enemies.filter(e => e.x > -60);

      // 子弹打敌机
      for (const b of bullets) {
        for (const e of enemies) {
          if (e.hp <= 0) continue;
          if (Math.hypot(b.x - e.x, b.y - e.y) < e.r + 4) {
            b.hit = true;
            e.hp--;
            api.sfx('eat');
            if (e.hp <= 0) {
              kills++;
              score += 60;
              api.setScore(score);
              api.commit(score);
              if (kills % 10 === 0) {
                powerups.push({ x: e.x, y: e.y, r: 13, ph: 0 });
              }
            }
            break;
          }
        }
      }
      bullets = bullets.filter(b => !b.hit);
      enemies = enemies.filter(e => e.hp > 0);

      // 升级舱
      for (const p of powerups) {
        p.x -= 1.7 * f;
        p.ph += dt / 200;
      }
      for (const p of powerups) {
        if (Math.hypot(p.x - ship.x, p.y - ship.y) < p.r + 14) {
          p.got = true;
          level = Math.min(3, level + 1);
          score += 20;
          api.setScore(score);
          api.commit(score);
          api.sfx('win');
          api.setStatus('火力升到 ' + level + ' 级');
        }
      }
      powerups = powerups.filter(p => !p.got && p.x > -40);

      // 碰撞：敌机 / 敌弹
      for (const e of enemies) {
        if (Math.hypot(e.x - ship.x, e.y - ship.y) < e.r + 12) { e.hp = 0; hurt(); return; }
      }
      enemies = enemies.filter(e => e.hp > 0);
      for (const b of ebullets) {
        if (Math.hypot(b.x - ship.x, b.y - ship.y) < 12) { b.hit = true; hurt(); return; }
      }
      ebullets = ebullets.filter(b => !b.hit);

      acc += dt;
      if (acc > 240) {
        acc = 0;
        api.setStatus('火力 ' + level + ' · 命 ' + lives + ' · 得分 ' + score);
      }
    }

    function drawShip(x, y, scale, hue) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      // 尾焰
      const flame = 8 + Math.random() * 10;
      ctx.fillStyle = 'rgba(251,146,60,.85)';
      ctx.beginPath();
      ctx.moveTo(-14, -4);
      ctx.lineTo(-14 - flame, 0);
      ctx.lineTo(-14, 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = hue;
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(-6, -11);
      ctx.lineTo(-12, 0);
      ctx.lineTo(-6, 11);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      ctx.beginPath();
      ctx.arc(6, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function draw() {
      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, '#050a18');
      bg.addColorStop(0.5, '#0a1430');
      bg.addColorStop(1, '#120a28');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // 星云
      const neb = ctx.createRadialGradient(W * 0.72, H * 0.22, 10, W * 0.72, H * 0.22, 300);
      neb.addColorStop(0, 'rgba(139,92,246,.16)');
      neb.addColorStop(1, 'rgba(139,92,246,0)');
      ctx.fillStyle = neb;
      ctx.fillRect(0, 0, W, H);

      stars.forEach(s => {
        ctx.fillStyle = 'rgba(200,220,255,' + (0.25 + s.z * 0.55).toFixed(2) + ')';
        ctx.fillRect(s.x, s.y, s.z + 0.8, s.z + 0.8);
      });

      // 敌机
      for (const e of enemies) {
        ctx.save();
        ctx.translate(e.x, e.y);
        ctx.fillStyle = e.max > 1 ? '#fbbf24' : '#f472b6';
        ctx.beginPath();
        ctx.moveTo(-16, 0);
        ctx.lineTo(8, -13);
        ctx.lineTo(14, 0);
        ctx.lineTo(8, 13);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(10,14,26,.8)';
        ctx.beginPath();
        ctx.arc(-2, 0, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 敌弹
      ctx.fillStyle = '#fda4af';
      for (const b of ebullets) {
        ctx.beginPath();
        ctx.arc(b.x, b.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // 我方子弹
      ctx.fillStyle = '#67e8f9';
      for (const b of bullets) {
        ctx.fillRect(b.x, b.y - 2, 12, 4);
      }

      // 升级舱
      for (const p of powerups) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.sin(p.ph) * 0.4);
        ctx.fillStyle = '#a3e635';
        ctx.shadowColor = '#a3e635';
        ctx.shadowBlur = 14;
        ctx.fillRect(-11, -11, 22, 22);
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#0b1220';
        ctx.font = 'bold 14px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('P', 0, 5);
        ctx.restore();
      }

      // 玩家
      if (!over && (invuln <= 0 || Math.floor(invuln / 100) % 2 === 0)) {
        drawShip(ship.x, ship.y, 1, '#38bdf8');
      }

      // HUD
      ctx.fillStyle = 'rgba(6,10,20,.55)';
      ctx.fillRect(12, 12, 250, 28);
      ctx.fillStyle = '#67e8f9';
      ctx.font = 'bold 13px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('P' + level, 24, 31);
      ctx.fillStyle = '#f472b6';
      ctx.fillText('♥'.repeat(Math.max(lives, 0)) || '—', 66, 31);
      ctx.fillStyle = '#fbbf24';
      ctx.textAlign = 'right';
      ctx.fillText('◯ ' + kills, 250, 31);

      if (over) {
        ctx.fillStyle = 'rgba(4,8,16,.78)';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 28px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText('巡逻失败', W / 2, H / 2 - 12);
        ctx.fillStyle = '#8ea0c4';
        ctx.font = '14px system-ui';
        ctx.fillText('击落 ' + kills + ' 架 · 得分 ' + score + ' · 回车重开', W / 2, H / 2 + 22);
      }
    }

    function move(dx, dy) {
      if (over) return;
      ship.x = Math.max(40, Math.min(W * 0.55, ship.x + dx));
      ship.y = Math.max(40, Math.min(H - 40, ship.y + dy));
    }

    canvas.addEventListener('pointermove', e => {
      const rect = canvas.getBoundingClientRect();
      ship.x = Math.max(40, Math.min(W * 0.6, (e.clientX - rect.left) / rect.width * W));
      ship.y = Math.max(40, Math.min(H - 40, (e.clientY - rect.top) / rect.height * H));
    });
    canvas.addEventListener('pointerdown', () => { holding = true; fire(); });
    canvas.addEventListener('pointerup', () => { holding = false; });
    canvas.addEventListener('pointerleave', () => { holding = false; });

    api.pad(k => {
      if (k === 'up') move(0, -16);
      else if (k === 'down') move(0, 16);
      else if (k === 'left') move(-14, 0);
      else if (k === 'right') move(14, 0);
      else if (k === 'act') fire();
    }, { up: 1, down: 1, left: 1, right: 1, act: 1 });

    reset();

    return {
      tick(dt) {
        if (holding && !over) fire();
        update(dt);
        draw();
      },
      key(e) {
        const k = e.key.toLowerCase();
        if (k === 'arrowup' || k === 'w') move(0, -16);
        if (k === 'arrowdown' || k === 's') move(0, 16);
        if (k === 'arrowleft' || k === 'a') move(-14, 0);
        if (k === 'arrowright' || k === 'd') move(14, 0);
        if (k === ' ') fire();
        if (k === 'enter' && over) reset();
      },
      destroy() {}
    };
  }
});