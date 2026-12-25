// Turns engine output into a move grade and a plain-language lesson.
import { Chess } from './vendor/chess.js';

export const NAMES = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const other = (c) => (c === 'w' ? 'b' : 'w');
const parse = (uci) => ({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });

// White's winning chances, 0 to 100.
export function winPercent(ev) {
  if (ev.mate !== null && ev.mate !== undefined) return ev.mate > 0 ? 100 : 0;
  return 100 / (1 + Math.exp(-0.00368208 * ev.cp));
}

export function evalText(ev) {
  if (ev.result) return ev.result;
  if (ev.mate !== null && ev.mate !== undefined) return `${ev.mate < 0 ? '-' : ''}M${Math.abs(ev.mate)}`;
  const p = Math.round(ev.cp / 10) / 10;
  return p === 0 ? '0.0' : (p > 0 ? '+' : '') + p.toFixed(1);
}

export function grade(before, after, color, playedBest) {
  const side = (ev) => (color === 'w' ? winPercent(ev) : 100 - winPercent(ev));
  const loss = playedBest ? 0 : Math.max(0, side(before) - side(after));
  const name = playedBest ? 'best' : loss < 5 ? 'good' : loss < 10 ? 'inaccuracy' : loss < 20 ? 'mistake' : 'blunder';
  return { name, loss };
}

function balance(chess, color) {
  let n = 0;
  for (const row of chess.board()) for (const p of row) if (p) n += (p.color === color ? 1 : -1) * VALUE[p.type];
  return n;
}

// Plays an engine line; returns its moves and the material change once captures settle.
export function followLine(fen, pv, color, max = 8) {
  const chess = new Chess(fen);
  const start = balance(chess, color);
  const moves = [];
  for (const uci of pv.slice(0, max)) {
    try { moves.push({ ...chess.move(parse(uci)), total: balance(chess, color) - start }); } catch { break; }
  }
  let swing = 0;
  moves.forEach((m, i) => {
    const next = moves[i + 1];
    // A line cut off right after a capture may be mid-trade, so ignore that ending.
    if (next ? !next.captured : !m.captured || moves.length === 1) swing = m.total;
  });
  return { moves, swing };
}

function forkTargets(fen, reply, color) {
  const chess = new Chess(fen);
  chess.move(parse(reply));
  const { to } = parse(reply);
  const attacker = chess.get(to);
  if (!attacker) return [];
  const targets = [];
  for (const row of chess.board()) for (const p of row) {
    if (!p || p.color !== color || p.type === 'p') continue;
    if (!chess.attackers(p.square, attacker.color).includes(to)) continue;
    const loose = chess.attackers(p.square, color).length === 0;
    if (p.type === 'k' || VALUE[p.type] > VALUE[attacker.type] || loose) targets.push(p);
  }
  return targets;
}

const points = (n) => `${n} point${n === 1 ? '' : 's'}`;

/* ctx: { fenBefore, move (chess.js verbose move), before, after, grade }
   Returns { title, text, tip, better, threat }; better is SAN, threat is a UCI move. */
