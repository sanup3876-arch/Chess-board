// Original 3D-style pieces drawn with SVG
const SHAPES = {
  p: '<circle cx="50" cy="42" r="18"/><path d="M36 60h28l-6 8c2 16 10 22 16 28H26c6-6 14-12 16-28z"/>',
  r: '<path d="M26 24h12v10h7V24h10v10h7V24h12v26l-9 8 4 36H31l4-36-9-8z"/>',
  n: '<path d="M30 96c0-24 24-28 20-46-6 8-14 14-24 12l-4-12c14-8 16-22 30-32l4-10 8 12c20 12 18 48 10 76z"/><circle cx="50" cy="36" r="3.5" fill="#b8862b"/>',
  b: '<circle cx="50" cy="16" r="7"/><path d="M50 22c26 20 20 40 8 46 2 14 8 22 14 28H28c6-6 12-14 14-28-12-6-18-26 8-46z"/><path d="M54 36L44 52" stroke="#b8862b" stroke-width="4"/>',
  q: '<circle cx="50" cy="14" r="7"/><path d="M22 30l16 14 12-22 12 22 16-14-12 38c0 12 4 22 10 28H24c6-6 10-16 10-28z"/>',
  k: '<path d="M45 4h10v9h9v9h-9v10H45V22h-9v-9h9z"/><path d="M28 40q22-18 44 0l-10 28c0 12 6 22 12 28H26c6-6 12-16 12-28z"/>'
};

function pieceSVG(piece) {
  const fill = isWhite(piece) ? 'url(#ivory)' : 'url(#ebony)';
  return `<svg viewBox="0 0 100 120" class="piece"><ellipse cx="52" cy="112" rx="34" ry="6" opacity=".35"/>
    <g fill="${fill}" stroke="${isWhite(piece) ? '#15100c' : '#c9b48a'}" stroke-width="2.5" stroke-linejoin="round">${SHAPES[piece.toLowerCase()]}
    <rect x="22" y="94" width="56" height="8" rx="4"/><rect x="17" y="101" width="66" height="11" rx="5"/></g></svg>`;
}

const INITIAL_BOARD = [
  ['r','n','b','q','k','b','n','r'],
  ['p','p','p','p','p','p','p','p'],
  ['','','','','','','',''],
  ['','','','','','','',''],
  ['','','','','','','',''],
  ['','','','','','','',''],
  ['P','P','P','P','P','P','P','P'],
  ['R','N','B','Q','K','B','N','R']
];

let board = [];
let turn = 'white'; // 'white' = player, 'black' = AI
let selected = null;
let validMoves = [];
let history = [];
let gameOver = false;
let hint = null;
let mode = 'ai';        // 'ai', 'local' or 'online'
let myColor = 'white';
let face = false;       // face to face: black pieces point at Black
let level = 'medium';
let castle = {}; // castling rights
let ep = null;   // en passant target square

const boardEl = document.getElementById('board');
const turnIndicator = document.getElementById('turn-indicator');
const gameStatus = document.getElementById('game-status');
const gameoverModal = document.getElementById('gameover-modal');
const modalTitle = document.getElementById('modal-title');
const modalMessage = document.getElementById('modal-message');
const adModal = document.getElementById('ad-modal');
const adTimerEl = document.getElementById('ad-timer');
const adProgressEl = document.getElementById('ad-progress');

function cloneBoard(b) {
  return b.map(row => [...row]);
}

function isWhite(piece) {
  return piece && piece === piece.toUpperCase();
}

function isBlack(piece) {
  return piece && piece === piece.toLowerCase();
}

function initGame() {
  board = cloneBoard(INITIAL_BOARD);
  turn = 'white';
  selected = null;
  validMoves = [];
  history = [];
  gameOver = false;
  hint = null;
  castle = { K: true, Q: true, k: true, q: true };
  ep = null;
  gameoverModal.classList.add('hidden');
  adModal.classList.add('hidden');
  gameStatus.textContent = '';
  render();
}

