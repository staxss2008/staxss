/* 数字华容道 */
ARCADE.register({
  id: 'puzzle15',
  name: '数字华容道',
  icon: '🔀',
  cat: '益智',
  desc: '把 1 到 15 按顺序排好，只留右下角空格。步数越少越强。',
  tags: ['鼠标', '触屏', '烧脑'],
  bestMode: 'min',
  hint: '点空格旁边的数字，把它滑进空格。',
  mount(root, api) {
    const wrap = ARCADE.el('div', 'board-wrap');
    const board = ARCADE.el('div', 'board-grid puz');
    const sub = ARCADE.el('div', 'subbar');
    const newBtn = ARCADE.el('button', 'mini', '重新打乱');
    sub.appendChild(newBtn);
    wrap.appendChild(board);
    wrap.appendChild(sub);
    root.appendChild(wrap);

    let tiles, moves, sec, acc, done, won;

    function solved() {
      for (let i = 0; i < 15; i++) if (tiles[i] !== i + 1) return false;
      return true;
    }

    function shuffle() {
      tiles = Array.from({ length: 16 }, (_, i) => i);
      // 用合法走法打乱，保证一定可解
      let blank = 15;
      let prev = -1;
      for (let n = 0; n < 400; n++) {
        const y = Math.floor(blank / 4), x = blank % 4;
        const nb = [];
        if (x > 0) nb.push(blank - 1);
        if (x < 3) nb.push(blank + 1);
        if (y > 0) nb.push(blank - 4);
        if (y < 3) nb.push(blank + 4);
        const cand = nb.filter(v => v !== prev);
        const pick = cand[Math.floor(Math.random() * cand.length)];
        tiles[blank] = tiles[pick];
        tiles[pick] = 0;
        prev = blank;
        blank = pick;
      }
    }

    function reset() {
      do { shuffle(); } while (solved());
      moves = 0; sec = 0; acc = 0; done = false; won = false;
      api.setScore(0);
      render();
      api.setStatus('步数 0 · 用时 0 秒');
    }

    function render() {
      board.innerHTML = '';
      tiles.forEach((v, i) => {
        const cls = 'pt' + (v === 0 ? ' blank' : '') + (v === i + 1 ? ' ok' : '');
        const n = ARCADE.el('div', cls, v === 0 ? '' : String(v));
        n.dataset.i = i;
        board.appendChild(n);
      });
    }

    function move(i) {
      if (done) return;
      const b = tiles.indexOf(0);
      const bx = b % 4, by = Math.floor(b / 4);
      const ix = i % 4, iy = Math.floor(i / 4);
      if (Math.abs(bx - ix) + Math.abs(by - iy) !== 1) return;
      tiles[b] = tiles[i];
      tiles[i] = 0;
      moves++;
      api.setScore(moves);
      api.sfx('click');
      render();
      api.setStatus('步数 ' + moves + ' · 用时 ' + sec + ' 秒');
      if (solved()) {
        done = true;
        api.sfx('win');
        api.setStatus('完成 · ' + moves + ' 步 · ' + sec + ' 秒');
        api.commit(moves);
      }
    }

    board.addEventListener('click', e => {
      const t = e.target.closest('.pt');
      if (t) move(Number(t.dataset.i));
    });
    newBtn.addEventListener('click', reset);

    reset();

    return {
      tick(dt) {
        if (done) return;
        acc += dt;
        if (acc >= 1000) { acc -= 1000; sec++; }
      },
      destroy() {}
    };
  }
});