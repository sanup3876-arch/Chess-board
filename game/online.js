// Online play and chat (peer to peer with PeerJS)
let peer = null;
let conn = null;
const $ = id => document.getElementById(id);

function send(data) { if (conn && conn.open) conn.send(data); }
function note(text) { $('net').textContent = text; }

function say(who, text) {
  const line = document.createElement('div');
  line.textContent = who + ': ' + text; // textContent keeps messages as plain text
  $('log').appendChild(line);
  $('log').scrollTop = $('log').scrollHeight;
}

function setMode(next, color = 'white') {
  if (next !== 'online' && peer) { const old = peer; peer = conn = null; old.destroy(); }
  mode = next;
  myColor = color;
  $('undo-btn').hidden = $('hint-btn').hidden = mode !== 'ai';
  $('chat').hidden = mode !== 'online';
  initGame();
}

function restart() {
  if (mode === 'online') send({ type: 'restart' });
  initGame();
}

function connect(c) {
  conn = c;
  c.on('open', () => {
    setMode('online', myColor);
    $('log').textContent = '';
    note('Connected! You play ' + myColor + '.');
  });
  c.on('data', d => {
    if (d.type === 'chat') say('Friend', String(d.text).slice(0, 200));
    if (d.type === 'restart') initGame();
    if (d.type === 'move' && !gameOver && turn !== myColor) {
      const [sr, sc, tr, tc] = d.move;
      const piece = board[sr][sc];
      const theirs = turn === 'white' ? isWhite(piece) : isBlack(piece);
      if (!theirs || !legalMoves(sr, sc).some(m => m.r === tr && m.c === tc)) return;
      makeMove(sr, sc, tr, tc);
      if (!gameOver) turn = myColor;
      render();
    }
  });
  c.on('close', () => note('Your friend left the game.'));
}

function online(code) {
  if (typeof Peer === 'undefined') return note('Online play needs an internet connection.');
  setMode('ai');
  const host = !code;
  const room = code || Math.random().toString(36).slice(2, 7).toUpperCase();
  note('Connecting...');
  peer = host ? new Peer('chessmaster-' + room) : new Peer();
  myColor = host ? 'white' : 'black';
  peer.on('open', () => {
    if (host) note('Room code: ' + room + '. Send it to your friend and wait here.');
    else connect(peer.connect('chessmaster-' + room, { reliable: true }));
  });
  if (host) peer.on('connection', c => (conn ? c.close() : connect(c)));
  peer.on('error', e => note(e.type === 'peer-unavailable' ? 'Room not found. Check the code.' : 'Connection failed. Try again.'));
}

$('ai-btn').onclick = () => { setMode('ai'); note(''); };
$('local-btn').onclick = () => { setMode('local'); note('Take turns on this phone.'); };
$('host-btn').onclick = () => online();
$('join-btn').onclick = () => {
  const code = $('code').value.trim().toUpperCase();
  if (code) online(code); else note('Type your friend’s room code first.');
};
$('send-btn').onclick = () => {
  const text = $('msg').value.trim();
  if (!text || !conn || !conn.open) return;
  send({ type: 'chat', text });
  say('You', text);
  $('msg').value = '';
};
$('msg').onkeydown = e => { if (e.key === 'Enter') $('send-btn').click(); };

// Android app: hide the phone's status and navigation bars while sideways
const sideways = matchMedia('(orientation: landscape)');
function bars() {
  const sb = window.Capacitor?.Plugins?.SystemBars;
  if (sb) (sideways.matches ? sb.hide() : sb.show()).catch(() => {});
}
sideways.addEventListener('change', bars);
bars();
