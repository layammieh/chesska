import { Chess } from './vendor/chess.js';
import { Engine } from './engine.js';
import { pieceSvg } from './pieces.js';
import { coachSvg, setMood } from './coach.js';
import { NAMES, evalText, explain, grade, winPercent } from './lessons.js';

const $ = (id) => document.getElementById(id);
const LEVELS = [
  { skill: 0, go: 'go depth 1', random: 0.3 },
  { skill: 1, go: 'go depth 3', random: 0.05 },
  { skill: 7, go: 'go depth 7' },
  { skill: 14, go: 'go depth 12 movetime 800' },
  { skill: 20, go: 'go movetime 1200' },
];
const MARK = { inaccuracy: '?!', mistake: '?', blunder: '??' };
const SAVE = 'chesska.game';
const ARROWS = 'chesska.arrows';
const calm = matchMedia('(prefers-reduced-motion: reduce)');

let game = new Chess();
let side = 'w';
let level = 1;
let view = 'w';
let log = []; // one entry per half-move: { san, ev, grade }
let before = null; // promise: analysis of the position the player is looking at
let phase = 'idle'; // player | busy | lesson | demo | over
let turn = 0; // bumped whenever the game changes under a running search
let since = 0; // when that analysis was asked for
let selected = null;
let arrows = []; // the coach's arrows: threats, hints and better moves
let best = null; // engine's choice for the player's current turn
let shown = null; // a different position on the board, while the coach shows a line

const engine = new Engine(() => {
  phase = 'over';
  say('worried', 'The engine did not load', 'Reload the page to try again. Chesska has to run from its local server, not by opening the file directly.');
});

/* ---------- drawing ---------- */

const squares = () => {
  const out = [];
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
    out.push(view === 'w' ? 'abcdefgh'[f] + (8 - r) : 'abcdefgh'[7 - f] + (r + 1));
  }
  return out;
};

function draw() {
  const pos = shown || game;
  const focus = document.activeElement?.dataset?.sq;
  const last = pos.history({ verbose: true }).at(-1);
  const targets = selected ? game.moves({ square: selected, verbose: true }) : [];
  // Squares are updated in place: a phone drops a drag if the touched element is replaced.
  const board = $('board');
  while (board.children.length < 64) board.append(document.createElement('button'));
  squares().forEach((sq, i) => {
    const el = board.children[i];
    const p = pos.get(sq);
    const hit = targets.find((m) => m.to === sq);
    el.className = ['sq', (sq.charCodeAt(0) + Number(sq[1])) % 2 === 0 && 'd',
      last && (last.from === sq || last.to === sq) && 'last', sq === selected && 'sel',
      p?.type === 'k' && p.color === pos.turn() && pos.inCheck() && 'check',
      hit && 'dot', hit?.captured && 'cap',
      phase === 'player' && p?.color === side && 'own'].filter(Boolean).join(' ');
    el.dataset.sq = sq;
    el.setAttribute('aria-label', `${sq}${p ? `, ${p.color === 'w' ? 'white' : 'black'} ${NAMES[p.type]}` : ''}${hit ? ', can move here' : ''}`);
    const html = `${i % 8 === 0 ? `<i class="r">${sq[1]}</i>` : ''}${i > 55 ? `<i class="f">${sq[0]}</i>` : ''}${p ? pieceSvg(p.type, p.color) : ''}`;
    if (el.drawn !== html) { el.drawn = html; el.innerHTML = html; }
  });
  if (focus) $('board').querySelector(`[data-sq="${focus}"]`)?.focus({ preventScroll: true });
  drawArrows();
  $('undo').disabled = phase === 'demo' || !log.some((_, i) => (i % 2 === 0) === (side === 'w'));
  $('hint').disabled = phase !== 'player';
}

function drawArrows() {
  const order = squares();
  const at = (sq) => { const i = order.indexOf(sq); return [i % 8 + 0.5, Math.floor(i / 8) + 0.5]; };
  const mode = $('arrowmode').value;
  const last = (shown || game).history({ verbose: true }).at(-1);
  const list = [...arrows];
  if (mode !== 'off' && last) list.unshift({ uci: last.lan, color: '#1f5fae' });
  if (mode === 'best' && phase === 'player' && best && !arrows.some((a) => a.uci === best)) list.push({ uci: best, color: '#23854a' });
  $('arrows').innerHTML = list.map(({ uci, color }) => {
    const [x1, y1] = at(uci.slice(0, 2)), [x2, y2] = at(uci.slice(2, 4));
    const len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len;
    const bx = x2 - ux * 0.38, by = y2 - uy * 0.38;
    const shaft = `d="M${x1 + ux * 0.3} ${y1 + uy * 0.3}L${bx} ${by}"`;
    const head = `d="M${x2} ${y2}L${bx - uy * 0.22} ${by + ux * 0.22}L${bx + uy * 0.22} ${by - ux * 0.22}z"`;
    // A white edge keeps arrows visible on every board colour.
    return `<g opacity=".88"><path ${shaft} stroke="#fff" stroke-width=".22"/><path ${head} fill="#fff" stroke="#fff" stroke-width=".06"/><path ${shaft} stroke="${color}" stroke-width=".16"/><path ${head} fill="${color}"/></g>`;
  }).join('');
}

