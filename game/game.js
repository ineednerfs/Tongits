/* The table: cards that move on springs, touch controls, menus, hints, turns. */
'use strict';
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, m => '&#' + m.charCodeAt() + ';');
const LV = ['Easy', 'Medium', 'Hard'], KEY = 'tongits-v1';
const st0 = () => ({ g: 0, w: 0, tong: 0, fight: 0, stock: 0, burn: 0, streak: 0, best: 0, big: 0 });
let store = { me: 4, sound: true, music: true, hints: true, crt: true, speed: 1, fspeed: 1, cards: 'classic', xp: null, more: null, chips: 50, st: [st0(), st0(), st0()] };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) store = { ...store, ...s, st: store.st.map((d, i) => ({ ...d, ...(s.st || [])[i] })) }; } catch (e) { }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { } };
if (![1, 2, 3].includes(store.fspeed)) store.fspeed = 1;
store.more = { meld: 0, sapaw: 0, secret: 0, jack: 0, chal: 0, secs: 0, ...(store.more || {}) };
if (!STYLES[store.cards]) store.cards = 'classic'; STYLE = store.cards;
if (!(store.xp >= 0) || store.xp === null) store.xp = xpFromStats(store.st);
function applySet() { SND.set(store.sound, store.music); document.body.classList.toggle('nocrt', !store.crt); }

