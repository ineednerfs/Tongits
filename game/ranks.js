/* XP and ranks for Classic Tongits. Only the numbers and badges live here; game.js shows them. */
'use strict';
const RANKS = [['Baguhan', 'Newcomer', 1], ['Kalaro', 'Playmate', 5], ['Suki', 'Regular', 15], ['Palaban', 'Fighter', 30], ['Batikan', 'Veteran', 60], ['Bihasa', 'Skilled', 100], ['Dalubhasa', 'Expert', 200], ['Maestro', 'Master', 350], ['Kampeon', 'Champion', 600], ['Alamat', 'Legend', 999]]; // the level each rank starts at
const TOP = 999, needXp = l => 25 + l, xpAt = l => 25 * (l - 1) + l * (l - 1) / 2; // XP from level l to the next, and XP to reach level l
const XP_WIN = [20, 35, 60], XP_PLAY = [5, 8, 12]; // easy, medium, hard
const levelAt = xp => { let l = Math.max(1, Math.min(TOP, Math.floor((-49 + Math.sqrt(2601 + 8 * xp)) / 2))); while (l < TOP && xp >= xpAt(l + 1)) l++; while (l > 1 && xp < xpAt(l)) l--; return l; };
const rankOf = l => { let i = 0; while (i < 9 && l >= RANKS[i + 1][2]) i++; return i; }, rankAt = xp => rankOf(levelAt(xp));
const levelPart = xp => { const l = levelAt(xp); return l === TOP ? 100 : Math.floor((xp - xpAt(l)) / needXp(l) * 100); };
/* What a finished hand is worth to seat 0. Returns [[reason, points], ...] */
function xpFor(o, diff, streak) {
  if (o.winner !== 0) return [[o.burned[0] ? 'Played, but burned' : 'Hand played', o.burned[0] ? 2 : XP_PLAY[diff]]];
  const a = [['Win', XP_WIN[diff]]]; if (o.how === 'tongits') a.push(['Tongits', Math.round(XP_WIN[diff] / 2)]); if (o.how === 'fight' && o.challengers.length) a.push(['Won a challenge', 10]);
  if (o.secrets) a.push(['Secret set', 10 * o.secrets]); if (o.jack) a.push(['Jackpot', 20]); if (streak > 1) a.push([`${streak} wins in a row`, Math.min(25, (streak - 1) * 5)]); return a;
}
const xpFromStats = st => st.reduce((a, s, d) => a + s.w * XP_WIN[d] + (s.g - s.w) * XP_PLAY[d], 0); // credit for hands played before ranks existed
const rankCv = {};
function rankPic(i) { // a shield that grows grander with rank
  if (rankCv[i]) return rankCv[i]; const P = new Pix(28, 30), K = '#1b1a2c', G = '#ffc62e', [c, l, d] = [['#a9683a', '#cf8f5c', '#74431f'], ['#8f99ad', '#ccd3df', '#626b80'], ['#3f78c5', '#7fb0ee', '#264f8a'], ['#2b9a63', '#6bd09b', '#17633d'], ['#148c94', '#5fd0d6', '#0c5a60'], ['#e07a1f', '#ffb263', '#9a4d0b'], ['#d0342f', '#ff827a', '#8a1a1c'], ['#8a3fd0', '#c08bf2', '#572390'], ['#d99a12', '#ffe48a', '#94620a'], ['#24305f', '#5b74c9', '#141b3a']][i];
  const shield = (x, y, w, h, q) => { for (let j = 0; j < h; j++) { const t = j / h, k = t < .5 ? 0 : Math.round((t - .5) * (t - .5) * 4 * w / 2); if (w - k * 2 > 0) P.r(x + k, y + j, w - k * 2, 1, q); } };
  if (i > 6) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) P.tri(14 + s * 8, 9 + k * 4, 14 + s * 8, 13 + k * 4, 14 + s * (13 - k), 6 + k * 4, k % 2 ? '#e8edf5' : '#fff');
  if (i > 3) { shield(4, 4, 20, 25, G); shield(6, 6, 16, 20, c); } else { shield(5, 5, 18, 23, d); shield(6, 6, 16, 20, c); } P.r(7, 7, 14, 2, l).r(7, 7, 2, 8, l);
  const star = (x, y) => P.p(x, y - 2, '#fff').r(x - 2, y - 1, 5, 1, '#fff').r(x - 1, y, 3, 1, '#fff').p(x - 1, y + 1, '#fff').p(x + 1, y + 1, '#fff');
  if (i === 9) parol(P, 14, 15, 7); else { const n = i % 3 + 1; if (n === 1) star(14, 15); if (n === 2) { star(11, 14); star(17, 14); } if (n === 3) { star(14, 12); star(11, 17); star(17, 17); } }
  if (i > 5) { P.tri(7, 5, 7, 0, 12, 5, G).tri(21, 5, 21, 0, 16, 5, G).tri(10, 5, 14, -1, 18, 5, G).r(7, 4, 15, 2, G).p(14, 3, '#e0262f'); }
  return rankCv[i] = P.outline(K).draw(document.createElement('canvas'));
}
