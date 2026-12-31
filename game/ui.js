// Home menu, clocks, move history and sharing
const SITE = ''; // put your GitHub Pages game address here to share a clickable link
let room = '', log = [], used = { white: 0, black: 0 };
const home = show => { $('home').hidden = !show; };
const clock = s => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
const square = (r, c) => 'abcdefgh'[c] + (8 - r);

const baseMove = makeMove;
makeMove = (sr, sc, tr, tc) => { log[history.length] = square(sr, sc) + '-' + square(tr, tc); baseMove(sr, sc, tr, tc); };
const baseRender = render;
render = () => {
  baseRender();
  $('moves').textContent = log.slice(0, history.length).map((m, i) => (i % 2 ? '' : i / 2 + 1 + '. ') + m).slice(-8).join('  ');
  $('black-name').textContent = mode === 'ai' ? 'Computer (' + level + ')' : 'Black';
};
const baseInit = initGame;
initGame = () => { log = []; used = { white: 0, black: 0 }; $('white-time').textContent = $('black-time').textContent = '00:00'; baseInit(); };
setInterval(() => {
  if (gameOver || !$('home').hidden || !$('ad-modal').classList.contains('hidden')) return;
  $(turn + '-time').textContent = clock(++used[turn]);
  $('p-white').classList.toggle('on', turn === 'white');
  $('p-black').classList.toggle('on', turn === 'black');
}, 1000);

const baseMode = setMode;
setMode = (next, color) => { baseMode(next, color); if (next === 'online') home(false); };

function start(next, faceToFace) { face = faceToFace; level = $('level').value; setMode(next); note(''); home(false); }
$('ai-btn').onclick = () => start('ai', false);
$('local-btn').onclick = () => start('local', false);
$('face-btn').onclick = () => start('local', true);
$('home-btn').onclick = () => { room = ''; setMode('ai'); note(''); home(true); };
const baseOnline = online;
online = code => { face = false; baseOnline(code); if (peer && !code) peer.on('open', id => { room = id.replace('chessmaster-', ''); }); };

$('share-btn').onclick = async () => {
  if (!room) return note('Create a room first.');
  const web = SITE || (location.protocol.startsWith('http') && location.hostname !== 'localhost' ? location.href.split('#')[0] : '');
  const text = web ? web + '#room=' + room : 'Play chess with me. Open Chess Master and join room ' + room;
  try {
    if (navigator.share) await navigator.share({ text });
    else { await navigator.clipboard.writeText(text); note('Copied: ' + text); }
  } catch (e) { note(text); }
};

initGame();
const invite = location.hash.match(/room=([A-Z0-9]+)/i);
if (invite) { $('code').value = invite[1]; $('join-btn').click(); }
