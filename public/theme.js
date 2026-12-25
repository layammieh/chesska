import { SETS, pieceSvg, usePieces } from './pieces.js';

// Board, piece and background themes, and board size. Choices are kept in this browser only.
const $ = (id) => document.getElementById(id);
const KEY = 'chesska.theme', PICTURE = 'chesska.picture';
const BOARDS = {
  blue: ['Blue', '#e3edf1', '#7ba3b8', '#ffd34d'],
  green: ['Green', '#eeeed2', '#769656', '#ffe03d'],
  wood: ['Wood', '#f0d9b5', '#b58863', '#a8cc1f'],
  purple: ['Purple', '#ece6f4', '#8f7bb5', '#ffd34d'],
  pink: ['Pink', '#fdeaf2', '#e78fb3', '#ffe03d'],
  coral: ['Coral', '#fbe6df', '#d98b78', '#ffe03d'],
};
const GROUNDS = {
  blue: ['Deep blue', '#1d5068'], forest: ['Forest', '#24523b'], walnut: ['Walnut', '#4a3228'],
  plum: ['Plum', '#47305e'], charcoal: ['Charcoal', '#2b3033'], light: ['Light', '#eef1f2'],
};
const MIN = 240;
const DEFAULT = { board: 'blue', pieces: 'classic', size: null, ground: 'blue', color: '#8a3b52' };
let theme = { ...DEFAULT };
let picture = null;

const boardSize = () => Math.round($('boardwrap').getBoundingClientRect().width);
// Asks for a huge board and measures what style.css allows on this screen.
function maxSize() {
  const css = document.documentElement.style, was = css.getPropertyValue('--want');
  css.setProperty('--want', '9999px');
  const size = boardSize();
  was ? css.setProperty('--want', was) : css.removeProperty('--want');
  return size;
}

const store = (key, value) => {
  try { value === null ? localStorage.removeItem(key) : localStorage.setItem(key, value); return true; } catch { return false; }
};

function isLight(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.18; // where black text starts to beat white
}

function apply() {
  const css = document.documentElement.style;
  const [, light, dark, mark] = BOARDS[theme.board];
  css.setProperty('--sq-light', light);
  css.setProperty('--sq-dark', dark);
  css.setProperty('--mark', mark);
  theme.size ? css.setProperty('--want', `${theme.size}px`) : css.removeProperty('--want');
  $('size').max = maxSize();
  $('size').value = boardSize();
  const photo = theme.ground === 'picture' && picture;
  const ground = photo ? '#1c2226' : theme.ground === 'custom' ? theme.color : (GROUNDS[theme.ground] || GROUNDS.blue)[1];
  const pale = isLight(ground);
  css.setProperty('--ground', ground);
  css.setProperty('--deep', pale ? '#24343c' : `color-mix(in srgb, ${ground} 68%, #000)`);
  css.setProperty('--on', pale ? '#17262d' : '#fff');
  css.setProperty('--focus', pale ? '#c93a22' : '#ffb39f');
  // The dark layer keeps white text readable on any photo.
  document.body.style.backgroundImage = photo ? `linear-gradient(#0008,#0008),url(${picture})` : '';
  $('swatchcustom').style.background = theme.color;
  $('swatchpicture').style.backgroundImage = picture ? `url(${picture})` : '';
  $('customcolor').value = theme.color;
  for (const name of ['board', 'pieces', 'ground']) {
    const input = document.querySelector(`[name=${name}][value=${theme[name]}]`);
    if (input) input.checked = true;
  }
}

function set(change) {
  theme = { ...theme, ...change };
  apply();
  store(KEY, JSON.stringify(theme));
}

function setPieces(id) {
  usePieces(id);
  set({ pieces: id });
  dispatchEvent(new Event('pieceschange')); // app.js redraws the board
}

const setSize = (px) => set({ size: Math.round(Math.max(MIN, Math.min(maxSize(), px))) });