let G = null, run = 0, screen = 'menu', M = null, sel = new Set(), hint = null, busy = false, drag = null, W, H, U, X, g = {}, handBox = [], says = {};
/* ---------- cards on springs ---------- */
let rdrag = null; const ALL = [];
function body(id, front, back) {
  const el = document.createElement('div'); el.className = 'card'; el.dataset.c = id; const f = copyCv(front), b = copyCv(back || cardCanvas(-1)); f.style.display = 'none'; el.append(f, b); $('cards').append(el);
  const o = { id, el, f, b, x: innerWidth / 2, y: innerHeight + 120, r: 0, s: 1, vx: 0, vy: 0, vr: 0, vs: 0, tx: innerWidth / 2, ty: innerHeight + 120, tr: 0, ts: 1, flip: 0, face: 0, z: 0, loc: '', up: 0, bob: 0, ph: ALL.length * 1.7, side: 0, hot: 0 }; ALL.push(o); return o;
}
const C = [...Array(52).keys()].map(id => body(id, cardCanvas(id)));
function put(id, x, y, s, r, face, z, loc, bob = 0) { const c = C[id]; if (c.loc !== loc) { c.up = performance.now() + 420; c.loc = loc; } c.tx = x; c.ty = y; c.ts = s; c.tr = r; c.face = face; c.z = z; c.bob = bob; c.hide = 0; }
let lastT = 0;
function frame(now) {
  requestAnimationFrame(frame); BG.draw(now); const rush = screen === 'run' ? store.fspeed : 1, dt = Math.min(.032, (now - lastT) / 1000 || .016) * rush; lastT = now;
  const dg = drag || rdrag;
  for (const c of ALL) {
    const held = dg && dg.on && dg.c === c.id;
    if (held) { c.tx = dg.x; c.ty = dg.y - 34; c.ts = (dg.s || g.hs) * 1.24; c.tr = 0; }
    const k = held ? 900 : 230, d = held ? 46 : 25, n = calm ? 1 : 2 * rush, h = dt / n;
    if (calm && !held) { c.x = c.tx; c.y = c.ty; c.r = c.tr; c.s = c.ts; c.vx = c.vy = 0; }
    else for (let i = 0; i < n; i++) {
      c.vx += ((c.tx - c.x) * k - c.vx * d) * h; c.vy += ((c.ty - c.y) * k - c.vy * d) * h; c.vr += ((c.tr - c.r) * 260 - c.vr * 17) * h; c.vs += ((c.ts - c.s) * 420 - c.vs * 20) * h;
      c.x += c.vx * h; c.y += c.vy * h; c.r += c.vr * h; c.s += c.vs * h;
    }
    const goal = c.face ? 1 : 0; c.flip += Math.sign(goal - c.flip) * Math.min(Math.abs(goal - c.flip), dt * 5.5);
    const sh = c.flip > .5; if (sh !== c.shown) { c.shown = sh; c.f.style.display = sh ? '' : 'none'; c.b.style.display = sh ? 'none' : ''; }
    const still = !held && Math.abs(c.vx) + Math.abs(c.vy) < .4 && Math.abs(c.ts - c.s) < .002 && Math.abs(c.vr) < .05 && c.flip === goal && now > c.up && !c.bob;
    const fly = now < c.up && Math.abs(c.tx - c.x) + Math.abs(c.ty - c.y) > 24, z = held ? 4000 : fly ? 2000 + c.z : c.z; if (z !== c.lz) c.el.style.zIndex = c.lz = z;
    if (still && c.rest) continue; c.rest = still;
    const sway = Math.max(-22, Math.min(22, c.vx * .022)), fx = Math.max(.06, Math.abs(Math.cos(c.flip * Math.PI))), b = c.bob && !calm ? Math.sin(now / 700 + c.ph) : 0;
    c.el.style.transform = `translate(${(c.x - 32).toFixed(1)}px,${(c.y - 44 + b * 1.6).toFixed(1)}px) rotate(${(c.r + sway + b * .9).toFixed(2)}deg) scale(${(c.s * fx).toFixed(3)},${c.s.toFixed(3)})`;
    const lift = held ? 20 : fly ? 9 : 3; if (lift !== c.lift) { c.lift = lift; c.el.style.setProperty('--sh', lift + 'px'); }
    c.el.style.opacity = c.hide && c.y > innerHeight + 60 ? 0 : 1;
  }
}
/* ---------- layout ---------- */
const probe = document.createElement('div'); probe.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)'; document.body.append(probe);
function box(el, x, y, w, h) { Object.assign(el.style, { left: x + 'px', top: y + 'px', width: w == null ? '' : w + 'px', height: h == null ? '' : h + 'px' }); }
function geom() {
  W = innerWidth; H = innerHeight; U = Math.min(W, 540); X = (W - U) / 2; const cs = getComputedStyle(probe), t = parseFloat(cs.paddingTop) || 0, b = parseFloat(cs.paddingBottom) || 0;
  g.top = t + 4; g.hs = Math.min(1.25, (U - 16) / (64 * 5.75), H / 640); const hh = 88 * g.hs; g.actY = H - b - 62; g.r2 = g.actY - 12 - hh / 2; g.r1 = g.r2 - hh * .6; g.handTop = g.r1 - hh / 2 - 16;
  g.msgY = g.handTop - 46; g.my = { x: X + 72, y: g.msgY - 74, w: U - 80, h: 66 }; g.seatY = g.top + 50;
  const a = g.seatY + 68, rem = g.my.y - 8 - a, mid = Math.max(84, Math.min(132, rem * .42)); g.cs = Math.min(1.2, (mid - 14) / 88); g.cy = g.my.y - 8 - mid / 2; g.ds = { x: W / 2 - 38 * g.cs - 6, y: g.cy }; g.dd = { x: W / 2 + 38 * g.cs + 6, y: g.cy };
  const oh = rem - mid - 4; g.opp = { 2: { x: X + 8, y: a, w: U / 2 - 14, h: oh }, 1: { x: X + U / 2 + 6, y: a, w: U / 2 - 14, h: oh } };
  box($('top'), X, g.top, U); box($('msg'), X + 8, g.msgY, U - 16, 42); box($('act'), X + 8, g.actY, U - 16); box($('s0'), X + 8, g.my.y + 2); box($('s2'), X + 8, g.seatY, U / 2 - 12); box($('s1'), X + U / 2 + 4, g.seatY, U / 2 - 12);
  box($('zd'), g.dd.x - 36 * g.cs, g.dd.y - 48 * g.cs, 72 * g.cs, 96 * g.cs); box($('zm'), g.my.x, g.my.y, g.my.w, g.my.h); box($('cnt'), g.ds.x, g.cy + 34 * g.cs); drawBunt();
}
function flow(ms, r, max, right) {
  for (let s = max; ; s -= .03) {
    const step = Math.max(14.5, 24 * s), rowH = 88 * s * .8, out = []; let x = 0, row = 0, fit = true;
    for (const m of ms) { const w = 64 * s + step * (m.cards.length - 1); if (x && x + w > r.w) { x = 0; row++; } out.push({ m, x, row, w }); x += w + 7; }
    if (row * rowH + 88 * s > r.h) fit = false;
    if (fit || s < .36) return out.forEach(o => { const w = o.w, x0 = r.x + (right ? r.w - o.x - w : o.x), y0 = r.y + o.row * rowH; o.m.box = { x: x0 - 4, y: y0 - 4, w: w + 8, h: 88 * s + 8, s, step }; });
  }
}
function layout() {
  if (screen === 'menu') {
    const wait = document.body.classList.contains('opening') || document.body.classList.contains('titling'), f = $('fan').getBoundingClientRect(), n = 7, ids = [12, 24, 36, 0, 51, 37, 25], s = Math.min(1.5, f.height / 128);
    C.forEach(c => { put(c.id, innerWidth / 2, innerHeight + 130, 1, 0, 0, 0, 'off'); c.hide = 1; });
    if (!wait) ids.forEach((id, i) => { const o = i - 3; put(id, innerWidth / 2 + o * 37 * Math.min(1.25, s), f.top + f.height / 2 + o * o * 3.4, s, o * 6, 1, 10 + i, 'menu', 1); }); return;
  }
  if (screen === 'run') return RUN.layout();
  if (!G) return; const over = !!G.over;
  for (const p of [0, 1, 2]) { // points badge: always yours, rivals' only once the hands are shown
    const b = $('s' + p).querySelector('.pts'); if (!b) continue; const v = points(G, p); b.classList.toggle('hide', p > 0 && !over || !G.hands[p].length && !over); if (b.textContent !== v + ' pts') { b.textContent = v + ' pts'; b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
  }
  C.forEach(c => { c.el.classList.toggle('sel', sel.has(c.id)); c.el.classList.toggle('hint', !!hint && hint.has(c.id)); });
  G.stock.forEach((c, i) => over ? put(c, W / 2, -90, .8, 0, 0, i, 'gone') : put(c, g.ds.x, g.ds.y - Math.min(i, 20) * .5, g.cs, 0, 0, i + 1, 'stock'));
  G.disc.forEach((c, i) => over ? put(c, W / 2, -90, .8, 0, 1, i, 'gone') : put(c, g.dd.x, g.dd.y, g.cs, (c * 37 % 15) - 7, 1, i + 60, 'disc'));
  // hands of the computer players
  for (const p of [1, 2]) {
    const h = over ? sortHand(G.hands[p], 0) : G.hands[p], n = h.length, o = g.opp[p], d = p === 1 ? -1 : 1;
    if (over) { const s = Math.min(.68, g.cs * .72), st = Math.min(25 * s, (o.w - 64 * s) / Math.max(1, n - 1)), x0 = o.x + (o.w - st * (n - 1)) / 2; h.forEach((c, i) => put(c, x0 + i * st, g.cy, s, (i - n / 2) * 1.1, 1, 200 + i, 'h' + p)); }
    else h.forEach((c, i) => put(c, p === 2 ? X + 80 + i * 7 : X + U - 80 - (n - 1 - i) * 7, g.seatY + 53, .3, (i - n / 2) * 2, 0, 200 + i, 'h' + p));
  }
  // melds
  flow(G.melds.filter(m => m.owner === 2), g.opp[2], .82); flow(G.melds.filter(m => m.owner === 1), g.opp[1], .82, true); flow(G.melds.filter(m => m.owner === 0), { x: g.my.x + 6, y: g.my.y + 6, w: g.my.w - 12, h: g.my.h - 8 }, .62);
  const mz = $('mzs'); while (mz.children.length < G.melds.length) mz.append(Object.assign(document.createElement('div'), { className: 'zone mz' })); while (mz.children.length > G.melds.length) mz.lastChild.remove();
  G.melds.forEach((m, i) => { const b = m.box, down = m.secret && m.owner !== 0 && !over; m.cards.forEach((c, j) => put(c, b.x + 4 + 32 * b.s + j * b.step, b.y + 4 + 44 * b.s, b.s, 0, !down, 300 + i * 14 + j, 'm' + i)); box(mz.children[i], b.x, b.y, b.w, b.h); mz.children[i].classList.toggle('hot', !!meldHot(i)); });
  $('zm').textContent = G.stage.length || G.melds.some(m => m.owner === 0) ? '' : 'Your melds go here'; $('zm').classList.toggle('hot', !!(store.hints && myPlay() && meldType(toMeld())));
  $('zd').classList.toggle('hot', !!(myPlay() && (sel.size === 1 || drag && drag.on))); $('zd').textContent = G.disc.length || over ? '' : 'Discard'; for (const z of ['zd', 'cnt']) $(z).classList.toggle('hide', over); $('cnt').textContent = G.stock.length + ' left';
  // your hand
  setStage(G.stage); const ss = .62, sw = G.stage.length ? Math.min(24, (g.my.w - 20 - 64 * ss) / G.stage.length) : 0;
  G.stage.forEach((c, i) => { if (!(drag && drag.on && drag.c === c)) put(c, g.my.x + g.my.w - 8 - 32 * ss - (G.stage.length - 1 - i) * sw, g.my.y + g.my.h / 2, ss, 0, 1, 640 + i, 'stage'); });
  const h = G.hands[0].filter(c => !G.stage.includes(c)), n = h.length, two = n > 7, a = two ? Math.ceil(n / 2) : 0; handBox = [];
  h.forEach((c, i) => {
    const r = two && i < a ? 0 : 1, k = r || !two ? n - a : a, j = r ? i - a : i, w = Math.min(54 * g.hs, (U - 16 - 64 * g.hs) / Math.max(1, k - 1)), m = j - (k - 1) / 2, x = W / 2 + m * w, y = (r ? g.r2 : g.r1) + m * m * .7 * g.hs;
    handBox.push({ x, y }); if (!(drag && drag.on && drag.c === c)) put(c, x, y - (sel.has(c) ? 17 : 0), g.hs, m * 1.3, 1, 700 + r * 20 + j, 'hand', 1);
  });
}
function setStage(a) { const h = G.hands[0]; G.stage = [...new Set(a)].filter(c => h.includes(c)); G.hands[0] = [...h.filter(c => !G.stage.includes(c)), ...G.stage]; }
const toMeld = () => [...new Set([...G.stage, ...sel])];
function restyle() { STYLE = store.cards; C.forEach(c => { copyCv(cardCanvas(c.id), c.f); copyCv(cardCanvas(-1), c.b); }); RUN.restyle(); }
const myPlay = () => G && !G.over && G.turn === 0 && G.phase === 'play' && !busy, myDraw = () => G && !G.over && G.turn === 0 && G.phase === 'draw' && !busy;
function meldHot(i) { const m = G.melds[i]; if (hint && hint.meld === i) return true; if (!store.hints || !myPlay() || m.secret) return false; const cs = drag && drag.on ? [drag.c] : [...sel]; return cs.length && cs.some(c => fits(c, m)); }
function sortHand(h, mode) { if (mode === 1) return [...h].sort((a, b) => R(a) - R(b) || a - b); const b = best(h); return [...b.melds.flat(), ...b.rest.sort((a, b) => a - b)]; }
/* ---------- table text and buttons ---------- */
const nameOf = p => p ? CHARS[M.ch[p]].name : 'You';
function seat(p) {
  const el = $('s' + p); if (!el.firstChild || el.dataset.k !== String(M.ch[p])) { el.dataset.k = M.ch[p]; el.innerHTML = '<div class="fr"><canvas></canvas><b class="pts hide"></b><canvas class="rk"></canvas><i class="lvl"></i></div>' + (p ? '<div class="tx"></div>' : ''); el.cv = el.querySelector('canvas'); el.md = -1; el.rk = -1; el.querySelector('.fr').onclick = () => { if (!busy || G && G.turn !== 0) playerCard(p); }; }
  const lv = p ? M.lv[p] : levelAt(store.xp), rk = rankOf(lv); el.querySelector('.lvl').textContent = lv; if (rk !== el.rk) { el.rk = rk; copyCv(rankPic(rk), el.querySelector('.rk')); }
  const o = G.over, md = o ? (o.winner === p ? 1 : 2) : says[p + 'm'] || 0; if (md !== el.md) { el.md = md; copyCv(portrait(M.ch[p], md), el.cv); }
  el.classList.toggle('on', !o && G.phase !== 'deal' && G.turn === p); if (p) el.querySelector('.tx').innerHTML = `${esc(nameOf(p))}<br><small>${M.chips[p]}<span class="cw"> chips</span></small>${G.opened[p] ? '<span class="op">open</span>' : ''}`;
}
function say(p, t, mood) { const e = document.createElement('div'); e.className = 'say'; e.textContent = t; $('over').append(e); const r = $('s' + p).getBoundingClientRect(), w = e.offsetWidth; e.style.left = Math.max(6, Math.min(W - w - 6, p === 1 ? X + U - w - 14 : X + (p ? 14 : 70))) + 'px'; e.style.top = (p ? g.seatY + 62 : g.my.y - 34) + 'px'; if (mood) { says[p + 'm'] = mood; seat(p); } setTimeout(() => { e.remove(); if (mood) { says[p + 'm'] = 0; if (G) seat(p); } }, 1500 * store.speed); }
let msgT; function msg(t, tag = '', cls = '') { clearTimeout(msgT); const m = $('msg'); m.className = ''; void m.offsetWidth; m.className = cls; m.children[0].textContent = tag; m.children[1].textContent = t; }
function warn(t) { SND.play('no'); msg(t, '', 'bad'); msgT = setTimeout(refresh, 2600); }
const names = a => [...a].sort((x, y) => x - y).map(cname).join(' ');
function getHint() {
  hint = null; if (!store.hints || !myPlay() && !myDraw()) return '';
  const H = (...c) => { if (store.hints) hint = new Set(c); }, top = G.disc[G.disc.length - 1];
  if (myDraw()) {
    const d = decideDraw(G, 0, 2);
    if (d.t === 'fight') return d.sure ? 'No one else has opened. Call Draw and you win!' : `You hold only ${points(G, 0)}. Call Draw, your odds are good.`;
    if (d.t === 'take') { H(top, ...d.cards); return `Take the ${cname(top)}. It makes ${names(d.cards)}.`; }
    H(G.stock[G.stock.length - 1]); return takeOptions(G, 0).length ? 'Taking the discard gains little. Draw from the deck.' : `You can't use the ${cname(top)}. Draw from the deck.`;
  }
  const d = decidePlay(G, 0, 2);
  if (d.t === 'tongits') { H(...G.hands[0]); return 'Every card fits. Press TONGITS to win!'; }
  if (d.t === 'meld') { H(...d.cards); return `Meld ${names(d.cards)} to open your hand.`; }
  if (d.t === 'sapaw') { H(d.c); if (hint) hint.meld = d.mi; const o = G.melds[d.mi].owner; return o ? `Sapaw ${cname(d.c)} on ${nameOf(o)}'s meld. It blocks their Draw.` : `Add ${cname(d.c)} to your own meld.`; }
  H(d.c); return `Discard ${cname(d.c)}. ` + (V(d.c) >= 9 ? `It costs you ${V(d.c)} points.` : 'It helps you the least.');
}
function btn(t, cls, fn, off, go) { const b = document.createElement('button'); b.className = cls + (go && !off ? ' go' : ''); b.textContent = t; if (off) b.setAttribute('aria-disabled', 'true'); b.onclick = () => off ? warn(off) : fn(); return b; }
function refresh() {
  if (!G) return; setStage(G.stage); [0, 1, 2].forEach(seat); $('info').innerHTML = `<span class="rn">Lv ${levelAt(store.xp)} &nbsp;${RANKS[rankAt(store.xp)][0]}</span><b>${M.chips[0]}</b> chips &nbsp; Jackpot <b>${M.pot}</b>`;
  const t = getHint(), a = $('act'); a.innerHTML = '';
  if (!store.hints && (myDraw() || myPlay())) { // help off: plain buttons, nothing lights up, nothing is suggested
    msg(myDraw() ? 'Your turn. Draw, take the discard, or call Draw.' : G.stage.length ? `${G.stage.length} laid out. Add more, or tap MELD when ready.` : 'Your move. Discard any card when done.');
    if (myDraw()) a.append(btn('DRAW', 'blu', humanDraw), btn('TAKE', 'grn', () => humanTake()), btn('CALL DRAW', 'org', humanFight));
    else a.append(btn('SORT', 'gry', sortTap), btn('MELD', 'grn', () => humanMeld(toMeld())), btn('SAPAW', 'blu', humanSapaw), btn('DISCARD', 'red', () => sel.size === 1 ? humanDiscard([...sel][0]) : warn(sel.size ? 'Select only one card to discard.' : 'Select the card you want to discard.')));
  } else if (myDraw()) {
    const op = takeOptions(G, 0), top = G.disc[G.disc.length - 1]; msg(t, 'Hint', 'tip');
    a.append(btn('DRAW', 'blu', humanDraw), btn('TAKE ' + cname(top), 'grn', () => humanTake(), op.length ? '' : `You need two cards that meld with the ${cname(top)}.`), btn('CALL DRAW', 'org', humanFight, canFight(G, 0) ? '' : G.opened[0] ? 'Blocked this turn: a card was added to your meld.' : 'Meld at least once before you call Draw.'));
  } else if (myPlay()) {
    const go = goOut(G.hands[0], G.melds), s = [...sel], lay = s.length && s.some(c => G.melds.some(m => !m.secret && fits(c, m)));
    msg(t, 'Hint', 'tip');
    if (go) a.append(btn('TONGITS!', 'yel', () => humanTongits(go), '', 1));
    a.append(btn('SORT', 'gry', sortTap), btn('MELD', 'grn', () => humanMeld(toMeld()), meldType(toMeld()) ? '' : 'Select 3 or more cards that make a set or a run.', 1), btn('SAPAW', 'blu', humanSapaw, lay ? '' : 'Select a card that fits a meld on the table.', 1));
    a.append(btn('DISCARD', 'red', () => humanDiscard([...sel][0]), s.length === 1 ? '' : 'Select one card to discard.', 1));
  } else if (!G.over && G.phase !== 'deal') { a.append(btn('SORT HAND', 'gry', sortTap)); if (!busy) msg(`${nameOf(G.turn)} is thinking...`); }
  layout();
}
let sortMode = 0; function sortTap() { sortMode ^= 1; G.hands[0] = store.hints || sortMode ? sortHand(G.hands[0], sortMode) : [...G.hands[0]].sort((a, b) => a - b); setStage(G.stage); SND.play('draw'); layout(); }
/* ---------- your moves ---------- */
const wait = ms => new Promise(r => setTimeout(r, ms * store.speed));
async function humanDraw() { if (!myDraw()) return; SND.play('draw'); sel.clear(); drawStock(G); refresh(); }
function humanTake(cards) {
  if (!myDraw()) return; const op = takeOptions(G, 0), top = G.disc[G.disc.length - 1]; if (!op.length && store.hints) return warn(`You need two cards that meld with the ${cname(top)}.`);
  if (!cards) { const s = [...sel, top], hit = op.find(o => o.cards.length === s.length && o.cards.every(c => s.includes(c))); if (!hit && !store.hints) return warn(sel.size ? `Those cards don't make a meld with the ${cname(top)}.` : `First select the cards you will meld with the ${cname(top)}.`); cards = hit ? hit.cards : op.length === 1 ? op[0].cards : null; }
  if (!cards) return choose(`Take the ${cname(top)} for which meld?`, op.map(o => o.cards), humanTake);
  sel.clear(); SND.play('meld'); takeDiscard(G, cards); store.more.meld++; say(0, 'Buksan!', 1); after();
}
function humanMeld(cs) { if (!myPlay()) return; if (!cs.length) return warn('Tap the cards you want to meld, or drag them to your meld area.'); if (!meldType(cs)) return warn(cs.length < 3 ? 'A meld needs at least 3 cards.' : `${names(cs)} is not a set or a run.`); sel.clear(); const sec = cs.length === 4 && meldType(cs) === 'set'; SND.play('meld'); addMeld(G, cs, sec); store.more.meld++; say(0, sec ? 'Secret set!' : 'Bahay!', 1); after(); }
function doSapaw(c, i) { const o = G.melds[i].owner; sel.delete(c); sapaw(G, c, i); store.more.sapaw++; SND.play('sapaw'); say(0, 'Sapaw!', 1); if (o) setTimeout(() => G && !G.over && say(o, 'Naku!', 2), 350); after(); }
function humanSapaw() { if (!myPlay()) return; if (!sel.size) return warn('Select the card you want to add to a meld.'); for (const c of [...sel]) { const o = G.melds.map((m, i) => i).filter(i => !G.melds[i].secret && fits(c, G.melds[i])); if (o.length > 1) return warn(`${cname(c)} fits more than one meld. Tap the one you want.`); if (o.length) return doSapaw(c, o[0]); } warn("That card doesn't fit any meld on the table."); }
function humanDiscard(c) { if (!myPlay() || c == null) return; sel.clear(); hint = null; G.stage = []; SND.play('place'); discard(G, c); after(); }
async function humanTongits(go) {
  if (!myPlay()) return; busy = true; hint = null; sel.clear(); G.stage = []; $('act').innerHTML = ''; const id = run; msg('Every card fits!');
  for (const m of go.melds) { store.more.meld++; SND.play('meld'); addMeld(G, m, m.length === 4 && meldType(m) === 'set'); layout(); await wait(330); if (id !== run) return; }
  for (const l of go.lays) { store.more.sapaw++; SND.play('sapaw'); sapaw(G, l.c, l.mi); layout(); await wait(280); if (id !== run) return; }
  if (go.discard != null && !G.over) { SND.play('place'); discard(G, go.discard); } busy = false; step();
}
function humanFight() {
  if (!myDraw()) return; if (!canFight(G, 0)) return warn(G.opened[0] ? 'Blocked this turn: a card was added to your meld.' : 'Meld at least once before you call Draw.'); const p = points(G, 0);
  win(`<h2>Call Draw?</h2><div class="box"><p>You are holding <b class="up">${p} point${p === 1 ? '' : 's'}</b>. Opened players may challenge. The lowest hand wins, and a tie goes to the challenger.</p></div><div class="bt two"><button class="gry" data-x>Not yet</button><button class="org" data-y>CALL DRAW</button></div>`, e => { e('[data-x]').onclick = close; e('[data-y]').onclick = () => { close(); fight(0); }; });
}
async function fight(caller) {
  busy = true; hint = null; sel.clear(); G.stage = []; $('act').innerHTML = ''; const id = run; SND.play('fight'); say(caller, 'DRAW! Laban!', 1); msg(`${caller ? nameOf(caller) + ' calls' : 'You call'} Draw!`); layout(); await wait(1300); if (id !== run) return;
  const ch = [];
  for (const p of [(caller + 1) % 3, (caller + 2) % 3]) {
    let yes = false;
    if (p === 0) { if (G.opened[0]) yes = await askFight(caller); else msg("You never opened, so you can't challenge."); }
    else yes = answerFight(G, p, caller, G.diff);
    if (id !== run) return; if (yes) { ch.push(p); SND.play('fight'); } say(p, yes ? 'Laban! Challenge!' : G.opened[p] ? 'Fold ako.' : 'Not open!', yes ? 1 : 2); await wait(900); if (id !== run) return;
  }
  resolveFight(G, caller, ch); busy = false; step();
}
const askFight = c => new Promise(ok => { const p = points(G, 0), good = store.hints ? answerFight(G, 0, c, 2) : null; win(`<h2>${esc(nameOf(c))} calls Draw!</h2><div class="box"><p>You are holding <b class="up">${p} point${p === 1 ? '' : 's'}</b>. Challenge if you think that is as low as theirs or lower.</p><p>Fold and you pay the basic price. Challenge and lose, and you pay 3.</p></div>${good == null ? '' : `<div class="box"><p><b class="up">Hint:</b> ${good ? 'your hand is low enough to challenge.' : 'folding looks safer here.'}</p></div>`}<div class="minis in">${mini(store.hints ? sortHand(G.hands[0], 0) : G.hands[0])}</div><div class="bt two"><button class="gry" data-x>FOLD</button><button class="red" data-y>CHALLENGE</button></div>`, e => { e('[data-x]').onclick = () => { close(); ok(false); }; e('[data-y]').onclick = () => { close(); ok(true); }; }, true); });
function choose(t, opts, fn) { win(`<h2>${t}</h2><div class="sc">${opts.map((o, i) => `<button class="gry lv" style="display:block" data-i="${i}"><span class="minis">${mini(o)}</span></button>`).join('')}</div><div class="bt"><button class="red" data-x>Cancel</button></div>`, (e, w) => { e('[data-x]').onclick = close; w.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { close(); fn(opts[+b.dataset.i]); }); }); }
function after() { if (G.over || G.turn !== 0) step(); else refresh(); }
/* ---------- turn flow ---------- */
async function startRound() {
  const id = ++run; screen = 'game'; $('cards').className = 'play'; busy = true; sel.clear(); hint = null; $('menu').classList.add('hide'); $('stage').classList.remove('hide'); $('hud').classList.remove('hide'); BG.set(M.diff);
  if (M.chips[0] < 5) M.chips[0] = 50; [1, 2].forEach(p => { if (M.chips[p] < 5) M.chips[p] = 50; });
  M.chips = M.chips.map(c => c - 2); M.pot += 6; G = newGame(M.dealer, M.diff); G.stock = G.deck; geom(); $('act').innerHTML = ''; [0, 1, 2].forEach(p => { $('s' + p).md = -1; }); refresh(); msg('Dealing. Everyone adds 2 chips to the jackpot.'); await wait(650);
  for (let i = 0; i < 37; i++) { if (id !== run) return; G.hands[(M.dealer + i) % 3].push(G.stock.pop()); if (i % 2 === 0) SND.play('draw'); layout(); await wait(52); }
  await wait(420); if (id !== run) return; if (store.hints) G.hands[0] = sortHand(G.hands[0], 0); G.phase = 'play'; busy = false; step();
}
async function step() {
  if (!G) return; const id = run; if (G.over) return finale(); refresh(); if (G.turn === 0) { SND.play('turn'); return; }
  const p = G.turn, L = G.diff, alive = () => id === run && !G.over && G.turn === p; await pausable(850); if (id !== run) return;
  if (G.phase === 'draw') {
    const d = decideDraw(G, p, L); if (d.t === 'fight') return fight(p);
    if (d.t === 'take') { const c = takeDiscard(G, d.cards); SND.play('meld'); say(p, 'Akin na!', 1); msg(`${nameOf(p)} takes the ${cname(c)}.`); } else { drawStock(G); SND.play('draw'); msg(`${nameOf(p)} draws a card.`); }
    [0, 1, 2].forEach(seat); layout(); await pausable(800);
  }
  while (alive()) {
    const d = decidePlay(G, p, L);
    if (d.t === 'tongits') { for (const m of d.plan.melds) { addMeld(G, m, m.length === 4 && meldType(m) === 'set'); SND.play('meld'); layout(); await wait(350); if (id !== run) return; } for (const l of d.plan.lays) { sapaw(G, l.c, l.mi); SND.play('sapaw'); layout(); await wait(300); if (id !== run) return; } if (d.plan.discard != null && !G.over) { discard(G, d.plan.discard); SND.play('place'); layout(); } break; }
    if (d.t === 'meld') { const sec = d.cards.length === 4 && meldType(d.cards) === 'set'; addMeld(G, d.cards, sec); SND.play('meld'); say(p, sec ? 'Secret set!' : 'Bahay!', 1); msg(`${nameOf(p)} lays down ${sec ? 'a secret set' : names(d.cards)}.`); }
    if (d.t === 'sapaw') { const o = G.melds[d.mi].owner; sapaw(G, d.c, d.mi); SND.play('sapaw'); say(p, 'Sapaw!', 1); msg(`${nameOf(p)} adds ${cname(d.c)} to ${o === p ? 'their own' : o ? nameOf(o) + "'s" : 'your'} meld.`); if (o === 0) setTimeout(() => id === run && !G.over && say(0, 'Naku!', 2), 300); }
    if (d.t === 'discard') { discard(G, d.c); SND.play('place'); msg(`${nameOf(p)} discards ${cname(d.c)}.`); }
    [0, 1, 2].forEach(seat); layout(); await pausable(d.t === 'discard' ? 450 : 950); if (id !== run) return;
  }
  if (id === run) step();
}
async function pausable(ms) { const id = run; await wait(ms); while (id === run && !$('veil').classList.contains('hide')) await wait(150); }
async function finale() {
  const id = run, o = G.over, w = o.winner, S = store.st[M.diff]; busy = false; hint = null; sel.clear(); $('act').innerHTML = '';
  const d = [0, 0, 0]; for (let p = 0; p < 3; p++) if (p !== w) { const v = Math.min(M.chips[p], -o.pay[p]); d[p] = -v; d[w] += v; }
  let jack = 0; if (M.lastWin === w) { jack = M.pot; d[w] += jack; M.pot = 0; M.lastWin = -1; } else M.lastWin = w;
  M.chips = M.chips.map((c, p) => c + d[p]); M.dealer = w; store.chips = M.chips[0]; o.d = d; o.jack = jack;
  S.g++; if (w === 0) { S.w++; S[{ tongits: 'tong', fight: 'fight', stock: 'stock' }[o.how]]++; S.streak++; S.best = Math.max(S.best, S.streak); S.big = Math.max(S.big, d[0]); } else { S.streak = 0; if (o.burned[0]) S.burn++; }
  if (w === 0) { store.more.secret += o.secrets; if (o.jack) store.more.jack++; if (o.how === 'fight' && o.challengers.length) store.more.chal++; }
  o.xp = { list: xpFor(o, M.diff, S.streak), from: store.xp }; store.xp += sum(o.xp.list.map(x => x[1])); o.xp.to = store.xp; save(); menuRank();
  refresh(); msg(o.how === 'tongits' ? `${w ? nameOf(w) + ' goes' : 'You go'} out with Tongits!` : o.how === 'stock' ? 'The deck is empty. Lowest hand wins.' : 'Cards on the table!');
  await wait(o.how === 'tongits' ? 500 : 250); if (id !== run) return; if (o.how === 'tongits') say(w, 'TONGITS!', 1); BG.set(w ? 'lose' : 'win'); SND.play(w ? 'lose' : 'win'); [0, 1, 2].forEach(p => o.burned[p] && setTimeout(() => id === run && say(p, 'Sunog!'), 700));
  await wait(2300); if (id === run) endWin();
}
/* ---------- windows ---------- */
const mini = a => a.map(c => `<canvas data-card="${c}"></canvas>`).join(''), hydrate = w => { w.querySelectorAll('[data-card]').forEach(c => copyCv(cardCanvas(+c.dataset.card), c)); w.querySelectorAll('[data-ch]').forEach(c => copyCv(portrait(...c.dataset.ch.split(',').map(Number)), c)); w.querySelectorAll('[data-rk]').forEach(c => copyCv(rankPic(+c.dataset.rk), c)); w.querySelectorAll('[data-st]').forEach(c => { const [k, id] = c.dataset.st.split(':'); copyCv(cardCanvas(+id, k), c); }); w.querySelectorAll('[data-rp]').forEach(c => copyCv(RA.runPic(...c.dataset.rp.split(':')), c)); w.querySelectorAll('[data-rc]').forEach(c => { const [r, s, e] = c.dataset.rc.split(':'); copyCv(RA.runCard({ r: +r, s: +s, e }), c); }); };
let locked = false, prevF;
let winT = 0; // a finished tap also sends a click: a window that just opened must not catch it
for (const t of ['click', 'pointerup']) $('veil').addEventListener(t, e => { if (e.isTrusted && performance.now() - winT < 320) { e.stopPropagation(); e.preventDefault(); } }, true);
function win(html, bind, lock) { locked = !!lock; const v = $('veil'); if (v.classList.contains('hide')) { prevF = document.activeElement; winT = performance.now(); } v.innerHTML = `<div class="win" role="dialog" aria-modal="true" tabindex="-1">${html}</div>`; v.classList.remove('hide'); const w = v.firstChild; hydrate(w); bind(s => w.querySelector(s), w); w.focus({ preventScroll: true }); w.style.outline = 'none'; }
function close() { $('veil').classList.add('hide'); $('veil').innerHTML = ''; locked = false; if (prevF && prevF.isConnected) prevF.focus({ preventScroll: true }); }
const id = (r, s) => s * 13 + r - 1;
const RULES = `
<div class="box"><h3>The goal</h3><p>Three players. Empty your hand, or hold the fewest points when the hand ends.</p><p>Ace is 1, number cards are face value, and J, Q, K are 10 each.</p></div>
<div class="box"><h3>Melds</h3><p>A <b class="up">run</b> is 3 or more cards in a row of one suit. The ace is low only.</p><div class="minis">${mini([id(5, 1), id(6, 1), id(7, 1)])}</div><p>A <b class="up">set</b> is 3 or 4 cards of the same rank.</p><div class="minis">${mini([id(12, 0), id(12, 1), id(12, 3)])}</div><p>Cards in melds cost no points, even if you keep them in hand. The number on top of your picture is what your hand is worth now. Lower is better.</p></div>
<div class="box"><h3>Your turn</h3><p><b class="up">1. Draw</b> from the deck. Or take the top discard, but only to finish a meld with two or more cards in your hand. You must lay that meld down.</p><p><b class="up">2. Meld</b> sets or runs if you want. Your first meld opens your hand.</p><p><b class="up">3. Sapaw:</b> add single cards to any meld on the table, yours or a rival's.</p><p><b class="up">4. Discard</b> one card to end your turn.</p><p>The dealer starts with 13 cards and skips the first draw. The others get 12.</p></div>
<div class="box"><h3>Three ways to win</h3><p><b class="up">Tongits:</b> use every card in melds, sapaw and one last discard.</p><p><b class="up">Call Draw:</b> at the start of your turn, before drawing, if you are open. Opened rivals fold or challenge, and the lowest hand wins. If no one else is open, you win at once.</p><p><b class="up">Deck runs out:</b> the lowest hand among opened players wins.</p></div>
<div class="box"><h3>When Draw is blocked</h3><p>You can't call it if a rival put a sapaw on your meld since your last turn, or if you added to your own meld last turn. Wait one turn.</p></div>
<div class="box"><h3>Sunog (burned)</h3><p>If you never opened when the hand ends, you are burned. You can't win and you pay extra. If no one opened, the lowest hand wins.</p></div>
<div class="box"><h3>Ties</h3><p>A challenger beats the player who called Draw. When the deck runs out, the player who drew the last card wins the tie.</p></div>
<div class="box"><h3>Chips each loser pays</h3><p>1 for a win, or 3 if you lose to Tongits or in a challenged Draw. If you fold, you pay only the 1.</p><p>Plus 1 for each ace the winner kept, 1 if you were burned, and 3 for each secret set.</p><p><b class="up">Secret set:</b> four of a kind you drew yourself. It is laid face down.</p><p><b class="up">Jackpot:</b> everyone adds 2 chips each hand. Win two hands in a row to take it.</p></div>
<div class="box"><h3>XP and rank</h3><p>Every hand of Classic Tongits earns XP, and more on harder levels. XP raises your level, up to 999, and new levels bring new ranks, from Baguhan to Alamat. Tap your picture or a rival's to see their level.</p></div>
<div class="box"><h3>Controls</h3><p>Tap cards to select them, then use the buttons.</p><p>Or press and hold a card to pick it up. Drop it on the discard pile, on a meld, or elsewhere in your hand.</p><p>To meld by hand, drag cards to your meld area one at a time, then tap MELD. Tap a card there to take it back.</p><p>You can also drag from the deck or discard pile into your hand.</p><p><b class="up">Help off:</b> to take the discard, first select the cards it goes with, then tap TAKE. To go out with Tongits, meld, sapaw and discard until your hand is empty.</p></div>
<div class="box"><h3>Fiesta Run</h3><p>A separate roguelike mode, under Play. Its own rules are behind the ? button there.</p></div>`;
function rules(t) { win(`<h2>${t}</h2><div class="sc">${RULES}</div><div class="bt"><button class="red" data-x>GOT IT</button></div>`, e => e('[data-x]').onclick = () => { SND.play('ui'); close(); }); }
function modes() {
  win(`<h2>Choose a game</h2><div class="sc"><button class="grn lv" data-m="0"><canvas data-ch="1,1"></canvas><b>Classic Tongits</b><span>Real rules against two rivals. Pick easy, medium or hard.</span></button><button class="pur lv" data-m="1"><canvas data-rp="boss:bakunawa"></canvas><b>Fiesta Run</b><span>Roguelike. Meld for huge scores, collect charms, beat the bosses.</span></button></div><div class="bt"><button class="gry" data-x>BACK</button></div>`, (e, w) => { e('[data-x]').onclick = close; e('[data-m="0"]').onclick = () => { SND.play('ui'); levels(); }; e('[data-m="1"]').onclick = () => { SND.play('ui'); RUN.enter(); }; });
}
function levels() {
  const T = [['grn', 1, 'Easy', 'Relaxed rivals who miss chances and rarely call Draw.'], ['org', 5, 'Medium', 'They meld and sapaw well, and call Draw when low.'], ['red', 2, 'Hard', 'They count cards, guard their discards and strike fast.']];
  win(`<h2>Choose a level</h2><div class="sc">${T.map((t, i) => `<button class="${t[0]} lv" data-i="${i}"><canvas data-ch="${t[1]},${i === 2 ? 0 : 1 - (i === 1)}"></canvas><b>${t[2]}</b><span>${t[3]}</span></button>`).join('')}</div><div class="bt"><button class="gry" data-x>BACK</button></div>`, (e, w) => { e('[data-x]').onclick = modes; w.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { SND.play('ui'); helpAsk(+b.dataset.i); }); });
}
function helpAsk(d) {
  win(`<h2>Want help?</h2><div class="sc"><button class="blu ask" data-h="0"><b>HELP OFF</b><span>Like a real table. No hints or highlights. You sort and spot melds yourself.</span></button><button class="grn ask" data-h="1"><b>HELP ON</b><span>A hint every turn, and cards that fit light up. You still make every move.</span></button></div><p style="text-align:center;margin:2px 0 0;color:#cdd2f2">You can change this in Settings anytime.</p><div class="bt"><button class="gry" data-x>BACK</button></div>`, (e, w) => { e('[data-x]').onclick = () => { SND.play('ui'); levels(); }; w.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { store.hints = b.dataset.h === '1'; save(); SND.play('ui'); close(); newMatch(d); }); });
}
const rndi = n => Math.random() * n | 0;
function newMatch(d) { const o = shuffle([0, 1, 2, 3, 4, 5].filter(c => c !== store.me)); M = { diff: d, ch: [store.me, o[0], o[1]], chips: [store.chips, 50, 50], lv: [0, 1, 2].map(() => [1 + rndi(29), 30 + rndi(170), 200 + rndi(800)][d]), pot: 0, dealer: Math.random() * 3 | 0, lastWin: -1 }; startRound(); }
function settings(back) {
  const row = (k, t, on) => `<div class="set"><span>${t}</span><button data-k="${k}" class="${on ? 'grn' : 'gry'}" aria-pressed="${!!on}">${on ? 'ON' : 'OFF'}</button></div>`;
  win(`<h2>Settings</h2><div class="sc"><div class="box">${row('sound', 'Sound effects', store.sound)}${row('music', 'Gong music', store.music)}${row('hints', 'Help on my turn', store.hints)}${row('crt', 'Old TV background', store.crt)}<div class="set"><span>Classic game speed</span><button class="blu" data-sp>${store.speed > 1 ? 'SLOW' : store.speed < 1 ? 'FAST' : 'NORMAL'}</button></div><div class="set"><span>Fiesta Run speed</span><div class="seg">${[1, 2, 3].map(n => `<button data-fs="${n}" class="${n === store.fspeed ? 'org' : 'gry'}" aria-pressed="${n === store.fspeed}">${n}×</button>`).join('')}</div></div></div><div class="box"><h3>Card style</h3><div id="cst">${Object.keys(STYLES).map(k => `<button data-cs="${k}" class="${k === store.cards ? 'on' : ''}" aria-pressed="${k === store.cards}"><span class="two"><canvas data-st="${k}:-1"></canvas><canvas data-st="${k}:24"></canvas></span>${STYLES[k].name}</button>`).join('')}</div></div><div class="box"><h3>Your character</h3><div id="pick">${CHARS.map((c, i) => `<button data-p="${i}" class="${i === store.me ? 'on' : ''}" aria-pressed="${i === store.me}"><canvas data-ch="${i},0"></canvas>${c.name}</button>`).join('')}</div><p>${CHARS[store.me].note}.${M && G ? ' A new pick joins your next game from the main menu.' : ''}</p></div></div><div class="bt"><button class="blu" data-x>DONE</button></div>`, (e, w) => {
    const re = () => { const t = w.querySelector('.sc').scrollTop; save(); applySet(); if (G && !G.over) refresh(); RUN.sync(); SND.play('ui'); settings(back); $('veil').querySelector('.win').style.animation = 'none'; $('veil').querySelector('.sc').scrollTop = t; };
    w.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { store[b.dataset.k] = !store[b.dataset.k]; re(); }); w.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { store.me = +b.dataset.p; menuRank(); re(); }); w.querySelectorAll('[data-cs]').forEach(b => b.onclick = () => { store.cards = b.dataset.cs; restyle(); re(); }); w.querySelectorAll('[data-fs]').forEach(b => b.onclick = () => { store.fspeed = +b.dataset.fs; re(); }); e('[data-sp]').onclick = () => { store.speed = store.speed > 1 ? 1 : store.speed < 1 ? 1.6 : .55; re(); }; e('[data-x]').onclick = () => { SND.play('ui'); back ? back() : close(); };
  });
}
function pause() { win(`<h2>Paused</h2><div class="bt"><button class="yel" data-r>RESUME</button><button class="blu" data-s>SETTINGS</button><button class="red" data-q>QUIT TO MENU</button></div>`, e => { e('[data-r]').onclick = close; e('[data-s]').onclick = () => settings(pause); e('[data-q]').onclick = () => { if (G && !G.over && M) { M.chips[0] += 2; } toMenu(); }; }); }
function toMenu() { run++; close(); G = null; M = null; busy = false; screen = 'menu'; $('cards').className = ''; $('cnt').classList.add('hide'); sel.clear(); hint = null; document.querySelectorAll('.say').forEach(e => e.remove()); C.forEach(c => c.el.classList.remove('sel', 'hint')); $('stage').classList.add('hide'); $('hud').classList.add('hide'); RUN.hide(); $('menu').classList.remove('hide'); BG.set('menu'); layout(); }
function stats(back, d = M ? M.diff : 3) {
  if (d === 4) return RUN.stats(back); const S = d < 3 ? store.st[d] : store.st.reduce((a, b) => { const o = {}; for (const k in a) o[k] = k === 'streak' || k === 'best' || k === 'big' ? Math.max(a[k], b[k]) : a[k] + b[k]; return o; }), c = (v, t) => `<div><b>${v}</b>${t}</div>`;
  win(`<h2>Statistics</h2><div class="tabs">${[...LV, 'All', 'Fiesta'].map((l, i) => `<button data-t="${i}" class="${i === d ? 'on' : ''}">${l}</button>`).join('')}</div><div class="sc"><div class="grid">${c(S.g, 'Played')}${c(S.w, 'Won')}${c(S.g ? Math.round(S.w / S.g * 100) + '%' : '0%', 'Win rate')}${c(S.tong, 'By Tongits')}${c(S.fight, 'By Draw')}${c(S.stock, 'By low hand')}${c(S.streak, 'Win streak')}${c(S.best, 'Best streak')}${c(S.burn, 'Burned')}${c(S.big, 'Biggest win')}${c(M ? M.chips[0] : store.chips, 'Chips now')}${c(S.g - S.w, 'Lost')}</div></div><div class="bt"><button class="blu" data-x>BACK</button></div>`, (e, w) => { e('[data-x]').onclick = () => { SND.play('ui'); back ? back() : close(); }; w.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { stats(back, +b.dataset.t); $('veil').querySelector('.win').style.animation = 'none'; }); });
}
/* ---------- XP and rank ---------- */
const num = n => Math.floor(n).toLocaleString('en-US'), xpLine = xp => { const l = levelAt(xp); return l === TOP ? 'Highest level' : `${num(xp - xpAt(l))} / ${num(needXp(l))} XP`; };
function xpBox(x) { const up = levelAt(x.to) > levelAt(x.from); return `<div class="box xp ${up ? 'rankup' : ''}"><canvas id="xb"></canvas><div><div class="ln"><span id="xn"></span><b class="up">+${x.to - x.from} XP</b></div><div class="ubar"><i id="xf"></i></div><small id="xt"></small></div><p class="xl">${x.list.map(l => `${esc(l[0])} +${l[1]}`).join(' &nbsp; ')}</p></div>`; }
function xpRun(e, x, play) { // fill the bar, and celebrate a new level or rank
  const show = xp => { const l = levelAt(xp), i = rankOf(l); copyCv(rankPic(i), e('#xb')); e('#xn').textContent = `Level ${l}`; e('#xt').textContent = `${RANKS[i][0]} \u00b7 ${xpLine(xp)}`; e('#xf').style.width = levelPart(xp) + '%'; }, a = levelAt(x.from), b = levelAt(x.to), done = () => { show(x.to); if (b > a) e('#xn').textContent = rankOf(b) > rankOf(a) ? `Rank up! ${RANKS[rankOf(b)][0]}` : `Level up! ${b}`; }; if (!play || calm) return done();
  show(x.from); setTimeout(() => { if (!e('#xf') || !e('#xf').isConnected) return; if (a === b) return show(x.to); e('#xf').style.width = '100%'; setTimeout(() => { if (!e('#xf') || !e('#xf').isConnected) return; done(); e('#xb').classList.add('popin'); SND.play(rankOf(b) > rankOf(a) ? 'win' : 'meld'); }, 650); }, 600);
}
function menuRank() { const m = $('prof'), l = levelAt(store.xp); copyCv(portrait(store.me, 0), m.querySelector('.pp')); copyCv(rankPic(rankOf(l)), m.querySelector('.ps')); m.querySelector('b').textContent = 'Lv ' + l; m.querySelector('i i').style.width = levelPart(store.xp) + '%'; m.querySelector('small').textContent = l === TOP ? 'MAX' : `${num(store.xp - xpAt(l))}/${num(needXp(l))} XP`; }
function profile(back, tab = 0) { // everything about the player, in one place
  const lv = levelAt(store.xp), i = rankOf(lv), T = store.st.reduce((a, b) => { const o = {}; for (const k in a) o[k] = k === 'streak' || k === 'best' || k === 'big' ? Math.max(a[k], b[k]) : a[k] + b[k]; return o; }), F = store.run, E = store.more, pct = s => s.g ? Math.round(s.w / s.g * 100) + '%' : '0%', big = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : num(n), c = (v, t) => `<div><b class="${String(v).length > 6 ? 'sm' : ''}">${v}</b>${t}</div>`, grid = a => `<div class="grid">${a.join('')}</div>`, h = Math.floor(E.secs / 3600), mins = Math.floor(E.secs / 60) % 60;
  const row = (t, f) => `<span>${t}</span>${store.st.map(s => `<b>${f(s)}</b>`).join('')}`, pages = [
    () => `<div class="box"><div class="ln"><span>${lv === TOP ? 'Level 999' : 'To level ' + (lv + 1)}</span><b>${xpLine(store.xp)}</b></div><div class="ubar"><i style="width:${levelPart(store.xp)}%"></i></div><p>${i === 9 ? 'You reached the highest rank!' : `Next rank: ${RANKS[i + 1][0]} at level ${RANKS[i + 1][2]}.`}</p></div>${grid([c(num(store.xp), 'Total XP'), c(h ? `${h}h ${mins}m` : mins + 'm', 'Time played'), c(num(store.chips), 'Chips'), c(num(T.g), 'Hands'), c(num(T.w), 'Hands won'), c(pct(T), 'Win rate'), c(num(F.runs), 'Fiesta runs'), c(num(F.wins), 'Runs won'), c(F.town, 'Best town')])}`,
    () => `<div class="lab">All levels</div>${grid([c(num(T.g), 'Played'), c(num(T.w), 'Won'), c(num(T.g - T.w), 'Lost'), c(num(T.tong), 'By Tongits'), c(num(T.fight), 'By Draw'), c(num(T.stock), 'By low hand'), c(T.streak, 'Win streak'), c(T.best, 'Best streak'), c(num(T.big), 'Biggest win'), c(num(E.meld), 'Melds'), c(num(E.sapaw), 'Sapaw'), c(num(E.secret), 'Secret sets'), c(num(E.chal), 'Challenges won'), c(num(E.jack), 'Jackpots'), c(num(T.burn), 'Burned')])}<div class="lab" style="margin-top:12px">By level</div><div class="box tbl"><span></span>${LV.map(l => `<em>${l}</em>`).join('')}${row('Played', s => num(s.g))}${row('Won', s => num(s.w))}${row('Win rate', pct)}${row('Tongits', s => num(s.tong))}${row('Best streak', s => s.best)}${row('Biggest win', s => num(s.big))}</div>`,
    () => `${grid([c(num(F.runs), 'Runs'), c(num(F.wins), 'Runs won'), c(F.runs ? Math.round(F.wins / F.runs * 100) + '%' : '0%', 'Win rate'), c(F.town, 'Best town'), c(num(F.tables), 'Tables beaten'), c(big(F.best), 'Best play')])}<div class="box" style="margin-top:9px;text-align:center"><p>${F.runs ? F.wins ? 'You have finished all 8 towns!' : `Your best run reached town ${Math.max(1, F.town)} of 8.` : 'No runs yet. Find Fiesta Run under Play.'}</p></div>`,
    () => `<div class="box"><h3>Earning XP</h3><p>Play Classic Tongits. A win gives ${XP_WIN[0]} XP on Easy, ${XP_WIN[1]} on Medium and ${XP_WIN[2]} on Hard. A loss still gives a little.</p><p>You get extra for Tongits, winning a challenge, secret sets, the jackpot and winning in a row. You never lose XP. Levels go up to 999, and each needs a little more XP than the last.</p></div><div class="box"><h3>All ranks</h3><div class="rks">${RANKS.map((r, k) => `<div class="${k <= i ? '' : 'no'}"><canvas data-rk="${k}"></canvas><span>${r[0]}<small>Level ${r[2]}</small></span></div>`).join('')}</div></div>`];
  win(`<h2>Profile</h2><div class="box pcard"><canvas data-ch="${store.me},1"></canvas><canvas class="bg" data-rk="${i}"></canvas><div><b>Level ${lv}</b><span>${RANKS[i][0]}, ${RANKS[i][1]}</span></div></div><div class="tabs">${['Overview', 'Classic', 'Fiesta', 'Ranks'].map((t, k) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}" aria-pressed="${k === tab}">${t}</button>`).join('')}</div><div class="sc ptab">${pages[tab]()}</div><div class="bt"><button class="blu" data-x>DONE</button></div>`, (e, w) => { e('[data-x]').onclick = () => { SND.play('ui'); back ? back() : close(); }; w.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { SND.play('tap'); profile(back, +b.dataset.t); $('veil').querySelector('.win').style.animation = 'none'; }); });
}
function playerCard(p) { // tap a picture at the table
  if (p === 0) return profile(); const lv = M.lv[p], i = rankOf(lv), ch = M.ch[p];
  win(`<h2>${esc(nameOf(p))}</h2><div class="sc"><div class="box pcard"><canvas data-ch="${ch},0"></canvas><canvas class="bg" data-rk="${i}"></canvas><div><b>Level ${lv}</b><span>${RANKS[i][0]}, ${RANKS[i][1]}</span></div></div><div class="box" style="text-align:center"><p>${CHARS[ch].note}.</p><p>${M.chips[p]} chips.</p></div></div><div class="bt"><button class="blu" data-x>DONE</button></div>`, e => e('[data-x]').onclick = () => { SND.play('ui'); close(); });
}
let shownEnd; function endWin() {
  const o = G.over, w = o.winner, me = w === 0, first = shownEnd !== o; shownEnd = o;
  const why = { tongits: `${me ? 'You' : nameOf(w)} used every card. Tongits!`, stock: `The deck ran out and ${me ? 'you' : nameOf(w)} had the lowest hand.`, fight: o.how === 'fight' ? (w === o.caller ? `${me ? 'You' : nameOf(w)} called Draw and ${o.challengers.length ? 'beat the challenge' : 'no one challenged'}.` : `${me ? 'You' : nameOf(w)} challenged ${o.caller ? nameOf(o.caller) + "'s" : 'your'} Draw and won.`) : '' }[o.how];
  const ex = [o.aces ? `a bonus for ${o.aces} ace${o.aces > 1 ? 's' : ''}` : '', o.secrets ? `${o.secrets} secret set${o.secrets > 1 ? 's' : ''}` : '', o.jack ? `the ${o.jack}-chip jackpot` : ''].filter(Boolean).join(' and ');
  win(`<h2 class="big ${me ? 'up' : 'dn'}">${[...(me ? 'YOU WIN!' : 'YOU LOSE')].map((c, i) => `<span style="animation-delay:${i * .1}s">${c === ' ' ? '&nbsp;' : c}</span>`).join('')}</h2><div class="sc"><div class="box" style="text-align:center"><p>${esc(why)}</p>${ex ? `<p style="color:#ffe08a">Includes ${ex}.</p>` : ''}</div>${xpBox(o.xp)}${[w, ...[0, 1, 2].filter(p => p !== w)].map(p => { const h = sortHand(G.hands[p], 0); return `<div class="box res ${p === w ? 'w' : ''}"><canvas data-ch="${M.ch[p]},${p === w ? 1 : 2}"></canvas><div class="n">${esc(nameOf(p))}<small>${o.burned[p] ? 'Sunog! Never opened' : h.length ? o.pts[p] + (o.pts[p] === 1 ? ' point' : ' points') + ' in hand' : 'No cards left'}</small></div><div class="d ${o.d[p] >= 0 ? 'up' : 'dn'}">${o.d[p] > 0 ? '+' : ''}${o.d[p]}</div>${h.length ? `<div class="minis in">${mini(h)}</div>` : ''}</div>`; }).join('')}</div><div class="bt"><button class="yel" data-a style="font-size:30px">PLAY AGAIN</button></div><div class="bt two" style="margin-top:4px"><button class="blu" data-s>STATISTICS</button><button class="red" data-e>EXIT</button></div>`, e => { e('[data-a]').onclick = () => { SND.play('ui'); close(); startRound(); }; e('[data-s]').onclick = () => { SND.play('ui'); stats(endWin); }; xpRun(e, o.xp, first); e('[data-e]').onclick = () => { SND.play('ui'); toMenu(); }; }, true);
  if (me && first && !calm) for (let i = 0; i < 46; i++) { const c = document.createElement('i'); c.className = 'conf'; c.style.cssText = `left:${Math.random() * 100}%;background:${['#ffcf4a', '#ef3e45', '#2f7fe0', '#fdf8ea', '#4fbfa8'][i % 5]};--dx:${Math.random() * 160 - 80}px;animation-duration:${2 + Math.random() * 2.4}s;animation-delay:${Math.random()}s`; document.body.append(c); setTimeout(() => c.remove(), 5600); }
}
/* ---------- touch ---------- */
const inBox = (x, y, b, pad = 10) => b && x > b.x - pad && x < b.x + b.w + pad && y > b.y - pad && y < b.y + b.h + pad;
function lift() { if (!drag || drag.on) return; clearTimeout(drag.t); if (drag.loc === 'stock' && !myDraw()) return; if (drag.loc === 'disc' && !myDraw()) return; drag.on = true; drag.was = G.stage.includes(drag.c); if (drag.was) setStage(G.stage.filter(c => c !== drag.c)); const c = C[drag.c]; c.vs = 5; c.vr = 140 * (Math.random() < .5 ? -1 : 1); SND.play('pick'); if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) { } layout(); }
$('cards').addEventListener('pointerdown', e => {
  const el = e.target.closest('.card'); if (!el || drag || !G || G.over || G.phase === 'deal') return; const c = +el.dataset.c, loc = C[c].loc === 'stage' ? 'hand' : C[c].loc; let k = c;
  if (loc === 'stock') k = G.stock[G.stock.length - 1]; else if (loc === 'disc') k = G.disc[G.disc.length - 1]; else if (loc !== 'hand' && loc[0] !== 'm') return;
  drag = { c: k, loc: loc[0] === 'm' ? 'meld' : loc, mi: loc[0] === 'm' ? +loc.slice(1) : -1, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, on: false, pid: e.pointerId }; if (drag.loc !== 'meld') drag.t = setTimeout(lift, 150);
});
addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.pid) return; drag.x = e.clientX; drag.y = e.clientY; if (!drag.on && drag.loc !== 'meld' && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 8) lift(); if (!drag.on) return; if (!drag.mv && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 12) return; drag.mv = true;
  if (drag.loc === 'hand') {
    const h = G.hands[0], i = h.indexOf(drag.c); if (i < 0) { drag = null; return layout(); }
    if (e.clientY > g.handTop - 10) { let bi = i, bd = 1e9; handBox.forEach((b, j) => { const d = Math.hypot(b.x - drag.x, (b.y - drag.y + 20) * 1.5); if (d < bd) { bd = d; bi = j; } }); if (bi !== i) { h.splice(i, 1); h.splice(bi, 0, drag.c); SND.play('tap'); layout(); } }
    const t = dropAt(); $('zd').classList.toggle('over', t === 'disc'); $('zm').classList.toggle('over', t === 'mine'); [...$('mzs').children].forEach((z, j) => z.classList.toggle('over', t === j));
  }
});
function dropAt() { const x = drag.x, y = drag.y - 20; if (!myPlay()) return null; for (let i = 0; i < G.melds.length; i++) if (!G.melds[i].secret && fits(drag.c, G.melds[i]) && inBox(x, y, G.melds[i].box, G.melds[i].owner ? 14 : 3)) return i; if (inBox(x, y, { x: g.dd.x - 56, y: g.dd.y - 62, w: 112, h: 124 })) return 'disc'; if (inBox(x, y, g.my, 0)) return 'mine'; return null; }
function endDrag(e) {
  if (!drag || e.pointerId !== drag.pid) return; clearTimeout(drag.t); const d = drag, t = d.on && d.mv && d.loc === 'hand' ? dropAt() : null; document.querySelectorAll('.zone.over').forEach(z => z.classList.remove('over')); drag = null;
  if (e.type === 'pointercancel') return layout();
  if (!d.on || !d.mv) {
    if (d.loc === 'hand' && (d.was || G.stage.includes(d.c))) { setStage(G.stage.filter(c => c !== d.c)); SND.play('tap'); refresh(); }
    else if (d.loc === 'hand') { sel.has(d.c) ? sel.delete(d.c) : sel.add(d.c); SND.play('tap'); C[d.c].vs = 2.5; if (myPlay() || myDraw()) refresh(); else layout(); }
    else if (d.loc === 'stock') { if (myDraw()) humanDraw(); else if (myPlay()) warn('You already drew. Meld if you can, then discard.'); }
    else if (d.loc === 'disc') { if (myDraw()) humanTake(); else if (myPlay()) { if (sel.size === 1) humanDiscard([...sel][0]); else warn('Select one card to discard.'); } }
    else if (d.loc === 'meld' && myPlay() && sel.size) { const c = [...sel].find(c => !G.melds[d.mi].secret && fits(c, G.melds[d.mi])); if (c != null) doSapaw(c, d.mi); else warn("That card doesn't fit this meld."); } return;
  }
  C[d.c].up = performance.now() + 300;
  if (d.loc !== 'hand') { if (d.y > g.handTop - 30 && myDraw()) return d.loc === 'stock' ? humanDraw() : humanTake(); SND.play('place'); return layout(); }
  if (t === 'disc') return humanDiscard(d.c); if (typeof t === 'number') return doSapaw(d.c, t);
  if (t === 'mine') {
    const s = [...new Set([...sel, d.c])]; if (!G.stage.length && meldType(s)) return humanMeld(s);
    const m = store.hints && !sel.size && !G.stage.length && best(G.hands[0]).melds.find(m => m.includes(d.c)); if (m) return humanMeld(m);
    setStage([...G.stage, ...s]); sel.clear(); SND.play('place'); return refresh();
  }
  if (myPlay() && G.melds.some(m => inBox(d.x, d.y - 20, m.box, 0))) warn("That card doesn't fit this meld.");
  SND.play('place'); d.was ? refresh() : layout();
}
addEventListener('pointerup', endDrag); addEventListener('pointercancel', endDrag); document.addEventListener('contextmenu', e => e.preventDefault());
$('stage').addEventListener('pointerup', e => { if (!G || drag) return; if (myPlay() && sel.size === 1 && inBox(e.clientX, e.clientY, { x: g.dd.x - 36, y: g.dd.y - 48, w: 72, h: 96 }, 0)) humanDiscard([...sel][0]); });
$('veil').addEventListener('click', e => { if (e.target.id === 'veil' && !locked) close(); }); addEventListener('keydown', e => { if (e.key === 'Escape' && !locked && !$('veil').classList.contains('hide')) close(); });
/* ---------- start ---------- */
function drawBunt() { const cv = $('bunt'), w = Math.min(280, Math.ceil(Math.min(innerWidth, 560) / 2)), P = new Pix(w, 21); let i = 0; for (let x = 2; x < w; x += 15, i++) { const y = 2 + Math.round(3 * Math.sin((x + 6) / w * Math.PI * 3) ** 2); P.tri(x, y, x + 11, y, x + 5.5, y + 12, ['#ffcf4a', '#ef3e45', '#2f7fe0', '#4fbfa8', '#ff8fb3'][i % 5]); } P.outline('#2b2540'); for (let x = 0; x < w; x++) P.p(x, 1 + Math.round(3 * Math.sin((x + 1) / w * Math.PI * 3) ** 2), '#fff3c4'); P.draw(cv); }
const LOGO = { T: ['########', '########', '########', '..####..', '..####..', '..####..', '..####..', '..####..', '..####..', '..####..'], O: ['.######.', '########', '########', '###..###', '###..###', '###..###', '###..###', '########', '########', '.######.'], N: ['###..###', '####.###', '####.###', '########', '########', '########', '###.####', '###.####', '###..###', '###..###'], G: ['.######.', '########', '########', '###.....', '###.####', '###.####', '###..###', '########', '########', '.######.'], I: ['####', '####', '####', '####', '####', '####', '####', '####', '####', '####'], S: ['.#######', '########', '###.....', '#######.', '########', '.#######', '.....###', '########', '########', '#######.'],
  D: ['######..', '#######.', '########', '###..###', '###..###', '###..###', '###..###', '########', '#######.', '######..'], E: ['########', '########', '########', '###.....', '######..', '######..', '###.....', '########', '########', '########'],
  R: ['#######.', '########', '########', '###..###', '########', '#######.', '######..', '#######.', '###.####', '###..###'], F: ['########', '########', '########', '###.....', '#######.', '#######.', '###.....', '###.....', '###.....', '###.....'],
  A: ['..####..', '.######.', '########', '###..###', '###..###', '########', '########', '########', '###..###', '###..###'], M: ['##....##', '###..###', '########', '########', '########', '##.##.##', '##.##.##', '##....##', '##....##', '##....##'] };
function pixLetter(ch, [c, l, d]) { // chunky pixel letters: bright face, shaded foot, dark drop
  const b = LOGO[ch], P = new Pix(b[0].length * 2 + 2, 25);
  P.bmp(1, 1, b, c, 2); b.forEach((r, y) => [...r].forEach((q, x) => { if (q === '#') { if (!b[y - 1] || b[y - 1][x] !== '#') P.r(1 + x * 2, 1 + y * 2, 2, 1, l); if (!b[y + 1] || b[y + 1][x] !== '#') P.r(1 + x * 2, 1 + y * 2, 2, 2, d); } }));
  P.outline('#2b2540'); for (let x = 0; x < P.w; x++) for (let y = 24; y > 2; y--) if (!P.g(x, y) && (P.g(x, y - 1) || P.g(x, y - 2))) { P.p(x, y, '#2b2540'); if (y < 24) P.p(x, y + 1, '#2b2540'); break; }
  return P.draw(document.createElement('canvas'));
}
[...'TONGITS'].forEach((ch, i) => { const cv = pixLetter(ch, [['#ffc62e', '#fff0a0', '#e0901a'], ['#fdf8ea', '#ffffff', '#cdbfa6'], ['#ff5a5f', '#ffaaa0', '#c22f3a'], ['#ffc62e', '#fff0a0', '#e0901a'], ['#fdf8ea', '#ffffff', '#cdbfa6'], ['#4f9df5', '#a9d3ff', '#2b62b8'], ['#ffc62e', '#fff0a0', '#e0901a']][i]); cv.style.cssText = `flex:${cv.width} 1 0;animation-delay:${-i * .34}s`; $('logo').querySelector('h1').append(cv); });
parolPix().draw($('parol')); applySet(); menuRank(); $('prof').onclick = () => { SND.play('ui'); profile(); };
let beat = Date.now(); setInterval(() => { const n = Date.now(), d = (n - beat) / 1000; beat = n; if (!document.hidden && screen !== 'menu' && d < 30) { store.more.secs += Math.round(d); save(); } }, 15000); // time at the tables
 $('bplay').onclick = () => { SND.play('ui'); modes(); }; $('bset').onclick = () => { SND.play('ui'); settings(); }; $('bhow').onclick = () => { SND.play('ui'); rules('How to play'); }; $('brule').onclick = () => { SND.play('ui'); rules('Rules'); }; $('bmenu').onclick = () => { SND.play('ui'); pause(); };
function resize() { geom(); layout(); } addEventListener('resize', resize); if (document.fonts) document.fonts.ready.then(resize);
setInterval(() => { if (!G || G.over || calm) return; const p = Math.random() * 3 | 0, el = $('s' + p); if (!el.cv || el.md) return; copyCv(portrait(M.ch[p], 3), el.cv); setTimeout(() => { if (G && !el.md) copyCv(portrait(M.ch[p], 0), el.cv); }, 130); }, 1300);
