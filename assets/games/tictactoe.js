/* 井字棋 */
ARCADE.register({
  id: 'tictactoe',
  name: '井字棋',
  icon: '⭕',
  cat: '益智',
  desc: '三子连线就赢。电脑算得很细，最好逼成平局。',
  tags: ['鼠标', '触屏', '策略'],
  hint: '你执 ✕ 先走。想试试后手，点面板下方的「换电脑先手」。',
  mount(root, api) {
    const wrap = ARCADE.el('div', 'board-wrap');
    const sub = ARCADE.el('div', 'subbar');
    const swapBtn = ARCADE.el('button', 'mini', '换电脑先手');
    sub.appendChild(swapBtn);

    const board = ARCADE.el('div', 'board-grid ttt');
    wrap.appendChild(board);
    wrap.appendChild(sub);
    root.appendChild(wrap);

    let b, over, wins, loses, draws, playerMark, aiMark, myTurn;

    function reset() {
      b = new Array(9).fill('');
      over = false;
      wins = 0; loses = 0; draws = 0;
      playerMark = 'X'; aiMark = 'O'; myTurn = true;
      api.setScore(0);
      render();
      api.setStatus('你 0 胜 0 平 0 负 · 轮到你');
    }

    function render(winLine) {
      board.innerHTML = '';
      b.forEach((v, i) => {
        const c = ARCADE.el('div', 'cell' + (v ? ' ' + v.toLowerCase() : '') + (winLine && winLine.includes(i) ? ' win' : ''), v);
        c.dataset.i = i;
        board.appendChild(c);
      });
    }

    function lines() {
      return [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
    }

    function winner(state) {
      for (const l of lines()) {
        const [a, c, d] = l;
        if (state[a] && state[a] === state[c] && state[a] === state[d]) return { mark: state[a], line: l };
      }
      return state.includes('') ? null : { mark: 'draw', line: null };
    }

    function minimax(state, depth, isMax) {
      const w = winner(state);
      if (w) {
        if (w.mark === 'draw') return 0;
        return w.mark === aiMark ? 10 - depth : depth - 10;
      }
      let best = isMax ? -Infinity : Infinity;
      for (let i = 0; i < 9; i++) {
        if (state[i]) continue;
        state[i] = isMax ? aiMark : playerMark;
        const v = minimax(state, depth + 1, !isMax);
        state[i] = '';
        best = isMax ? Math.max(best, v) : Math.min(best, v);
      }
      return best;
    }

    function aiTurn() {
      let bestScore = -Infinity, move = -1;
      for (let i = 0; i < 9; i++) {
        if (b[i]) continue;
        b[i] = aiMark;
        const v = minimax(b, 1, false);
        b[i] = '';
        if (v > bestScore) { bestScore = v; move = i; }
      }
      if (move >= 0) b[move] = aiMark;
      api.sfx('click');
      finish();
    }

    function finish() {
      const w = winner(b);
      if (!w) {
        myTurn = true;
        render();
        api.setStatus('你 ' + wins + ' 胜 ' + draws + ' 平 ' + loses + ' 负 · 轮到你');
        return;
      }
      over = true;
      if (w.mark === 'draw') {
        draws++;
        api.setStatus('平局 · ' + wins + ' 胜 ' + draws + ' 平 ' + loses + ' 负');
        api.sfx('hit');
      } else if (w.mark === playerMark) {
        wins++;
        api.setScore(wins);
        api.commit(wins);
        api.setStatus('你赢了 · ' + wins + ' 胜 ' + draws + ' 平 ' + loses + ' 负');
        api.sfx('win');
      } else {
        loses++;
        api.setStatus('电脑赢了 · ' + wins + ' 胜 ' + draws + ' 平 ' + loses + ' 负');
        api.sfx('lose');
      }
      render(w.line);
    }

    board.addEventListener('click', e => {
      const t = e.target.closest('.cell');
      if (!t) return;
      if (over) { reset(); return; }
      const i = Number(t.dataset.i);
      if (!myTurn || b[i]) return;
      b[i] = playerMark;
      myTurn = false;
      render();
      const w = winner(b);
      if (w) { finish(); return; }
      setTimeout(aiTurn, 180);
    });

    swapBtn.addEventListener('click', () => {
      // 让电脑先手，同时把累积战绩保留
      b = new Array(9).fill('');
      over = false;
      myTurn = false;
      render();
      api.setStatus('换你先手…');
      setTimeout(aiTurn, 220);
    });

    reset();

    return {
      destroy() {}
    };
  }
});