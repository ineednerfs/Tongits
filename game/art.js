/* All art in this game is original and drawn here in code, pixel by pixel. */
'use strict';
class Pix {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Array(w * h).fill(null); }
  p(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; return this; }
  g(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? null : this.d[y * this.w + x]; }
  r(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.p(x + i, y + j, c); return this; }
  e(cx, cy, rx, ry, c, test) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 && (!test || test(x, y))) this.p(x, y, c);
    return this;
  }
  l(x0, y0, x1, y1, c) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) this.p(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c); return this; }
  tri(ax, ay, bx, by, cx, cy, c) {
    const s = (x1, y1, x2, y2, x, y) => (x - x2) * (y1 - y2) - (x1 - x2) * (y - y2);
    for (let y = Math.min(ay, by, cy) | 0; y <= Math.max(ay, by, cy); y++) for (let x = Math.min(ax, bx, cx) | 0; x <= Math.max(ax, bx, cx); x++) {
      const a = s(ax, ay, bx, by, x, y), b = s(bx, by, cx, cy, x, y), d = s(cx, cy, ax, ay, x, y);
      if (!((a < 0 || b < 0 || d < 0) && (a > 0 || b > 0 || d > 0))) this.p(x, y, c);
    }
    return this;
  }
  bmp(x, y, rows, c, k = 1) { rows.forEach((s, j) => [...s].forEach((ch, i) => { if (ch !== '.' && ch !== ' ') this.r(x + i * k, y + j * k, k, k, typeof c === 'string' ? c : c[ch]); })); return this; }
  outline(c) {
    const o = this.d.slice();
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!o[y * this.w + x]) {
      const g = (a, b) => a >= 0 && b >= 0 && a < this.w && b < this.h && o[b * this.w + a];
      if (g(x - 1, y) || g(x + 1, y) || g(x, y - 1) || g(x, y + 1)) this.d[y * this.w + x] = c;
    }
    return this;
  }
  put(src, x, y, sx = 0, sy = 0, w = src.w, h = src.h, flip) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = src.g(sx + i, sy + j); if (c) flip ? this.p(x + w - 1 - i, y + h - 1 - j, c) : this.p(x + i, y + j, c); }
    return this;
  }
  draw(cv) {
    cv.width = this.w; cv.height = this.h; const x = cv.getContext('2d');
    for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) { const c = this.d[j * this.w + i]; if (c) { x.fillStyle = c; x.fillRect(i, j, 1, 1); } }
    return cv;
  }
}
const INK = '#2b2540';
const SUITC = [['#2c2b38', '#7d7b90'], ['#e0262f', '#ff8a7d'], ['#2c2b38', '#7d7b90'], ['#e0262f', '#ff8a7d']]; // spade heart club diamond: black and red
const SUITB = [
  ['....#....', '...###...', '..#####..', '.#######.', '#########', '#########', '.##.#.##.', '....#....', '...###...'],
  ['.##...##.', '####.####', '#########', '#########', '#########', '.#######.', '..#####..', '...###...', '....#....'],
  ['...###...', '..#####..', '..#####..', '.#######.', '#########', '#########', '.##.#.##.', '....#....', '...###...'],
  ['....#....', '...###...', '..#####..', '.#######.', '#########', '.#######.', '..#####..', '...###...', '....#....']];
SUITB[2] = ['...###...', '..#####..', '..#####..', '...###...', '.##.#.##.', '#########', '####.####', '.##.#.##.', '...###...'];
const GL = {
  A: ['.###.', '##.##', '##.##', '##.##', '#####', '##.##', '##.##'], 2: ['####.', '...##', '...##', '.###.', '##...', '##...', '#####'],
  3: ['####.', '...##', '...##', '.###.', '...##', '...##', '####.'], 4: ['##.##', '##.##', '##.##', '#####', '...##', '...##', '...##'],
  5: ['#####', '##...', '##...', '####.', '...##', '...##', '####.'], 6: ['.###.', '##...', '##...', '####.', '##.##', '##.##', '.###.'],
  7: ['#####', '...##', '...##', '..##.', '..##.', '.##..', '.##..'], 8: ['.###.', '##.##', '##.##', '.###.', '##.##', '##.##', '.###.'],
  9: ['.###.', '##.##', '##.##', '.####', '...##', '...##', '.###.'], 10: ['#.###', '#.#.#', '#.#.#', '#.#.#', '#.#.#', '#.#.#', '#.###'],
  J: ['..###', '...##', '...##', '...##', '...##', '##.##', '.###.'], Q: ['.###.', '##.##', '##.##', '##.##', '##.##', '.###.', '...##'], K: ['##.##', '##.##', '####.', '###..', '####.', '##.##', '##.##']
};
const RN = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

