/* Tongits rules and computer players. No drawing in this file.
   Seats: 0 = you, 1 = the player on your right (goes after you), 2 = on your left. */
'use strict';
const R = c => c % 13 + 1, S = c => c / 13 | 0, V = c => Math.min(10, R(c)), sum = a => a.reduce((x, y) => x + y, 0);
const RNAME = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], SUIT = [...'♠♥♣♦'].map(c => c + '\uFE0E');
const cname = c => RNAME[R(c)] + SUIT[S(c)];
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; }
function meldType(cs) {
  if (cs.length < 3) return null;
  if (cs.every(c => R(c) === R(cs[0]))) return 'set';
  const s = [...cs].sort((a, b) => a - b);
  return s.every((c, i) => S(c) === S(s[0]) && c === s[0] + i) ? 'run' : null;
}
function fits(c, m) {
  if (m.type === 'set') return m.cards.length === 3 && R(c) === R(m.cards[0]);
  return S(c) === S(m.cards[0]) && (c === m.cards[0] - 1 || c === m.cards[m.cards.length - 1] + 1);
}
function allMelds(h) { // every possible meld as a list of bit masks over h
  const at = {}, out = []; h.forEach((c, i) => at[c] = i);
  for (let r = 0; r < 13; r++) {
    const g = [0, 1, 2, 3].map(s => s * 13 + r).filter(c => c in at).map(c => 1 << at[c]);
    if (g.length === 3) out.push(g[0] | g[1] | g[2]);
    if (g.length === 4) { const a = g[0] | g[1] | g[2] | g[3]; out.push(a, ...g.map(x => a ^ x)); }
  }
  for (const c of h) { let m = 0, k = 0, d = c; while (d in at && S(d) === S(c)) { m |= 1 << at[d]; k++; if (k >= 3) out.push(m); d++; } }
  return out;
}
const pick = (h, m) => h.filter((_, i) => m >> i & 1);
function best(h) { // the split of a hand into melds that leaves the fewest points
  const ms = allMelds(h), memo = new Map();
  if (!ms.length) return { dead: sum(h.map(V)), melds: [], rest: [...h] };
  const f = mask => {
    if (!mask) return [0, 0]; if (memo.has(mask)) return memo.get(mask);
    const low = mask & -mask, i = 31 - Math.clz32(low);
    let b = [f(mask ^ low)[0] + V(h[i]), 0];
    for (const m of ms) if (m & low && (m & mask) === m) { const d = f(mask ^ m)[0]; if (d <= b[0]) b = [d, m]; }
    memo.set(mask, b); return b;
  };
  let mask = (1 << h.length) - 1; const dead = f(mask)[0], melds = [], rest = [];
  while (mask) { const [, m] = f(mask), low = mask & -mask; if (m) { melds.push(pick(h, m)); mask ^= m; } else { rest.push(h[31 - Math.clz32(low)]); mask ^= low; } }
  return { dead, melds, rest };
}
function layAll(rest, melds) { // can every card in rest be laid off? returns the order, or null
  const t = melds.map(m => ({ type: m.secret ? 'x' : m.type, cards: [...m.cards] })), left = [...rest], out = [];
  while (left.length) {
    let ok = false;
    for (const pass of ['run', 'set']) { for (let i = 0; i < left.length && !ok; i++) { const k = t.findIndex(m => m.type === pass && fits(left[i], m)); if (k >= 0) { const c = left.splice(i, 1)[0]; t[k].cards.push(c); t[k].cards.sort((a, b) => a - b); out.push({ c, mi: k }); ok = true; } } if (ok) break; }
    if (!ok) return null;
  }
  return out;
}
function goOut(h, melds) { // full plan for finishing with no cards, or null
  const ms = allMelds(h); let found = null;
  const rec = (mask, ml, rest) => {
    if (found || rest.length > 7) return;
    if (!mask) {
      for (const d of [null, ...rest]) { const lay = layAll(rest.filter(c => c !== d), melds); if (lay) { found = { melds: ml.map(m => pick(h, m)), lays: lay, discard: d }; return; } }
      return;
    }
    const low = mask & -mask;
    for (const m of ms) if (m & low && (m & mask) === m) rec(mask ^ m, [...ml, m], rest);
    rec(mask ^ low, ml, [...rest, h[31 - Math.clz32(low)]]);
  };
  rec((1 << h.length) - 1, [], []); return found;
}
/* ---------- game state ---------- */
function newGame(dealer, diff) {
  return { deck: shuffle([...Array(52).keys()]), hands: [[], [], []], stock: [], disc: [], melds: [], opened: [false, false, false], blocked: [false, false, false], turn: dealer, dealer, diff, phase: 'deal', first: true, last: false, lastDrawer: dealer, over: null, mood: Math.random(), stage: [] };
}
function drawStock(g) { const p = g.turn, c = g.stock.pop(); g.hands[p].push(c); g.lastDrawer = p; if (!g.stock.length) g.last = true; g.blocked[p] = false; g.phase = 'play'; return c; }
function takeOptions(g, p) {
  if (!g.disc.length) return []; const top = g.disc[g.disc.length - 1], h = [...g.hands[p], top], bit = 1 << h.length - 1;
  return allMelds(h).filter(m => m & bit).map(m => { const cards = pick(h, m), rem = h.filter(c => !cards.includes(c)); return { cards, dead: best(rem).dead }; }).sort((a, b) => a.dead - b.dead || a.cards.length - b.cards.length);
}
function takeDiscard(g, cards) { const p = g.turn, c = g.disc.pop(); g.blocked[p] = false; g.phase = 'play'; g.hands[p].push(c); addMeld(g, cards, false); return c; }
function addMeld(g, cards, secret) {
  const p = g.turn; g.hands[p] = g.hands[p].filter(c => !cards.includes(c));
  const m = { owner: p, type: meldType(cards), cards: [...cards].sort((a, b) => a - b), secret: !!secret, own: [...cards] };
  g.melds.push(m); g.opened[p] = true; if (!g.hands[p].length) finish(g, p, 'tongits'); return m;
}
function sapaw(g, c, mi) {
  const p = g.turn, m = g.melds[mi]; g.hands[p] = g.hands[p].filter(x => x !== c); m.cards.push(c); m.cards.sort((a, b) => a - b);
  if (m.owner === p) m.own.push(c); g.blocked[m.owner] = true; if (!g.hands[p].length) finish(g, p, 'tongits');
}
function discard(g, c) {
  const p = g.turn; g.hands[p] = g.hands[p].filter(x => x !== c); g.disc.push(c);
  if (!g.hands[p].length) return finish(g, p, 'tongits');
  if (g.last) return endStock(g);
  g.turn = (p + 1) % 3; g.phase = 'draw'; g.first = false; g.mood = Math.random();
}
const canFight = (g, p) => g.phase === 'draw' && g.opened[p] && !g.blocked[p];
const points = (g, p) => best(g.hands[p]).dead;
function endStock(g) {
  const L = g.lastDrawer, any = g.opened.some(Boolean), order = [L, (L + 1) % 3, (L + 2) % 3].filter(p => !any || g.opened[p]);
  let w = order[0]; for (const p of order) if (points(g, p) < points(g, w)) w = p;
  finish(g, w, 'stock');
}
function resolveFight(g, caller, challengers) {
  const order = [(caller + 1) % 3, (caller + 2) % 3].filter(p => challengers.includes(p)).concat(caller);
  let w = order[0]; for (const p of order) if (points(g, p) < points(g, w)) w = p;
  finish(g, w, 'fight', { caller, challengers });
}
function finish(g, w, how, x = {}) {
  const b = best(g.hands[w]), mine = g.melds.filter(m => m.owner === w);
  const aces = g.hands[w].filter(c => R(c) === 1).length + sum(mine.map(m => m.own.filter(c => R(c) === 1).length));
  const secrets = mine.filter(m => m.secret).length + b.melds.filter(m => m.length === 4 && meldType(m) === 'set').length;
  const pay = [0, 0, 0], burned = g.opened.map((o, p) => !o && p !== w);
  for (let p = 0; p < 3; p++) if (p !== w) {
    const showdown = how === 'fight' && x.challengers.length && (p === x.caller || x.challengers.includes(p));
    pay[p] = -((how === 'tongits' || showdown ? 3 : 1) + aces + 3 * secrets + (burned[p] ? 1 : 0)); pay[w] -= pay[p];
  }
  g.phase = 'over'; g.over = { winner: w, how, pay, burned, aces, secrets, pts: [0, 1, 2].map(p => points(g, p)), ...x };
}
/* ---------- computer players: 0 easy, 1 medium, 2 hard. They only use what a real player could see. ---------- */
function unseen(g, p) {
  const s = new Set([...Array(52).keys()]); g.hands[p].forEach(c => s.delete(c)); g.disc.forEach(c => s.delete(c));
  g.melds.forEach(m => (!m.secret || m.owner === p) && m.cards.forEach(c => s.delete(c))); return s;
}
function sampleBeat(g, p, rivals, cap = 99, n = 90) { // chance that p's points beat every rival's
  const U = [...unseen(g, p)], me = points(g, p); let win = 0, tot = 0;
  for (let i = 0; i < n; i++) {
    shuffle(U); let k = 0, ok = 1, use = 1;
    for (const q of rivals) { const h = U.slice(k, k += g.hands[q].length), d = best(h).dead; if (d > cap) use = 0; if (cap < 99 ? d < me : d <= me) ok = 0; }
    if (use) { tot++; win += ok; }
  }
  return tot > 4 ? win / tot : .4;
}
function decideDraw(g, p, L) {
  const pts = points(g, p);
  if (canFight(g, p)) {
    const riv = [0, 1, 2].filter(q => q !== p && g.opened[q]);
    if (!riv.length) { if (L === 2 || g.mood < (L ? .35 : .06)) return { t: 'fight', sure: true }; }
    else if (L === 2 ? sampleBeat(g, p, riv) > .68 : pts <= (L ? 7 : 3)) return { t: 'fight', pts };
  }
  const o = takeOptions(g, p)[0];
  if (o && (L > 0 || g.mood < .7) && (!g.opened[p] || o.dead < pts - 2)) return { t: 'take', cards: o.cards };
  return { t: 'stock' };
}
function outs(rest, U, turns, need) { // value of the two-card partials left in hand
  let v = 0; const k = Math.min(4, turns * 1.5);
  for (let i = 0; i < rest.length; i++) for (let j = i + 1; j < rest.length; j++) {
    const a = Math.min(rest[i], rest[j]), b = Math.max(rest[i], rest[j]); let n = 0;
    if (R(a) === R(b)) for (let s = 0; s < 4; s++) n += U.has(s * 13 + R(a) - 1);
    else if (S(a) === S(b) && b - a === 1) n = (R(a) > 1 && U.has(a - 1)) + (R(b) < 13 && U.has(b + 1));
    else if (S(a) === S(b) && b - a === 2) n = +U.has(a + 1);
    v += n / Math.max(U.size, 1) * k * (V(a) + V(b) + need);
  }
  return v;
}
function danger(g, c, U, q) { // chance the next player can pick c up
  const r = R(c); let n = 0, m = 0; for (let s = 0; s < 4; s++) m += U.has(s * 13 + r - 1); n = m * (m - 1) / 2;
  const h = d => r + d >= 1 && r + d <= 13 && U.has(c + d); n += (h(-2) && h(-1)) + (h(-1) && h(1)) + (h(1) && h(2));
  return n * (g.hands[q].length / Math.max(U.size, 1)) ** 2;
}
function pickDiscard(g, p, L) {
  const h = g.hands[p], b = best(h);
  if (L === 0 && b.rest.length) return g.mood < .4 ? b.rest[g.mood * 97 % b.rest.length | 0] : [...b.rest].sort((x, y) => V(y) - V(x))[0];
  const U = unseen(g, p), turns = Math.ceil(g.stock.length / 3), need = g.opened[p] ? 0 : 14; let bs = 1e9, out = h[0];
  for (const c of h) {
    const r = best(h.filter(x => x !== c)); if (!g.opened[p] && b.melds.length && !r.melds.length) continue;
    const s = r.dead - outs(r.rest, U, turns, need) + (L === 2 ? danger(g, c, U, (p + 1) % 3) * 9 : 0) - V(c) * .01;
    if (s < bs) { bs = s; out = c; }
  }
  return out;
}
function decidePlay(g, p, L) { // one step at a time
  const h = g.hands[p], go = goOut(h, g.melds);
  if (go && (L > 0 || g.mood < .7)) return { t: 'tongits', plan: go };
  const b = best(h), quad = b.melds.find(m => m.length === 4 && meldType(m) === 'set');
  if (b.melds.length && !g.opened[p] && (L > 0 || g.mood < .75)) {
    const risk = m => m.length === 4 && meldType(m) === 'set' ? 0 : meldType(m) === 'set' ? 1 : 2;
    return { t: 'meld', cards: L === 2 ? [...b.melds].sort((x, y) => risk(x) - risk(y))[0] : b.melds[0] };
  }
  if (b.melds.length && g.opened[p] && L < 2 && g.mood < .8) return { t: 'meld', cards: quad || b.melds[0] };
  if (L > 0 || g.mood < .45) for (const c of [...b.rest].sort((x, y) => V(y) - V(x))) {
    if (h.length < 2) break;
    let k = g.melds.findIndex(m => m.owner !== p && !m.secret && fits(c, m));
    if (k < 0 && (L < 2 || b.dead - V(c) > 9)) k = g.melds.findIndex(m => m.owner === p && !m.secret && fits(c, m));
    if (k >= 0) return { t: 'sapaw', c, mi: k };
  }
  return { t: 'discard', c: pickDiscard(g, p, L) };
}
function answerFight(g, p, caller, L) { // true = challenge
  if (!g.opened[p]) return false; const pts = points(g, p);
  return L === 2 ? sampleBeat(g, p, [caller], 16) > .34 : pts <= (L ? 8 : 6);
}
if (typeof module !== 'undefined') module.exports = { newGame, drawStock, takeDiscard, addMeld, sapaw, discard, decideDraw, decidePlay, answerFight, resolveFight, best, goOut, meldType, fits, points, takeOptions, finish, sum, allMelds };
