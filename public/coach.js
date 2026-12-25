// Coach Shelly, drawn in SVG. setMood() swaps the face, arms and the colour behind the portrait.
const SKIN = '#dc9f78', SHADE = '#c98760', HAIR = '#38211e', WARM = '#6e3b30', TOP = '#b9d3ea', FOLD = '#96b7d6';
const LIP = '#b9584f', LOWER = '#d27a6d', INSIDE = '#6d2029';

const CLOSED = (lift) => `<path d="M103 ${143 - lift}Q112 137 120 140Q128 137 138 ${142 - lift}Q129 147 120 147Q111 147 103 ${143 - lift}z" fill="${LIP}"/><path d="M106 ${144 - lift}Q120 149 135 ${143 - lift}Q131 155 120 155Q110 155 106 ${144 - lift}z" fill="${LOWER}"/><path d="M101 ${142 - lift}Q111 147 120 146.5Q130 147 140 ${141 - lift}" class="ln thin"/>`;
const FACE = {
  calm: { brows: 'M87 89Q97 82 111 87M131 87Q144 81 153 88', eye: 'open', mouth: CLOSED(1) },
  happy: { brows: 'M87 86Q97 78 111 84M131 84Q144 77 153 85', eye: 'smile', mouth: `<path d="M100 137Q120 143 141 136Q138 158 120 158Q104 158 100 137z" fill="${INSIDE}" stroke="${LIP}" stroke-width="3" stroke-linejoin="round"/><path d="M104 140Q120 145 137 139L135 145Q120 149 106 145z" fill="#fff"/>` },
  thinking: { brows: 'M87 85Q97 77 111 83M131 90Q144 85 153 90', eye: 'open', look: [2.5, -1], mouth: `<path d="M109 145Q118 138 132 142Q130 151 119 151Q111 151 109 145z" fill="${LOWER}"/><path d="M107 146Q118 144 134 142" class="ln thin"/>` },
  worried: { brows: 'M87 91Q98 84 111 82M131 82Q144 84 153 91', eye: 'open', mouth: `<path d="M105 149Q112 140 120 142Q128 140 136 148Q128 146 120 146.5Q112 146 105 149z" fill="${LIP}"/><path d="M107 149Q120 144 134 148Q129 154 120 154Q111 154 107 149z" fill="${LOWER}"/><path d="M104 150Q120 142 137 149" class="ln thin"/>` },
  shocked: { brows: 'M87 80Q97 72 111 78M131 78Q144 72 153 80', eye: 'wide', mouth: `<ellipse cx="120" cy="147" rx="9" ry="10" fill="${INSIDE}" stroke="${LIP}" stroke-width="3.5"/><path d="M114 153Q120 148 126 153Q120 158 114 153z" fill="#e0737a"/>` },
};

const sleeve = (d) => `<path d="${d}" fill="none" stroke="${FOLD}" stroke-width="28" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${TOP}" stroke-width="22" stroke-linecap="round"/>`;
const ARM = {
  rest: '',
  point: `${sleeve('M192 246Q213 228 207 194')}<path d="M206 184v-14" stroke="${SHADE}" stroke-width="17"/><circle cx="206" cy="163" r="13" fill="${SKIN}"/><path d="M206 158v-27" stroke="${SKIN}" stroke-width="9.5" stroke-linecap="round"/><path d="M196 164q5 5 11 3" class="ln thin"/>`,
  chin: `${sleeve('M186 244Q190 214 164 192')}<path d="M156 184L146 175" stroke="${SHADE}" stroke-width="17" stroke-linecap="round"/><circle cx="142" cy="170" r="12" fill="${SKIN}"/><path d="M139 163L127 160" stroke="${SKIN}" stroke-width="9" stroke-linecap="round"/><path d="M137 171q4 4 9 2" class="ln thin"/>`,
  cheeks: `${sleeve('M52 244Q46 210 66 184')}${sleeve('M188 244Q194 210 174 184')}<path d="M73 170L83 144M167 170L157 144" stroke="${SHADE}" stroke-width="18" stroke-linecap="round"/><path d="M73 168L84 139M167 168L156 139" stroke="${SKIN}" stroke-width="14" stroke-linecap="round"/>`,
};
const ARMS = { calm: 'rest', happy: 'point', thinking: 'chin', worried: 'point', shocked: 'cheeks' };

function eye(x, side, kind, [dx, dy]) {
  if (kind === 'smile') return `<path d="M${x - 10} 107Q${x} 96 ${x + 10} 107" class="ln lid"/>`;
  const up = kind === 'wide' ? 14 : 9, low = kind === 'wide' ? 11 : 7, r = kind === 'wide' ? 5 : 6;
  const out = x + side * 11, inn = x - side * 10;
  return `<path d="M${inn} 106Q${x} ${105 - up * 1.3} ${out} 104Q${x} ${105 + low * 1.3} ${inn} 106z" fill="#fff"/>
  <circle cx="${x + dx}" cy="${104 + dy}" r="${r}" fill="#2b1613"/><circle cx="${x + dx + 2}" cy="${102 + dy}" r="1.9" fill="#fff"/>
  <path d="M${inn} 106Q${x} ${105 - up * 1.3} ${out} 104l${side * 1.5}-1" class="ln lid"/>
  <path d="M${inn + side * 3} ${97 - up * 0.35}Q${x} ${99 - up} ${out - side} ${97 - up * 0.3}" class="ln fold"/>`;
}

// A small cherry pair for the top's print.
const cherry = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-4 4Q-2-4 3-7Q4-1 5 3" fill="none" stroke="#3f7a45" stroke-width="1.5"/><circle cx="-4" cy="6" r="3.6" fill="#c8283a"/><circle cx="5" cy="5" r="3.6" fill="#c8283a"/></g>`;