function render() {
  boardEl.innerHTML = '';
  const name = turn === 'white' ? 'White' : 'Black';
  turnIndicator.textContent = gameOver ? 'Game over'
    : mode === 'local' ? `Turn: ${name}`
    : turn === myColor ? `Turn: ${name} (You)`
    : mode === 'ai' ? 'Turn: Black (AI thinking...)' : `Turn: ${name} (Friend)`;
  const flip = (mode === 'online' && myColor === 'black') || (mode === 'local' && !face && turn === 'black');

  for (let i = 0; i < 64; i++) {
      const n = flip ? 63 - i : i, r = Math.floor(n / 8), c = n % 8;
      const sq = document.createElement('div');
      sq.className = 'square ' + ((r + c) % 2 === 0 ? 'light' : 'dark');
      const piece = board[r][c];
      if (piece) sq.innerHTML = pieceSVG(piece);
      if (face && isBlack(piece)) sq.classList.add('turned');
      if (hint && ((hint.sr === r && hint.sc === c) || (hint.tr === r && hint.tc === c))) sq.classList.add('suggest');
      if (i % 8 === 0) sq.dataset.rank = 8 - r;
      if (i >= 56) sq.dataset.file = 'abcdefgh'[c];

      if (selected && selected.r === r && selected.c === c) {
        sq.classList.add('selected');
      }

      const moveHint = validMoves.find(m => m.r === r && m.c === c);
      if (moveHint) {
        sq.classList.add(board[r][c] ? 'capture-hint' : 'hint');
      }

      sq.addEventListener('click', () => onSquareClick(r, c));
      boardEl.appendChild(sq);
  }
}

