/* 星际猎手 —— 伪 3D 轨道射击（致敬 16 位机时代的 3D 座舱射击，全部为原创绘制） */
ARCADE.register({
  id: 'harrier',
  name: '星际猎手',
  icon: '🛸',
  cat: '动作',
  desc: '敌机从地平线成群压来，用准星逐个点掉，漏过来就掉命。',
  tags: ['鼠标', '键盘', '射击'],
  hint: '鼠标移动准星，点击或空格开火。按住可连发。',
  mount(root, api) {
    const W = 640, H = 480;
    const CX = W / 2, HORIZON = 168;
    const { canvas, ctx } = api.canvas(W, H);

    let enemies, mx, my, lives, score, over, cool, acc, phase, holding, dead, spawnAcc, wave;

    function reset() {
      enemies = [];
      mx = CX; my = HORIZON + 90;
      lives = 3; score = 0; over = false; cool = 0; acc = 0; phase = 0;
      holding = false; dead = false; spawnAcc = 0; wave = 1;
      api.setScore(0);
      api.setStatus('命 3 · 得分 0');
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
      if (spawnAcc > interval) {
        spawnAcc = 0;
        spawn();
        if (Math.random() < 0.16) wave++;
      }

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
        api.setStatus('命 ' + Math.max(lives, 0) + ' · 得分 ' + score + ' · 第 ' + wave + ' 波');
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