// CLASSIC shapes: "Cburnett" set by Colin M.L. Burnett (Wikimedia Commons, GPLv2+ / CC BY-SA 3.0).
const CLASSIC = {
  p: ['<path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z"/>', ''],
  n: ['<path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21"/><path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3"/>', '<circle cx="9" cy="25.5" r=".6"/><ellipse cx="14.5" cy="15.5" rx=".6" ry="1.5" transform="rotate(30 14.5 15.5)"/>'],
  b: ['<path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.35.49-2.32.47-3-.5 1.35-1.46 3-2 3-2z"/><path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"/><circle cx="22.5" cy="8" r="2.5"/>', '<path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5"/>'],
  r: ['<path d="M9 39h27v-3H9zM12 36v-4h21v4zM11 14V9h4v2h5V9h5v2h5V9h4v5l-3 3H14zM14 17h17v12.5H14zM14 29.5h17l1.5 2.5h-20z"/>', '<path d="M12.5 14h20M14 17h17M14 29.5h17M12.5 32h20M12 36h21"/>'],
  q: ['<path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5z"/><path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z"/><circle cx="6" cy="12" r="2"/><circle cx="14" cy="9" r="2"/><circle cx="22.5" cy="8" r="2"/><circle cx="31" cy="9" r="2"/><circle cx="39" cy="12" r="2"/>', '<path d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0"/>'],
  k: ['<path d="M22.5 11.6V6M20 8h5"/><path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5"/><path d="M12.5 37c5.5 3.5 14.5 3.5 20 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-2.5-7.5-12-10.5-16-4-3 6 6 10.5 6 10.5z"/>', '<path d="M12.5 30c5.5-3 14.5-3 20 0m-20 3.5c5.5-3 14.5-3 20 0m-20 3.5c5.5-3 14.5-3 20 0"/>'],
};

// Simple geometric shapes drawn for Chesska.
const FOOT = '<rect x="10" y="34" width="25" height="5" rx="2"/>';
const MODERN = {
  p: ['<path d="M18.5 20h8l3.5 14H15z"/><circle cx="22.5" cy="15" r="6"/>' + FOOT, ''],
  n: ['<path d="M15 34c0-7 6-9 6-13l-7 4-4-4 6-9 3-5 3 3c8 1 12 9 11 24z"/>' + FOOT, '<path d="M19 14.5v.1"/>'],
  b: ['<path d="M22.5 11c6 5 8 9 8 13 0 4-3 6-4 10h-8c-1-4-4-6-4-10 0-4 2-8 8-13z"/><circle cx="22.5" cy="8.5" r="3"/>' + FOOT, '<path d="M22.5 17v9M18.5 21h8"/>'],
  r: ['<path d="M12 9h5v4h3V9h5v4h3V9h5v9l-3 3v13H15V21l-3-3z"/>' + FOOT, '<path d="M15.5 21h14"/>'],
  q: ['<path d="M9 13l7 8 1-12 5.5 11L28 9l1 12 7-8-5 21H14z"/><circle cx="9" cy="12" r="2.5"/><circle cx="17" cy="8.5" r="2.5"/><circle cx="28" cy="8.5" r="2.5"/><circle cx="36" cy="12" r="2.5"/>' + FOOT, '<path d="M15 29.500h15"/>'],
  k: ['<path d="M21 4h3v3h3v3h-3v5h-3v-5h-3V7h3z"/><path d="M11 18c5-5 18-5 23 0l-5 16H16z"/>' + FOOT, '<path d="M15.5 29.500h14"/>'],
};
const INK = '#15181a', DARK = '#24292c';

// Each style: [name, shapes, white's colours, black's colours]; colours are [fill, inner lines, outline].
export const SETS = {
  classic: ['Classic', CLASSIC, ['#fff', INK, INK], [DARK, '#dfe7ea', INK]],
  modern: ['Modern', MODERN, ['#fff', INK, INK], [DARK, '#dfe7ea', INK]],
  wooden: ['Wooden', CLASSIC, ['#f6dfb0', '#5b3217', '#5b3217'], ['#6b3a1c', '#f6dfb0', '#2c1508']],
  royal: ['Royal', MODERN, ['#fbf3da', '#7a5a10', '#7a5a10'], ['#7c1f33', '#f3cf6b', '#3a0a16']],
  discs: ['Discs', 'disc', ['#fff', INK, INK], [DARK, '#fff', INK]],
  letters: ['Letters', 'letter', ['#fff', INK, INK], [DARK, '#fff', INK]],
};
let current = 'classic';
export function usePieces(id) { current = id; }

export function pieceSvg(type, color, set = current) {
  const [, shapes, white, black] = SETS[set];
  const [fill, inner, line] = color === 'w' ? white : black;
  let art;
  if (shapes === 'disc') {
    art = `<circle cx="22.5" cy="22.5" r="19" fill="${fill}" stroke="${line}"/><g transform="translate(7.9 7.5) scale(.65)" fill="${inner}" stroke="${inner}" stroke-width="1">${MODERN[type][0]}</g><g transform="translate(7.9 7.5) scale(.65)" fill="none" stroke="${fill}" stroke-width="2">${MODERN[type][1]}</g>`;
  } else if (shapes === 'letter') {
    art = `<rect x="5" y="5" width="35" height="35" rx="8" fill="${fill}" stroke="${line}"/><text x="22.5" y="32" text-anchor="middle" font-family="Figtree,system-ui,sans-serif" font-weight="800" font-size="27" fill="${inner}">${type.toUpperCase()}</text>`;
  } else {
    art = `<g fill="${fill}" stroke="${line}">${shapes[type][0]}</g><g fill="none" stroke="${inner}">${shapes[type][1]}</g>`;
  }
  return `<svg viewBox="0 0 45 45" aria-hidden="true" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${art}</svg>`;
}