export function coachSvg(mood) {
  const f = FACE[mood];
  const look = f.look || [0, 0];
  return `<svg viewBox="0 0 240 250" role="img" aria-label="Coach Shelly, looking ${mood}">
  <style>.ln{fill:none;stroke:#3a1f1a;stroke-width:3.5;stroke-linecap:round;stroke-linejoin:round}.thin{stroke-width:2;opacity:.6}.lid{stroke-width:3.2}.fold{stroke-width:1.6;opacity:.45}.strand{fill:none;stroke:${WARM};stroke-width:4;stroke-linecap:round}</style>
  <defs><linearGradient id="hair" x1="0" y1="0" x2="0" y2="1"><stop offset=".35" stop-color="${HAIR}"/><stop offset="1" stop-color="#673628"/></linearGradient></defs>
  <path d="M130 18C86 12 56 44 56 88C56 106 38 112 38 132C38 144 28 150 28 168C28 180 22 188 30 202C36 220 58 218 66 228C78 234 96 226 102 212L150 200C166 206 184 200 188 186C200 178 196 164 194 156C202 144 192 134 190 122C186 110 184 104 184 90C184 46 164 20 130 18z" fill="url(#hair)"/>
  <path d="M76 208Q100 196 104 188H140Q144 196 168 208L150 250H92z" fill="${SKIN}"/>
  <path d="M102 156H140V198Q121 216 102 198z" fill="${SHADE}"/>
  <path d="M38 250C40 218 58 206 82 200Q92 226 121 228Q150 226 160 200C184 206 200 218 202 250z" fill="${TOP}"/>
  <g stroke="#fff" stroke-width="1.5" opacity=".6"><path d="M52 219V250M62 211V250M72 206V250M82 203V250M92 217V250M102 224V250M112 228V250M122 229V250M132 228V250M142 224V250M152 215V250M162 203V250M172 206V250M182 212V250M192 224V250"/></g>
  <path d="M82 200Q92 226 121 228Q150 226 160 200" fill="none" stroke="${FOLD}" stroke-width="4"/>
  ${cherry(72, 232)}${cherry(106, 241, 0.9)}${cherry(142, 238)}${cherry(176, 230, 0.9)}
  <path d="M93 195Q104 213 111 213M131 213Q142 211 149 195" fill="none" stroke="#c99a2e" stroke-width="1.5"/>
  <rect x="110" y="209" width="22" height="8" rx="1.5" fill="#e8bf45" stroke="#b98a20"/><path d="M121 215l-2.5-2.5a1.4 1.4 0 0 1 2.5-1.3a1.4 1.4 0 0 1 2.5 1.3z" fill="none" stroke="#7a5510" stroke-width=".9"/>
  <path d="M72 96C68 30 172 30 168 96C170 128 162 148 146 159Q121 174 96 159C79 148 70 128 72 96z" fill="${SKIN}"/>
  <path d="M156 66C165 78 168 88 168 96C170 128 162 148 146 159Q134 167 121 167C148 150 162 116 156 66z" fill="${SHADE}" opacity=".5"/>
  <ellipse cx="89" cy="127" rx="10" ry="6" fill="#e0705c" opacity=".32"/><ellipse cx="151" cy="127" rx="9" ry="6" fill="#e0705c" opacity=".32"/>
  <path d="${f.brows}" fill="none" stroke="#43271f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  ${eye(100, -1, f.eye, look)}${eye(142, 1, f.eye, look)}
  <path d="M109 122Q104 130 112 131M132 122Q137 130 129 131M116 132Q121 135 125 132" class="ln thin"/><path d="M121 108v13" stroke="#f0bd99" stroke-width="5" stroke-linecap="round" opacity=".8"/><ellipse cx="121" cy="124" rx="5" ry="3.5" fill="#f0bd99" opacity=".7"/>
  ${f.mouth}
  <path d="M142 45C112 50 92 72 82 98C78 114 74 128 60 140C64 126 58 112 58 92C56 46 90 18 130 18C166 20 188 52 184 94C184 108 190 118 188 134C176 126 170 112 167 98C164 74 156 56 142 45z" fill="${HAIR}"/>
  <path d="M142 45Q141 32 134 21" fill="none" stroke="#1f100e" stroke-width="2" stroke-linecap="round"/><path d="M132 40C104 46 82 68 72 100M122 30C92 36 70 58 65 88M150 38C166 50 174 70 176 94" class="strand" opacity=".7"/>
  <path d="M50 124C36 138 50 148 38 162C30 176 42 184 36 198M62 142C46 158 62 168 50 184C46 198 58 206 66 216M184 128C194 142 180 152 188 166C190 176 184 184 178 190" class="strand"/><path d="M44 118C30 124 32 134 24 140M192 146C202 150 198 160 206 166M88 26C76 28 68 36 62 44" fill="none" stroke="${HAIR}" stroke-width="1.6" stroke-linecap="round"/>
  <path d="M72 116C54 134 78 148 66 166C60 182 84 188 84 204C88 214 80 224 72 228C54 224 40 210 44 188C38 164 58 146 60 116z" fill="url(#hair)"/>
  <path d="M65 140C58 152 70 160 60 176C56 190 70 196 74 212" class="strand"/>
  <circle cx="74" cy="134" r="5" fill="none" stroke="#e2b53c" stroke-width="2.5"/>
  ${ARM[ARMS[mood]]}
</svg>`;
}

export function setMood(el, mood) {
  if (el.dataset.mood === mood) return;
  el.dataset.mood = mood;
  el.innerHTML = coachSvg(mood);
}