function slide(move) {
  if (calm.matches) return;
  const order = squares();
  const go = (from, to) => {
    const a = order.indexOf(from), b = order.indexOf(to);
    const el = $('board').querySelector(`[data-sq="${to}"] svg`);
    if (!el) return;
    const w = $('board').clientWidth / 8;
    el.parentElement.style.zIndex = 3;
    el.animate([{ transform: `translate(${(a % 8 - b % 8) * w}px,${(Math.floor(a / 8) - Math.floor(b / 8)) * w}px)` }, { transform: 'none' }], { duration: 200, easing: 'ease-out' })
      .onfinish = () => { if (el.parentElement) el.parentElement.style.zIndex = ''; };
  };
  go(move.from, move.to);
  const rank = move.from[1];
  if (move.san.startsWith('O-O-O')) go('a' + rank, 'd' + rank);
  else if (move.san.startsWith('O-O')) go('h' + rank, 'f' + rank);
}

function drawBar(ev) {
  const pct = Math.max(0, Math.min(100, winPercent(ev)));
  const text = evalText(ev);
  $('bar').classList.toggle('flip', view === 'b');
  $('fill').style.transform = `scaleY(${pct / 100})`;
  const whiteAhead = pct >= 50;
  $('score').textContent = text.replace(/^[+-]/, '');
  $('score').className = `${whiteAhead ? 'w' : 'b'} ${whiteAhead === (view === 'w') ? 'low' : 'high'}`;
  $('bar').setAttribute('aria-label', `Evaluation ${text}. White's winning chances about ${Math.round(pct)}%`);
}

const currentEval = () => log.at(-1)?.ev || log.at(-2)?.ev || { cp: 20, mate: null };

function drawMoves() {
  $('empty').hidden = log.length > 0;
  const cell = (m) => {
    if (!m) return '<div></div>';
    const g = m.grade && MARK[m.grade] ? `<b class="${m.grade}" title="${m.grade}">${MARK[m.grade]}</b>` : '';
    const bar = m.ev ? `<div class="mini"><div style="width:${winPercent(m.ev)}%"></div></div>` : '<div class="mini"><div style="width:50%"></div></div>';
    return `<div class="mv"><span>${m.san}${g}</span><small>${m.ev ? evalText(m.ev) : '…'}</small>${bar}</div>`;
  };
  let html = '';
  for (let i = 0; i < log.length; i += 2) html += `<li><span>${i / 2 + 1}.</span>${cell(log[i])}${cell(log[i + 1])}</li>`;
  $('moves').innerHTML = html;
  $('moves').scrollTop = $('moves').scrollHeight;
}

function say(mood, title, text, { badge, tip, actions = [] } = {}) {
  setMood($('portrait'), mood);
  $('title').textContent = title;
  $('text').textContent = text;
  $('badge').hidden = !badge;
  if (badge) { $('badge').textContent = badge[0].toUpperCase() + badge.slice(1); $('badge').className = badge; }
  $('tip').hidden = !tip;
  $('tip').textContent = tip || '';
  $('actions').replaceChildren(...actions.map(([label, fn], i) => {
    const b = document.createElement('button');
    b.textContent = label;
    if (i === 0) b.className = 'primary';
    b.onclick = fn;
    return b;
  }));
}

// On an upright phone the coach sits below the board; move whichever matters now into view.
function show(id) {
  if (matchMedia('(max-width:860px) and (min-height:521px)').matches) {
    $(id).scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
  }
}

function refresh() {
  draw();
  drawMoves();
  const names = { player: game.inCheck() ? 'Your move. You are in check.' : 'Your move', busy: 'Thinking…', lesson: 'Lesson time', demo: 'Showing the line', over: 'Game over', idle: '' };
  $('status').textContent = names[phase];
}

/* ---------- game flow ---------- */

function save() {
  try { localStorage.setItem(SAVE, JSON.stringify({ pgn: game.pgn(), side, level, log })); } catch { /* storage is optional */ }
}

