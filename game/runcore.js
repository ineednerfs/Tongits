/* Fiesta Run: rules of the roguelike mode. No drawing in this file. */
'use strict';
const RC = (() => {
const RT = [ // hand types: base points, base mult, gain per level, the dish that levels it up
  { k: 'loose', n: 'Loose card', p: 5, m: 1, dp: 12, dm: 1, dish: 'Kanin', eg: 'one card' },
  { k: 'pair', n: 'Pair', p: 10, m: 2, dp: 15, dm: 1, dish: 'Tapsilog', eg: 'two of a rank' },
  { k: 'trio', n: 'Set of 3', p: 30, m: 3, dp: 20, dm: 2, dish: 'Adobo', eg: 'three of a rank' },
  { k: 'run3', n: 'Run of 3', p: 35, m: 3, dp: 22, dm: 2, dish: 'Pancit', eg: 'three in a row, one suit' },
  { k: 'run4', n: 'Run of 4', p: 50, m: 5, dp: 30, dm: 2, dish: 'Lumpia', eg: 'four in a row, one suit' },
  { k: 'four', n: 'Set of 4', p: 60, m: 6, dp: 30, dm: 3, dish: 'Sinigang', eg: 'four of a rank' },
  { k: 'run5', n: 'Long run', p: 80, m: 8, dp: 35, dm: 3, dish: 'Kare-kare', eg: 'five or more in a row, one suit' },
  { k: 'two', n: 'Double meld', p: 70, m: 7, dp: 35, dm: 3, dish: 'Boodle fight', eg: 'two melds at once' },
  { k: 'tong', n: 'Tongits', p: 120, m: 12, dp: 50, dm: 4, dish: 'Crispy pata', eg: 'three melds at once' }];
const TI = Object.fromEntries(RT.map((t, i) => [t.k, i]));
const TOWNS = ['Barrio Uno', 'Marikit', 'San Roque', 'Vigan', 'Baguio', 'Cebu', 'Davao', 'Maynila'], BASE = [500, 1400, 3800, 10000, 25000, 58000, 125000, 250000];
const TABLES = [{ n: 'Sari-sari table', x: 1, pay: 3 }, { n: 'Plaza table', x: 1.5, pay: 4 }, { n: '', x: 2, pay: 6 }];
const BOSS = {
  kapre: ['Kapre', 'The tree giant takes 2 cards from your hand size.'], duwende: ['Duwende', 'All 2s, 3s, 4s and 5s score nothing.'], manananggal: ['Manananggal', 'All J, Q and K score nothing.'],
  lady: ['White Lady', 'All red cards score nothing.'], aswang: ['Aswang', 'All black cards score nothing.'], nuno: ['Nuno sa Punso', 'You get only 1 discard.'], tiyanak: ['Tiyanak', 'Lose ₱1 for each card you play.'],
  sigbin: ['Sigbin', 'Your first play scores half.'], santelmo: ['Santelmo', 'No sapaw at this table.'], tikbalang: ['Tikbalang', 'After each play, 2 random cards leave your hand.'], batibat: ['Batibat', 'Odd cards score nothing: A, 3, 5, 7 and 9.'], bungisngis: ['Bungisngis', 'Even cards score nothing: 2, 4, 6, 8 and 10.'],
  multo: ['Multo', 'Your first hand is dealt face down. Cards turn up when you play them.'], tiktik: ['Tiktik', 'Cards you draw after a play come face down.'], mambabarang: ['Mambabarang', 'Every J, Q and K is dealt face down.'],
  busaw: ['Busaw', 'Repeating a kind of play at this table scores 0.'], amalanhig: ['Amalanhig', 'Each play you make loses 1 level for good.'], higante: ['Higante', 'The goal is much higher than usual.'],
  bakunawa: ['Bakunawa', 'The moon eater shuts off one random charm each play.']
};
const LATE = { multo: 2, tiktik: 2, mambabarang: 2, busaw: 2, higante: 2, amalanhig: 3, tiyanak: 2 }; // first town these can appear in
const isRed = c => c.s % 2 === 1, val = c => c.r === 1 ? 11 : Math.min(10, c.r);
/* Charms. card(): for every scoring card. hand(): once per play. x.P adds points, x.M adds mult, x.X multiplies mult, x.$ pays. */
const CH = {
  parol: ['Parol', 4, '+4 Mult.', { hand: x => x.M(4) }], carabao: ['Kalabaw', 4, '+45 Points.', { hand: x => x.P(45) }],
  salakot: ['Salakot', 5, '+9 Mult if the play has a run.', { hand: x => x.hasRun && x.M(9) }], abaniko: ['Abaniko', 5, '+9 Mult if the play has a set.', { hand: x => x.hasSet && x.M(9) }],
  halo: ['Halo-halo', 5, '+3 Mult for each different suit scored.', { hand: x => x.M(3 * new Set(x.cards.map(c => c.s)).size) }], tarsier: ['Tarsier', 4, 'Each 2, 3, 4 or 5 scored gives +3 Mult.', { card: (c, x) => c.r > 1 && c.r < 6 && x.M(3) }],
  jeepney: ['Jeepney', 6, '+1 Mult for each card scored at this table so far.', { hand: (x, R) => R.seen && x.M(R.seen) }], lechon: ['Lechon', 7, '×2.5 Mult on your last play.', { hand: (x, R) => R.plays === 0 && !x.sapaw && x.X(2.5) }],
  balut: ['Balut', 5, 'Each ace scored gives +20 Points and +5 Mult.', { card: (c, x) => c.r === 1 && (x.P(20), x.M(5)) }], barong: ['Barong', 5, 'Each J, Q or K scored gives +20 Points.', { card: (c, x) => c.r > 10 && x.P(20) }],
  bolo: ['Bolo', 6, 'Sapaw scores ×2 Mult.', { hand: x => x.sapaw && x.X(2) }], store: ['Sari-sari', 5, 'Earn ₱4 when you clear a table.', { end: () => 4 }], alkansya: ['Alkansya', 6, 'Interest can reach ₱10 instead of ₱5.', {}],
  kubo: ['Bahay Kubo', 6, '+2 hand size.', { size: 2 }], tsinelas: ['Tsinelas', 4, '+2 discards at each table.', { disc: 2 }], walis: ['Walis', 5, '+4 Mult for each discard you have left.', { hand: (x, R) => R.discards && x.M(4 * R.discards) }],
  kulintang: ['Kulintang', 7, 'The first card scored counts 2 more times.', { again: (c, x) => c === x.cards[0] ? 2 : 0 }], mangga: ['Mangga', 5, 'Each red card scored gives +2 Mult.', { card: (c, x) => isRed(c) && x.M(2) }],
  bangus: ['Bangus', 5, 'Each black card scored gives +12 Points.', { card: (c, x) => !isRed(c) && x.P(12) }], agila: ['Agila', 8, 'Each king scored gives ×1.4 Mult.', { card: (c, x) => c.r === 13 && x.X(1.4) }],
  sungka: ['Sungka', 6, 'Gains +15 Points each time you sapaw.', { v: 0, tell: v => `Now +${v} Points.`, hand: (x, R, me) => { if (x.sapaw) me.v += 15; me.v && x.P(me.v); } }],
  videoke: ['Videoke', 8, 'Gains ×0.15 Mult each time you play a run of 4 or more.', { v: 1, tell: v => `Now ×${v.toFixed(2)} Mult.`, hand: (x, R, me) => { if (!x.sapaw && (x.type === 'run4' || x.type === 'run5')) me.v += .15; me.v > 1 && x.X(me.v); } }],
  palayok: ['Palayok', 6, 'Gains +2 Mult for each table you clear.', { v: 0, tell: v => `Now +${v} Mult.`, hand: (x, R, me) => me.v && x.M(me.v), end: me => { me.v += 2; return 0; } }], anito: ['Anito', 8, '×2.5 Mult if you score 6 or more cards.', { hand: x => x.cards.length > 5 && x.X(2.5) }],
  taho: ['Taho', 5, 'Earn ₱2 each time you play a set.', { hand: x => x.hasSet && !x.sapaw && x.$(2) }], tricycle: ['Tricycle', 7, '×2 Mult if you score exactly 3 cards.', { hand: x => x.cards.length === 3 && x.X(2) }],
  salamin: ['Salamin', 9, 'Copies the charm to its right.', {}], bangka: ['Bangka', 6, '+1 sapaw at each table. Sapaw gives +8 Mult.', { sap: 1, hand: x => x.sapaw && x.M(8) }],
  sarimanok: ['Sarimanok', 12, 'Each card scored gives ×1.15 Mult.', { card: (c, x) => x.X(1.15) }], makiling: ['Maria Makiling', 12, '+3 hand size and +1 play at each table.', { size: 3, plays: 1 }],
  bathala: ['Bathala', 14, 'Gains ×0.5 Mult for each boss you beat.', { v: 1.5, tell: v => `Now ×${v.toFixed(1)} Mult.`, hand: (x, R, me) => x.X(me.v), end: (me, R) => { if (R.tbl === 2) me.v += .5; return 0; } }], lamang: ['Lam-ang', 13, 'Every sapaw scores ×2.5 Mult.', { hand: x => x.sapaw && x.X(2.5) }]
};
const RAR = [['Common', 64], ['Uncommon', 26], ['Rare', 8], ['Legendary', 2]], RANK = { salakot: 0, abaniko: 0, parol: 0, carabao: 0, tarsier: 0, balut: 0, barong: 0, mangga: 0, bangus: 0, tsinelas: 0, store: 0, taho: 0, halo: 1, jeepney: 1, bolo: 1, alkansya: 1, kubo: 1, walis: 1, sungka: 1, palayok: 1, bangka: 1, lechon: 1, tricycle: 2, kulintang: 2, agila: 2, videoke: 2, anito: 2, salamin: 2, sarimanok: 3, makiling: 3, bathala: 3, lamang: 3 };
/* Special effects a charm can carry: name, text, extra price, chance out of 100 */
const ED = { silver: ['Silver', '+25 Points on every play.', 2, 5], poly: ['Polychrome', '+2 Mult on every play.', 2, 5], gold: ['Golden', 'Earn ₱2 when you clear a table.', 3, 3], lucky: ['Lucky', '1 in 3 chance of ₱2 on every play.', 3, 2.5], giant: ['Giant', '+1 hand size.', 3, 2], crystal: ['Crystal', '×1.3 Mult on every play.', 4, 1.5], ghost: ['Ghost', 'Takes up no charm slot.', 5, 1.5], echo: ['Echo', 'This charm works twice.', 6, .8] };
const rollEd = () => { let q = Math.random() * 100; for (const k in ED) if ((q -= ED[k][3]) < 0) return k; return ''; };
const EN = { perlas: ['Perlas', '+30 Points when scored'], ginto: ['Ginto', '+5 Mult when scored'], kristal: ['Kristal', '×1.5 Mult when scored'], bahaghari: ['Bahaghari', 'counts as any suit in runs'] };
const PO = { // potions: name, text, most cards you may select, what it does
  perlas: ['Perlas', 'Up to 2 cards gain +30 Points when scored.', 2], ginto: ['Ginto', 'Up to 2 cards gain +5 Mult when scored.', 2], kristal: ['Kristal', '1 card gains ×1.5 Mult when scored.', 1], bahaghari: ['Bahaghari', 'Up to 2 cards count as any suit in runs.', 2],
  kopya: ['Kopya', 'Adds a copy of 1 card to your deck and hand.', 1], abo: ['Abo', 'Destroys up to 2 cards for good.', 2], tina: ['Tina', 'Turns up to 4 cards into the suit of the first one you pick.', 4], hagdan: ['Hagdan', 'Raises up to 3 cards by one rank.', 3], suwerte: ['Suwerte', 'Doubles your money, up to ₱15 more.', 0], engkanto: ['Engkanto', 'Gives a random special effect to one of your charms that has none.', 0]
};
const VO = { extra: ['Tita’s Blessing', '+1 play at each table.'], ayos: ['Fresh Shuffle', '+1 discard at each table.'], big: ['Big Hands', '+1 hand size.'], slot: ['Wider Altar', '+1 charm slot.'], suki: ['Suki Discount', 'Everything in the shop costs ₱1 less.'], sapaw: ['Friendly Table', '+1 sapaw at each table.'], bag: ['Deep Bayong', 'Get a random potion at the start of every table.'], rent: ['Palengke Pass', 'Rerolls cost ₱2 less.'] };
const PK = { charm: ['Charm pouch', 'charm', [2, 4, 4]], dish: ['Fiesta plate', 'dish', [3, 5, 5]], potion: ['Potion box', 'potion', [3, 5, 5]], card: ['Card pack', 'playing card', [3, 5, 5]] }, PS = ['', 'Jumbo ', 'Mega '], PP = [4, 6, 8]; // sizes: pick 1, pick 1 of more, pick 2
const packInfo = it => { const k = it.sz || 0, n = k === 2 ? 2 : 1, a = PK[it.id]; return { name: k ? PS[k] + a[0].toLowerCase() : a[0], n, of: a[2][k], text: `Pick ${n} of ${a[2][k]} ${a[1] === 'dish' ? 'dishes' : a[1] + 's'}${it.id === 'card' ? ' to add to your deck' : ''}.` }; };
const rnd = n => Math.random() * n | 0, one = a => a[rnd(a.length)];
const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1);[a[i], a[j]] = [a[j], a[i]]; } return a; };
function newRun() {
  const deck = []; for (let s = 0; s < 4; s++) for (let r = 1; r < 14; r++) deck.push({ u: deck.length + 1, r, s, e: '' });
  const R = { v: 1, town: 1, tbl: 0, money: 4, charms: [], cons: [], lv: RT.map(() => 1), deck, next: 53, hand: [], draw: [], table: [], score: 0, plays: 0, discards: 0, sapaws: 0, phase: 'pick', boss: '', used: [], vo: [], shop: null, best: 0, count: RT.map(() => 0), won: false, seen: 0, skip: null };
  newTown(R); return R;
}
function newTown(R) { let pool = Object.keys(BOSS).filter(b => b !== 'bakunawa' && !R.used.includes(b) && (LATE[b] || 1) <= R.town); if (!pool.length) { R.used = []; pool = Object.keys(BOSS).filter(b => b !== 'bakunawa'); } R.boss = R.town % 8 === 0 ? 'bakunawa' : one(pool); R.used.push(R.boss); R.vsold = false; R.voffer = one(Object.keys(VO).filter(v => !R.vo.includes(v))) || ''; R.skip = [one(['cash', 'potion', 'dish']), one(['cash', 'charm', 'dish'])]; }
const target = (R, t = R.tbl) => { const b = R.town <= 8 ? BASE[R.town - 1] : 250000 * 2.1 ** (R.town - 8), n = b * (t === 2 && R.boss === 'higante' ? 3 : TABLES[t].x); return n > 1e4 ? Math.round(n / 500) * 500 : Math.round(n / 25) * 25; };
const bossOn = R => R.tbl === 2 ? R.boss : '', byU = (R, u) => R.deck.find(c => c.u === u) || (R.hc || []).find(c => c.u === u), handCards = R => R.hand.map(u => byU(R, u));
const real = (R, i) => { let n = i, k = 0; while (R.charms[n] && R.charms[n].id === 'salamin' && k++ < 9) n++; return R.charms[n] && R.charms[n].id !== 'salamin' ? R.charms[n] : null; }; // follows mirrors
const twice = (R, i) => R.charms[i].ed === 'echo' ? 2 : 1;
const live = R => R.charms.map((c, i) => ({ i, me: real(R, i), off: c.off })).filter(o => o.me && !o.off), total = (R, k) => live(R).reduce((a, o) => a + (CH[o.me.id][3][k] || 0) * twice(R, o.i), 0), edCount = (R, e) => R.charms.filter(c => c.ed === e && !c.off).length;
const slots = R => 5 + R.vo.includes('slot'), filled = R => R.charms.filter(c => c.ed !== 'ghost').length, handSize = R => 9 + edCount(R, 'giant') + total(R, 'size') + R.vo.includes('big') - (bossOn(R) === 'kapre' ? 2 : 0);
function startTable(R) {
  R.charms.forEach(c => c.off = false); R.phase = 'play'; R.score = 0; R.table = []; R.hand = []; R.down = []; R.types = []; R.hc = []; R.house = []; R.seen = 0; R.first = true; R.draw = mix(R.deck.map(c => c.u)); const b = bossOn(R);
  R.plays = 4 + total(R, 'plays') + R.vo.includes('extra'); if (R.vo.includes('bag')) R.cons.push(one(Object.keys(PO))); R.discards = b === 'nuno' ? 1 : 3 + total(R, 'disc') + R.vo.includes('ayos'); R.sapaws = b === 'santelmo' ? 0 : 2 + total(R, 'sap') + R.vo.includes('sapaw'); if (b !== 'santelmo') deal3(R); fill(R, 'start'); eclipse(R);
}
/* Three table hands sit on the right at every table. Anyone may sapaw on them for free. */
function deal3(R) {
  const seen = new Set(), card = (r, s) => { const c = { u: R.next++, r, s, e: '' }; R.hc.push(c); return c.u; };
  const meld = () => { for (;;) { const n = Math.random() < .15 ? 4 : 3; if (Math.random() < .5) { const r = 1 + rnd(13); if (seen.has('r' + r)) continue; seen.add('r' + r); return { k: 'set', cards: mix([0, 1, 2, 3]).slice(0, n).sort().map(s => card(r, s)) }; } const s = rnd(4), r = 1 + rnd(14 - n), key = 's' + s + (r / 4 | 0); if (seen.has(key)) continue; seen.add(key); return { k: 'run', cards: Array.from({ length: n }, (_, i) => card(r + i, s)) }; } };
  for (let i = 0; i < 3; i++) { const t = Math.random() < .08 && !R.house.some(h => h.k === 'tong'); const melds = t ? [meld(), meld(), meld()] : [meld()]; R.house.push({ k: t ? 'tong' : melds[0].k, melds }); }
}
const hides = (R, u, why) => { const b = bossOn(R); return b === 'multo' ? why === 'start' : b === 'tiktik' ? why === 'play' : b === 'mambabarang' && byU(R, u).r > 10; };
const fill = (R, why) => { const out = []; while (R.hand.length < handSize(R) && R.draw.length) { const u = R.draw.pop(); R.hand.push(u); out.push(u); if (hides(R, u, why)) R.down.push(u); } return out; };
const isDown = (R, u) => !!R.down && R.down.includes(u), turnUp = (R, cs) => { if (R.down) R.down = R.down.filter(u => !cs.some(c => c.u === u)); };
function eclipse(R) { if (bossOn(R) !== 'bakunawa' || !R.charms.length) return; R.charms.forEach(c => c.off = false); one(R.charms).off = true; }
const dull = (R, c) => { const b = bossOn(R); return b === 'duwende' ? c.r > 1 && c.r < 6 : b === 'manananggal' ? c.r > 10 : b === 'lady' ? isRed(c) : b === 'aswang' ? !isRed(c) : b === 'batibat' ? c.r < 11 && c.r % 2 === 1 : b === 'bungisngis' ? c.r < 11 && c.r % 2 === 0 : false; };
function meldOf(cs) { // 'set', 'run' or null
  if (cs.length < 3) return null; if (cs.every(c => c.r === cs[0].r)) return 'set';
  const s = [...cs].sort((a, b) => a.r - b.r), st = s.filter(c => c.e !== 'bahaghari').map(c => c.s); return s.every((c, i) => c.r === s[0].r + i) && st.every(x => x === st[0]) ? 'run' : null;
}
const base = (R, k) => { const t = RT[TI[k]], n = R.lv[TI[k]] - 1; return { p: t.p + t.dp * n, m: t.m + t.dm * n }; };
const kind = (cs, m) => m === 'set' ? (cs.length > 3 ? 'four' : 'trio') : cs.length > 4 ? 'run5' : cs.length > 3 ? 'run4' : 'run3';
function meldsIn(cs) { // every set and run inside the cards, longest first
  const ms = [], n = Math.min(cs.length, 30), add = (ix, k) => { if (ms.length < 400) ms.push({ m: ix.reduce((a, i) => a | 1 << i, 0), g: ix.map(i => cs[i]), k }); }, by = {}; for (let i = 0; i < n; i++) (by[cs[i].r] = by[cs[i].r] || []).push(i);
  for (const r in by) { const g = by[r].slice(0, 7); for (let m = 7; m < 1 << g.length; m++) { const ix = g.filter((_, i) => m >> i & 1); if (ix.length > 2) add(ix, 'set'); } if (by[r].length > 7) add(by[r], 'set'); }
  const grow = (ix, s, r) => { if (ix.length > 2) add(ix, 'run'); for (const i of by[r + 1] || []) { const w = cs[i].e === 'bahaghari'; if (w || s < 0 || cs[i].s === s) grow([...ix, i], w ? s : cs[i].s, r + 1); } };
  for (let i = 0; i < n; i++) grow([i], cs[i].e === 'bahaghari' ? -1 : cs[i].s, cs[i].r); return ms.sort((a, b) => b.g.length - a.g.length);
}
function classify(R, cs) { // the best way to read the selected cards
  const n = cs.length, ms = meldsIn(cs); let steps = 0;
  let top = null; const worth = (k, cards) => { const b = base(R, k); return (b.p + cards.reduce((a, c) => a + (dull(R, c) ? 0 : val(c)), 0)) * b.m; }, offer = (type, melds, cards) => { const w = worth(type, cards); if (!top || w > top.w) top = { type, melds, cards, w }; };
  const rec = (mask, from, got) => { if (got.length) { const cards = cs.filter(c => got.some(g => g.g.includes(c))); offer(got.length > 2 ? 'tong' : got.length > 1 ? 'two' : kind(got[0].g, got[0].k), got.map(g => ({ cards: g.g, k: g.k })), cards); } if (got.length < 5 && ++steps < 2e4) for (let i = from; i < ms.length; i++) if (!(ms[i].m & mask)) rec(mask | ms[i].m, i + 1, [...got, ms[i]]); };
  rec(0, 0, []); if (top) return top;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (cs[i].r === cs[j].r) offer('pair', [], [cs[i], cs[j]]); if (top) return top;
  cs.forEach(c => offer('loose', [], [c])); return top;
}
const repeats = (R, type) => bossOn(R) === 'busaw' && !!R.types && R.types.includes(type);
function score(R, h, sapaw) { // plays out the scoring as a list of steps, and applies lasting effects
  const nil = repeats(R, h.type) && !sapaw; if (bossOn(R) === 'amalanhig' && !sapaw && R.lv[TI[h.type]] > 1) R.lv[TI[h.type]]--; if (!sapaw && R.types && !R.types.includes(h.type)) R.types.push(h.type);
  const b = base(R, h.type), x = { cards: h.cards, type: h.type, sapaw, hasRun: h.melds.some(m => m.k === 'run'), hasSet: h.melds.some(m => m.k === 'set') }, ev = []; let p = b.p, m = b.m, src;
  const push = t => ev.push({ ...src, t, p, m }); x.P = n => { p += n; push('+' + n); }; x.M = n => { m += n; push('+' + n + ' Mult'); }; x.X = n => { m *= n; push('×' + +n.toFixed(2) + ' Mult'); }; x.$ = n => { R.money += n; push('₱' + n); };
  const L = live(R);
  for (const c of h.cards) {
    if (dull(R, c)) { src = { u: c.u }; push('0'); continue; } let k = 1; for (const o of L) { const f = CH[o.me.id][3].again; if (f) k += f(c, x) * twice(R, o.i); }
    while (k--) { src = { u: c.u }; x.P(val(c)); if (c.e === 'perlas') x.P(30); if (c.e === 'ginto') x.M(5); if (c.e === 'kristal') x.X(1.5); for (const o of L) { const f = CH[o.me.id][3].card; src = { ch: o.i, u: c.u }; if (f) for (let t = twice(R, o.i); t--;) f(c, x); } }
  }
  R.charms.forEach((c, i) => {
    if (c.off) return; const o = L.find(o => o.i === i), f = o && CH[o.me.id][3].hand; src = { ch: i }; if (f) for (let t = twice(R, i); t--;) f(x, R, o.me);
    if (c.ed === 'silver') x.P(25); if (c.ed === 'poly') x.M(2); if (c.ed === 'crystal') x.X(1.3); if (c.ed === 'lucky' && Math.random() < 1 / 3) x.$(2);
  });
  if (bossOn(R) === 'sigbin' && R.first && !sapaw) { src = { boss: 1 }; x.X(.5); }
  if (nil) { src = { boss: 1 }; x.X(0); }
  R.first = false; const sum = Math.floor(p * m); R.score += sum; R.seen += h.cards.length; R.best = Math.max(R.best, sum); return { ev, sum, p: b.p, m: b.m };
}
function play(R, cards) {
  const h = classify(R, cards); turnUp(R, cards); R.plays--; R.count[TI[h.type]]++; if (bossOn(R) === 'tiyanak') R.money = Math.max(0, R.money - h.cards.length); const o = score(R, h, false);
  R.hand = R.hand.filter(u => !h.cards.some(c => c.u === u)); h.melds.forEach(m => R.table.push({ cards: m.cards.map(c => c.u), k: m.k })); return { ...o, h };
}
const joins = (R, t, cards) => meldOf([...t.cards.map(u => byU(R, u)), ...cards]) === t.k;
function spots(R, cards) { // every place the cards could go: table hands are free, your own melds use a sapaw
  if (!cards.length) return []; const out = []; (R.house || []).forEach((h, i) => { const j = h.melds.findIndex(m => joins(R, m, cards)); if (j >= 0) out.push({ house: i, j, n: h.melds.reduce((a, m) => a + m.cards.length, 0) }); });
  out.sort((a, b) => b.n - a.n); if (R.sapaws > 0) R.table.map((t, i) => ({ own: i, n: t.cards.length, ok: joins(R, t, cards) })).filter(o => o.ok).sort((a, b) => b.n - a.n).forEach(o => out.push(o)); return out;
}
const sapawFit = (R, cards) => cards.length ? R.table.findIndex(t => joins(R, t, cards)) : -1;
function sapawPlay(R, cards, at = spots(R, cards)[0]) {
  const free = at.house != null, H = free ? R.house[at.house] : null, t = free ? H.melds[at.j] : R.table[at.own]; turnUp(R, cards); if (!free) R.sapaws--;
  t.cards = [...t.cards.map(u => byU(R, u)), ...cards].sort((a, b) => a.r - b.r).map(c => c.u); R.hand = R.hand.filter(u => !cards.some(c => c.u === u)); const ms = (free ? H.melds : [t]).map(m => ({ cards: m.cards.map(u => byU(R, u)), k: m.k })), all = ms.flatMap(m => m.cards);
  const h = { type: ms.length > 1 ? 'tong' : kind(all, t.k), melds: ms, cards: all }; return { ...score(R, h, true), h, free };
}
function afterPlay(R) { const lost = []; if (bossOn(R) === 'tikbalang') for (let i = 0; i < 2 && R.hand.length; i++) lost.push(R.hand.splice(rnd(R.hand.length), 1)[0]); const got = fill(R, 'play'); eclipse(R); return { lost, got }; }
const canSapaw = R => handCards(R).some(c => spots(R, [c]).length), dead = R => R.score < target(R) && (!R.hand.length || R.plays < 1 && !canSapaw(R) && (R.discards < 1 || !R.draw.length));
function toss(R, us) { R.discards--; R.hand = R.hand.filter(u => !us.includes(u)); return fill(R, 'toss'); }
function cashOut(R) { const L = [['Table reward', TABLES[R.tbl].pay]]; if (R.plays) L.push([`${R.plays} play${R.plays > 1 ? 's' : ''} left`, R.plays]); const c = live(R).reduce((a, o) => a + (CH[o.me.id][3].end ? CH[o.me.id][3].end(o.me, R) * twice(R, o.i) : 0), 0) + 2 * edCount(R, 'gold'); if (c) L.push(['Charms', c]); const it = Math.min(live(R).some(o => o.me.id === 'alkansya') ? 10 : 5, Math.floor(R.money / 5)); if (it) L.push(['Interest, ₱1 per ₱5 saved', it]); const sum = L.reduce((a, l) => a + l[1], 0); R.money += sum; R.phase = 'cash'; R.cash = { L, sum }; }
const off1 = R => R.vo.includes('suki') ? 1 : 0, price = (R, it) => Math.max(1, (it.t === 'charm' ? CH[it.id][1] + (it.ed ? ED[it.ed][2] : 0) : it.t === 'dish' ? 3 : it.t === 'potion' ? 3 : it.t === 'pack' ? PP[it.sz || 0] : it.t === 'vo' ? 10 : 2) - off1(R));
const freeCharms = (R, not = []) => Object.keys(CH).filter(k => !R.charms.some(c => c.id === k) && !not.includes(k));
function newCharm(R, not = []) { const f = freeCharms(R, not); if (!f.length) return null; let q = Math.random() * 100, k = 0; while (k < 3 && (q -= RAR[k][1]) >= 0) k++; for (; k >= 0; k--) { const g = f.filter(c => RANK[c] === k); if (g.length) return { t: 'charm', id: one(g), ed: rollEd() }; } return { t: 'charm', id: one(f), ed: rollEd() }; }
const dishId = () => one([1, 2, 2, 3, 3, 4, 4, 5, 6, 7, 7, 8]);
function stock(R) { const a = []; while (a.length < 3) { const q = Math.random(), nc = newCharm(R, a.map(x => x.id)); const it = q < .62 && nc ? nc : q < .84 ? { t: 'dish', id: dishId() } : { t: 'potion', id: one(Object.keys(PO)) }; if (!a.some(x => x.t === it.t && x.id === it.id)) a.push(it); } return a; }
function openShop(R) { R.phase = 'shop'; const p = mix(['charm', 'dish', 'potion']), z = () => { const q = Math.random(); return q < .6 ? 0 : q < .87 ? 1 : 2; }; R.shop = { items: stock(R), packs: ['card', p[0], p[1]].map(id => ({ t: 'pack', id, sz: z() })), roll: 5, deal: mix(R.deck.map(c => c.u)).slice(0, 8) }; }
const MIN = 20, cutCost = R => Math.max(1, 3 + (R.cuts || 0) - off1(R)); // the shop's card removal: once per visit, ₱1 dearer each time
function cut(R, u) { R.money -= cutCost(R); R.cuts = (R.cuts || 0) + 1; R.deck = R.deck.filter(c => c.u !== u); R.hand = R.hand.filter(x => x !== u); if (R.shop) { R.shop.cut = true; R.shop.deal = (R.shop.deal || []).filter(x => x !== u); } }
const rollCost = R => Math.max(1, R.shop.roll - (R.vo.includes('rent') ? 2 : 0));
function gain(R, it) { if (it.t === 'charm') { if (filled(R) >= slots(R) && it.ed !== 'ghost') return 'Your charm slots are full. Sell one first.'; R.charms.push({ id: it.id, v: CH[it.id][3].v || 0, ed: it.ed || '' }); } if (it.t === 'potion') R.cons.push(it.id); if (it.t === 'dish') R.lv[it.id]++; if (it.t === 'vo') { R.vo.push(it.id); R.vsold = true; } if (it.t === 'card') R.deck.push({ u: R.next++, r: it.c.r, s: it.c.s, e: it.c.e }); return ''; }
function pack(R, id, sz = 0) { const n = PK[id][2][sz]; if (id === 'charm') { const a = []; while (a.length < n) { const c = newCharm(R, a.map(x => x.id)); if (!c) break; a.push(c); } return a; } if (id === 'potion') return mix(Object.keys(PO)).slice(0, n).map(k => ({ t: 'potion', id: k })); if (id === 'dish') { const s = new Set(); while (s.size < n) s.add(dishId()); return [...s].map(k => ({ t: 'dish', id: k })); } return Array.from({ length: n }, () => ({ t: 'card', c: { u: 0, r: 1 + rnd(13), s: rnd(4), e: Math.random() < .4 ? one(Object.keys(EN)) : '' } })); }
const sellPrice = c => Math.max(1, Math.floor((CH[c.id][1] + (c.ed ? ED[c.ed][2] : 0)) / 2));
function usePotion(R, i, us) { // returns an error message or ''
  const id = R.cons[i], max = PO[id][2], cs = us.map(u => byU(R, u)); if (max && !cs.length) return 'Select cards in your hand first.'; if (cs.length > max && max) return `Select at most ${max} card${max > 1 ? 's' : ''}.`;
  if (id === 'engkanto') { const g = R.charms.filter(c => !c.ed); if (!g.length) return 'You need a charm without an effect.'; let e = ''; while (!e) e = rollEd(); one(g).ed = e; }
  if (EN[id]) cs.forEach(c => c.e = id); if (id === 'kopya') { const c = { ...cs[0], u: R.next++ }; R.deck.push(c); R.hand.push(c.u); } if (id === 'abo') { R.deck = R.deck.filter(c => !us.includes(c.u)); R.hand = R.hand.filter(u => !us.includes(u)); } if (id === 'tina') cs.forEach(c => c.s = cs[0].s); if (id === 'hagdan') cs.forEach(c => c.r = c.r % 13 + 1); if (id === 'suwerte') R.money += Math.min(15, R.money);
  R.cons.splice(i, 1); return '';
}
function advance(R) { if (R.tbl === 2) { R.tbl = 0; R.town++; newTown(R); } else R.tbl++; R.phase = 'pick'; R.shop = null; }
function doSkip(R) { const k = R.skip[R.tbl]; let t = ''; if (k === 'potion') { const id = one(Object.keys(PO)); R.cons.push(id); t = PO[id][0] + ' potion'; } else if (k === 'charm' && filled(R) < slots(R) && freeCharms(R).length) { const c = newCharm(R); gain(R, c); t = (c.ed ? ED[c.ed][0] + ' ' : '') + CH[c.id][0]; } else if (k === 'dish') { const id = dishId(); R.lv[id]++; t = `${RT[id].n} level ${R.lv[id]}`; } else { R.money += 6; t = '₱6'; } R.tbl++; return t; }
return { RT, TI, TOWNS, TABLES, BOSS, CH, EN, PO, VO, PK, newRun, target, startTable, classify, base, play, sapawFit, sapawPlay, afterPlay, dead, toss, cashOut, openShop, stock, rollCost, price, gain, pack, advance, handCards, handSize, slots, filled, usePotion, ED, RAR, RANK, spots, bossOn, byU, meldOf, kind, doSkip, canSapaw, sellPrice, dull, mix, packInfo, isDown, repeats, cutCost, cut, MIN };
})();
if (typeof module !== 'undefined') module.exports = RC;