function getPseudoMoves(b, r, c) {
  const piece = b[r][c];
  if (!piece) return [];
  const white = isWhite(piece);
  const type = piece.toLowerCase();
  const moves = [];

  const inBounds = (nr, nc) => nr >= 0 && nr < 8 && nc >= 0 && nc < 8;
  const isEnemy = (nr, nc) => b[nr][nc] && (white ? isBlack(b[nr][nc]) : isWhite(b[nr][nc]));
  const isEmpty = (nr, nc) => !b[nr][nc];

  if (type === 'p') {
    const dir = white ? -1 : 1;
    const startRow = white ? 6 : 1;
    if (inBounds(r + dir, c) && isEmpty(r + dir, c)) {
      moves.push({ r: r + dir, c });
      if (r === startRow && isEmpty(r + dir * 2, c)) {
        moves.push({ r: r + dir * 2, c });
      }
    }
    for (const dc of [-1, 1]) {
      const isEp = ep && ep.r === r + dir && ep.c === c + dc && r === (white ? 3 : 4);
      if (inBounds(r + dir, c + dc) && (isEnemy(r + dir, c + dc) || isEp)) {
        moves.push({ r: r + dir, c: c + dc });
      }
    }
  } else if (type === 'n') {
    const jumps = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
    for (const [dr, dc] of jumps) {
      const nr = r + dr, nc = c + dc;
      if (inBounds(nr, nc) && (isEmpty(nr, nc) || isEnemy(nr, nc))) {
        moves.push({ r: nr, c: nc });
      }
    }
  } else if (type === 'k') {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr, nc = c + dc;
        if (inBounds(nr, nc) && (isEmpty(nr, nc) || isEnemy(nr, nc))) {
          moves.push({ r: nr, c: nc });
        }
      }
    }
  } else {
    const dirs = [];
    if (type === 'r' || type === 'q') dirs.push([-1,0],[1,0],[0,-1],[0,1]);
    if (type === 'b' || type === 'q') dirs.push([-1,-1],[-1,1],[1,-1],[1,1]);
    for (const [dr, dc] of dirs) {
      let nr = r + dr, nc = c + dc;
      while (inBounds(nr, nc)) {
        if (isEmpty(nr, nc)) {
          moves.push({ r: nr, c: nc });
        } else {
          if (isEnemy(nr, nc)) moves.push({ r: nr, c: nc });
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
  }
  return moves;
}

// Returns a new board with the move played (castling, en passant, promotion)
function applyMove(b, sr, sc, tr, tc) {
  const next = cloneBoard(b);
  const piece = next[sr][sc];
  const type = piece.toLowerCase();
  if (type === 'p' && sc !== tc && !next[tr][tc]) next[sr][tc] = '';
  if (type === 'k' && Math.abs(tc - sc) === 2) {
    const from = tc > sc ? 7 : 0;
    next[sr][(sc + tc) / 2] = next[sr][from];
    next[sr][from] = '';
  }
  next[tr][tc] = piece === 'P' && tr === 0 ? 'Q' : piece === 'p' && tr === 7 ? 'q' : piece;
  next[sr][sc] = '';
  return next;
}

function attacked(b, r, c, byWhite) {
  const test = cloneBoard(b);
  test[r][c] = byWhite ? 'p' : 'P'; // dummy target
  return test.some((row, sr) => row.some((p, sc) =>
    (byWhite ? isWhite(p) : isBlack(p)) &&
    getPseudoMoves(test, sr, sc).some(m => m.r === r && m.c === c)));
}

function inCheck(b, white) {
  const king = white ? 'K' : 'k';
  const r = b.findIndex(row => row.includes(king));
  return attacked(b, r, b[r].indexOf(king), !white);
}

function legalMoves(r, c) {
  const piece = board[r][c];
  const white = isWhite(piece);
  const moves = getPseudoMoves(board, r, c)
    .filter(m => !inCheck(applyMove(board, r, c, m.r, m.c), white));
  const home = white ? 7 : 0;
  if (piece.toLowerCase() === 'k' && r === home && c === 4 && !inCheck(board, white)) {
    const rook = white ? 'R' : 'r';
    for (const [right, rookCol, empty, path] of [['K', 7, [5, 6], [5, 6]], ['Q', 0, [1, 2, 3], [3, 2]]]) {
      if (castle[white ? right : right.toLowerCase()] && board[home][rookCol] === rook &&
          empty.every(x => !board[home][x]) &&
          path.every(x => !attacked(board, home, x, !white))) {
        moves.push({ r: home, c: path[1] });
      }
    }
  }
  return moves;
}

function allLegalMoves(white) {
  const list = [];
  board.forEach((row, sr) => row.forEach((p, sc) => {
    if (white ? isWhite(p) : isBlack(p)) {
      for (const m of legalMoves(sr, sc)) list.push({ sr, sc, tr: m.r, tc: m.c });
    }
  }));
  return list;
}

function onSquareClick(r, c) {
  if (gameOver || (mode !== 'local' && turn !== myColor)) return;

  const clickedPiece = board[r][c];
  const move = validMoves.find(m => m.r === r && m.c === c);

  if (selected && move) {
    const move = [selected.r, selected.c, r, c];
    makeMove(...move);
    if (mode === 'online') send({ type: 'move', move });
    selected = null;
    validMoves = [];
    render();
    if (!gameOver) {
      turn = turn === 'white' ? 'black' : 'white';
      render();
      if (mode === 'ai') setTimeout(aiMove, 450);
    }
    return;
  }

  if (turn === 'white' ? isWhite(clickedPiece) : isBlack(clickedPiece)) {
    selected = { r, c };
    validMoves = legalMoves(r, c);
  } else {
    selected = null;
    validMoves = [];
  }
  render();
}

function makeMove(sr, sc, tr, tc) {
  hint = null;
  history.push({ board: cloneBoard(board), turn, castle: { ...castle }, ep });
  const piece = board[sr][sc];
  const white = isWhite(piece);
  board = applyMove(board, sr, sc, tr, tc);
  ep = piece.toLowerCase() === 'p' && Math.abs(tr - sr) === 2 ? { r: (sr + tr) / 2, c: sc } : null;
  for (const [key, r, c] of [['K',7,4],['K',7,7],['Q',7,4],['Q',7,0],['k',0,4],['k',0,7],['q',0,4],['q',0,0]]) {
    if ((sr === r && sc === c) || (tr === r && tc === c)) castle[key] = false;
  }

  const check = inCheck(board, !white);
  gameStatus.textContent = check ? 'Check!' : '';
  const left = board.flat().filter(p => p && p.toLowerCase() !== 'k');
  if (allLegalMoves(!white).length === 0) {
    if (!check) endGame('Draw!', 'Stalemate: no legal moves.');
    else if (white) endGame('You Won! 🎉', 'Checkmate! You beat the computer.');
    else endGame('You Lost! 😢', 'Checkmate. Watch a short ad to undo your last move and continue.');
  } else if (left.length === 0 || (left.length === 1 && 'bn'.includes(left[0].toLowerCase()))) {
    endGame('Draw!', 'Not enough pieces to checkmate.');
  }
}

const WORTH = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 200 };

// Look ahead: best material balance for the side to move
function search(b, white, depth, alpha, beta) {
  let now = 0;
  b.forEach(row => row.forEach(p => { if (p) now += (isWhite(p) === white ? 1 : -1) * WORTH[p.toLowerCase()]; }));
  if (!depth || now < -100) return now;
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const p = b[r][c];
    if (!p || isWhite(p) !== white) continue;
    for (const m of getPseudoMoves(b, r, c)) {
      alpha = Math.max(alpha, -search(applyMove(b, r, c, m.r, m.c), !white, depth - 1, -beta, -alpha));
      if (alpha >= beta) return alpha;
    }
  }
  return alpha;
}

