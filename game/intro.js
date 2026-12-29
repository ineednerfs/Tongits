/* Opening: INEEDNERFS is dealt as ten cards that flip over, GAMING lands underneath,
   then the menu builds itself: title first, then the buttons one by one. Tap to skip. */
'use strict';
(() => {
  const box = $('intro'), name = $('iname'), game = $('igame'), menu = $('menu'), RED = '#e0262f', BLACK = '#2c2b38';
  const run = [], timers = []; let over = false;
  const later = (ms, fn) => timers.push(setTimeout(fn, ms)), move = (el, frames, o) => { const a = el.animate(frames, { fill: 'backwards', ...o }); run.push(a); return a; };
  const face = (ch, i) => { // a small playing card with one letter
    const P = new Pix(24, 34), c = i % 2 ? RED : BLACK, b = LOGO[ch], w = b[0].length * 2; P.r(0, 0, 24, 34, '#ffffff').r(0, 0, 24, 1, '#b9b4c4').r(0, 32, 24, 2, '#b9b4c4').r(0, 0, 1, 34, '#b9b4c4').r(23, 0, 1, 34, '#b9b4c4');
    P.bmp(12 - w / 2, 6, b, c, 2); for (const [x, y] of [[0, 0], [23, 0], [0, 33], [23, 33]]) P.d[y * 24 + x] = null; return P.draw(document.createElement('canvas'));
  };
  const back = () => { const P = new Pix(24, 34); P.r(0, 0, 24, 34, '#fff').r(2, 2, 20, 29, BLACK).r(3, 3, 18, 27, '#d42a35').e(12, 16, 7, 7, BLACK); parol(P, 12, 16, 6); for (const [x, y] of [[0, 0], [23, 0], [0, 33], [23, 33]]) P.d[y * 24 + x] = null; return P.draw(document.createElement('canvas')); };
  function splash() {
    BG.set('run2'); const word = [...'INEEDNERFS'], hidden = back();
    const cards = word.map((ch, i) => { const cv = copyCv(calm ? face(ch, i) : hidden); name.append(cv); return cv; });
    [...'GAMING'].forEach(ch => { const cv = pixLetter(ch, ['#ffc62e', '#fff0a0', '#e0901a']); cv.style.flexGrow = cv.width; game.append(cv); });
    if (calm) return later(1600, menuIn);
    const H = innerHeight;
    cards.forEach((cv, i) => { // deal, then flip
      move(cv, [{ transform: `translate(${(4.5 - i) * 26}px,${H * .62}px) rotate(${i % 2 ? 200 : -200}deg) scale(1.5)`, opacity: 1 }, { transform: 'translate(0,-10px) rotate(4deg) scale(1.08)', offset: .78 }, { transform: 'none' }], { duration: 520, delay: 150 + i * 75, easing: 'cubic-bezier(.2,.8,.3,1)' }); later(150 + i * 75, () => SND.play('draw'));
      later(1480 + i * 65, () => { const a = move(cv, [{ transform: 'none' }, { transform: 'translateY(-12px) scale(.04,1.12)' }], { duration: 110, easing: 'ease-in' }); a.onfinish = () => { if (over) return; copyCv(face(word[i], i), cv); SND.play('tap'); move(cv, [{ transform: 'translateY(-12px) scale(.04,1.12)' }, { transform: 'translateY(-5px) scale(1.12)', offset: .6 }, { transform: 'none' }], { duration: 230, easing: 'ease-out' }); }; });
    });
    [...game.children].forEach((cv, i) => { move(cv, [{ transform: 'translateY(-90px) scale(2.2)', opacity: 0 }, { transform: 'translateY(0) scale(1.15,.8)', opacity: 1, offset: .6 }, { transform: 'translateY(-7px) scale(.95,1.08)', offset: .8 }, { transform: 'none' }], { duration: 380, delay: 2420 + i * 75, easing: 'ease-in' }); later(2650 + i * 75, () => SND.play('place')); });
    later(3080, () => { SND.play('meld'); move(name, [{ transform: 'none' }, { transform: 'translateY(5px)' }, { transform: 'translateY(-3px)' }, { transform: 'none' }], { duration: 220 }); cards.forEach((cv, i) => move(cv, [{ transform: 'none' }, { transform: 'translateY(-14px)' }, { transform: 'none' }], { duration: 300, delay: 160 + i * 38, easing: 'ease-out' })); });
    later(4350, () => { // everything is swept off the table
      SND.play('draw'); cards.forEach((cv, i) => move(cv, [{ transform: 'none' }, { transform: `translate(${(i - 4.5) * 34}px,${-H * .7}px) rotate(${(i - 4.5) * 34}deg)` }], { duration: 430, delay: i * 14, easing: 'ease-in', fill: 'both' })); move(game, [{ transform: 'none', opacity: 1 }, { transform: `translateY(${H * .55}px)`, opacity: 1 }], { duration: 430, easing: 'ease-in', fill: 'both' });
    });
    later(4830, menuIn);
  }
  function menuIn() {
    if (over) return; over = true; timers.splice(0).forEach(clearTimeout); run.splice(0).forEach(a => a.cancel()); box.style.pointerEvents = 'none'; name.remove(); game.remove(); box.querySelector('p').remove();
    BG.set('menu'); const gone = box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: calm ? 1 : 350, fill: 'forwards' }); gone.onfinish = () => box.remove();
    if (calm) return finish();
    menu.classList.add('busy'); document.body.classList.remove('opening'); document.body.classList.add('titling');
    const pop = [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1.18)', opacity: 1, offset: .65 }, { transform: 'scale(.95)', offset: .84 }, { transform: 'none', opacity: 1 }];
    move($('bunt'), [{ transform: 'translateY(-60px)' }, { transform: 'none' }], { duration: 450, delay: 100, easing: 'cubic-bezier(.2,1.5,.5,1)' });
    move($('parol'), [{ transform: 'translateY(-260px) rotate(-30deg)' }, { transform: 'translateY(12px) rotate(9deg)', offset: .7 }, { transform: 'rotate(-5deg)' }], { duration: 700, delay: 250, easing: 'ease-out' });
    [...document.querySelectorAll('#logo h1 canvas')].forEach((cv, i) => { move(cv, [{ transform: 'translateY(-46vh) rotate(-25deg)', opacity: 0 }, { transform: 'translateY(9px) scale(1.12,.8)', opacity: 1, offset: .62 }, { transform: 'translateY(-10px) scale(.95,1.1)', offset: .8 }, { transform: 'none' }], { duration: 520, delay: 620 + i * 110, easing: 'ease-in' }); later(930 + i * 110, () => SND.play('place')); });
    move(document.querySelector('#logo p'), pop, { duration: 340, delay: 1780 }); later(1800, () => SND.play('sapaw'));
    later(1900, () => { document.body.classList.remove('titling'); SND.play('draw'); layout(); });                       // the fan of cards
    move($('mb'), [{ transform: 'translateY(70px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, delay: 2250, easing: 'ease-out' });
    ['bplay', 'bset', 'bhow'].forEach((b, i) => { move($(b), pop, { duration: 360, delay: 2520 + i * 260 }); later(2560 + i * 260, () => SND.play('pick')); });
    for (const b of ['ver', 'mrank']) move($(b), [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 3150 });
    later(3420, finish);
  }
  function finish() { timers.splice(0).forEach(clearTimeout); run.splice(0).forEach(a => { try { a.finish(); a.cancel(); } catch (e) { } }); document.body.classList.remove('titling', 'opening'); menu.classList.remove('busy'); if (screen === 'menu') resize(); removeEventListener('pointerdown', skip, true); removeEventListener('keydown', skip, true); }
  let hush = 0; function skip(e) { e.preventDefault(); e.stopPropagation(); hush = performance.now() + 400; if (!over) menuIn(); else finish(); }
  addEventListener('pointerdown', skip, true); addEventListener('keydown', skip, true);
  addEventListener('click', e => { if (e.isTrusted && performance.now() < hush) { e.preventDefault(); e.stopPropagation(); } }, true); // the skipping tap must not press a button
  if (self.TongitsApp) SND.wake(); // the app may play sound right away, a browser may not
  resize(); requestAnimationFrame(frame); splash();
})();
