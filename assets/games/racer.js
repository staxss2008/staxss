/* 像素赛车 —— 伪 3D 公路竞速（致敬 16 位机时代的跑车游戏，赛道与赛车为原创像素绘制） */
ARCADE.register({
  id: 'racer',
  name: '像素赛车',
  icon: '🏁',
  cat: '动作',
  desc: '60 秒峡谷公路狂飙，躲开前车，越快跑得越远。',
  tags: ['键盘', '触屏', '竞速'],
  hint: '← → 或 A / D 打方向，松开就回正。撞车会掉速，跑出路面也会掉速。',
  mount(root, api) {
    const W = 760, H = 420;
    const HORIZON = 148;
    const CX = W / 2;
    const { canvas, ctx } = api.canvas(W, H);

    const N = 58;
    let distance, speed, laneX, cars, left, score, over, acc, spawnAcc, shake, crashCd, phase;

    function centerAt(t) {
      const ph = distance * 0.0014;
      return CX + Math.sin(ph + t * 1.25) * 118 * Math.pow(1 - t, 1.35);
    }
    function halfAt(t) {
      return 300 * Math.pow(1 - t, 1.18) + 16;
    }
    function yAt(t) {
      return HORIZON + (H - HORIZON) * Math.pow(1 - t, 1.75);
    }

    function reset() {
      distance = 0; speed = 60; laneX = 0;
      cars = []; left = 60000; score = 0; over = false;
      acc = 0; spawnAcc = 0; shake = 0; crashCd = 0; phase = 0;
      api.setScore(0);
      api.setStatus('60 秒 · 0 m');
    }

    function spawnCar() {
      const t = 1;
      const lane = (Math.random() * 2 - 1) * 0.78;
      cars.push({
        z: t,
        lane: lane,
        vz: 0.16 + Math.random() * 0.14,
        color: ['#f472b6', '#fbbf24', '#a78bfa', '#22d3ee'][Math.floor(Math.random() * 4)]
      });
    }

    function crash(c) {
      speed = Math.max(45, speed * 0.5);
      shake = 12;
      crashCd = 700;
      api.sfx('hit');
      if (c) { c.z = 1; c.lane = (Math.random() * 2 - 1) * 0.78; }
    }

    function update(dt) {
      if (over) return;
      const f = dt / 1000;
      left -= dt;
      crashCd = Math.max(0, crashCd - dt);
      if (shake > 0) shake = Math.max(0, shake - dt * 0.04);

      // 速度：随时间提速，出路面/撞车减速
      const offRoad = Math.abs(laneX) > 0.94;
      const target = offRoad ? 90 : 60 + Math.min(250, distance / 6);
      speed += (target - speed) * Math.min(1, 1.6 * f);
      if (offRoad) speed -= 60 * f;
      speed = Math.max(30, Math.min(320, speed));

      distance += (speed / 3.6) * f;
      score = Math.floor(distance);
      api.setScore(score);
      api.commit(score);

      // 不打方向时缓缓回正中线（赛道弯曲不会把车甩出去）
      laneX *= (1 - 0.9 * f);
      laneX = Math.max(-1.35, Math.min(1.35, laneX));

      // 前车推进
      spawnAcc += dt;
      if (spawnAcc > Math.max(650, 1300 - speed * 1.2)) {
        spawnAcc = 0;
        if (cars.length < 4) spawnCar();
      }
      for (const c of cars) {
        c.z -= (c.vz + speed / 2600) * f * 1.6;
      }
      cars = cars.filter(c => c.z > -0.02);

      // 碰撞
      if (crashCd <= 0) {
        for (const c of cars) {
          if (c.z < 0.14 && c.z > -0.02 && Math.abs(c.lane - laneX) < 0.3) { crash(c); break; }
        }
      }

      if (left <= 0) {
        over = true;
        api.setStatus('时间到 · ' + score + ' m · 得分 ' + score);
        api.sfx('win');
        api.commit(score);
        return;
      }

      acc += dt;
      if (acc > 250) {
        acc = 0;
        api.setStatus('剩余 ' + Math.ceil(left / 1000) + ' 秒 · ' + score + ' m · ' + Math.round(speed) + ' km/h');
      }
    }

    function drawCar(x, y, w, h, color, back) {
      // 像素风小车
      ctx.fillStyle = 'rgba(0,0,0,.35)';
      ctx.beginPath();
      ctx.ellipse(x, y + h * 0.55, w * 0.52, h * 0.18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.fillRect(x - w / 2, y - h / 2, w, h * 0.72);
      ctx.fillStyle = 'rgba(10,16,28,.85)';
      ctx.fillRect(x - w * 0.34, y - h * 0.62, w * 0.68, h * 0.32);
      ctx.fillStyle = 'rgba(15,23,42,.9)';
      ctx.fillRect(x - w * 0.56, y + h * 0.1, w * 0.16, h * 0.28);
      ctx.fillRect(x + w * 0.4, y + h * 0.1, w * 0.16, h * 0.28);
      if (back) {
        ctx.fillStyle = 'rgba(248,113,113,.95)';
        ctx.fillRect(x - w * 0.36, y + h * 0.06, w * 0.16, h * 0.1);
        ctx.fillRect(x + w * 0.2, y + h * 0.06, w * 0.16, h * 0.1);
      }
    }

    function drawHero(x, y, w, h, tilt) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(tilt);
      // 尾翼
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-w * 0.46, -h * 0.5, w * 0.92, h * 0.1);
      // 车身
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(-w / 2, -h * 0.4, w, h * 0.66);
      // 白色赛道条纹
      ctx.fillStyle = 'rgba(248,250,252,.92)';
      ctx.fillRect(-w * 0.07, -h * 0.4, w * 0.14, h * 0.66);
      // 座舱
      ctx.fillStyle = 'rgba(8,20,32,.9)';
      ctx.fillRect(-w * 0.26, -h * 0.58, w * 0.52, h * 0.22);
      // 尾灯
      ctx.fillStyle = '#f87171';
      ctx.fillRect(-w * 0.4, 0.12 * h, w * 0.18, h * 0.1);
      ctx.fillRect(w * 0.22, 0.12 * h, w * 0.18, h * 0.1);
      // 轮胎
      ctx.fillStyle = '#0b1220';
      ctx.fillRect(-w * 0.56, -h * 0.06, w * 0.14, h * 0.24);
      ctx.fillRect(w * 0.42, -h * 0.06, w * 0.14, h * 0.24);
      ctx.restore();
    }

    function draw() {
      ctx.save();
      if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

      // 天空
      const sky = ctx.createLinearGradient(0, 0, 0, HORIZON);
      sky.addColorStop(0, '#1b1035');
      sky.addColorStop(0.55, '#4b2a5e');
      sky.addColorStop(1, '#f0728a');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, HORIZON + 2);

      // 落日
      ctx.fillStyle = 'rgba(253,186,116,.85)';
      ctx.beginPath();
      ctx.arc(CX + Math.sin(distance * 0.0004) * 40, HORIZON - 40, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(249,115,22,.25)';
      ctx.beginPath();
      ctx.arc(CX + Math.sin(distance * 0.0004) * 40, HORIZON - 40, 76, 0, Math.PI * 2);
      ctx.fill();

      // 远山剪影
      ctx.fillStyle = 'rgba(30,20,45,.85)';
      for (let i = -1; i < 7; i++) {
        const bx = i * 150 - (distance * 0.04) % 150;
        ctx.beginPath();
        ctx.moveTo(bx, HORIZON);
        ctx.lineTo(bx + 70, HORIZON - 34 - (i % 3) * 11);
        ctx.lineTo(bx + 140, HORIZON);
        ctx.closePath();
        ctx.fill();
      }

      // 地面
      ctx.fillStyle = '#101a1e';
      ctx.fillRect(0, HORIZON, W, H - HORIZON);

      // 路面条带：远 → 近
      const step = 1 / N;
      for (let i = N - 1; i >= 0; i--) {
        const t0 = i * step;
        const t1 = (i + 1) * step;
        const y0 = yAt(t0), y1 = yAt(t1);
        const c0 = centerAt(t0), c1 = centerAt(t1);
        const w0 = halfAt(t0), w1 = halfAt(t1);

        // 草地
        ctx.fillStyle = i % 2 ? '#12241f' : '#142a24';
        ctx.beginPath();
        ctx.moveTo(0, y0); ctx.lineTo(W, y0); ctx.lineTo(W, y1); ctx.lineTo(0, y1);
        ctx.closePath();
        ctx.fill();

        // 沥青
        const stripe = (Math.floor(distance * 0.12) + i) % 2 === 0;
        ctx.fillStyle = stripe ? '#2b2f3a' : '#252932';
        ctx.beginPath();
        ctx.moveTo(c0 - w0, y0);
        ctx.lineTo(c0 + w0, y0);
        ctx.lineTo(c1 + w1, y1);
        ctx.lineTo(c1 - w1, y1);
        ctx.closePath();
        ctx.fill();

        // 红白路肩
        ctx.fillStyle = stripe ? '#e11d48' : '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(c0 - w0, y0);
        ctx.lineTo(c0 - w0 + Math.max(2, w0 * 0.06), y0);
        ctx.lineTo(c1 - w1 + Math.max(2, w1 * 0.06), y1);
        ctx.lineTo(c1 - w1, y1);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(c0 + w0 - Math.max(2, w0 * 0.06), y0);
        ctx.lineTo(c0 + w0, y0);
        ctx.lineTo(c1 + w1, y1);
        ctx.lineTo(c1 + w1 - Math.max(2, w1 * 0.06), y1);
        ctx.closePath();
        ctx.fill();

        // 车道虚线
        if (stripe) {
          ctx.fillStyle = 'rgba(248,250,252,.55)';
          for (const k of [-0.34, 0.34]) {
            ctx.beginPath();
            ctx.moveTo(c0 + w0 * k - Math.max(1, w0 * 0.012), y0);
            ctx.lineTo(c0 + w0 * k + Math.max(1, w0 * 0.012), y0);
            ctx.lineTo(c1 + w1 * k + Math.max(1, w1 * 0.012), y1);
            ctx.lineTo(c1 + w1 * k - Math.max(1, w1 * 0.012), y1);
            ctx.closePath();
            ctx.fill();
          }
        }
      }

      // 前车：远 → 近
      const sorted = cars.slice().sort((a, b) => b.z - a.z);
      for (const c of sorted) {
        const t = Math.max(0, Math.min(1, c.z));
        const y = yAt(t);
        const x = centerAt(t) + c.lane * halfAt(t) * 0.66;
        const w = 16 + 70 * (1 - t);
        const h = 12 + 54 * (1 - t);
        if (y < HORIZON || y > H + 40) continue;
        drawCar(x, y - h * 0.5, w, h, c.color, true);
      }

      // 玩家车
      const py = H - 58;
      const px = centerAt(0.02) + laneX * halfAt(0.02) * 0.62;
      const tilt = Math.max(-0.16, Math.min(0.16, laneX * 0.16));
      drawHero(px, py, 96, 66, tilt);

      // 速度线
      if (speed > 200) {
        ctx.strokeStyle = 'rgba(226,232,240,.18)';
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 8; i++) {
          const ly = HORIZON + ((performance.now() / 6 + i * 70) % (H - HORIZON));
          const side = i % 2 ? -1 : 1;
          ctx.beginPath();
          ctx.moveTo(CX + side * (140 + i * 14), ly);
          ctx.lineTo(CX + side * (140 + i * 14), ly + 22);
          ctx.stroke();
        }
      }

      // HUD
      ctx.fillStyle = 'rgba(6,10,20,.6)';
      ctx.fillRect(12, 12, 210, 56);
      ctx.fillStyle = '#a3e635';
      ctx.font = 'bold 20px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(String(score) + ' m', 24, 38);
      ctx.fillStyle = '#8ea0c4';
      ctx.font = '11px ui-monospace, monospace';
      ctx.fillText(Math.round(speed) + ' km/h', 24, 56);
      // 时间条
      ctx.fillStyle = 'rgba(255,255,255,.14)';
      ctx.fillRect(120, 30, 90, 8);
      ctx.fillStyle = left < 10000 ? '#f87171' : '#67e8f9';
      ctx.fillRect(120, 30, 90 * Math.max(0, left / 60000), 8);
      ctx.fillStyle = '#8ea0c4';
      ctx.fillText(Math.ceil(left / 1000) + 's', 120, 56);

      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(226,232,240,.25)';
      ctx.font = 'bold 52px ui-monospace, monospace';
      ctx.fillText(String(score), W - 24, 64);

      if (over) {
        ctx.fillStyle = 'rgba(4,8,16,.76)';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 28px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText('时间到', W / 2, H / 2 - 12);
        ctx.fillStyle = '#8ea0c4';
        ctx.font = '14px system-ui';
        ctx.fillText('跑了 ' + score + ' 米 · 回车重开', W / 2, H / 2 + 22);
      }
      ctx.restore();
    }

    function steer(dir) {
      if (over) return;
      laneX += dir * 0.115;
      laneX = Math.max(-1.35, Math.min(1.35, laneX));
    }

    canvas.addEventListener('pointermove', e => {
      if (over) return;
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width * W;
      laneX = Math.max(-1.35, Math.min(1.35, (x - CX) / 260));
    });
    canvas.addEventListener('pointerdown', e => {
      if (over) { reset(); return; }
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width * W;
      laneX = Math.max(-1.35, Math.min(1.35, (x - CX) / 260));
    });

    api.pad(k => { if (k === 'left' || k === 'right') steer(k === 'left' ? -1 : 1); }, { left: 1, right: 1 });

    reset();

    return {
      tick(dt) { update(dt); draw(); },
      key(e) {
        const k = e.key.toLowerCase();
        if (k === 'arrowleft' || k === 'a') steer(-1);
        if (k === 'arrowright' || k === 'd') steer(1);
        if (k === 'enter' && over) reset();
      },
      destroy() {}
    };
  }
});