function aiMove() {
  if (mode !== 'ai' || gameOver || turn !== 'black') return;
  const moves = allLegalMoves(false);
  const depth = { easy: 0, medium: 1, hard: 2 }[level];
  let best = -Infinity, top = [];
  for (const m of moves) {
    const next = applyMove(board, m.sr, m.sc, m.tr, m.tc);
    const score = level === 'easy' ? (board[m.tr][m.tc] && Math.random() < 0.5 ? 1 : 0)
      : -search(next, true, depth, -Infinity, Infinity);
    if (score > best) { best = score; top = [m]; }
    else if (score === best) top.push(m);
  }
  const chosen = top[Math.floor(Math.random() * top.length)];

  makeMove(chosen.sr, chosen.sc, chosen.tr, chosen.tc);
  if (!gameOver) turn = 'white';
  render();
}

function endGame(title, message) {
  gameOver = true;
  if (mode !== 'ai' && !title.startsWith('Draw')) {
    title = turn === 'white' ? 'White wins! 🎉' : 'Black wins! 🎉';
    message = 'Checkmate.';
  }
  gameStatus.textContent = title;
  modalTitle.textContent = title;
  modalMessage.textContent = message;
  document.getElementById('modal-watch-ad-btn').hidden = mode !== 'ai' || title.startsWith('You Won');
  render();
  gameoverModal.classList.remove('hidden');
}

function showRewardedAd(onReward) {
  if (!adModal.classList.contains('hidden')) return;
  const wasOver = !gameoverModal.classList.contains('hidden');
  gameoverModal.classList.add('hidden');
  adModal.classList.remove('hidden');

  // Android app: real AdMob rewarded ad (reward only if it was earned)
  if (window.GameBridge) {
    window.GameBridge.showRewarded().then(earned => {
      adModal.classList.add('hidden');
      if (earned) return onReward();
      gameStatus.textContent = 'Ad not available. Try again.';
      if (wasOver) gameoverModal.classList.remove('hidden');
    });
    return;
  }

  let timeLeft = 5;
  adTimerEl.textContent = timeLeft;
  adProgressEl.style.width = '0%';

  const interval = setInterval(() => {
    timeLeft--;
    adTimerEl.textContent = timeLeft;
    adProgressEl.style.width = ((5 - timeLeft) / 5) * 100 + '%';

    if (timeLeft <= 0) {
      clearInterval(interval);
      adModal.classList.add('hidden');
      onReward();
    }
  }, 1000);
}

function undoLastTurn() {
  if (history.length === 0) return;
  // Undo back to player's turn
  let last = history.pop();
  if (last.turn === 'black' && history.length > 0) {
    last = history.pop();
  }
  board = last.board;
  castle = last.castle;
  ep = last.ep;
  hint = null;
  turn = 'white';
  gameOver = false;
  gameStatus.textContent = inCheck(board, true) ? 'Check!' : 'Revived!';
  selected = null;
  validMoves = [];
  render();
}

document.getElementById('undo-btn').addEventListener('click', () => {
  if (history.length === 0) return alert('No moves to undo yet!');
  showRewardedAd(undoLastTurn);
});

document.getElementById('hint-btn').addEventListener('click', () => {
  if (!gameOver && turn === 'white') showRewardedAd(showHint);
});

document.getElementById('modal-watch-ad-btn').addEventListener('click', () => {
  showRewardedAd(undoLastTurn);
});

document.getElementById('restart-btn').addEventListener('click', () => restart());
document.getElementById('modal-restart-btn').addEventListener('click', () => restart());

// Suggest a sensible move: win material, avoid losing the piece or the King
function showHint() {
  const value = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 1000 };
  let best = null;
  board.forEach((row, sr) => row.forEach((piece, sc) => {
    if (!isWhite(piece)) return;
    for (const m of legalMoves(sr, sc)) {
      const target = board[m.r][m.c];
      const next = applyMove(board, sr, sc, m.r, m.c);
      let loss = 0;
      next.forEach((line, r) => line.forEach((p, c) => {
        if (!isBlack(p)) return;
        for (const reply of getPseudoMoves(next, r, c)) {
          const hit = next[reply.r][reply.c];
          if (hit) loss = Math.max(loss, value[hit.toLowerCase()]);
        }
      }));
      const gain = target ? value[target.toLowerCase()] : 0;
      const center = (7 - Math.abs(3.5 - m.r) - Math.abs(3.5 - m.c)) / 20;
      const mate = inCheck(next, false) && !next.some((l, r) => l.some((p, c) =>
        isBlack(p) && getPseudoMoves(next, r, c).some(x => !inCheck(applyMove(next, r, c, x.r, x.c), false))));
      const score = (mate ? 5000 : gain - loss) + center;
      if (!best || score > best.score) best = { sr, sc, tr: m.r, tc: m.c, score };
    }
  }));
  hint = best;
  selected = null;
  validMoves = [];
  render();
}

initGame();
