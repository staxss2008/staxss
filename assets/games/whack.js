/* 打地鼠 */
ARCADE.register({
  id: 'whack',
  name: '打地鼠',
  icon: '🔨',
  cat: '休闲',
  desc: '30 秒内尽量多地敲到冒头的地鼠，越到后面冒得越快。',
  tags: ['鼠标', '触屏', '反应'],
  hint: '点了就敲。冒头越快说明时间快到了。',
  mount(root, api) {
    const HOLES = 9;
    const TOTAL = 30000;

    const wrap = ARCADE.el('div', 'board-wrap');
    const board = ARCADE.el('div', 'board-grid moles');
    wrap.appendChild(board);
    root.appendChild(wrap);

    let score, left, acc, spawnAcc, holes, upTime, speed, over;

    for (let i = 0; i < HOLES; i++) {
      const h = ARCADE.el('div', 'hole');
      const m = ARCADE.el('div', 'mole', '🐹');
      h.appendChild(m);
      h.dataset.i = i;
      board.appendChild(h);
    }

    function reset() {
      score = 0; left = TOTAL; acc = 0; spawnAcc = 0; over = false;
      upTime = 900; speed = 620;
      holes = Array.from({ length: HOLES }, () => ({ up: false, t: 0 }));
      board.querySelectorAll('.hole').forEach(h => h.classList.remove('hit'));
      board.querySelectorAll('.mole').forEach(m => m.classList.remove('up'));
      api.setScore(0);
      api.setStatus('剩余 30 秒');
    }

    function spawnOne() {
      const free = [];
      holes.forEach((h, i) => { if (!h.up) free.push(i); });
      if (!free.length) return;
      const i = free[Math.floor(Math.random() * free.length)];
      holes[i].up = true;
      holes[i].t = upTime;
      board.children[i].querySelector('.mole').classList.add('up');
    }

    function hideOne(i) {
      holes[i].up = false;
      board.children[i].querySelector('.mole').classList.remove('up');
    }

    board.addEventListener('pointerdown', e => {
      const hole = e.target.closest('.hole');
      if (!hole) return;
      const i = Number(hole.dataset.i);
      if (over) { reset(); return; }
      if (!holes[i].up) return;
      hideOne(i);
      score += 10;
      api.setScore(score);
      api.commit(score);
      api.sfx('hit');
      hole.classList.add('hit');
      setTimeout(() => hole.classList.remove('hit'), 120);
    });

    reset();

    return {
      tick(dt) {
        if (over) return;
        left -= dt;
        if (left <= 0) {
          over = true;
          holes.forEach((h, i) => { if (h.up) hideOne(i); });
          api.setStatus('时间到 · 得分 ' + score + ' · 点棋盘重开');
          api.sfx('lose');
          return;
        }

        // 随时间加快
        const ratio = 1 - left / TOTAL;
        upTime = 900 - ratio * 480;
        speed = 620 - ratio * 320;

        holes.forEach((h, i) => {
          if (!h.up) return;
          h.t -= dt;
          if (h.t <= 0) hideOne(i);
        });

        spawnAcc += dt;
        if (spawnAcc >= speed) {
          spawnAcc = 0;
          spawnOne();
          if (ratio > 0.55 && Math.random() < 0.45) spawnOne();
        }

        acc += dt;
        if (acc >= 250) {
          acc = 0;
          api.setStatus('剩余 ' + Math.max(0, Math.ceil(left / 1000)) + ' 秒 · 得分 ' + score);
        }
      },
      key(e) {
        if (over && e.key.toLowerCase() === 'enter') reset();
      },
      destroy() {}
    };
  }
});