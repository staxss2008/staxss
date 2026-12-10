/* 星际猎手 —— 伪 3D 轨道射击（致敬 16 位机时代的 3D 座舱射击，全部为原创绘制） */
ARCADE.register({
  id: 'harrier',
  name: '星际猎手',
  icon: '🛸',
  cat: '动作',
  desc: '敌机从地平线成群压来，每 4 波刷一只会吐光球的 BOSS。',
  tags: ['鼠标', '键盘', '射击'],
  hint: '鼠标移动准星，点击或空格开火。光球能打掉，BOSS 核心在正中间。',
  mount(root, api) {
    const W = 640, H = 480;
    const CX = W / 2, HORIZON = 168;
    const { canvas, ctx } = api.canvas(W, H);

    let enemies, mx, my, lives, score, over, cool, acc, phase, holding, dead, spawnAcc, wave, spawnCount, boss, orbs, bossWave, bossCd;

    function reset() {
      enemies = [];
      mx = CX; my = HORIZON + 90;
      lives = 3; score = 0; over = false; cool = 0; acc = 0; phase = 0;
      holding = false; dead = false; spawnAcc = 0; wave = 1; spawnCount = 0;
      boss = null; orbs = []; bossWave = 0; bossCd = 0;
      api.setScore(0);
      api.setStatus('命 3 · 得分 0');
    }

    function spawnBoss() {
      boss = { hp: 96, max: 96, ex: 0, z: 3.1, t: 0, hurt: 0 };
      bossCd = 1600;
      api.setStatus('⚠ BOSS 出现 · 打它的核心');
      api.sfx('lose');
    }

    function spawn() {
      const cluster = Math.random() < 0.25 ? 3 : 1;
      const baseEx = (Math.random() * 2 - 1) * 4.6;
      for (let i = 0; i < cluster; i++) {
        enemies.push({
          ex: baseEx + (i - (cluster - 1) / 2) * 0.9,
          ey: (Math.random() * 2 - 1) * 0.6,
          z: 17 + Math.random() * 3,
          vz: 2.7 + Math.random() * 1.1 + wave * 0.1,
          drift: (Math.random() * 2 - 1) * 0.35,
          alive: true,
          kind: Math.random() < 0.18 ? 'gold' : 'red'
        });
      }
    }

    function proj(e) {
      const z = Math.max(e.z, 0.35);
      return {
        x: CX + (e.ex * 265) / z,
        y: HORIZON + (H - HORIZON) / z + (e.ey * 18) / z,
        r: 24 / z + 2.5
      };
    }

    function fire() {
      if (over) { reset(); return; }
      if (cool > 0) return;
      cool = 110;
      api.beep(1100, 0.04, 'square', 0.035);

      // 先打掉逼近的光球
      for (const o of orbs) {
        if (!o.alive) continue;
        const p = proj({ ex: o.ex, ey: 0, z: o.z });
        if (Math.hypot(p.x - mx, p.y - my) < p.r + 12) {
          o.alive = false;
          score += 10;
          api.setScore(score);
          api.sfx('click');
          return;
        }
      }

      // BOSS 优先
      if (boss) {
        const p = proj({ ex: boss.ex, ey: 0, z: boss.z });
        if (Math.hypot(p.x - mx, p.y - my) < p.r * 1.2) {
          boss.hp -= 3.4;
          boss.hurt = 130;
          score += 5;
          api.setScore(score);
          api.sfx('hit');
          if (boss.hp <= 0) {
            boss = null;
            orbs = [];
            score += 1500;
            api.setScore(score);
            api.commit(score);
            api.sfx('win');
            wave++;
            api.setStatus('BOSS 击破 +1500 · 第 ' + wave + ' 波');
          }
          return;
        }
      }
      let best = null, bestZ = 999;
      for (const e of enemies) {
        if (!e.alive) continue;
        const p = proj(e);
        if (Math.hypot(p.x - mx, p.y - my) < p.r + 10 && e.z < bestZ) { best = e; bestZ = e.z; }
      }
      if (best) {
        best.alive = false;
        const gain = best.kind === 'gold' ? 120 : 50;
        score += gain;
        api.setScore(score);
        api.commit(score);
        api.sfx(best.kind === 'gold' ? 'win' : 'eat');
      }
    }

    function update(dt) {
      phase = (phase + dt / 900) % 1;
      if (over) return;
      const f = dt / 16.67;
      cool = Math.max(0, cool - dt);

      if (holding) fire();

      spawnAcc += dt;
      const interval = Math.max(340, 980 - wave * 45);

      // 每 4 波来一次 BOSS，BOSS 在场时不再刷普通敌机
      if (!boss && wave % 4 === 0 && bossWave !== wave) {
        bossWave = wave;
        spawnBoss();
      }

      if (!boss && spawnAcc > interval) {
        spawnAcc = 0;
        spawn();
        spawnCount++;
        if (spawnCount % 6 === 0) wave++;
      } else if (boss) {
        spawnAcc = 0;
      }

      // BOSS 行为
      if (boss) {
        boss.t += dt;
        boss.ex = Math.sin(boss.t / 900) * 1.5;
        boss.z = 3.0 + Math.sin(boss.t / 480) * 0.22;
        if (boss.hurt > 0) boss.hurt = Math.max(0, boss.hurt - dt);
        bossCd -= dt;
        if (bossCd <= 0) {
          bossCd = Math.max(720, 1500 - wave * 40);
          orbs.push({ ex: boss.ex + (Math.random() * 2 - 1) * 1.1, z: 9, vz: 4.6, alive: true });
          api.sfx('flag');
        }
      }

      // 光球推进
      for (const o of orbs) {
        if (!o.alive) continue;
        o.z -= o.vz / 60 * f;
        if (o.z <= 0.9) {
          o.alive = false;
          lives--;
          api.sfx('hit');
          if (lives <= 0) {
            over = true;
            dead = true;
            api.setStatus('防线失守 · 得分 ' + score);
            api.sfx('lose');
            return;
          }
        }
      }
      orbs = orbs.filter(o => o.alive && o.z > 0.5);

      for (const e of enemies) {
        if (!e.alive) continue;
        e.z -= e.vz / 60 * f;
        e.ex += e.drift / 60 * f;
        if (e.z <= 0.9) {
          e.alive = false;
          lives--;
          api.sfx('hit');
          if (lives <= 0) {
            over = true;
            dead = true;
            api.setStatus('防线失守 · 得分 ' + score);
            api.sfx('lose');
            return;
          }
        }
      }
      enemies = enemies.filter(e => e.z > 0.6);

      acc += dt;
      if (acc > 220) {
        acc = 0;
        api.setStatus('命 ' + Math.max(lives, 0) + ' · 得分 ' + score + ' · 第 ' + wave + ' 波' + (boss ? ' · BOSS ' + Math.ceil(Math.max(0, boss.hp) / boss.max * 100) + '%' : ''));
      }
    }

    function drawShip(e, p) {
      ctx.save();
      ctx.translate(p.x, p.y);
      const s = p.r / 12;
      ctx.scale(s, s);
      if (e.kind === 'gold') {
        ctx.fillStyle = '#fbbf24';
        ctx.shadowColor = '#fbbf24';
      } else {
        ctx.fillStyle = '#f472b6';
        ctx.shadowColor = '#f472b6';
      }
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.lineTo(12, -4);
      ctx.lineTo(5, -10);
      ctx.lineTo(0, -2);
      ctx.lineTo(-5, -10);
      ctx.lineTo(-12, -4);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255,255,255,.55)';
      ctx.beginPath(); ctx.arc(0, 1, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    function draw() {
      // 天空
      const sky = ctx.createLinearGradient(0, 0, 0, HORIZON);
      sky.addColorStop(0, '#05070f');
      sky.addColorStop(1, '#17233f');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, HORIZON);

      // 星点
      for (let i = 0; i < 60; i++) {
        const sx = (i * 137.5) % W;
        const sy = ((i * 61) % (HORIZON - 30)) + 10;
        ctx.fillStyle = 'rgba(200,220,255,' + (0.15 + ((i % 5) / 12)) + ')';
        ctx.fillRect(sx, sy, 1.6, 1.6);
      }

      // 地面
      const ground = ctx.createLinearGradient(0, HORIZON, 0, H);
      ground.addColorStop(0, '#0b1425');
      ground.addColorStop(1, '#141d33');
      ctx.fillStyle = ground;
      ctx.fillRect(0, HORIZON, W, H - HORIZON);

      // 透视横线
      ctx.strokeStyle = 'rgba(34,211,238,.2)';
      ctx.lineWidth = 1;
      for (let k = 1; k <= 14; k++) {
        const zk = k + 0.35 - phase;
        if (zk <= 0.4) continue;
        const y = HORIZON + (H - HORIZON) / zk;
        if (y > H) continue;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }
      // 透视纵线
      for (let i = -6; i <= 6; i++) {
        ctx.beginPath();
        ctx.moveTo(CX + i * 14, HORIZON);
        ctx.lineTo(CX + i * 150, H);
        ctx.stroke();
      }
      // 地平线光带
      const hg = ctx.createLinearGradient(0, HORIZON - 10, 0, HORIZON + 8);
      hg.addColorStop(0, 'rgba(34,211,238,0)');
      hg.addColorStop(0.5, 'rgba(34,211,238,.5)');
      hg.addColorStop(1, 'rgba(34,211,238,0)');
      ctx.fillStyle = hg;
      ctx.fillRect(0, HORIZON - 10, W, 18);

      // 敌机，远到近
      const list = enemies.filter(e => e.alive).sort((a, b) => b.z - a.z);
      for (const e of list) drawShip(e, proj(e));

      // 光球
      for (const o of orbs) {
        if (!o.alive) continue;
        const p = proj({ ex: o.ex, ey: 0, z: o.z });
        if (p.y < HORIZON - 60 || p.y > H + 80) continue;
        const g = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, p.r * 1.7);
        g.addColorStop(0, 'rgba(233,213,255,1)');
        g.addColorStop(0.45, 'rgba(167,139,250,.9)');
        g.addColorStop(1, 'rgba(139,92,246,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 1.7, 0, Math.PI * 2);
        ctx.fill();
      }

      // BOSS
      if (boss) {
        const p = proj({ ex: boss.ex, ey: 0, z: boss.z });
        const s = p.r * 4.6;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.shadowColor = '#8b5cf6';
        ctx.shadowBlur = 22;
        ctx.fillStyle = boss.hurt > 0 ? '#f8fafc' : '#7c3aed';
        ctx.beginPath();
        ctx.moveTo(0, -s * 0.62);
        ctx.lineTo(s * 0.95, -s * 0.12);
        ctx.lineTo(s * 0.62, s * 0.55);
        ctx.lineTo(0, s * 0.32);
        ctx.lineTo(-s * 0.62, s * 0.55);
        ctx.lineTo(-s * 0.95, -s * 0.12);
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = boss.hurt > 0 ? '#fda4af' : '#f472b6';
        const pulse = 1 + Math.sin(performance.now() / 180) * 0.12;
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.3 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fdf2f8';
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.14, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // BOSS 血条
        const bw = 380, bx = CX - bw / 2, by = 20, bh = 12;
        ctx.fillStyle = 'rgba(4,8,16,.72)';
        ctx.fillRect(bx - 2, by - 2, bw + 4, bh + 4);
        ctx.strokeStyle = 'rgba(244,114,182,.55)';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx - 0.5, by - 0.5, bw + 1, bh + 1);
        ctx.fillStyle = 'rgba(255,255,255,.1)';
        ctx.fillRect(bx, by, bw, bh);
        const hpFrac = Math.max(0, boss.hp / boss.max);
        const hg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
        hg.addColorStop(0, '#f472b6');
        hg.addColorStop(1, '#fb7185');
        ctx.fillStyle = hg;
        ctx.fillRect(bx, by, bw * hpFrac, bh);
        ctx.fillStyle = '#f9a8d4';
        ctx.font = 'bold 11px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('BOSS', CX, by - 6);
      }

      // 准星
      ctx.strokeStyle = 'rgba(103,232,249,.9)';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(mx, my, 15, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(mx - 24, my); ctx.lineTo(mx - 7, my);
      ctx.moveTo(mx + 7, my); ctx.lineTo(mx + 24, my);
      ctx.moveTo(mx, my - 24); ctx.lineTo(mx, my - 7);
      ctx.moveTo(mx, my + 7); ctx.lineTo(mx, my + 24);
      ctx.stroke();
      ctx.fillStyle = 'rgba(103,232,249,.9)';
      ctx.beginPath(); ctx.arc(mx, my, 1.8, 0, Math.PI * 2); ctx.fill();

      // HUD
      ctx.fillStyle = 'rgba(6,10,20,.55)';
      ctx.fillRect(12, 12, 132, 30);
      ctx.fillStyle = '#f472b6';
      ctx.font = 'bold 14px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('♥'.repeat(Math.max(lives, 0)) || '—', 24, 33);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#67e8f9';
      ctx.fillText('W' + wave, W - 20, 33);

      if (over) {
        ctx.fillStyle = 'rgba(4,8,16,.78)';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 28px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText('防线失守', W / 2, H / 2 - 12);
        ctx.fillStyle = '#8ea0c4';
        ctx.font = '14px system-ui';
        ctx.fillText('得分 ' + score + ' · 点画面或按回车重开', W / 2, H / 2 + 22);
      }
    }

    canvas.addEventListener('pointermove', e => {
      const rect = canvas.getBoundingClientRect();
      mx = Math.max(0, Math.min(W, (e.clientX - rect.left) / rect.width * W));
      my = Math.max(0, Math.min(H, (e.clientY - rect.top) / rect.height * H));
    });
    canvas.addEventListener('pointerdown', e => {
      holding = true;
      if (over) { reset(); return; }
      const rect = canvas.getBoundingClientRect();
      mx = (e.clientX - rect.left) / rect.width * W;
      my = (e.clientY - rect.top) / rect.height * H;
      cool = 0;
      fire();
    });
    canvas.addEventListener('pointerup', () => { holding = false; });
    canvas.addEventListener('pointerleave', () => { holding = false; });

    reset();

    return {
      tick(dt) { update(dt); draw(); },
      key(e) {
        const k = e.key.toLowerCase();
        if (k === ' ') fire();
        if (k === 'enter' && over) reset();
        if (k === 'arrowleft' || k === 'a') mx = Math.max(0, mx - 18);
        if (k === 'arrowright' || k === 'd') mx = Math.min(W, mx + 18);
        if (k === 'arrowup' || k === 'w') my = Math.max(0, my - 18);
        if (k === 'arrowdown' || k === 's') my = Math.min(H, my + 18);
      },
      destroy() {}
    };
  }
});