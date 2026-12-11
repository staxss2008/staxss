/* 影塔战线 · Shadow Lane —— 单线 MOBA 原型
 * 原创英雄与美术，玩法类型致敬 DotA / 王者荣耀。纯前端，无依赖。
 * 结构：createGame() 只含逻辑（可在 Node 里跑），render() 只负责画。
 */
(function (root) {
  'use strict';

  const MAP = { w: 2400, h: 900, lane: 450, top: 175, bottom: 725 };
  const BASE = { blue: { x: 190, y: 450 }, red: { x: 2210, y: 450 } };
  const TEAM_COLOR = { blue: '#38bdf8', red: '#f87171' };

  const HEROES = [
    {
      id: 'blade', name: '赤刃', role: '力量', color: '#f59e0b',
      hp: 760, dmg: 64, range: 96, speed: 232, mp: 220, hpReg: 2.2, mpReg: 2.6,
      skills: [
        { key: 'Q', name: '突进斩', cd: 6.5, mp: 45, desc: '向前突进 280，途中敌人受 80 伤害' },
        { key: 'W', name: '旋风斩', cd: 9, mp: 55, desc: '周围 150 范围 70 伤害并减速 40%' },
        { key: 'E', name: '战吼', cd: 16, mp: 70, desc: '回复 30% 生命，5 秒内攻击 +50%' }
      ]
    },
    {
      id: 'mage', name: '霜语', role: '智力', color: '#a78bfa',
      hp: 560, dmg: 52, range: 400, speed: 222, mp: 340, hpReg: 1.6, mpReg: 4.2,
      skills: [
        { key: 'Q', name: '炽炎球', cd: 5, mp: 50, desc: '发射火球，命中 95 伤害（小范围溅射）' },
        { key: 'W', name: '寒霜新星', cd: 10, mp: 60, desc: '周围 170 范围 65 伤害并减速 50%' },
        { key: 'E', name: '湮灭', cd: 15, mp: 90, desc: '对 520 内最近敌人造成 210 伤害' }
      ]
    },
    {
      id: 'ranger', name: '追风', role: '敏捷', color: '#34d399',
      hp: 600, dmg: 58, range: 360, speed: 245, mp: 250, hpReg: 1.9, mpReg: 3.0,
      skills: [
        { key: 'Q', name: '穿云箭', cd: 6, mp: 40, desc: '直线穿透，命中敌人各受 105 伤害' },
        { key: 'W', name: '疾风步', cd: 12, mp: 50, desc: '3.5 秒内移速 +85%，并免疫减速' },
        { key: 'E', name: '致命射击', cd: 14, mp: 70, desc: '600 内单体 190 伤害，若目标低于 35% 生命则翻倍' }
      ]
    }
  ];

  const ITEMS = [
    { id: 'belt', name: '蛮力腰带', cost: 520, desc: '+220 生命上限', apply: h => { h.maxHp += 220; h.hp += 220; } },
    { id: 'boots', name: '疾行战靴', cost: 460, desc: '+45 移速', apply: h => { h.speed += 45; } },
    { id: 'sword', name: '锋利长剑', cost: 600, desc: '+20 攻击力', apply: h => { h.dmg += 20; } },
    { id: 'staff', name: '秘法法杖', cost: 560, desc: '+120 法力、+2 回蓝', apply: h => { h.maxMp += 120; h.mp += 120; h.mpReg += 2; } },
    { id: 'guard', name: '守护护腕', cost: 640, desc: '受到伤害 -12%', apply: h => { h.dr = Math.min(0.5, h.dr + 0.12); } },
    { id: 'orb', name: '血精石', cost: 700, desc: '+3 生命回复 / 秒', apply: h => { h.hpReg += 3; } }
  ];

  let uid = 1;

  function makeHero(heroId, team) {
    const d = HEROES.find(h => h.id === heroId) || HEROES[0];
    const b = BASE[team];
    return {
      id: uid++, kind: 'hero', team, def: d,
      name: d.name, color: d.color,
      x: b.x + (team === 'blue' ? 40 : -40), y: b.y,
      r: 17, hp: d.hp, maxHp: d.hp, mp: d.mp, maxMp: d.mp,
      dmg: d.dmg, range: d.range, speed: d.speed, baseSpeed: d.speed,
      hpReg: d.hpReg, mpReg: d.mpReg, dr: 0,
      atkCd: 0, atkMax: 0.85, alive: true, respawn: 0, facing: team === 'blue' ? 1 : -1,
      level: 1, xp: 0, gold: 320, kills: 0, deaths: 0,
      cds: [0, 0, 0], buff: { atk: 0, slow: 0, haste: 0, immuneSlow: false },
      items: [], bought: {}, recall: 0, lastHit: 0
    };
  }

  function makeTower(team, x, y, isAncient) {
    return {
      id: uid++, kind: isAncient ? 'ancient' : 'tower', team, x, y,
      r: isAncient ? 42 : 26,
      hp: isAncient ? 2600 : 1500, maxHp: isAncient ? 2600 : 1500,
      dmg: isAncient ? 70 : 55, range: isAncient ? 330 : 300,
      atkCd: 0, atkMax: 1.15, alive: true
    };
  }

  function makeCreep(team, ranged) {
    const b = BASE[team];
    return {
      id: uid++, kind: 'creep', team, ranged,
      x: b.x + (team === 'blue' ? 70 : -70) + (Math.random() * 60 - 30),
      y: MAP.lane + (Math.random() * 90 - 45),
      r: ranged ? 11 : 13,
      hp: ranged ? 150 : 205, maxHp: ranged ? 150 : 205,
      dmg: ranged ? 16 : 20, range: ranged ? 210 : 80,
      speed: 105, atkCd: 0, atkMax: ranged ? 1.2 : 1.0, alive: true,
      xp: ranged ? 26 : 32, gold: ranged ? 32 : 38, laneY: MAP.lane
    };
  }

  function createGame(opts) {
    opts = opts || {};
    const g = {
      t: 0, state: 'play', winner: null,
      units: [], projectiles: [], numbers: [], particles: [],
      waveT: 6, waveNo: 0, msg: '', msgT: 0, autoPlayer: !!opts.autoPlayer,
      player: null, enemy: null, shopOpen: false
    };
    g.player = makeHero(opts.heroId || 'blade', 'blue');
    g.enemy = makeHero(opts.enemyHeroId || pickEnemy(opts.heroId), 'red');
    g.units.push(g.player, g.enemy);
    g.units.push(makeTower('blue', 740, MAP.lane, false), makeTower('red', 1660, MAP.lane, false));
    g.units.push(makeTower('blue', BASE.blue.x + 90, MAP.lane, true), makeTower('red', BASE.red.x - 90, MAP.lane, true));
    g.player.teamUnits = g.units.filter(u => u.team === 'blue');
    return g;
  }

  function pickEnemy(heroId) {
    const pool = ['blade', 'mage', 'ranger'].filter(h => h !== (heroId || 'blade'));
    return pool[Math.floor(Math.random() * pool.length)];
  }

  /* ---------------- 工具 ---------------- */
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const alive = u => u.alive && u.hp > 0;

  function enemiesOf(g, team) {
    return g.units.filter(u => u.team !== team && alive(u));
  }

  function nearest(g, from, list, maxD) {
    let best = null, bd = maxD == null ? Infinity : maxD;
    for (const u of list) {
      const d = dist(from, u);
      if (d < bd) { bd = d; best = u; }
    }
    return best;
  }

  function addNumber(g, x, y, txt, color) {
    g.numbers.push({ x, y, txt, color: color || '#fff', t: 0.9 });
  }

  function hurt(g, target, amount, source) {
    if (!alive(target)) return 0;
    let dmg = amount;
    if (target.kind === 'hero') dmg *= (1 - (target.dr || 0));
    if ((target.kind === 'tower' || target.kind === 'ancient') && source && source.kind === 'creep') dmg *= 0.6;
    if (target.kind === 'ancient' && g.units.some(u => u.kind === 'tower' && u.team === target.team && alive(u))) dmg *= 0.35;
    target.hp -= dmg;
    addNumber(g, target.x, target.y - (target.r || 12) - 6, Math.round(dmg), target.kind === 'hero' ? '#fde68a' : '#e2e8f0');
    if (target.hp <= 0) kill(g, target, source);
    return dmg;
  }

  function kill(g, u, source) {
    u.hp = 0; u.alive = false;
    const killerTeam = source ? source.team : (u.team === 'blue' ? 'red' : 'blue');
    const byHero = source && source.kind === 'hero';

    if (u.kind === 'hero') {
      u.deaths++;
      u.respawn = 8 + u.level * 1.2;
      if (byHero && source !== u) { source.kills++; source.gold += 260; grantXp(source, 220); }
      addNumber(g, u.x, u.y - 30, '击杀 ' + u.name, TEAM_COLOR[killerTeam]);
      g.msg = (byHero ? source.name : '小兵') + ' 击杀了 ' + u.name; g.msgT = 3;
      return;
    }
    if (u.kind === 'creep') {
      // 补刀：只有最后一击的英雄拿钱
      if (byHero) {
        source.gold += u.gold; grantXp(source, u.xp);
        addNumber(g, u.x, u.y - 18, '+' + u.gold, '#fbbf24');
      } else {
        const helper = nearest(g, u, g.units.filter(h => h.kind === 'hero' && h.team === killerTeam && alive(h)), 700);
        if (helper) grantXp(helper, u.xp);
      }
      return;
    }
    // 塔 / 基地
    const reward = u.kind === 'ancient' ? 0 : 180;
    const h = nearest(g, u, g.units.filter(x => x.kind === 'hero' && x.team === killerTeam && alive(x)), 900);
    if (h && reward) h.gold += reward;
    if (u.kind === 'ancient') {
      g.state = killerTeam === 'blue' ? 'win' : 'lose';
      g.winner = killerTeam;
      g.msg = killerTeam === 'blue' ? '敌方水晶告破，胜利！' : '我方水晶被摧毁，失败';
      g.msgT = 9;
    } else {
      g.msg = (killerTeam === 'blue' ? '我方' : '敌方') + '防御塔被摧毁'; g.msgT = 3;
      for (let i = 0; i < 14; i++) g.particles.push({ x: u.x, y: u.y, vx: (Math.random() * 2 - 1) * 160, vy: (Math.random() * 2 - 1) * 160, t: 0.9, color: TEAM_COLOR[u.team] });
    }
  }

  function grantXp(h, xp) {
    if (!h) return;
    h.xp += xp;
    while (h.level < 12 && h.xp >= 100 + h.level * 85) {
      h.xp -= 100 + h.level * 85;
      h.level++;
      h.maxHp += 90; h.hp += 90;
      h.maxMp += 40; h.mp += 40;
      h.dmg += 6;
    }
  }

  /* ---------------- 技能 ---------------- */
  function castSkill(g, h, idx) {
    if (!alive(h) || h.cds[idx] > 0) return false;
    const s = h.def.skills[idx];
    if (h.mp < s.mp) return false;
    const team = h.team;
    const foes = enemiesOf(g, team);
    const dir = h.facing >= 0 ? 1 : -1;

    if (h.def.id === 'blade') {
      if (idx === 0) {
        // 突进斩
        const from = { x: h.x, y: h.y };
        h.x = clamp(h.x + dir * 280, 40, MAP.w - 60);
        for (const f of foes) {
          if (dist(f, h) < 110 || pointSeg(f, from, h) < 70) hurt(g, f, 80 + h.dmg * 0.4, h);
        }
        for (let i = 0; i < 8; i++) g.particles.push({ x: h.x - dir * i * 14, y: h.y, vx: -dir * 60, vy: 0, t: 0.3, color: h.color });
      } else if (idx === 1) {
        for (const f of foes) if (dist(f, h) < 150 + (f.r || 10)) { hurt(g, f, 70 + h.dmg * 0.5, h); slow(f, 0.4, 2); }
        for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; g.particles.push({ x: h.x, y: h.y, vx: Math.cos(a) * 220, vy: Math.sin(a) * 220, t: 0.45, color: h.color }); }
      } else {
        h.hp = Math.min(h.maxHp, h.hp + h.maxHp * 0.3);
        h.buff.atk = 5; h.buff.atkMul = 0.5;
        addNumber(g, h.x, h.y - 34, '战吼', '#fbbf24');
      }
    } else if (h.def.id === 'mage') {
      if (idx === 0) {
        g.projectiles.push({ x: h.x, y: h.y, vx: dir * 620, vy: 0, dmg: 95 + h.dmg * 0.35, team, owner: h, r: 9, life: 1.4, kind: 'fire', aoe: 70 });
      } else if (idx === 1) {
        for (const f of foes) if (dist(f, h) < 170 + (f.r || 10)) { hurt(g, f, 65 + h.dmg * 0.4, h); slow(f, 0.5, 2.6); }
        for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; g.particles.push({ x: h.x, y: h.y, vx: Math.cos(a) * 240, vy: Math.sin(a) * 240, t: 0.5, color: '#93c5fd' }); }
      } else {
        const t = nearest(g, h, foes, 520);
        if (!t) return false;
        hurt(g, t, 210 + h.dmg, h);
        for (let i = 0; i < 10; i++) g.particles.push({ x: t.x, y: t.y, vx: (Math.random() * 2 - 1) * 180, vy: (Math.random() * 2 - 1) * 180, t: 0.5, color: '#c4b5fd' });
      }
    } else {
      if (idx === 0) {
        for (const f of foes) {
          const d = dist(f, h);
          if (d < 620 && Math.sign(f.x - h.x) === dir && Math.abs(f.y - h.y) < 46) hurt(g, f, 105 + h.dmg * 0.5, h);
        }
        g.projectiles.push({ x: h.x, y: h.y, vx: dir * 900, vy: 0, dmg: 0, team, owner: h, r: 6, life: 0.7, kind: 'arrow' });
      } else if (idx === 1) {
        h.buff.haste = 3.5; h.buff.immuneSlow = true;
        addNumber(g, h.x, h.y - 32, '疾风', '#34d399');
      } else {
        const t = nearest(g, h, foes, 600);
        if (!t) return false;
        const dmg = 190 + h.dmg * 0.6;
        hurt(g, t, t.hp < t.maxHp * 0.35 ? dmg * 2 : dmg, h);
      }
    }
    h.mp -= s.mp;
    h.cds[idx] = s.cd;
    return true;
  }

  function slow(u, amount, dur) {
    if (u.kind === 'hero' && u.buff.immuneSlow) return;
    u.slowAmt = Math.max(u.slowAmt || 0, amount);
    u.slowT = Math.max(u.slowT || 0, dur);
  }

  function pointSeg(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const len = dx * dx + dy * dy || 1;
    let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / len;
    t = clamp(t, 0, 1);
    return Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t));
  }

  /* ---------------- 每一帧 ---------------- */
  function tick(g, dt, input) {
    if (g.state !== 'play') { updateFx(g, dt); return; }
    g.t += dt;
    if (g.msgT > 0) g.msgT -= dt;

    // 兵线
    g.waveT -= dt;
    if (g.waveT <= 0) {
      g.waveT = 20; g.waveNo++;
      for (const team of ['blue', 'red']) {
        for (let i = 0; i < 4; i++) g.units.push(makeCreep(team, false));
        g.units.push(makeCreep(team, true));
      }
    }

    // 玩家输入
    const p = g.player;
    if (alive(p)) {
      const mv = g.autoPlayer || !input ? aiMove(g, p, dt) : input.move;
      if (mv && (mv.x || mv.y)) {
        const sp = effectiveSpeed(p) * dt;
        p.x = clamp(clampAdvance(g, p, p.x + mv.x * sp), 40, MAP.w - 40);
        p.y = clamp(p.y + mv.y * sp, MAP.top, MAP.bottom);
        if (Math.abs(mv.x) > 0.15) p.facing = mv.x > 0 ? 1 : -1;
      }
      p.wantAttack = true;
      if (g.autoPlayer) aiCast(g, p);
      if (input && input.skills) {
        for (let i = 0; i < 3; i++) if (input.skills[i]) castSkill(g, p, i);
        if (input.recall) startRecall(g, p);
      }
    } else {
      p.respawn -= dt;
      if (p.respawn <= 0) respawnHero(g, p);
    }

    // 敌方英雄 AI
    aiHero(g, g.enemy, dt);

    // 小兵 AI
    for (const u of g.units) {
      if (u.kind !== 'creep' || !alive(u)) continue;
      const foes = enemiesOf(g, u.team);
      const tgt = nearest(g, u, foes, 230);
      if (tgt && dist(u, tgt) <= u.range + (tgt.r || 10)) attack(g, u, tgt, dt);
      else {
        const go = tgt || { x: BASE[u.team === 'blue' ? 'red' : 'blue'].x, y: u.laneY };
        moveToward(g, u, go, dt);
      }
    }

    // 塔
    for (const u of g.units) {
      if ((u.kind !== 'tower' && u.kind !== 'ancient') || !alive(u)) continue;
      u.atkCd -= dt;
      const foes = enemiesOf(g, u.team).filter(f => dist(u, f) <= u.range);
      // 优先小兵
      const tgt = foes.filter(f => f.kind === 'creep').sort((a, b) => dist(u, a) - dist(u, b))[0] || foes[0];
      if (tgt && u.atkCd <= 0) {
        u.atkCd = u.atkMax;
        hurt(g, tgt, u.dmg, u);
        g.projectiles.push({ x: u.x, y: u.y - 30, vx: (tgt.x - u.x) * 1.7, vy: (tgt.y - u.y) * 1.7, dmg: 0, team: u.team, owner: u, r: 7, life: 0.5, kind: 'bolt' });
      }
    }

    // 玩家英雄的自动攻击
    if (alive(p)) {
      p.atkCd -= dt;
      const tgt = nearest(g, p, enemiesOf(g, p.team), p.range + 18);
      if (tgt && p.atkCd <= 0) {
        p.atkCd = p.atkMax;
        hurt(g, tgt, heroDmg(p), p);
        g.projectiles.push({ x: p.x, y: p.y - 10, vx: (tgt.x - p.x) * 2, vy: (tgt.y - p.y) * 2, dmg: 0, team: p.team, owner: p, r: 5, life: 0.3, kind: p.def.range > 200 ? 'arrow' : 'slash' });
      }
    }

    // 敌方英雄自动攻击
    const e = g.enemy;
    if (alive(e)) {
      e.atkCd -= dt;
      const tgt = nearest(g, e, enemiesOf(g, e.team), e.range + 18);
      if (tgt && e.atkCd <= 0) {
        e.atkCd = e.atkMax;
        hurt(g, tgt, heroDmg(e), e);
      }
    }

    // 投射物
    for (const pr of g.projectiles) {
      pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.life -= dt;
      if (pr.dmg > 0) {
        const hit = enemiesOf(g, pr.team).find(f => dist(f, pr) < (f.r || 10) + pr.r);
        if (hit) {
          hurt(g, hit, pr.dmg, pr.owner);
          if (pr.aoe) for (const f of enemiesOf(g, pr.team)) if (dist(f, hit) < pr.aoe) hurt(g, f, pr.dmg * 0.4, pr.owner);
          pr.life = 0;
          for (let i = 0; i < 6; i++) g.particles.push({ x: pr.x, y: pr.y, vx: (Math.random() * 2 - 1) * 150, vy: (Math.random() * 2 - 1) * 150, t: 0.4, color: '#fdba74' });
        }
      }
    }
    g.projectiles = g.projectiles.filter(pr => pr.life > 0);

    // 状态与冷却
    for (const u of g.units) {
      if (u.kind !== 'hero') continue;
      for (let i = 0; i < 3; i++) if (u.cds[i] > 0) u.cds[i] = Math.max(0, u.cds[i] - dt);
      if (u.buff.atk > 0) u.buff.atk -= dt; else u.buff.atkMul = 0;
      if (u.buff.haste > 0) { u.buff.haste -= dt; if (u.buff.haste <= 0) u.buff.immuneSlow = false; }
      if (u.slowT > 0) { u.slowT -= dt; if (u.slowT <= 0) u.slowAmt = 0; }
      if (alive(u)) {
        const inBase = dist(u, BASE[u.team]) < 170;
        u.hp = Math.min(u.maxHp, u.hp + (inBase ? u.maxHp * 0.14 : u.hpReg) * dt);
        u.mp = Math.min(u.maxMp, u.mp + (inBase ? u.maxMp * 0.16 : u.mpReg) * dt);
        if (u.recall > 0) { u.recall -= dt; if (u.recall <= 0) { u.x = BASE[u.team].x; u.y = BASE[u.team].y; u.recall = 0; } }
      }
    }

    // 清理尸体类的小兵
    g.units = g.units.filter(u => u.kind === 'hero' || u.alive);

    updateFx(g, dt);
  }

  function updateFx(g, dt) {
    for (const n of g.numbers) { n.t -= dt; n.y -= 26 * dt; }
    g.numbers = g.numbers.filter(n => n.t > 0);
    for (const p of g.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.96; p.vy *= 0.96; p.t -= dt; }
    g.particles = g.particles.filter(p => p.t > 0);
  }

  function heroDmg(h) {
    return h.dmg * (1 + (h.buff.atk > 0 ? (h.buff.atkMul || 0) : 0));
  }

  function effectiveSpeed(u) {
    let s = u.speed || 100;
    if (u.buff && u.buff.haste > 0) s *= 1.85;
    if (u.slowT > 0) s *= (1 - (u.slowAmt || 0));
    return s;
  }

  function moveToward(g, u, target, dt) {
    const dx = target.x - u.x, dy = target.y - u.y;
    const d = Math.hypot(dx, dy) || 1;
    const sp = effectiveSpeed(u) * dt;
    u.x = clamp(u.x + dx / d * sp, 40, MAP.w - 40);
    u.y = clamp(u.y + dy / d * sp, MAP.top, MAP.bottom);
  }

  function attack(g, u, tgt, dt) {
    u.atkCd -= dt;
    if (u.atkCd > 0) return;
    u.atkCd = u.atkMax;
    hurt(g, tgt, u.dmg, u);
  }

  function startRecall(g, h) {
    if (!alive(h) || h.recall > 0) return;
    h.recall = 4;
    addNumber(g, h.x, h.y - 30, '回城中…', '#93c5fd');
  }

  function respawnHero(g, h) {
    h.alive = true;
    h.hp = h.maxHp; h.mp = h.maxMp;
    h.x = BASE[h.team].x; h.y = BASE[h.team].y;
    h.xp = Math.max(0, h.xp);
    addNumber(g, h.x, h.y - 30, '复活', TEAM_COLOR[h.team]);
  }

  /* ---------------- AI ---------------- */
  // 电脑英雄不许越过敌方还活着的塔，避免无脑冲塔送死
  function clampAdvance(g, h, x) {
    const t = g.units.find(u => u.kind === 'tower' && u.team !== h.team && alive(u));
    if (!t) return x;
    return h.team === 'blue' ? Math.min(x, t.x - 110) : Math.max(x, t.x + 110);
  }

  function aiMove(g, h) {
    const foes = enemiesOf(g, h.team);
    const base = BASE[h.team];
    if (h.hp < h.maxHp * 0.26) return norm(base.x - h.x, base.y - h.y);

    const foeHero = nearest(g, h, foes.filter(u => u.kind === 'hero'), 430);
    if (foeHero) {
      const d = dist(h, foeHero);
      if (d < h.range * 1.05) {
        if (d < h.range * 0.5) return norm(h.x - foeHero.x, h.y - foeHero.y);
        return norm(foeHero.x - h.x, foeHero.y - h.y);
      }
    }

    const struct = nearest(g, h, foes.filter(u => u.kind === 'tower' || u.kind === 'ancient'), 900);
    const tanked = struct ? g.units.some(u => u.kind === 'creep' && u.team === h.team && alive(u) && dist(u, struct) < 340) : false;
    const creepThreat = g.units.filter(u => u.kind === 'creep' && u.team !== h.team && alive(u) && dist(u, h) < 150).length;
    if (h.hp < h.maxHp * 0.62 && creepThreat >= 3) return norm(base.x - h.x, base.y - h.y);
    if (struct && tanked) {
      if (dist(h, struct) > h.range * 0.85) return norm(struct.x - h.x, struct.y - h.y);
      return { x: 0, y: Math.sin(g.t * 2) * 0.2 };
    }

    const foeCreep = nearest(g, h, foes.filter(u => u.kind === 'creep'), 430);
    if (foeCreep) {
      if (dist(h, foeCreep) > h.range * 0.8) return norm(foeCreep.x - h.x, foeCreep.y - h.y);
      return { x: 0, y: Math.sin(g.t * 2) * 0.2 };
    }

    const front = g.units.filter(u => u.kind === 'creep' && u.team === h.team && alive(u))
      .sort((a, b) => (h.team === 'blue' ? b.x - a.x : a.x - b.x))[0];
    if (front && Math.abs(front.x - h.x) > 150) return norm(front.x - h.x, front.y - h.y);

    const eb = BASE[h.team === 'blue' ? 'red' : 'blue'];
    return norm(eb.x - h.x, eb.y - h.y);
  }

  function aiHero(g, h, dt) {
    if (!alive(h)) {
      h.respawn -= dt;
      if (h.respawn <= 0) respawnHero(g, h);
      return;
    }
    const mv = aiMove(g, h, dt);
    const sp = effectiveSpeed(h) * dt;
    h.x = clamp(clampAdvance(g, h, h.x + mv.x * sp), 40, MAP.w - 40);
    h.y = clamp(h.y + mv.y * sp, MAP.top, MAP.bottom);
    if (Math.abs(mv.x) > 0.2) h.facing = mv.x > 0 ? 1 : -1;

    const foes = enemiesOf(g, h.team);
    const near = foes.filter(f => dist(f, h) < 480);
    if (near.length && h.mp > h.maxMp * 0.25) aiCast(g, h);
  }

  // 电脑操作英雄时按英雄特性放技能，供 autoPlayer 与敌方 AI 共用
  function aiCast(g, h) {
    const foe = nearest(g, h, enemiesOf(g, h.team), 580);
    if (!foe) return false;
    const d = dist(h, foe);
    const low = h.hp < h.maxHp * 0.42;
    if (h.def.id === 'blade') {
      if (low && castSkill(g, h, 2)) return true;
      if (d < 145 && castSkill(g, h, 1)) return true;
      if (d > 120 && d < 380 && castSkill(g, h, 0)) return true;
    } else if (h.def.id === 'mage') {
      if (d < 175 && castSkill(g, h, 1)) return true;
      if (d < 420 && castSkill(g, h, 0)) return true;
      if (d < 520 && castSkill(g, h, 2)) return true;
    } else {
      if (d < 600 && castSkill(g, h, 2)) return true;
      if (d < 560 && Math.abs(foe.y - h.y) < 44 && castSkill(g, h, 0)) return true;
      if (h.hp < h.maxHp * 0.65 && castSkill(g, h, 1)) return true;
    }
    return false;
  }

  function norm(x, y) {
    const d = Math.hypot(x, y) || 1;
    return { x: x / d, y: y / d };
  }

  /* ---------------- 渲染 ---------------- */
  function render(ctx, g, view) {
    const vw = view.w, vh = view.h;
    const camX = clamp(g.player.x - vw / 2, 0, Math.max(0, MAP.w - vw));
    const camY = clamp(g.player.y - vh / 2, 0, Math.max(0, MAP.h - vh));
    ctx.save();
    ctx.translate(-camX, -camY);

    // 地面
    const grd = ctx.createLinearGradient(0, 0, 0, MAP.h);
    grd.addColorStop(0, '#0b1220'); grd.addColorStop(0.5, '#111c2e'); grd.addColorStop(1, '#0b1220');
    ctx.fillStyle = grd;
    ctx.fillRect(camX, camY, vw, vh);

    // 河道 / 路
    ctx.fillStyle = 'rgba(56,189,248,0.05)';
    ctx.fillRect(0, MAP.lane - 150, MAP.w, 300);
    ctx.strokeStyle = 'rgba(148,163,184,0.16)';
    ctx.lineWidth = 2;
    ctx.setLineDash([16, 12]);
    ctx.beginPath(); ctx.moveTo(0, MAP.lane); ctx.lineTo(MAP.w, MAP.lane); ctx.stroke();
    ctx.setLineDash([]);

    // 战场边界之外的暗色地形，避免大片空白
    ctx.fillStyle = 'rgba(2,6,23,0.55)';
    ctx.fillRect(0, 0, MAP.w, MAP.top);
    ctx.fillRect(0, MAP.bottom, MAP.w, MAP.h - MAP.bottom);
    ctx.strokeStyle = 'rgba(148,163,184,0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, MAP.top); ctx.lineTo(MAP.w, MAP.top);
    ctx.moveTo(0, MAP.bottom); ctx.lineTo(MAP.w, MAP.bottom);
    ctx.stroke();
    ctx.fillStyle = 'rgba(148,163,184,0.10)';
    for (let gx = 60; gx < MAP.w; gx += 110) {
      for (let gy = 40; gy < MAP.h; gy += 110) {
        if (gy > MAP.top - 20 && gy < MAP.bottom + 20) continue;
        ctx.fillRect(gx, gy, 2, 2);
      }
    }

    // 双方基地
    for (const team of ['blue', 'red']) {
      const b = BASE[team];
      ctx.fillStyle = team === 'blue' ? 'rgba(56,189,248,0.10)' : 'rgba(248,113,113,0.10)';
      ctx.beginPath(); ctx.arc(b.x, b.y, 165, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = team === 'blue' ? 'rgba(56,189,248,0.35)' : 'rgba(248,113,113,0.35)';
      ctx.stroke();
    }

    // 障碍装饰
    ctx.fillStyle = 'rgba(30,41,59,0.85)';
    for (let i = 0; i < 14; i++) {
      const x = 260 + i * 140, y = i % 2 ? MAP.top + 40 : MAP.bottom - 40;
      ctx.beginPath(); ctx.ellipse(x, y, 46, 22, 0, 0, Math.PI * 2); ctx.fill();
    }

    // 单位
    const order = { ancient: 0, tower: 1, creep: 2, hero: 3 };
    const list = g.units.slice().sort((a, b) => order[a.kind] - order[b.kind]);
    for (const u of list) {
      if (!alive(u)) continue;
      if (u.x < camX - 80 || u.x > camX + vw + 80) continue;
      drawUnit(ctx, u, g);
    }

    // 投射物
    for (const pr of g.projectiles) {
      ctx.fillStyle = pr.kind === 'fire' ? '#fb923c' : pr.kind === 'bolt' ? TEAM_COLOR[pr.team] : '#e2e8f0';
      ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2); ctx.fill();
    }

    // 粒子
    for (const p of g.particles) {
      ctx.globalAlpha = Math.max(0, p.t);
      ctx.fillStyle = p.color || '#fff';
      ctx.beginPath(); ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 飘字
    ctx.textAlign = 'center';
    for (const n of g.numbers) {
      ctx.globalAlpha = Math.min(1, n.t * 1.6);
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.fillStyle = n.color;
      ctx.fillText(n.txt, n.x, n.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    drawHud(ctx, g, view, camX, camY);
  }

  function drawUnit(ctx, u, g) {
    const col = u.kind === 'creep' ? (u.team === 'blue' ? '#7dd3fc' : '#fca5a5') : TEAM_COLOR[u.team];
    if (u.kind === 'ancient') {
      ctx.save();
      ctx.translate(u.x, u.y);
      const pulse = 1 + Math.sin(g.t * 3) * 0.05;
      ctx.rotate(g.t * 0.6);
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2;
        const rr = u.r * pulse;
        ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.restore();
      bar(ctx, u, 0);
      return;
    }
    if (u.kind === 'tower') {
      if (u.team !== g.player.team && dist(g.player, u) < u.range) {
        ctx.beginPath(); ctx.arc(u.x, u.y, u.range, 0, Math.PI * 2);
        ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.globalAlpha = 0.3; ctx.stroke(); ctx.globalAlpha = 1;
      }
      ctx.fillStyle = '#1e293b';
      ctx.beginPath(); ctx.arc(u.x, u.y, u.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(u.x, u.y - 4, u.r * 0.45, 0, Math.PI * 2); ctx.fill();
      bar(ctx, u, 0);
      return;
    }
    if (u.kind === 'creep') {
      ctx.fillStyle = col;
      ctx.beginPath();
      if (u.ranged) { ctx.moveTo(u.x, u.y - u.r); ctx.lineTo(u.x + u.r, u.y); ctx.lineTo(u.x, u.y + u.r); ctx.lineTo(u.x - u.r, u.y); }
      else ctx.arc(u.x, u.y, u.r, 0, Math.PI * 2);
      ctx.closePath(); ctx.fill();
      bar(ctx, u, 10);
      return;
    }
    // 英雄
    ctx.save();
    ctx.translate(u.x, u.y);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(0, u.r - 2, u.r * 0.9, u.r * 0.35, 0, 0, Math.PI * 2); ctx.fill();
    if (u.recall > 0) {
      ctx.strokeStyle = '#93c5fd'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, u.r + 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - u.recall / 4)); ctx.stroke();
    }
    if (u.buff.haste > 0) { ctx.globalAlpha = 0.5; }
    ctx.fillStyle = u.color || col;
    ctx.beginPath(); ctx.arc(0, 0, u.r, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = TEAM_COLOR[u.team]; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, u.r + 2, 0, Math.PI * 2); ctx.stroke();
    // 朝向
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(u.facing * 6, -3, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    bar(ctx, u, 0);
    if (u.kind === 'hero') {
      ctx.textAlign = 'center';
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(226,232,240,0.85)';
      ctx.fillText(u.name + ' Lv' + u.level, u.x, u.y + u.r + 26);
    }
  }

  function bar(ctx, u, dy) {
    const w = u.kind === 'ancient' ? 90 : u.kind === 'hero' ? 46 : u.kind === 'tower' ? 42 : 26;
    const h = u.kind === 'ancient' ? 8 : 5;
    const x = u.x - w / 2, y = u.y - (u.kind === 'ancient' ? u.r + 16 : u.r + 10) + dy;
    ctx.fillStyle = 'rgba(2,6,23,0.75)';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = u.kind === 'hero' ? '#22c55e' : TEAM_COLOR[u.team];
    ctx.fillRect(x, y, w * Math.max(0, u.hp / u.maxHp), h);
  }

  function drawHud(ctx, g, view, camX, camY) {
    const p = g.player;
    const W = view.w, H = view.h;
    const blueAnc = g.units.find(u => u.kind === 'ancient' && u.team === 'blue');
    const redAnc = g.units.find(u => u.kind === 'ancient' && u.team === 'red');

    // 顶部双水晶血条（蓝左红右）
    const half = W / 2;
    ctx.fillStyle = 'rgba(2,6,23,0.85)';
    ctx.fillRect(0, 0, W, 8);
    if (blueAnc) {
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(0, 0, half * Math.max(0, blueAnc.hp / blueAnc.maxHp), 8);
    }
    if (redAnc) {
      const rw = half * Math.max(0, redAnc.hp / redAnc.maxHp);
      ctx.fillStyle = '#f87171';
      ctx.fillRect(W - rw, 0, rw, 8);
    }

    // 顶部条
    ctx.fillStyle = 'rgba(2,6,23,0.72)';
    ctx.fillRect(0, 8, W, 62);
    ctx.textAlign = 'left';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(p.name + ' · ' + p.def.role + '  Lv' + p.level, 16, 32);

    // 血蓝
    const bx = 16, by = 40, bw = Math.min(240, W - 160);
    ctx.fillStyle = 'rgba(148,163,184,0.25)'; ctx.fillRect(bx, by, bw, 11);
    ctx.fillStyle = '#22c55e'; ctx.fillRect(bx, by, bw * Math.max(0, p.hp / p.maxHp), 11);
    ctx.fillStyle = 'rgba(148,163,184,0.25)'; ctx.fillRect(bx, by + 14, bw, 6);
    ctx.fillStyle = '#3b82f6'; ctx.fillRect(bx, by + 14, bw * Math.max(0, p.mp / p.maxMp), 6);
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(2,6,23,0.75)';
    ctx.textAlign = 'center';
    ctx.fillText(Math.ceil(p.hp) + ' / ' + p.maxHp, bx + bw / 2, by + 9);

    // 金币 / KDA
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(Math.floor(p.gold) + ' 金', W - 16, 32);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(p.kills + ' / ' + p.deaths, W - 16, 54);
    if (blueAnc && redAnc) {
      ctx.textAlign = 'center';
      ctx.font = '10px system-ui, sans-serif';
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(Math.max(0, Math.ceil(blueAnc.hp)).toString(), 34, 20);
      ctx.fillStyle = '#f87171';
      ctx.fillText(Math.max(0, Math.ceil(redAnc.hp)).toString(), W - 34, 20);
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = '#64748b';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText('第 ' + g.waveNo + ' 波', W / 2, H - 10);

    // 技能按钮（右下）
    const btns = skillButtons(view);
    for (let i = 0; i < 3; i++) {
      const b = btns[i];
      const s = p.def.skills[i];
      const ready = p.cds[i] <= 0 && p.mp >= s.mp;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fillStyle = ready ? 'rgba(30,58,95,0.92)' : 'rgba(30,41,59,0.65)';
      ctx.fill();
      ctx.strokeStyle = ready ? '#60a5fa' : 'rgba(148,163,184,0.4)';
      ctx.lineWidth = 2; ctx.stroke();
      if (p.cds[i] > 0) {
        ctx.beginPath(); ctx.moveTo(b.x, b.y);
        ctx.arc(b.x, b.y, b.r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (p.cds[i] / s.cd));
        ctx.closePath(); ctx.fillStyle = 'rgba(2,6,23,0.6)'; ctx.fill();
      }
      ctx.textAlign = 'center';
      ctx.fillStyle = ready ? '#e2e8f0' : '#94a3b8';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText(s.name, b.x, b.y - 2);
      ctx.font = '10px system-ui, sans-serif';
      ctx.fillText(p.cds[i] > 0 ? p.cds[i].toFixed(1) + 's' : s.key, b.x, b.y + 13);
    }

    // 回城 / 商店
    const rb = recallBtn(view), sb = shopBtn(view);
    pill(ctx, rb, '回城', p.recall > 0 ? p.recall.toFixed(1) : '');
    pill(ctx, sb, '商店', '');

    // 摇杆
    if (view.joystick) {
      const j = view.joystick;
      ctx.beginPath(); ctx.arc(j.bx, j.by, j.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(15,23,42,0.45)'; ctx.fill();
      ctx.strokeStyle = 'rgba(148,163,184,0.45)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.arc(j.bx + j.dx, j.by + j.dy, j.r * 0.42, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(96,165,250,0.7)'; ctx.fill();
    } else {
      const j = joystickBase(view);
      ctx.beginPath(); ctx.arc(j.x, j.y, j.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(15,23,42,0.28)'; ctx.fill();
      ctx.strokeStyle = 'rgba(148,163,184,0.22)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.arc(j.x, j.y, j.r * 0.42, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(148,163,184,0.28)'; ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(148,163,184,0.55)';
      ctx.font = '10px system-ui, sans-serif';
      ctx.fillText('拖动移动', j.x, j.y + j.r + 14);
    }

    // 提示语
    if (g.msgT > 0) {
      ctx.textAlign = 'center';
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(226,232,240,0.95)';
      ctx.fillText(g.msg, W / 2, 96);
    }

    // 商店
    if (g.shopOpen) drawShop(ctx, g, view);

    // 结束
    if (g.state !== 'play') {
      ctx.fillStyle = 'rgba(2,6,23,0.82)';
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center';
      ctx.font = 'bold 34px system-ui, sans-serif';
      ctx.fillStyle = g.state === 'win' ? '#4ade80' : '#f87171';
      ctx.fillText(g.state === 'win' ? '胜利' : '失败', W / 2, H / 2 - 16);
      ctx.font = '15px system-ui, sans-serif';
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText('击杀 ' + g.player.kills + ' · 死亡 ' + g.player.deaths + ' · 用时 ' + Math.floor(g.t) + ' 秒', W / 2, H / 2 + 20);
      ctx.fillText('点屏幕任意位置重新开始', W / 2, H / 2 + 50);
    }
  }

  function pill(ctx, b, label, sub) {
    ctx.beginPath();
    const r = b.r;
    ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(30,41,59,0.9)'; ctx.fill();
    ctx.strokeStyle = 'rgba(148,163,184,0.45)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(label, b.x, b.y + (sub ? -2 : 4));
    if (sub) { ctx.font = '10px system-ui, sans-serif'; ctx.fillStyle = '#93c5fd'; ctx.fillText(sub, b.x, b.y + 12); }
  }

  function drawShop(ctx, g, view) {
    const W = view.w, H = view.h;
    const panelW = Math.min(520, W - 40), panelH = Math.min(380, H - 120);
    const x = (W - panelW) / 2, y = (H - panelH) / 2;
    ctx.fillStyle = 'rgba(2,6,23,0.94)';
    ctx.strokeStyle = 'rgba(96,165,250,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.rect(x, y, panelW, panelH); ctx.fill(); ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText('商店 · 金币 ' + g.player.gold, x + 18, y + 32);
    ctx.font = '11px system-ui, sans-serif'; ctx.fillStyle = '#94a3b8';
    ctx.fillText('点装备购买，点空白关闭', x + 18, y + 52);

    const rows = shopRows(view);
    rows.forEach((r, i) => {
      const it = ITEMS[i];
      const owned = !!g.player.bought[it.id];
      ctx.fillStyle = owned ? 'rgba(34,197,94,0.16)' : 'rgba(30,41,59,0.9)';
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.strokeStyle = owned ? 'rgba(34,197,94,0.5)' : 'rgba(148,163,184,0.25)';
      ctx.strokeRect(r.x, r.y, r.w, r.h);
      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText(it.name + (owned ? ' ✓' : ''), r.x + 12, r.y + 22);
      ctx.fillStyle = '#94a3b8'; ctx.font = '11px system-ui, sans-serif';
      ctx.fillText(it.desc, r.x + 12, r.y + 40);
      ctx.textAlign = 'right';
      ctx.fillStyle = g.player.gold >= it.cost && !owned ? '#fbbf24' : '#64748b';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText(it.cost + ' 金', r.x + r.w - 12, r.y + 24);
      ctx.textAlign = 'left';
    });
  }

  /* 布局（供绘制与点击命中复用） */
  function skillButtons(view) {
    const r = Math.max(30, Math.min(42, view.w * 0.055));
    const cx = view.w - r - 18, cy = view.h - r - 22;
    return [
      { x: cx - r * 2.3, y: cy + 6, r: r * 0.86 },
      { x: cx, y: cy - r * 1.4, r: r * 0.9 },
      { x: cx, y: cy + r * 0.35, r }
    ];
  }
  function recallBtn(view) {
    const r = 24;
    return { x: view.w - 40, y: 88, r };
  }
  function shopBtn(view) {
    const r = 24;
    return { x: view.w - 98, y: 88, r };
  }
  function joystickBase(view) {
    const r = Math.max(52, Math.min(78, view.w * 0.11));
    return { x: r + 26, y: view.h - r - 26, r };
  }
  function shopRows(view) {
    const panelW = Math.min(520, view.w - 40), panelH = Math.min(380, view.h - 120);
    const x = (view.w - panelW) / 2, y = (view.h - panelH) / 2;
    const rows = [];
    const rowH = Math.min(52, (panelH - 70) / ITEMS.length);
    for (let i = 0; i < ITEMS.length; i++) {
      rows.push({ x: x + 14, y: y + 62 + i * rowH, w: panelW - 28, h: rowH - 6 });
    }
    return rows;
  }

  const API = { createGame, tick, render, castSkill, ITEMS, HEROES, MAP, BASE, skillButtons, recallBtn, shopBtn, joystickBase, shopRows, effectiveSpeed };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.MOBA = API;
})(typeof window !== 'undefined' ? window : globalThis);