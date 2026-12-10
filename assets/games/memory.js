/* 记忆翻牌 */
ARCADE.register({
  id: 'memory',
  name: '记忆翻牌',
  icon: '🃏',
  cat: '益智',
  desc: '翻开两张找相同图案，用最少的步数配完八对。',
  tags: ['鼠标', '触屏'],
  bestMode: 'min',
  hint: '点两张牌，图案相同就留下。步数越少越好。',
  mount(root, api) {
    const ICONS = ['🍒', '🍋', '🍇', '🍉', '🍑', '🍍', '🥝', '🍓'];
    const wrap = ARCADE.el('div', 'board-wrap');
    const board = ARCADE.el('div', 'board-grid mem');
    wrap.appendChild(board);
    root.appendChild(wrap);

    let deck, first, second, lock, moves, pairs, sec, acc, done;

    function reset() {
      deck = ICONS.concat(ICONS).map((ic, i) => ({ ic, i, open: false, done: false }));
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const t = deck[i]; deck[i] = deck[j]; deck[j] = t;
      }
      first = null; second = null; lock = false; moves = 0; pairs = 0; sec = 0; acc = 0; done = false;
      board.innerHTML = '';
      deck.forEach((card, i) => {
        const n = ARCADE.el('div', 'mc', card.ic);
        n.dataset.i = i;
        board.appendChild(n);
      });
      api.setScore(0);
      api.setStatus('配对 0 / 8 · 用时 0 秒');
    }

    function render() {
      const nodes = board.children;
      deck.forEach((c, i) => {
        nodes[i].className = 'mc' + (c.done ? ' done' : c.open ? ' shown' : '');
        nodes[i].textContent = c.ic;
      });
    }

    function flip(i) {
      const card = deck[i];
      if (lock || done || card.done || card.open) return;
      card.open = true;
      api.sfx('click');
      render();
      if (!first) { first = i; return; }
      second = i;
      moves++;
      api.setScore(moves);
      lock = true;
      if (deck[first].ic === deck[second].ic) {
        setTimeout(() => {
          deck[first].done = true;
          deck[second].done = true;
          first = null; second = null; lock = false;
          pairs++;
          api.sfx('eat');
          api.setStatus('配对 ' + pairs + ' / 8 · 用时 ' + sec + ' 秒');
          render();
          if (pairs === 8) {
            done = true;
            api.sfx('win');
            api.setStatus('全部配完 · ' + moves + ' 步 · ' + sec + ' 秒');
            api.commit(moves);
          }
        }, 280);
      } else {
        setTimeout(() => {
          deck[first].open = false;
          deck[second].open = false;
          first = null; second = null; lock = false;
          render();
        }, 620);
      }
    }

    board.addEventListener('click', e => {
      const t = e.target.closest('.mc');
      if (t) flip(Number(t.dataset.i));
    });

    reset();

    return {
      tick(dt) {
        if (done) return;
        acc += dt;
        if (acc >= 1000) {
          acc -= 1000;
          sec++;
          if (!lock) api.setStatus('配对 ' + pairs + ' / 8 · 用时 ' + sec + ' 秒');
        }
      },
      destroy() {}
    };
  }
});