export function explain({ fenBefore, move, before, after, grade: g }) {
  const color = move.color;
  const mine = color === 'w' ? 1 : -1;
  const pos = new Chess(move.after);
  const reply = after.pv?.[0];
  let better = null;
  if (before.best) { try { better = new Chess(fenBefore).move(parse(before.best)); } catch { /* no better move */ } }
  const out = (title, text, tip) => ({ title, text, tip, better: better?.san ?? null, threat: reply ?? null });

  if (pos.isStalemate()) {
    return out('That is stalemate', 'Your opponent has no legal move but is not in check, so the game is a draw.',
      'When you are far ahead, check that your opponent still has a move before you play yours.');
  }
  const hadMate = before.mate !== null && before.mate * mine > 0;
  const getsMated = after.mate !== null && after.mate * mine < 0;
  if (getsMated && !(before.mate !== null && before.mate * mine < 0)) {
    const n = Math.abs(after.mate);
    const first = reply ? new Chess(move.after).move(parse(reply)).san : null;
    return out('Your king is in danger', `${move.san} lets your opponent force checkmate in ${n}${first ? `, starting with ${first}` : ''}.`,
      'Before each move, look at every check your opponent could give next.');
  }
  if (hadMate && !(after.mate !== null && after.mate * mine > 0)) {
    return out('You missed a checkmate', `You could have forced checkmate in ${Math.abs(before.mate)}. After ${move.san} that chance is gone.`,
      'When their king looks exposed, try every check first, then captures, then threats.');
  }

  if (better && better.from === move.from && better.to === move.to && better.promotion !== move.promotion) {
    return out('Wrong piece to promote to', `Right pawn, but a ${NAMES[better.promotion]} is much stronger here than a ${NAMES[move.promotion]}.`,
      'Promote to a queen unless another piece gives check, avoids stalemate or wins something at once.');
  }

  const line = reply ? followLine(move.after, after.pv, color) : { moves: [], swing: 0 };
  // Count what the move itself won, so a fair trade is not called a loss.
  const net = line.swing + (move.captured ? VALUE[move.captured] : 0) + (move.promotion ? VALUE[move.promotion] - 1 : 0);
  const first = line.moves[0];

  if (first && net <= -1) {
    const lost = points(-net);
    if (first.captured) {
      const own = first.to === move.to;
      const taken = NAMES[first.captured];
      const guarded = new Chess(move.after).attackers(first.to, color).length > 0;
      const why = own
        ? `You moved your ${taken} to ${first.to}, where the ${NAMES[first.piece]} on ${first.from} can take it.`
        : `Your ${taken} on ${first.to} can now be taken by the ${NAMES[first.piece]} on ${first.from}.`;
      return out(own ? 'That square is not safe' : `Your ${taken} is in trouble`,
        `${why} ${guarded ? 'You can fight back, but' : 'Nothing defends it, so'} you end up about ${lost} of material worse off.`,
        own ? 'Before you let go of a piece, count who attacks the square and who defends it.'
          : 'After choosing a move, ask what it stops defending and which of your pieces are loose.');
    }
    const targets = forkTargets(move.after, reply, color);
    if (targets.length >= 2) {
      const list = targets.slice(0, 3).map((p) => `${NAMES[p.type]} on ${p.square}`);
      return out('You walked into a fork', `${first.san} attacks your ${list.join(' and your ')} at the same time. You cannot save everything, and it costs you about ${lost}.`,
        'Watch for squares where one enemy piece could hit two of yours, especially knight jumps.');
    }
    return out('This loses material', `After ${first.san} your opponent has a threat you cannot fully stop. It costs you about ${lost} of material.`,
      'Look one move further: after your move, what does your opponent want to do?');
  }

  if (better && better.san !== move.san) {
    const gain = followLine(fenBefore, before.pv, color).swing;
    if (gain - Math.max(0, net) >= 1) {
      return better.captured
        ? out('You missed a chance', `There was a capture on ${better.to} that wins about ${points(gain)} of material. ${move.san} lets it go.`,
          'Scan every capture on the board before you settle on a quiet move.')
        : out('You missed a tactic', `A stronger move with your ${NAMES[better.piece]} would have won about ${points(gain)} of material.`,
          'Look for moves that make two threats at once. Your opponent can only answer one.');
    }
  }

  const cost = `Your winning chances drop by about ${Math.round(g.loss)}%.`;
  const early = Number(fenBefore.split(' ')[5]) <= 12;
  const rights = new Chess(fenBefore).getCastlingRights(color);
  const castled = move.isKingsideCastle?.() || move.isQueensideCastle?.() || move.san.startsWith('O-O');
  if (move.piece === 'k' && (rights.k || rights.q) && !castled) {
    return out('Your king gave up castling', `Moving the king now means you can no longer castle, so it stays in the open. ${cost}`,
      'Castle early, usually within the first ten moves.');
  }
  if (early && move.piece === 'q') {
    return out('The queen came out too soon', `Your queen can be chased around while your opponent develops. ${cost}`,
      'Bring out knights and bishops first, then castle, then use the queen.');
  }
  if (early && move.piece === 'p' && 'fgh'.includes(move.from[0]) && (rights.k || rights.q)) {
    return out('This loosens your king', `Pushing the ${move.from[0]}-pawn opens lines towards your king before it is safe. ${cost}`,
      'In the opening, move centre pawns and leave the pawns near your king at home.');
  }
  const threat = first ? ` Your opponent's strongest answer is ${first.san}.` : '';
  return out('There was a better plan', `${move.san} gives your opponent an easier game.${threat} ${cost}`,
    early ? 'In the opening: take space in the centre, develop a new piece, and castle.'
      : 'If you see no tactic, improve your least active piece.');
}