function start(newSide, newLevel) {
  turn++;
  engine.stop();
  game = new Chess();
  side = newSide; level = newLevel; view = side;
  log = []; selected = null; arrows = []; shown = null; before = null;
  drawBar({ cp: 20, mate: null });
  say('calm', side === 'w' ? 'You have White' : 'You have Black',
    side === 'w' ? 'You go first. A pawn to the centre, such as e4 or d4, is a good start. If you slip, I will stop the game and show you why.'
      : 'White goes first. Answer in the centre and develop your pieces. If you slip, I will stop the game and show you why.');
  save();
  game.turn() === side ? playerTurn() : opponentTurn();
}

function playerTurn() {
  phase = 'player';
  const id = turn;
  const entry = log.at(-1);
  best = null;
  refresh();
  since = performance.now();
  before = engine.analyse(game.fen(), { onInfo: (ev) => { if (id === turn && phase === 'player') drawBar(ev); } });
  before.then((ev) => {
    if (id !== turn) return;
    best = ev.best;
    drawArrows();
    if (entry && !entry.ev) { entry.ev = ev; drawMoves(); save(); }
  });
}

function finalEval() {
  if (game.isCheckmate()) return { cp: null, mate: game.turn() === 'w' ? -1 : 1, result: game.turn() === 'w' ? '0-1' : '1-0' };
  if (game.isGameOver()) return { cp: 0, mate: null, result: '½-½' };
  return null;
}

function finish(lesson) {
  phase = 'over';
  refresh();
  const again = ['New game', openSetup], retry = ['Take back', undo];
  if (game.isCheckmate()) {
    if (game.turn() !== side) say('happy', 'Checkmate, you won!', 'Well played. Ready for a stronger opponent?', { actions: [again] });
    else say('worried', 'Checkmate, you lost this one', 'Take back your last move to look for a defence, or start again.', { actions: [again, retry] });
    return;
  }
  const why = game.isStalemate() ? 'Stalemate: there is no legal move, and no check.' : game.isThreefoldRepetition() ? 'The same position came up three times.'
    : game.isInsufficientMaterial() ? 'Neither side has enough pieces left to give checkmate.' : 'Fifty moves passed without a capture or pawn move.';
  if (lesson) say('shocked', lesson.title, lesson.text, { badge: lesson.badge, tip: lesson.tip, actions: [['Try again', undo], again] });
  else say('calm', 'The game is a draw', why, { actions: [again, retry] });
}

async function playerMove(from, to, promotion) {
  const id = ++turn;
  const fenBefore = game.fen();
  const pending = before;
  const quick = performance.now() - since < 900;
  const move = game.move({ from, to, promotion });
  const entry = { san: move.san };
  log.push(entry);
  selected = null; arrows = []; phase = 'busy';
  refresh();
  slide(move);
  save();
  engine.stop();
  let was = await pending;
  if (id !== turn) return;
  // The search may have been cut short by a quick move; look again if it was shallow.
  if (was.pv.length < 2 || quick) was = await engine.analyse(fenBefore);
  if (id !== turn) return;
  if (log.length > 1 && !log.at(-2).ev) log.at(-2).ev = was; // the player answered before it was scored
  const ended = finalEval();
  const now = ended || await engine.analyse(game.fen(), { onInfo: (ev) => { if (id === turn) drawBar(ev); } });
  if (id !== turn) return;
  drawBar(now);
  const g = grade(was, now, side, was.best === move.lan || (game.isCheckmate()));
  entry.ev = now; entry.grade = g.name;
  drawMoves();
  save();

  const bad = g.name === 'mistake' || g.name === 'blunder';
  const lesson = bad || g.name === 'inaccuracy' ? { ...explain({ fenBefore, move, before: was, after: now, grade: g }), badge: g.name } : null;
  if (ended) return finish(bad ? lesson : null);
  if (bad) return teach(lesson, was, now);
  if (lesson) say('thinking', lesson.title, `${lesson.text}${lesson.better && lesson.better !== move.san ? ` I would have played ${lesson.better}.` : ''}`, { badge: g.name, tip: lesson.tip });
  else if (g.name === 'best') say('happy', 'Best move', `${move.san} is exactly what I would play.`, { badge: 'best' });
  else say('calm', 'Good move', `${move.san} keeps your position healthy.`, { badge: 'good' });
  opponentTurn();
}