/* ---------- people ---------- */
const SK = { a: ['#e0a06c', '#c27c4e', '#f2bd8b'], b: ['#c98452', '#a6633a', '#e2a272'], c: ['#b06f43', '#8c5230', '#cc8d5c'] };
function face(P, o) {
  const [s, sh, hi] = SK[o.sk], m = o.mood || 0, cy = o.cy || 23;
  P.r(20, cy + 6, 9, 10, sh);                             // neck
  P.r(14, cy - 1, 3, 5, sh).r(32, cy - 1, 3, 5, sh);      // ears
  P.e(24, cy - 1, 8.6, 9.6, s); P.r(17, cy, 15, 5, s); P.e(24, cy + 5, 6.6, 5.4, s);
  P.e(24, cy - 1, 8.6, 9.6, sh, (x) => x > 30); P.r(29, cy + 5, 2, 3, sh);
  P.r(18, cy + 3, 2, 2, hi);
  const eb = o.brow || '#2a1c22', by = cy - 3 + (m === 1 ? -1 : 0);
  P.r(18, by, 4, 1, eb).r(27, by, 4, 1, eb);
  if (m === 2) { P.p(21, by, s).p(21, by - 1, eb).p(27, by, s).p(27, by - 1, eb); }
  if (m === 3 || m === 1) { const k = '#33202a'; P.r(18, cy, 4, 1, k).r(27, cy, 4, 1, k); if (m === 1) P.p(18, cy + 1, k).p(21, cy + 1, k).p(27, cy + 1, k).p(30, cy + 1, k); }
  else { P.r(18, cy - 1, 4, 3, '#fff6e6').r(27, cy - 1, 4, 3, '#fff6e6').r(19, cy - 1, 2, 3, '#33202a').r(28, cy - 1, 2, 3, '#33202a').p(19, cy - 1, '#fff').p(28, cy - 1, '#fff'); if (o.lash) P.r(17, cy - 2, 5, 1, eb).r(27, cy - 2, 5, 1, eb); }
  P.r(24, cy + 1, 1, 3, sh).r(23, cy + 3, 3, 1, sh);
  const mc = o.lip || '#8d3b32';
  if (m === 1) P.r(20, cy + 6, 9, 1, mc).r(21, cy + 7, 7, 1, '#fff').r(22, cy + 8, 5, 1, mc);
  else if (m === 2) P.r(22, cy + 6, 5, 1, mc).p(21, cy + 7, mc).p(27, cy + 7, mc);
  else P.r(21, cy + 7, 7, 1, mc).p(20, cy + 6, mc).p(28, cy + 6, mc);
}
function torso(P, c, sh, cy = 50, rx = 19, ry = 13) { P.e(24, cy, rx, ry, c); P.e(24, cy, rx, ry, sh, x => x > 36); }
function flower(P, x, y, c = '#fffbe8', k = '#ffd23f') { return P.p(x, y - 1, c).p(x, y + 1, c).p(x - 1, y, c).p(x + 1, y, c).p(x, y, k); }
const CHARS = [
  { id: 'nena', name: 'Aling Nena', note: 'Terno gown and gold payneta comb', bg: ['#c23b6e', '#d95585'], draw(P, m) {
    P.e(24, 18, 12, 13, '#2e1d2b'); P.e(24, 6, 6, 5, '#2e1d2b').e(23, 5, 3, 2, '#54354a');
    P.r(17, 5, 15, 2, '#ffcf4a').r(18, 3, 2, 2, '#ffcf4a').r(23, 2, 3, 3, '#ffcf4a').r(29, 3, 2, 2, '#ffcf4a').p(24, 3, '#ef3e45');
    torso(P, '#fbe4ef', '#e8bcd3');
    face(P, { sk: 'a', mood: m, lash: 1, lip: '#d2304a' });
    P.e(24, 13, 9, 3.4, '#2e1d2b').r(15, 13, 2, 6, '#2e1d2b').r(32, 13, 2, 6, '#2e1d2b');
    P.r(14, 27, 2, 2, '#ffcf4a').r(33, 27, 2, 2, '#ffcf4a').p(14, 29, '#ff6b7a').p(34, 29, '#ff6b7a');
    P.e(8, 38, 7, 9, '#ffd6e8').e(40, 38, 7, 9, '#f3b3cf'); for (const x of [4, 8, 12]) P.l(x, 32, x, 45, '#ee9fc0'); for (const x of [36, 40, 44]) P.l(x, 32, x, 45, '#d989ad');
    P.tri(16, 38, 24, 47, 32, 38, SK.a[0]); P.l(15, 38, 24, 47, '#fff').l(33, 38, 24, 47, '#fff'); flower(P, 24, 45, '#ff8fb3');
  } },
  { id: 'berto', name: 'Mang Berto', note: 'Salakot hat and barong Tagalog', bg: ['#2d8a5f', '#3ea877'], draw(P, m) {
    torso(P, '#f6ecd0', '#dcc99b'); P.r(15, 17, 3, 9, '#8f8f98').r(31, 17, 3, 9, '#8f8f98');
    face(P, { sk: 'b', mood: m, brow: '#6d6a72', cy: 24 });
    P.r(18, 29, 5, 2, '#77747c').r(26, 29, 5, 2, '#77747c').p(17, 30, '#77747c').p(31, 30, '#77747c').r(23, 28, 3, 1, '#77747c');
    P.tri(24, 1, 2, 17, 46, 17, '#d79a3f'); P.tri(24, 1, 26, 17, 46, 17, '#b77a2b'); P.r(3, 17, 43, 2, '#8c5a20');
    for (let i = 0; i < 4; i++) P.l(24, 3, 6 + i * 5, 16, '#f0bd62'); P.l(24, 3, 34, 16, '#8c5a20').l(24, 3, 40, 16, '#8c5a20'); P.r(23, 0, 3, 3, '#ffd76a');
    P.tri(18, 38, 24, 46, 30, 38, '#fffaf0'); P.l(18, 38, 23, 45, '#cbb57e').l(30, 38, 25, 45, '#cbb57e');
    P.r(24, 44, 1, 4, '#cbb57e'); for (const x of [17, 31]) for (let y = 41; y < 48; y += 2) P.p(x, y, '#b89f62').p(x - 1, y + 1, '#b89f62').p(x + 1, y + 1, '#b89f62');
  } },
  { id: 'kidlat', name: 'Datu Kidlat', note: 'Red putong, gold and warrior tattoos', bg: ['#2b5fa8', '#3f7cc9'], draw(P, m) {
    P.e(24, 22, 12, 14, '#241a22').r(12, 22, 5, 16, '#241a22').r(32, 22, 5, 16, '#241a22');
    torso(P, SK.c[0], SK.c[1]); face(P, { sk: 'c', mood: m });
    P.r(15, 11, 19, 6, '#d8303a').r(15, 15, 19, 1, '#ffcf4a').r(15, 11, 19, 1, '#f3646a').tri(33, 11, 42, 5, 40, 14, '#d8303a').tri(33, 14, 42, 16, 39, 21, '#a51f2c'); P.e(24, 8, 8, 4, '#241a22');
    P.r(23, 12, 3, 3, '#ffcf4a').p(24, 13, '#fff3b0');
    P.r(13, 26, 2, 4, '#ffcf4a').r(34, 26, 2, 4, '#ffcf4a');
    for (const x of [17, 31]) P.p(x, 27, '#3b3f6e').p(x, 29, '#3b3f6e').p(x + (x < 20 ? 1 : -1), 28, '#3b3f6e');
    for (let i = 0; i < 4; i++) { P.l(7 + i * 3, 46, 9 + i * 3, 42 - i, '#3b3f6e').l(9 + i * 3, 42 - i, 11 + i * 3, 46, '#3b3f6e'); P.l(41 - i * 3, 46, 39 - i * 3, 42 - i, '#3b3f6e').l(39 - i * 3, 42 - i, 37 - i * 3, 46, '#3b3f6e'); }
    P.e(24, 38, 10, 4, '#ffcf4a', (x, y) => y > 38).e(24, 38, 6, 2, '#d99a1f', (x, y) => y > 39); P.r(22, 42, 5, 4, '#ffcf4a').p(24, 43, '#ef3e45');
  } },
  { id: 'amihan', name: 'Lola Amihan', note: 'Cordillera beads and handwoven cloth', bg: ['#b5472f', '#cf6243'], draw(P, m) {
    P.e(24, 20, 12, 14, '#8d8a96').r(12, 20, 5, 20, '#8d8a96').r(32, 20, 5, 20, '#77748a');
    torso(P, '#c4252f', '#971a28'); for (let x = 6; x < 44; x += 6) P.r(x, 39, 2, 9, '#231a2e').p(x + 2, 42, '#ffd76a').p(x + 2, 45, '#fff');
    face(P, { sk: 'b', mood: m, brow: '#7a7684' }); P.p(17, 26, SK.b[1]).p(31, 26, SK.b[1]).p(19, 30, SK.b[1]).p(29, 30, SK.b[1]);
    P.e(24, 12, 9, 3, '#a5a2ae');
    for (let x = 13; x < 36; x++) { P.p(x, 13, ['#d8303a', '#d8303a', '#fff6e6', '#231a2e'][x % 4]); P.p(x, 14, ['#ffcf4a', '#d8303a', '#231a2e', '#d8303a'][x % 4]); P.p(x, 15, ['#d8303a', '#fff6e6', '#d8303a', '#ffcf4a'][x % 4]); }
    P.r(23, 5, 2, 8, '#fff6e6').r(26, 3, 2, 10, '#ef7a3a').r(20, 7, 2, 6, '#ef7a3a').p(23, 5, '#231a2e').p(26, 3, '#231a2e');
    for (let i = 0; i < 9; i++) { P.p(16 + i * 2, 37 + [0, 2, 3, 4, 4, 4, 3, 2, 0][i], i % 2 ? '#ffcf4a' : '#fff6e6'); P.p(16 + i * 2, 39 + [0, 2, 3, 4, 4, 4, 3, 2, 0][i], i % 2 ? '#fff6e6' : '#ef7a3a'); }
  } },
  { id: 'ligaya', name: 'Ligaya', note: 'Sampaguita garland, fiesta best', bg: ['#e0a11c', '#f0bb3f'], draw(P, m) {
    P.e(24, 18, 12, 13, '#4a2a22'); P.r(33, 22, 6, 6, '#4a2a22').r(35, 28, 5, 5, '#5f382c').r(34, 33, 6, 5, '#4a2a22').r(35, 38, 5, 4, '#5f382c').r(35, 42, 4, 2, '#ef3e45');
    torso(P, '#fffdf2', '#dfe3e6'); P.e(9, 42, 6, 6, '#f2f7f7').e(39, 43, 6, 6, '#cfdbe0');
    face(P, { sk: 'b', mood: m, lash: 1, lip: '#c93a42' });
    P.e(23, 12, 9.4, 4, '#4a2a22').r(15, 13, 2, 7, '#4a2a22').tri(20, 12, 32, 12, 32, 17, '#4a2a22');
    flower(P, 13, 13).p(12, 12, '#fff').p(14, 14, '#fff'); flower(P, 17, 9); flower(P, 11, 17);
    for (let i = 0; i < 9; i++) flower(P, 14 + i * 2.5, 36 + [0, 3, 5, 7, 8, 7, 5, 3, 0][i]); P.r(23, 45, 3, 3, '#5fae4b');
  } },
  { id: 'dodong', name: 'Kuya Dodong', note: 'Jeepney driver, towel always ready', bg: ['#6b4bb0', '#8565cb'], draw(P, m) {
    P.r(15, 12, 19, 12, '#241c22'); torso(P, '#19a3a0', '#107a80'); P.r(9, 44, 30, 2, '#ffd23f');
    face(P, { sk: 'c', mood: m }); for (const [x, y] of [[19, 32], [21, 33], [24, 33], [27, 33], [29, 32], [23, 34], [18, 30], [30, 30]]) P.p(x, y, SK.c[1]);
    P.e(24, 13, 10, 8, '#ef3e45', (x, y) => y <= 14); P.r(12, 14, 24, 3, '#b8222f').r(9, 16, 18, 2, '#8d1625'); P.r(21, 7, 7, 6, '#fff6e6').tri(24, 8, 22, 12, 27, 12, '#2b5fa8');
    P.tri(10, 38, 17, 36, 16, 48, '#fffdf2').r(9, 38, 7, 10, '#fffdf2').r(9, 43, 7, 1, '#ef3e45').r(9, 45, 7, 1, '#3f7cc9').e(20, 37, 6, 2, '#fffdf2');
    if (m !== 1) P.l(28, 30, 33, 32, '#f0d9a0');
  } }];