async function usePicture(file) {
  const note = $('themenote');
  note.textContent = '';
  try {
    const img = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    picture = canvas.toDataURL('image/jpeg', 0.8);
  } catch {
    note.textContent = 'That file could not be opened as a picture. Try a JPG or PNG.';
    return;
  }
  set({ ground: 'picture' });
  if (!store(PICTURE, picture)) note.textContent = 'The picture is too large to remember, so it will be gone after a reload.';
}

$('boards').innerHTML = Object.entries(BOARDS).map(([id, [name, light, dark]]) =>
  `<label><input type="radio" name="board" value="${id}"><span class="mini-board" style="--l:${light};--d:${dark}"></span>${name}</label>`).join('');
$('sets').innerHTML = Object.entries(SETS).map(([id, [name]]) =>
  `<label><input type="radio" name="pieces" value="${id}"><span>${pieceSvg('n', 'w', id)}${pieceSvg('n', 'b', id)}</span>${name}</label>`).join('');
$('grounds').insertAdjacentHTML('afterbegin', Object.entries(GROUNDS).map(([id, [name, color]]) =>
  `<label><input type="radio" name="ground" value="${id}"><span style="background:${color}"></span>${name}</label>`).join(''));

try {
  const saved = JSON.parse(localStorage.getItem(KEY)) || {};
  const pic = localStorage.getItem(PICTURE);
  if (pic?.startsWith('data:image/jpeg;base64,')) picture = pic;
  if (saved.board === 'grey') saved.board = 'pink'; // pink replaced grey
  if (Object.hasOwn(BOARDS, saved.board)) theme.board = saved.board;
  if (Object.hasOwn(SETS, saved.pieces)) theme.pieces = saved.pieces;
  if (Number.isFinite(saved.size) && saved.size >= MIN) theme.size = saved.size;
  if (Object.hasOwn(GROUNDS, saved.ground) || saved.ground === 'custom' || (saved.ground === 'picture' && picture)) theme.ground = saved.ground;
  if (/^#[0-9a-f]{6}$/i.test(saved.color)) theme.color = saved.color;
} catch { /* fall back to the default theme */ }
usePieces(theme.pieces);
apply();

$('theme').onclick = () => { $('themenote').textContent = ''; apply(); $('themes').showModal(); };
$('themes').addEventListener('click', (e) => { if (e.target === $('themes')) $('themes').close(); });
$('boards').addEventListener('change', (e) => set({ board: e.target.value }));
$('sets').addEventListener('change', (e) => setPieces(e.target.value));
$('size').addEventListener('input', (e) => setSize(Number(e.target.value)));
$('autosize').onclick = () => set({ size: null });
$('resize').addEventListener('dblclick', () => set({ size: null }));
$('resize').addEventListener('pointerdown', (e) => {
  if (e.button) return;
  e.preventDefault();
  const grip = $('resize'), from = boardSize();
  grip.setPointerCapture(e.pointerId);
  grip.classList.add('on');
  const move = (ev) => {
    const dx = ev.clientX - e.clientX, dy = ev.clientY - e.clientY;
    if (dx || dy) setSize(from + (Math.abs(dx) > Math.abs(dy) ? dx : dy));
  };
  const end = () => { grip.classList.remove('on'); grip.removeEventListener('pointermove', move); };
  grip.addEventListener('pointermove', move);
  grip.addEventListener('lostpointercapture', end, { once: true });
});
$('grounds').addEventListener('change', (e) => {
  if (e.target.name !== 'ground') return;
  if (e.target.value === 'picture' && !picture) { apply(); $('picturefile').click(); } else set({ ground: e.target.value });
});
$('customcolor').addEventListener('input', (e) => set({ ground: 'custom', color: e.target.value }));
$('choosepicture').onclick = () => $('picturefile').click();
$('picturefile').addEventListener('change', (e) => { const [file] = e.target.files; e.target.value = ''; if (file) usePicture(file); });
$('resettheme').onclick = () => { picture = null; store(PICTURE, null); $('themenote').textContent = ''; set(DEFAULT); setPieces(DEFAULT.pieces); };