function teach(lesson, was, now) {
  phase = 'lesson';
  arrows = lesson.threat ? [{ uci: lesson.threat, color: '#d4371c' }] : [];
  refresh();
  let revealed = false;
  const panel = () => say(lesson.badge === 'blunder' ? 'shocked' : 'worried', lesson.title,
    lesson.text + (revealed && lesson.better ? ` The better move was ${lesson.better}, shown by the green arrow.` : ''), {
      badge: lesson.badge, tip: lesson.tip,
      actions: [
        ['Try again', undo],
        now.pv.length > 0 && ['Show me why', () => demo(now.pv, panel)],
        !revealed && lesson.better && ['Show better move', () => { revealed = true; arrows.push({ uci: was.best, color: '#23854a' }); draw(); panel(); show('boardwrap'); }],
        ['Keep going', () => { arrows = []; say('calm', 'Let us play on', 'Look for your opponent\'s next threat.'); show('boardwrap'); opponentTurn(); }],
      ].filter(Boolean),
    });
  panel();
  show('coach');
}

// Plays out the punishing line on the board, then puts the real position back.
async function demo(pv, done) {
  const id = turn, keep = arrows;
  phase = 'demo'; arrows = [];
  const pos = new Chess(game.fen());
  shown = pos;
  refresh();
  show('boardwrap');
  $('actions').replaceChildren();
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  for (const uci of pv.slice(0, 5)) {
    await wait(700);
    if (id !== turn) return;
    let m;
    try { m = pos.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }); } catch { break; }
    draw();
    slide(m);
    $('status').textContent = `Showing the line: ${pos.history().join(' ')}`;
  }
  await wait(1600);
  if (id !== turn) return;
  shown = null; arrows = keep; phase = 'lesson';
  refresh();
  done();
  show('coach');
}

async function opponentTurn() {
  const id = ++turn;
  phase = 'busy';
  refresh();
  const { skill, go, random = 0 } = LEVELS[level];
  const started = performance.now();
  const legal = game.moves({ verbose: true });
  let pick;
  if (Math.random() < random) pick = legal[Math.floor(Math.random() * legal.length)].lan;
  else pick = (await engine.analyse(game.fen(), { skill, go })).best;
  await new Promise((r) => setTimeout(r, Math.max(0, 500 - (performance.now() - started))));
  if (id !== turn) return;
  const move = game.move({ from: pick.slice(0, 2), to: pick.slice(2, 4), promotion: pick[4] });
  log.push({ san: move.san });
  const ended = finalEval();
  if (ended) { log.at(-1).ev = ended; drawBar(ended); finish(); } else playerTurn();
  slide(move);
  save();
}

function undo() {
  if (phase === 'demo') return;
  turn++;
  engine.stop();
  do { game.undo(); log.pop(); } while (game.turn() !== side);
  arrows = []; selected = null;
  drawBar(currentEval());
  say('thinking', 'Try a different move', 'Look at checks, captures and threats for both sides before you choose.');
  save();
  playerTurn();
  show('boardwrap');
}

/* ---------- input ---------- */

async function tryMove(from, to) {
  const options = game.moves({ square: from, verbose: true }).filter((m) => m.to === to);
  if (!options.length) return false;
  const promotion = options[0].promotion ? await choosePromotion() : undefined;
  if (promotion === null) { selected = null; draw(); return true; }
  playerMove(from, to, promotion);
  return true;
}

function choosePromotion() {
  return new Promise((resolve) => {
    const box = $('promo');
    const close = (v) => { box.hidden = true; box.onclick = box.onkeydown = null; resolve(v); };
    box.innerHTML = ['q', 'r', 'b', 'n'].map((t) => `<button data-p="${t}" aria-label="${NAMES[t]}">${pieceSvg(t, side)}</button>`).join('');
    box.hidden = false;
    box.querySelector('button').focus();
    box.onclick = (e) => close(e.target.closest('button')?.dataset.p ?? null);
    box.onkeydown = (e) => { if (e.key === 'Escape') close(null); };
  });
}

const mine = (sq) => game.get(sq)?.color === side;
const squareAt = (x, y) => document.elementFromPoint(x, y)?.closest('.sq')?.dataset.sq;

function choose(sq) {
  if (phase !== 'player') return;
  if (selected && selected !== sq && game.moves({ square: selected, verbose: true }).some((m) => m.to === sq)) return tryMove(selected, sq);
  selected = mine(sq) && selected !== sq ? sq : null;
  draw();
}