function rays(P, cx, cy, a, b, n) { for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) if (!P.g(x, y)) { const t = Math.atan2(y - cy, x - cx) / Math.PI * n; P.p(x, y, ((Math.floor(t) % 2) + 2) % 2 ? a : b); } }
const pc = {};
function portrait(ci, mood = 0) {
  const k = ci + '_' + mood; if (pc[k]) return pc[k];
  const P = new Pix(48, 48); CHARS[ci].draw(P, mood); P.outline(INK); rays(P, 24, 26, ...CHARS[ci].bg, 8);
  return pc[k] = P.draw(document.createElement('canvas'));
}
/* ---------- court cards ---------- */
function court(rank, s) {
  const P = new Pix(48, 48), [c, l] = SUITC[s], G = '#ffcf4a', G2 = '#d99a1f', sk = 'abcb'[s];
  if (rank === 11) { // Mandirigma, the warrior with a kampilan
    P.e(24, 20, 11, 12, '#241a22'); torso(P, SK[sk][0], SK[sk][1]); face(P, { sk });
    P.r(15, 10, 19, 6, c).r(15, 14, 19, 1, G).r(15, 10, 19, 1, l).tri(15, 11, 8, 5, 8, 15, c).e(24, 8, 8, 3, '#241a22').r(23, 11, 3, 3, G);
    P.tri(18, 36, 38, 48, 8, 48, c).l(18, 36, 36, 47, G); P.tri(37, 9, 41, 6, 41, 34, '#e9eef5').r(38, 12, 2, 22, '#c5cfdd').r(36, 34, 7, 2, G).r(38, 36, 3, 5, '#7a4a24');
  } else if (rank === 12) { // Reyna in a terno gown
    P.e(24, 18, 12, 13, '#2e1d2b'); torso(P, c, c); face(P, { sk, lash: 1, lip: '#d2304a' });
    P.e(24, 13, 9, 3, '#2e1d2b').r(15, 13, 2, 7, '#2e1d2b').r(32, 13, 2, 7, '#2e1d2b');
    P.r(16, 9, 17, 3, G).r(16, 11, 17, 1, G2); for (const [x, h] of [[16, 3], [20, 5], [24, 7], [28, 5], [32, 3]]) P.r(x, 9 - h, 1, h, G).p(x, 8 - h, '#fff6e6'); P.p(24, 10, c).p(20, 10, l).p(28, 10, l);
    P.e(9, 38, 6, 9, l).e(39, 38, 6, 9, l); for (const x of [6, 9, 12, 36, 39, 42]) P.l(x, 32, x, 46, c);
    P.tri(16, 37, 24, 45, 32, 37, SK[sk][0]).l(16, 37, 24, 45, '#fff6e6').l(32, 37, 24, 45, '#fff6e6').r(14, 27, 2, 3, G).r(33, 27, 2, 3, G);
  } else { // Datu, the chieftain
    P.r(13, 16, 23, 14, '#3a3138'); torso(P, c, c); face(P, { sk });
    P.e(24, 32, 7, 5, '#3a3138', (x, y) => y > 30).r(17, 26, 2, 6, '#3a3138').r(30, 26, 2, 6, '#3a3138').r(20, 28, 9, 1, '#3a3138').r(22, 30, 5, 1, '#8d3b32');
    P.tri(24, 2, 9, 15, 39, 15, G).tri(24, 2, 26, 15, 39, 15, G2).r(9, 15, 31, 2, c).l(24, 3, 16, 14, '#fff0a8').l(24, 3, 12, 14, '#fff0a8').r(23, 9, 3, 4, c).p(24, 10, l).r(23, 1, 3, 2, '#fff6e6');
    P.e(24, 40, 13, 5, G, (x, y) => y > 38).e(24, 42, 5, 4, G2).r(23, 41, 3, 3, l); for (const x of [8, 12, 37, 41]) P.r(x, 41, 1, 7, G);
  }
  return P.outline(INK);
}
const CW = 64, CH = 88;
function blank(fill, edge) {
  const P = new Pix(CW, CH); P.r(0, 0, CW, CH, fill);
  P.r(0, 0, CW, 1, edge).r(0, CH - 2, CW, 2, edge).r(0, 0, 1, CH, edge).r(CW - 1, 0, 1, CH, edge);
  return P;
}
function corners(P) { for (const [a, b] of [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2], [1, 1]]) for (const x of [a, CW - 1 - a]) for (const y of [b, CH - 1 - b]) P.d[y * CW + x] = null; return P; }
function suitAt(s, u, v) { // is the point inside the suit shape? u and v run from -1 to 1
  const c = (x, y, r) => (u - x) ** 2 + (v - y) ** 2 <= r * r, stem = v > .3 && v <= 1 && Math.abs(u) <= .1 + Math.max(0, v - .55) * .75;
  const heart = w => { const a = Math.abs(u); return (a - .47) ** 2 + (w + .38) ** 2 <= .29 || (w > -.38 && a <= .98 - (w + .2) * .82 && a <= 1 && w <= 1); };
  if (s === 1) return heart(v); if (s === 3) return Math.abs(u) / .82 + Math.abs(v) <= 1.03;
  if (s === 0) return (v < .72 && heart(-v * 1.32 - .04)) || stem;
  return c(0, -.5, .48) || c(-.52, .2, .48) || c(.52, .2, .48) || c(0, .02, .3) || stem;
}
function suit(P, s, x, y, n, c, hi) { // n pixels wide and tall
  const m = (n - 1) / 2; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (suitAt(s, (i - m) / m, (j - m) / m)) P.p(x + i, y + j, c);
  if (hi) { const k = Math.max(2, Math.round(n * .09)), [a, b] = [[.34, .42], [.2, .22], [.4, .14], [.4, .3]][s]; P.r(x + Math.round(n * a), y + Math.round(n * b), k, k, hi); }
}
/* Card styles. Each has a paper, an edge, inks for black and red suits, a small emblem and its own back. */
const BLK = ['#2c2b38', '#7d7b90'], RED = ['#e0262f', '#ff8a7d'];
function frameBack(edge, dark, fill) { return blank(edge === '#fff' ? '#fff' : edge, '#b9b4c4').r(4, 4, 56, 79, dark).r(6, 6, 52, 75, fill); }
function sun8(P, x, y, r, c) { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = (k, o) => [x + Math.cos(a + o) * k, y + Math.sin(a + o) * k]; P.tri(...q(r, 0), ...q(r * .6, -.35), ...q(r * .6, .35), c); } return P.e(x, y, r * .58, r * .58, c); }
function fish(P, x, y, c, d, k = 1) { return P.e(x, y, 6 * k, 3.4 * k, c).tri(x + 4 * k, y, x + 9 * k, y - 4 * k, x + 9 * k, y + 4 * k, d).r(x - 4 * k, y - 1, 1, 1, '#1b1a2c'); }
const STYLES = {
  classic: { name: 'Classic', paper: '#ffffff', edge: '#b9b4c4', ink: [BLK, RED], back() {
    const P = frameBack('#fff', '#2c2b38', '#d42a35'); for (const x of [13, 51]) for (const y of [13, 74]) P.e(x, y, 3.4, 3.4, '#ffc62e');
    P.e(32, 43, 20, 20, '#2c2b38'); parol(P, 32, 44, 17); return P;
  } },
  banig: { name: 'Banig', paper: '#fbeccb', edge: '#a9683a', ink: [['#3a2418', '#94684a'], ['#c4252f', '#f08070']], mark(P) { // woven mat
    for (let y = -10; y <= 10; y++) for (let x = -10; x <= 10; x++) if (Math.abs(x) + Math.abs(y) <= 10) P.p(48 + x, 15 + y, ['#c4252f', '#e0a24a', '#2b8a5c', '#e0a24a'][((x + 40 >> 2) + (y + 40 >> 2)) % 4]);
  }, back() {
    const P = frameBack('#fbeccb', '#5f3518', '#e0a24a'), c = ['#e8b869', '#c4252f', '#e8b869', '#2b8a5c']; for (let y = 6; y < 81; y++) for (let x = 6; x < 58; x++) P.p(x, y, c[(Math.abs(x - 32) + Math.abs(y - 43) >> 3) % 4]);
    for (let y = -17; y <= 17; y++) for (let x = -17; x <= 17; x++) if (Math.abs(x) + Math.abs(y) <= 17) P.p(32 + x, 43 + y, Math.abs(x) + Math.abs(y) > 14 ? '#5f3518' : '#fbeccb'); return sun8(P, 32, 43, 10, '#d98a12');
  } },
  gabi: { name: 'Gabi', paper: '#232a4d', edge: '#6f7fc0', ink: [['#eef1ff', '#ffffff'], ['#ff5a63', '#ffb0a8']], mark(P) { // night sky
    P.e(47, 14, 8, 8, '#ffe48a').e(51, 11.5, 7, 7, '#232a4d'); for (const [x, y] of [[56, 22], [37, 8], [57, 7]]) P.p(x, y, '#fff').p(x - 1, y, '#8fa2ea').p(x + 1, y, '#8fa2ea').p(x, y - 1, '#8fa2ea').p(x, y + 1, '#8fa2ea');
  }, back() {
    const P = frameBack('#6f7fc0', '#10142e', '#1c2347'); P.e(32, 40, 17, 17, '#2c3873').e(32, 40, 13, 13, '#ffe48a').e(38, 36, 11, 11, '#2c3873');
    for (const [x, y] of [[13, 13], [50, 15], [22, 17], [44, 66], [14, 64], [30, 71], [52, 56], [11, 38], [36, 12], [53, 30]]) P.p(x, y, '#fff').p(x - 1, y, '#a9b8ff').p(x + 1, y, '#a9b8ff').p(x, y - 1, '#a9b8ff').p(x, y + 1, '#a9b8ff');
    for (let x = 6; x < 58; x++) { const h = Math.round(5 + 3 * Math.sin(x / 5) + 2 * Math.sin(x / 2.3)); P.r(x, 81 - h, 1, h, '#10142e'); } return P;
  } },
  fiesta: { name: 'Fiesta', paper: '#ffffff', edge: '#e05a9b', ink: [BLK, RED], mark(P) { // street bunting
    ['#e0262f', '#ffc62e', '#2f7fe0', '#2ba36b'].forEach((c, i) => P.tri(30 + i * 8, 5, 37 + i * 8 - 1, 5, 33 + i * 8, 14, c)); P.r(29, 4, 33, 1, '#2c2b38');
  }, back() {
    const P = frameBack('#fff', '#2c2b38', '#fff'), c = ['#e0262f', '#ffc62e', '#2f7fe0', '#ff8fb3', '#2ba36b', '#f08a1d']; for (let y = 6; y < 81; y++) for (let x = 6; x < 58; x++) P.p(x, y, c[Math.floor((Math.atan2(y - 43.5, x - 32.5) / Math.PI + 1) * 6) % 6]);
    P.e(32, 43, 19, 19, '#2c2b38').e(32, 43, 17.4, 17.4, '#fff'); parol(P, 32, 44, 16); return P;
  } },
  ginto: { name: 'Ginto', paper: '#ffe9a6', edge: '#b57a10', ink: [['#33210a', '#8a6524'], ['#b5121f', '#ef7a68']], mark(P) { sun8(P, 48, 15, 11, '#d98a12').e(48, 15, 4, 4, '#fff6d6'); }, back() { // gold
    const P = frameBack('#ffd75e', '#5a3a06', '#e8a71c'); for (const x of [6, 48]) for (const y of [6, 71]) P.r(x, y, 10, 10, '#ffd75e').r(x + 2, y + 2, 6, 6, '#b57a10'); P.e(32, 43, 21, 21, '#5a3a06').e(32, 43, 19, 19, '#8c1722'); return sun8(P, 32, 43, 17, '#ffc62e').e(32, 43, 6, 6, '#fff0a0');
  } },
  dagat: { name: 'Dagat', paper: '#e6f8fb', edge: '#1f8fa8', ink: [['#0f3350', '#5b8fb0'], ['#e2343c', '#ff9a8c']], mark(P) { fish(P, 45, 11, '#f08a1d', '#ffc62e'); for (const [x, y, r] of [[36, 19, 1.5], [40, 23, 1], [55, 21, 2]]) P.e(x, y, r, r, '#8fd6e4'); }, back() { // sea
    const P = frameBack('#e6f8fb', '#0f3350', '#1f8fa8'), c = ['#38b3c8', '#1f8fa8', '#176f93', '#4fc6d4']; for (let j = 0; j < 9; j++) for (let i = -1; i < 6; i++) { const x = 10 + i * 12 + (j % 2) * 6, y = 14 + j * 9; for (const [r, q] of [[7, '#e6f8fb'], [6, c[j % 4]], [3, '#e6f8fb'], [2, c[(j + 1) % 4]]]) P.e(x, y, r, r, q, (a, b) => a > 5 && a < 58 && b > 5 && b < 81); }
    P.e(32, 43, 17, 17, '#0f3350').e(32, 43, 15.4, 15.4, '#e6f8fb'); return fish(P, 30, 43, '#f08a1d', '#ffc62e', 1.35);
  } }
};
let STYLE = 'classic';
function cardPix(id, st = STYLE) { // big rank and suit in the corner, one clear picture, plain face
  const r = id % 13 + 1, s = id / 13 | 0, Z = STYLES[st], [c, l] = Z.ink[s % 2], P = blank(Z.paper, Z.edge); if (Z.mark) Z.mark(P);
  if (r > 10) P.put(court(r, s), 14, 39, 0, 0, 48, 47);
  else if (r === 1) { sun8(P, 40, 60, 22.5, '#ffc62e').e(40, 60, 16.4, 16.4, '#ffc62e').e(40, 60, 14.4, 14.4, '#fff6d6'); suit(P, s, 31, 51, 19, ...SUITC[s]); }
  else suit(P, s, 25, 46, 35, c, l);
  P.bmp(4, 4, GL[RN[r]], c, 3); suit(P, s, 4, 27, 15, c);
  return corners(P);
}
function parol(P, cx, cy, R, rot = 0) {
  const pt = (k, i) => [cx + Math.sin(rot + i * Math.PI / 5) * k, cy - Math.cos(rot + i * Math.PI / 5) * k], cols = ['#ffcf4a', '#ef3e45', '#4fbfa8', '#ff8fb3', '#f08a1d'];
  for (let i = 0; i < 5; i++) { const a = pt(R, i * 2), b = pt(R * .45, i * 2 - 1), d = pt(R * .45, i * 2 + 1); P.tri(...a, ...b, cx, cy, cols[i]).tri(...a, ...d, cx, cy, '#fff3c4'); }
  P.e(cx, cy, R * .24, R * .24, '#fff').e(cx, cy, R * .13, R * .13, '#ffcf4a');
}
function parolPix() {
  const P = new Pix(72, 84); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { P.l(36 + s * 14, 50, 36 + s * (16 + i * 2), 70 + i * 4, ['#ff8fb3', '#ffcf4a', '#4fbfa8'][i]).l(37 + s * 14, 50, 37 + s * (16 + i * 2), 70 + i * 4, ['#ff8fb3', '#ffcf4a', '#4fbfa8'][i]); P.r(35 + s * (16 + i * 2), 70 + i * 4, 3, 3, '#fff3c4'); }
  for (let i = 0; i < 40; i++) { const a = i * Math.PI / 20; P.e(36 + Math.cos(a) * 31, 34 + Math.sin(a) * 31, 1.6, 1.6, i % 2 ? '#ffcf4a' : '#ef3e45'); }
  parol(P, 36, 34, 29); return P.outline(INK);
}
const cardCv = {};
function cardCanvas(id, st = STYLE) { const k = st + id; if (!cardCv[k]) cardCv[k] = (id < 0 ? corners(STYLES[st].back()) : cardPix(id, st)).draw(document.createElement('canvas')); return cardCv[k]; }
function copyCv(src, cv = document.createElement('canvas')) { cv.width = src.width; cv.height = src.height; cv.getContext('2d').drawImage(src, 0, 0); return cv; }
