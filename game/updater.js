/* Shows the version on the menu. Inside the Android app it also looks for updates and offers them. */
'use strict';
const UPD = (() => {
  const app = self.TongitsApp || null, tag = $('ver'); let found = null, asked = false, manual = false, going = false;
  tag.textContent = 'v' + GAME_VERSION;
  const notes = t => esc(t || 'Improvements and fixes.').replace(/\s*\|\s*/g, '<br>');
  function info(h, t) { win(`<h2>${h}</h2><div class="box" style="text-align:center"><p>${t}</p></div><div class="bt"><button class="blu" data-x>DONE</button></div>`, e => e('[data-x]').onclick = close); }
  function offer() { // only on the menu, never over a game or the opening
    if (!found || asked || going || screen !== 'menu' || document.body.matches('.opening,.titling') || $('menu').classList.contains('busy') || !$('veil').classList.contains('hide')) return;
    asked = true; SND.play('turn');
    win(`<h2>Update available</h2><p class="mid">v${esc(GAME_VERSION)} to <b class="up" style="font-weight:400">v${esc(found.version)}</b>${found.mb ? `, ${esc(found.mb)} MB` : ''}</p><div class="sc"><div class="box"><h3>What's new</h3><p>${notes(found.notes)}</p></div><p class="mid" style="margin-top:2px">Your chips, statistics and saved run stay safe.</p></div><div class="bt"><button class="yel" data-u style="font-size:30px">UPDATE NOW</button><button class="gry" data-x>LATER</button></div>`, e => { e('[data-x]').onclick = () => { SND.play('ui'); close(); }; e('[data-u]').onclick = () => { SND.play('ui'); start(); }; }, true);
  }
  function start() {
    if (found.shell) { app.openDownload(); return close(); } // needs a newer app, not just new game files
    going = true; win(`<h2>Updating</h2><div class="box"><p id="ut" style="text-align:center">Downloading v${esc(found.version)}...</p><div class="ubar"><i id="ub"></i></div></div>`, () => { }, true); app.download();
  }
  const on = { // called by the app
    found(v, n, mb, shell) { found = { version: v, notes: n, mb, shell }; tag.classList.add('new'); tag.textContent = `v${GAME_VERSION}  Update!`; asked = manual ? false : asked; manual = false; offer(); },
    none() { if (manual) info('Up to date', `You have the newest version, v${esc(GAME_VERSION)}.`); manual = false; },
    offline() { if (manual) info('No connection', "Couldn't check for updates. Try again when you're online."); manual = false; },
    progress(p) { const b = $('ub'); if (b) b.style.width = p + '%'; },
    ready() { const t = $('ut'); if (t) t.textContent = 'Done! Restarting the game...'; on.progress(100); setTimeout(() => app.restart(), 700); },
    failed() { going = false; win(`<h2>Update failed</h2><div class="box" style="text-align:center"><p>Nothing was changed. Check your connection and try again.</p></div><div class="bt two"><button class="gry" data-x>LATER</button><button class="yel" data-u>TRY AGAIN</button></div>`, e => { e('[data-x]').onclick = close; e('[data-u]').onclick = start; }, true); }
  };
  if (app) {
    tag.onclick = () => { SND.play('ui'); if (found) { asked = false; offer(); } else { manual = true; app.check(); } };
    app.started(GAME_VERSION); app.check(); setInterval(offer, 700); setInterval(() => app.check(), 30 * 60 * 1000);
  } else tag.disabled = true;
  self.UPD_CALL = (name, ...a) => on[name] && on[name](...a);
  self.APPBACK = () => { // the phone's Back button
    if (!$('veil').classList.contains('hide')) { if (!locked) close(); return 'stay'; } if (screen === 'menu') return 'exit'; (screen === 'run' ? $('rmenu') : $('bmenu')).click(); return 'stay';
  };
  return on;
})();