$('board').addEventListener('pointerdown', (e) => {
  const sq = e.target.closest('.sq')?.dataset.sq;
  if (!sq || phase !== 'player' || !mine(sq) || e.button) return;
  const was = selected;
  let ghost = null;
  const move = (ev) => {
    if (!ghost) {
      if (Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 6) return;
      selected = sq; draw();
      ghost = document.createElement('div');
      ghost.id = 'drag';
      ghost.style.width = `${$('board').clientWidth / 8}px`;
      const p = game.get(sq);
      ghost.innerHTML = pieceSvg(p.type, p.color);
      $('board').querySelector(`[data-sq="${sq}"] svg`).classList.add('ghost');
      document.body.append(ghost);
    }
    ghost.style.left = `${ev.clientX}px`; ghost.style.top = `${ev.clientY}px`;
  };
  const end = async (ev) => {
    removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end);
    if (!ghost) { selected = was; return; } // a plain click, handled below
    ghost.remove();
    $('board').querySelector('.ghost')?.classList.remove('ghost');
    const to = ev.type === 'pointerup' ? squareAt(ev.clientX, ev.clientY) : null;
    if (phase !== 'player' || !to || to === sq || !(await tryMove(sq, to))) draw();
  };
  addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
});
$('board').addEventListener('contextmenu', (e) => e.preventDefault()); // long press on a phone
$('board').addEventListener('click', (e) => { const sq = e.target.closest('.sq')?.dataset.sq; if (sq) choose(sq); });
$('board').addEventListener('keydown', (e) => {
  const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -8, ArrowDown: 8 }[e.key];
  const all = [...$('board').children], i = all.indexOf(e.target);
  if (!step || i < 0) return;
  e.preventDefault();
  if (Math.abs(step) === 1 && Math.floor((i + step) / 8) !== Math.floor(i / 8)) return;
  all[i + step]?.focus();
});

$('undo').onclick = undo;
$('flip').onclick = () => { view = view === 'w' ? 'b' : 'w'; draw(); drawBar(currentEval()); };
$('arrowmode').onchange = () => {
  try { localStorage.setItem(ARROWS, $('arrowmode').value); } catch { /* storage is optional */ }
  drawArrows();
};
$('hint').onclick = async () => {
  const id = turn;
  say('thinking', 'Let me look', 'One moment.');
  const ev = await before;
  if (id !== turn || phase !== 'player') return;
  arrows = [{ uci: ev.best, color: '#23854a' }];
  draw();
  say('happy', 'Here is an idea', `Consider moving your ${NAMES[game.get(ev.best.slice(0, 2)).type]} from ${ev.best.slice(0, 2)} to ${ev.best.slice(2, 4)}.`);
};

function openSetup() {
  $('cancel').hidden = phase === 'idle';
  $('setup').showModal();
}
$('new').onclick = openSetup;
// Start on submit: the dialog's close event can arrive late, leaving the old game live.
$('setup').querySelector('form').addEventListener('submit', (e) => {
  if (e.submitter?.value !== 'cancel') {
    const pick = document.querySelector('[name=side]:checked').value;
    start(pick === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : pick, Number($('level').value));
  }
});
$('setup').addEventListener('cancel', (e) => { if (phase === 'idle') e.preventDefault(); });

/* ---------- boot ---------- */

$('setupface').innerHTML = coachSvg('happy');
function drawPicks() {
  $('pickw').innerHTML = pieceSvg('k', 'w');
  $('pickb').innerHTML = pieceSvg('k', 'b');
  $('pickr').innerHTML = pieceSvg('k', 'w') + pieceSvg('k', 'b');
}
drawPicks();
addEventListener('pieceschange', () => { drawPicks(); draw(); });

function resume() {
  const s = JSON.parse(localStorage.getItem(SAVE));
  if (!s?.log?.length) return false;
  const g = new Chess();
  g.loadPgn(s.pgn);
  if (g.history().length !== s.log.length || !LEVELS[s.level]) return false;
  game = g; side = view = s.side; level = s.level; log = s.log;
  $('level').value = level;
  document.querySelector(`[name=side][value=${side}]`).checked = true;
  drawBar(currentEval());
  if (finalEval()) finish();
  else {
    say('calm', 'Welcome back', 'I kept your game where you left it.');
    game.turn() === side ? playerTurn() : opponentTurn();
  }
  return true;
}
try {
  const saved = localStorage.getItem(ARROWS);
  if (['played', 'best', 'off'].includes(saved)) $('arrowmode').value = saved;
} catch { /* storage is optional */ }
let resumed = false;
try { resumed = resume(); } catch { game = new Chess(); log = []; }
if (!resumed) {
  say('calm', 'Hello, I am Shelly', 'I watch every move and explain your mistakes.');
  refresh();
  drawBar({ cp: 20, mate: null });
  openSetup();
}
