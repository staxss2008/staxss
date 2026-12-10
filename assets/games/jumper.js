/* 跳跃闯关 —— 横版平台跳跃（玩法类型致敬 8 位机时代的踩敌人跳砖块游戏，角色与关卡全部原创） */
ARCADE.register({
  id: 'jumper',
  name: '跳跃闯关',
  icon: '🍄',
  cat: '动作',
  desc: '三个关卡的横版跳跃：踩敌人、顶砖块、吃金币，跑到终点旗杆。',
  tags: ['键盘', '触屏', '跳跃'],
  hint: '← → 移动，空格 / ↑ 起跳（按久一点跳更高），踩到敌人头上能把它踩扁。',
  mount(root, api) {
    const W = 760, H = 416, T = 32, ROWS = 13;
    const { canvas, ctx } = api.canvas(W, H);

    // 0 空 · 1 地面 · 2 砖块 · 3 问号块 · 4 已顶开的块 · 5 水管
    const TILE = { EMPTY: 0, GROUND: 1, BRICK: 2, QBLOCK: 3, USED: 4, PIPE: 5 };
    const SOLID = [false, true, true, true, true, true];

    let grid, cols, levelW, level, score, coins, lives, timeLeft,
        player, enemies, gems, parts, flagX, camX, state, waitT, acc, hud;

    /* ---------- 关卡搭建 ---------- */
    function blank(w) {
      const g = [];
      for (let r = 0; r < ROWS; r++) g.push(new Array(w).fill(0));
      return g;
    }
    function fill(g, x0, x1, y0, y1, v) {
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        if (y >= 0 && y < ROWS && x >= 0 && x < g[0].length) g[y][x] = v;
      }
    }
    function pipe(g, x, h) { fill(g, x, x + 1, 11 - h, 10, 5); }
    function stairs(g, x, h, dir) {
      for (let i = 0; i < h; i++) {
        const cx = dir > 0 ? x + i : x + (h - 1 - i);
        fill(g, cx, cx, 10 - i, 10, 1);
      }
    }
    function coinRow(out, x0, n, row) {
      for (let i = 0; i < n; i++) out.push({ x: (x0 + i) * T + 8, y: row * T, got: false });
    }
    function foe(out, x, row) {
      out.push({ x: x * T, y: row * T - 22, w: 24, h: 22, vx: -55, dead: 0, ph: Math.random() * 6 });
    }

    function buildLevel(n) {
      const w = n === 1 ? 150 : n === 2 ? 165 : 180;
      const g = blank(w);
      const e = [];
      const c = [];
      let fx = 0;

      // 地面与坑
      if (n === 1) {
        fill(g, 0, w - 1, 11, 12, 1);
        fill(g, 27, 28, 11, 12, 0);
        fill(g, 63, 64, 11, 12, 0);
        fill(g, 105, 106, 11, 12, 0);
        fill(g, 30, 31, 7, 7, 2);
        fill(g, 33, 33, 7, 7, 3);
        fill(g, 35, 36, 7, 7, 2);
        fill(g, 46, 48, 6, 6, 2);
        fill(g, 47, 47, 3, 3, 3);
        fill(g, 72, 75, 8, 8, 2);
        fill(g, 74, 74, 5, 5, 3);
        fill(g, 88, 90, 6, 6, 2);
        pipe(g, 20, 2); pipe(g, 55, 3); pipe(g, 95, 2);
        stairs(g, 110, 4, 1);
        fill(g, 118, 120, 10, 10, 1);
        coinRow(c, 30, 3, 6);
        coinRow(c, 46, 3, 5);
        coinRow(c, 72, 4, 7);
        coinRow(c, 88, 3, 5);
        coinRow(c, 112, 3, 8);
        foe(e, 16, 11); foe(e, 36, 11); foe(e, 50, 11); foe(e, 78, 11); foe(e, 97, 11);
        foe(e, 44, 11); foe(e, 126, 11);
        fx = 140;
      } else if (n === 2) {
        fill(g, 0, w - 1, 11, 12, 1);
        fill(g, 19, 20, 11, 12, 0);
        fill(g, 35, 36, 11, 12, 0);
        fill(g, 53, 54, 11, 12, 0);
        fill(g, 71, 72, 11, 12, 0);
        fill(g, 93, 94, 11, 12, 0);
        fill(g, 113, 114, 11, 12, 0);
        fill(g, 24, 26, 8, 8, 2);
        fill(g, 25, 25, 5, 5, 3);
        fill(g, 43, 46, 7, 7, 2);
        fill(g, 44, 44, 4, 4, 3);
        fill(g, 60, 62, 6, 6, 2);
        fill(g, 80, 84, 8, 8, 2);
        fill(g, 82, 82, 5, 5, 3);
        fill(g, 100, 103, 6, 6, 2);
        fill(g, 103, 103, 3, 3, 3);
        pipe(g, 12, 2); pipe(g, 48, 3); pipe(g, 88, 4); pipe(g, 126, 2);
        stairs(g, 132, 6, 1);
        fill(g, 138, 142, 4, 10, 0);
        coinRow(c, 18, 4, 8);
        coinRow(c, 34, 4, 7);
        coinRow(c, 52, 4, 8);
        coinRow(c, 70, 4, 6);
        coinRow(c, 92, 4, 7);
        coinRow(c, 112, 5, 8);
        coinRow(c, 120, 3, 10);
        foe(e, 15, 11); foe(e, 30, 11); foe(e, 44, 11); foe(e, 58, 11);
        foe(e, 63, 11); foe(e, 84, 11); foe(e, 98, 11); foe(e, 105, 11); foe(e, 122, 11);
        fx = 146;
      } else {
        fill(g, 0, w - 1, 11, 12, 1);
        fill(g, 16, 17, 11, 12, 0);
        fill(g, 28, 29, 11, 12, 0);
        fill(g, 42, 43, 11, 12, 0);
        fill(g, 59, 60, 11, 12, 0);
        fill(g, 75, 76, 11, 12, 0);
        fill(g, 91, 92, 11, 12, 0);
        fill(g, 105, 106, 11, 12, 0);
        fill(g, 123, 124, 11, 12, 0);
        fill(g, 20, 22, 7, 7, 2);
        fill(g, 21, 21, 4, 4, 3);
        fill(g, 35, 37, 5, 5, 2);
        fill(g, 50, 52, 8, 8, 2);
        fill(g, 51, 51, 5, 5, 3);
        fill(g, 66, 70, 6, 6, 2);
        fill(g, 68, 68, 3, 3, 3);
        fill(g, 84, 86, 7, 7, 2);
        fill(g, 96, 99, 5, 5, 2);
        fill(g, 97, 97, 2, 2, 3);
        fill(g, 113, 117, 8, 8, 2);
        pipe(g, 8, 2); pipe(g, 32, 3); pipe(g, 63, 2); pipe(g, 100, 3); pipe(g, 133, 4);
        stairs(g, 138, 7, 1);
        fill(g, 145, 152, 10, 10, 1);
        coinRow(c, 14, 4, 8);
        coinRow(c, 28, 3, 9);
        coinRow(c, 41, 5, 6);
        coinRow(c, 58, 4, 7);
        coinRow(c, 74, 5, 6);
        coinRow(c, 90, 4, 8);
        coinRow(c, 104, 5, 5);
        coinRow(c, 122, 4, 7);
        foe(e, 6, 11); foe(e, 22, 11); foe(e, 36, 11); foe(e, 53, 11);
        foe(e, 68, 11); foe(e, 85, 11); foe(e, 96, 11); foe(e, 116, 11);
        foe(e, 128, 11); foe(e, 142, 11); foe(e, 40, 11);
        fx = 158;
      }

      grid = g;
      cols = w;
      levelW = w * T;
      enemies = e;
      gems = c;
      flagX = fx * T;
      player.x = 3 * T;
      player.y = 11 * T - player.h;
      player.vx = 0; player.vy = 0; player.onGround = true; player.face = 1; player.anim = 0;
      camX = 0;
      timeLeft = n === 1 ? 220 : n === 2 ? 240 : 260;
      parts = [];
    }

    function reset() {
      level = 1; score = 0; coins = 0; lives = 3; state = 'play'; waitT = 0;
      player = { x: 0, y: 0, vx: 0, vy: 0, w: 22, h: 28, onGround: true, face: 1, anim: 0 };
      buildLevel(level);
      acc = 0; hud = '';
      api.setScore(0);
      api.setStatus('第 1 关 · 3 条命');
    }

    /* ---------- 方块查询 ---------- */
    function tile(c, r) {
      if (r < 0 || r >= ROWS) return r < 0 ? 0 : TILE.EMPTY;
      if (c < 0 || c >= cols) return TILE.GROUND; // 关卡左右边界当墙
      return grid[r][c];
    }
    function solid(c, r) { return SOLID[tile(c, r)]; }

    function bumpTile(c, r) {
      const v = tile(c, r);
      if (v === TILE.QBLOCK) {
        grid[r][c] = TILE.USED;
        coins++;
        score += 50;
        api.setScore(score);
        api.commit(score);
        api.sfx('eat');
        parts.push({ x: c * T + 16, y: r * T - 6, vx: 0, vy: -260, t: 500, kind: 'coin' });
      } else if (v === TILE.BRICK) {
        grid[r][c] = TILE.EMPTY;
        api.sfx('hit');
        for (let i = 0; i < 6; i++) {
          parts.push({
            x: c * T + 16, y: r * T + 16,
            vx: (Math.random() * 2 - 1) * 150, vy: -220 - Math.random() * 120,
            t: 600, kind: 'brick'
          });
        }
      }
    }

    /* ---------- 玩家 ---------- */
    function hurt() {
      if (state !== 'play') return;
      lives--;
      api.sfx('lose');
      if (lives <= 0) {
        state = 'over';
        api.setStatus('游戏结束 · 得分 ' + score + ' · 第 ' + level + ' 关');
        api.commit(score);
      } else {
        state = 'dead';
        waitT = 900;
        api.setStatus('失误 · 剩 ' + lives + ' 条命');
      }
    }

    function physics(dt) {
      const p = player;
      const f = dt / 1000;
      const accel = 1800, fric = 1500, maxRun = 260;

      let dir = 0;
      if (keys.left) dir -= 1;
      if (keys.right) dir += 1;
      if (dir !== 0) {
        p.vx += dir * accel * f;
        p.face = dir;
      } else if (p.onGround) {
        const s = Math.sign(p.vx);
        p.vx -= s * fric * f;
        if (Math.sign(p.vx) !== s) p.vx = 0;
      }
      p.vx = Math.max(-maxRun, Math.min(maxRun, p.vx));

      coyote = p.onGround ? 0.1 : Math.max(0, coyote - f);
      if (jumpPressed) jumpBuf = 0.12; else jumpBuf = Math.max(0, jumpBuf - f);
      if (jumpBuf > 0 && (p.onGround || coyote > 0)) {
        p.vy = -730;
        p.onGround = false;
        coyote = 0;
        jumpBuf = 0;
        api.sfx('click');
      }
      if (!jumpHeld && p.vy < -230) p.vy = -230;

      p.vy = Math.min(1000, p.vy + 1900 * f);

      // X 轴
      p.x += p.vx * f;
      let c0 = Math.floor(p.x / T), c1 = Math.floor((p.x + p.w - 1) / T);
      let r0 = Math.floor(p.y / T), r1 = Math.floor((p.y + p.h - 1) / T);
      if (p.vx > 0) {
        for (let r = r0; r <= r1; r++) if (solid(c1, r)) { p.x = c1 * T - p.w; p.vx = 0; break; }
      } else if (p.vx < 0) {
        for (let r = r0; r <= r1; r++) if (solid(c0, r)) { p.x = (c0 + 1) * T; p.vx = 0; break; }
      }
      p.x = Math.max(0, Math.min(levelW - p.w, p.x));

      // Y 轴
      p.y += p.vy * f;
      c0 = Math.floor(p.x / T); c1 = Math.floor((p.x + p.w - 1) / T);
      r0 = Math.floor(p.y / T); r1 = Math.floor((p.y + p.h - 1) / T);
      if (p.vy > 0) {
        for (let c = c0; c <= c1; c++) {
          if (solid(c, r1)) {
            p.y = r1 * T - p.h;
            p.vy = 0;
            p.onGround = true;
            break;
          }
        }
      } else if (p.vy < 0) {
        for (let c = c0; c <= c1; c++) {
          if (solid(c, r0)) {
            p.y = (r0 + 1) * T;
            p.vy = 0;
            bumpTile(c, r0);
            break;
          }
        }
      }

      // 是否还站在地上
      if (p.vy >= 0) {
        const below = Math.floor((p.y + p.h + 1) / T);
        let stand = false;
        for (let c = c0; c <= c1; c++) if (solid(c, below)) { stand = true; break; }
        p.onGround = stand;
      }

      p.anim += Math.abs(p.vx) * f * 0.14;

      // 掉出画面
      if (p.y > H + 60) hurt();

      // 吃金币
      for (const g of gems) {
        if (g.got) continue;
        if (Math.abs(g.x - (p.x + p.w / 2)) < 24 && Math.abs(g.y - (p.y + p.h / 2)) < 26) {
          g.got = true;
          coins++;
          score += 50;
          api.setScore(score);
          api.commit(score);
          api.sfx('eat');
        }
      }
    }

    function stepEnemies(dt) {
      const f = dt / 1000;
      for (const e of enemies) {
        if (e.dead) continue;
        e.ph += dt / 1000;
        const nx = e.x + e.vx * f;
        const c = Math.floor((e.vx > 0 ? nx + e.w : nx) / T);
        const rFoot = Math.floor((e.y + e.h - 2) / T);
        const rMid = Math.floor((e.y + 6) / T);
        let blocked = solid(c, rMid);
        if (!solid(c, Math.floor((e.y + e.h + 4) / T)) && !blocked) blocked = true; // 到边缘转身
        e.x = blocked ? e.x : nx;
        if (blocked) e.vx = -e.vx;

        // 与玩家
        if (Math.abs(e.x - player.x) < 44 && Math.abs(e.y - player.y) < 40) {
          const overlapX = (player.x + player.w > e.x + 3) && (player.x < e.x + e.w - 3);
          const overlapY = (player.y + player.h > e.y + 2) && (player.y < e.y + e.h - 2);
          if (overlapX && overlapY) {
            const feet = player.y + player.h;
            if (player.vy > 60 && feet < e.y + 16) {
              e.dead = 600;
              player.vy = -430;
              score += 100;
              api.setScore(score);
              api.commit(score);
              api.sfx('win');
              for (let i = 0; i < 5; i++) {
                parts.push({ x: e.x + 12, y: e.y + 10, vx: (Math.random() * 2 - 1) * 130, vy: -160 - Math.random() * 90, t: 420, kind: 'tiny' });
              }
            } else if (state === 'play') {
              hurt();
            }
          }
        }
      }
      enemies = enemies.filter(e => !e.dead);
    }

    function stepParts(dt) {
      const f = dt / 1000;
      for (const p of parts) {
        p.x += p.vx * f;
        p.y += p.vy * f;
        p.vy += 1200 * f;
        p.t -= dt;
      }
      parts = parts.filter(p => p.t > 0);
    }

    let keys = { left: false, right: false };
    let jumpPressed = false, jumpHeld = false, coyote = 0, jumpBuf = 0;

    function update(dt) {
      if (state === 'over' || state === 'win') return;
      const f = dt / 1000;
      stepParts(dt);

      if (state === 'clear') {
        jumpPressed = false;
        waitT -= dt;
        player.vx = 90;
        player.x += 90 * f;
        if (waitT <= 0) {
          level++;
          if (level > 3) {
            state = 'win';
            api.setStatus('通关 · 总得分 ' + score);
            api.commit(score);
            api.sfx('win');
          } else {
            state = 'play';
            buildLevel(level);
            api.setStatus('第 ' + level + ' 关 · 剩 ' + lives + ' 条命');
          }
        }
        return;
      }

      if (state === 'dead') {
        jumpPressed = false;
        waitT -= dt;
        if (waitT <= 0) {
          state = 'play';
          buildLevel(level);
        }
        return;
      }

      timeLeft -= f;
      if (timeLeft <= 0) { hurt(); return; }

      physics(dt);
      stepEnemies(dt);

      // 终点旗杆
      if (player.x + player.w > flagX) {
        state = 'clear';
        waitT = 1100;
        score += 1000;
        api.setScore(score);
        api.commit(score);
        api.sfx('win');
        api.setStatus('第 ' + level + ' 关通过 +1000');
        return;
      }

      // 摄像机
      const target = Math.max(0, Math.min(levelW - W, player.x - 300));
      camX += (target - camX) * Math.min(1, 8 * f);

      jumpPressed = false;

      acc += dt;
      if (acc > 220) {
        acc = 0;
        api.setStatus('第 ' + level + ' 关 · 金币 ' + coins + ' · 命 ' + lives + ' · ' + Math.ceil(timeLeft) + ' 秒');
      }
    }

    /* ---------- 绘制 ---------- */
    function drawBlock(x, y, v) {
      if (v === TILE.GROUND) {
        ctx.fillStyle = '#8b5a2b';
        ctx.fillRect(x, y, T, T);
        ctx.fillStyle = '#a9713a';
        ctx.fillRect(x + 2, y + 2, T - 4, T - 4);
        ctx.fillStyle = 'rgba(60,32,10,.22)';
        ctx.fillRect(x + 2, y + 2, T - 4, 5);
      } else if (v === TILE.BRICK) {
        ctx.fillStyle = '#b45309';
        ctx.fillRect(x, y, T, T);
        ctx.strokeStyle = 'rgba(30,10,0,.55)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, T - 2, T - 2);
        ctx.beginPath();
        ctx.moveTo(x, y + T / 2); ctx.lineTo(x + T, y + T / 2);
        ctx.moveTo(x + T / 2, y); ctx.lineTo(x + T / 2, y + T / 2);
        ctx.moveTo(x + T * 0.25, y + T / 2); ctx.lineTo(x + T * 0.25, y + T);
        ctx.moveTo(x + T * 0.75, y + T / 2); ctx.lineTo(x + T * 0.75, y + T);
        ctx.stroke();
      } else if (v === TILE.QBLOCK) {
        const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 320);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(x, y, T, T);
        ctx.fillStyle = 'rgba(255,240,180,' + (0.25 + pulse * 0.35) + ')';
        ctx.fillRect(x + 3, y + 3, T - 6, T - 6);
        ctx.fillStyle = '#78350f';
        ctx.font = 'bold 20px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('?', x + T / 2, y + 23);
      } else if (v === TILE.USED) {
        ctx.fillStyle = '#57534e';
        ctx.fillRect(x, y, T, T);
        ctx.fillStyle = '#78716c';
        ctx.fillRect(x + 3, y + 3, T - 6, T - 6);
      } else if (v === TILE.PIPE) {
        ctx.fillStyle = '#16a34a';
        ctx.fillRect(x, y, T, T);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(x + 4, y, T - 8, T);
        ctx.fillStyle = 'rgba(6,40,20,.35)';
        ctx.fillRect(x + T - 8, y, 6, T);
      }
    }

    function drawHero() {
      const p = player;
      const bob = p.onGround ? Math.sin(p.anim * 3.2) * 1.2 : 0;
      const x = p.x - camX, y = p.y + bob;
      ctx.save();
      ctx.translate(x + p.w / 2, y + p.h);
      ctx.scale(p.face, 1);
      // 影子
      ctx.fillStyle = 'rgba(0,0,0,.25)';
      ctx.beginPath();
      ctx.ellipse(0, 1, 12, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      // 腿
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(-8, -10, 6, 10);
      ctx.fillRect(2, -10, 6, 10);
      // 身体
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-9, -22, 18, 13);
      // 手臂
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(6, -20, 5, 10);
      // 头
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(0, -27, 8, 0, Math.PI * 2);
      ctx.fill();
      // 头盔 / 帽檐
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(0, -29, 8, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(0, -30, 11, 3);
      // 眼睛
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(4, -26, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function draw() {
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#1d4ed8');
      sky.addColorStop(0.55, '#60a5fa');
      sky.addColorStop(1, '#bae6fd');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // 云
      ctx.fillStyle = 'rgba(255,255,255,.75)';
      for (let i = 0; i < 7; i++) {
        const cx = ((i * 340 - camX * 0.28) % (W + 340)) - 170;
        const cy = 40 + (i % 3) * 42;
        ctx.beginPath();
        ctx.arc(cx, cy, 20, 0, Math.PI * 2);
        ctx.arc(cx + 24, cy + 5, 15, 0, Math.PI * 2);
        ctx.arc(cx - 22, cy + 6, 13, 0, Math.PI * 2);
        ctx.fill();
      }

      // 远山
      ctx.fillStyle = 'rgba(34,197,94,.55)';
      for (let i = 0; i < 10; i++) {
        const bx = ((i * 260 - camX * 0.45) % (W + 260)) - 130;
        ctx.beginPath();
        ctx.moveTo(bx, 352);
        ctx.lineTo(bx + 110, 232);
        ctx.lineTo(bx + 220, 352);
        ctx.closePath();
        ctx.fill();
      }

      // 方块
      const c0 = Math.max(0, Math.floor(camX / T) - 1);
      const c1 = Math.min(cols - 1, Math.ceil((camX + W) / T) + 1);
      for (let r = 0; r < ROWS; r++) {
        for (let c = c0; c <= c1; c++) {
          const v = grid[r][c];
          if (v) drawBlock(c * T - camX, r * T, v);
        }
      }

      // 金币
      for (const g of gems) {
        if (g.got) continue;
        const x = g.x - camX;
        if (x < -30 || x > W + 30) continue;
        const sq = Math.abs(Math.cos(performance.now() / 260 + g.x * 0.01));
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.ellipse(x, g.y + 12, 7 * sq + 1.5, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // 敌人
      for (const e of enemies) {
        if (e.dead) continue;
        const x = e.x - camX;
        if (x < -40 || x > W + 40) continue;
        const squash = e.dead ? 0.4 : 1;
        ctx.save();
        ctx.translate(x + e.w / 2, e.y + e.h);
        // 脚
        ctx.fillStyle = '#78350f';
        const step = Math.sin(e.ph * 6) * 3;
        ctx.fillRect(-9 + step, -4 * squash, 7, 5 * squash);
        ctx.fillRect(3 - step, -4 * squash, 7, 5 * squash);
        // 身体
        ctx.fillStyle = e.dead ? '#a16207' : '#b45309';
        ctx.beginPath();
        ctx.ellipse(0, -12 * squash, 12, 11 * squash, 0, 0, Math.PI * 2);
        ctx.fill();
        // 眼睛
        ctx.fillStyle = '#fff7ed';
        ctx.beginPath();
        ctx.arc(-4, -15 * squash, 3.4, 0, Math.PI * 2);
        ctx.arc(4, -15 * squash, 3.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#111827';
        ctx.beginPath();
        ctx.arc(-4 - 1.2, -15 * squash, 1.7, 0, Math.PI * 2);
        ctx.arc(4 - 1.2, -15 * squash, 1.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 旗杆
      const fx = flagX - camX;
      if (fx > -60 && fx < W + 120) {
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(fx, 100, 6, 252);
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.moveTo(fx + 6, 104);
        ctx.lineTo(fx + 54, 122);
        ctx.lineTo(fx + 6, 140);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(fx + 3, 96, 7, 0, Math.PI * 2);
        ctx.fill();
      }

      // 碎块
      for (const p of parts) {
        const a = Math.min(1, p.t / 400);
        ctx.globalAlpha = a;
        if (p.kind === 'coin') {
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.ellipse(p.x - camX, p.y, 6, 10, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'brick') {
          ctx.fillStyle = '#b45309';
          ctx.fillRect(p.x - camX - 5, p.y - 5, 10, 10);
        } else {
          ctx.fillStyle = '#fbbf24';
          ctx.fillRect(p.x - camX - 2, p.y - 2, 5, 5);
        }
        ctx.globalAlpha = 1;
      }

      drawHero();

      // HUD
      ctx.fillStyle = 'rgba(6,10,20,.5)';
      ctx.fillRect(12, 12, 300, 30);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 14px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('分数 ' + score, 24, 33);
      ctx.fillStyle = '#facc15';
      ctx.fillText('◉ ' + coins, 150, 33);
      ctx.fillStyle = '#f87171';
      ctx.fillText('♥ ' + Math.max(0, lives), 216, 33);
      ctx.fillStyle = '#93c5fd';
      ctx.textAlign = 'right';
      ctx.fillText(Math.ceil(timeLeft) + 's', W - 20, 33);

      if (state === 'clear') {
        ctx.fillStyle = 'rgba(4,10,24,.55)';
        ctx.fillRect(0, H / 2 - 54, W, 108);
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 30px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText('第 ' + level + ' 关通过！', W / 2, H / 2 + 4);
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '14px system-ui';
        ctx.fillText('+1000 分' + (level < 3 ? ' · 准备下一关' : ''), W / 2, H / 2 + 32);
      }
      if (state === 'dead') {
        ctx.fillStyle = 'rgba(4,10,24,.6)';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 26px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText('失误了', W / 2, H / 2 - 6);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '14px system-ui';
        ctx.fillText('剩 ' + lives + ' 条命 · 重新来这一关', W / 2, H / 2 + 22);
      }
      if (state === 'over' || state === 'win') {
        ctx.fillStyle = 'rgba(4,10,24,.78)';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = state === 'win' ? '#fbbf24' : '#f8fafc';
        ctx.font = 'bold 30px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText(state === 'win' ? '全部通关！' : '游戏结束', W / 2, H / 2 - 10);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '15px system-ui';
        ctx.fillText('得分 ' + score + ' · 金币 ' + coins + ' · 回车重来', W / 2, H / 2 + 24);
      }
    }

    api.pad(k => {
      if (k === 'left') keys.left = true;
      else if (k === 'right') keys.right = true;
      else if (k === 'act') { jumpPressed = true; jumpHeld = true; setTimeout(() => { jumpHeld = false; }, 220); }
    }, { left: 1, right: 1, act: 1 });

    canvas.addEventListener('pointerdown', e => {
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width * W;
      if (x < W * 0.3) keys.left = true;
      else if (x > W * 0.7) keys.right = true;
      else { jumpPressed = true; jumpHeld = true; }
    });
    canvas.addEventListener('pointerup', () => {
      keys.left = false; keys.right = false; jumpHeld = false;
    });
    canvas.addEventListener('pointerleave', () => {
      keys.left = false; keys.right = false; jumpHeld = false;
    });

    reset();

    return {
      tick(dt) { update(Math.min(40, dt)); draw(); },
      key(e) {
        const k = e.key.toLowerCase();
        if (e.repeat && (k === ' ' || k === 'arrowup' || k === 'w')) return;
        if (k === 'arrowleft' || k === 'a') keys.left = true;
        if (k === 'arrowright' || k === 'd') keys.right = true;
        if (k === ' ' || k === 'arrowup' || k === 'w') { jumpPressed = true; jumpHeld = true; }
        if (k === 'enter' && (state === 'over' || state === 'win')) reset();
      },
      keyup(e) {
        const k = e.key.toLowerCase();
        if (k === 'arrowleft' || k === 'a') keys.left = false;
        if (k === 'arrowright' || k === 'd') keys.right = false;
        if (k === ' ' || k === 'arrowup' || k === 'w') jumpHeld = false;
      },
      destroy() {}
    };
  }
});