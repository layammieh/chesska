import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../public/vendor/chess.js';
import { evalText, explain, grade, winPercent } from '../public/lessons.js';

const cp = (n, pv = [], best = pv[0]) => ({ cp: n, mate: null, pv, best });
const mate = (n, pv = [], best = pv[0]) => ({ cp: null, mate: n, pv, best });
function lesson(fen, san, before, after) {
  const move = new Chess(fen).move(san);
  return explain({ fenBefore: fen, move, before, after, grade: grade(before, after, move.color, false) });
}
const START = new Chess().fen();
const after = (...m) => { const c = new Chess(); m.forEach((x) => c.move(x)); return c.fen(); };

test('win chances and labels', () => {
  assert.equal(winPercent(cp(0)), 50);
  assert.equal(winPercent(mate(-2)), 0);
  assert.equal(evalText(cp(130)), '+1.3');
  assert.equal(evalText(mate(-2)), '-M2');
});
test('grades are from the side that moved', () => {
  assert.equal(grade(cp(0), cp(-400), 'w', false).name, 'blunder');
  assert.equal(grade(cp(0), cp(-400), 'b', false).name, 'good');
  assert.equal(grade(cp(0), cp(400), 'b', false).name, 'blunder');
  assert.equal(grade(cp(0), cp(-150), 'w', false).name, 'mistake');
});
test('allowing mate', () => {
  const l = lesson(after('f3', 'e5'), 'g4', cp(-50, ['e2e4']), mate(-1, ['d8h4']));
  assert.match(l.text, /checkmate in 1, starting with Qh4#/);
});
test('missing mate', () => {
  const fen = after('e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'Nf6');
  assert.match(lesson(fen, 'd3', mate(1, ['h5f7']), cp(0, ['f6h5'])).title, /missed a checkmate/);
});
test('moving a piece where it can be taken', () => {
  const l = lesson(after('e4', 'e5', 'Nf3', 'Nc6'), 'Ng5', cp(30, ['f1b5']), cp(-500, ['d8g5', 'd2d4']));
  assert.match(l.text, /moved your knight to g5, where the queen on d8 can take it/);
  assert.match(l.text, /about 3 points/);
});
test('missing free material', () => {
  const fen = after('e4', 'e5', 'Nf3', 'Qg5');
  assert.match(lesson(fen, 'd3', cp(900, ['f3g5', 'd7d6', 'd2d4']), cp(20, ['g5f6', 'b1c3'])).text, /capture on g5 that wins about 9 points/);
});
test('fork', () => {
  const fen = '4k3/8/8/8/3n4/8/P7/R3K3 w - - 0 1';
  const l = lesson(fen, 'a3', cp(0, ['e1d2']), cp(-500, ['d4c2', 'e1d2', 'c2a1', 'd2c1']));
  assert.match(l.title, /fork/);
  assert.match(l.text, /king on e1/);
});
test('an even trade is not called a loss', () => {
  const fen = after('e4', 'd5');
  const l = lesson(fen, 'exd5', cp(300, ['b1c3']), cp(30, ['d8d5', 'b1c3']));
  assert.doesNotMatch(l.text, /worse off/);
});
test('stalemate', () => {
  assert.match(lesson('7k/8/5KQ1/8/8/8/8/8 w - - 0 1', 'Kf7', mate(1, ['g6g7']), cp(0)).title, /stalemate|missed/);
  assert.match(lesson('7k/8/8/6Q1/8/8/8/K7 w - - 0 1', 'Qg6', mate(9, ['a1b2']), cp(0)).title, /stalemate/);
});
test('no reply line still gives a lesson', () => {
  assert.ok(lesson(START, 'f3', cp(30), cp(-100)).title);
});
test('underpromotion and tiny scores', () => {
  const fen = '8/P6k/8/8/8/8/8/K7 w - - 0 1';
  assert.match(lesson(fen, 'a8=N', cp(900, ['a7a8q']), cp(0, ['h7g6'])).text, /a queen is much stronger here than a knight/);
  assert.equal(evalText(cp(-4)), '0.0');
});
