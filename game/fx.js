/* Swirling background, sounds and music. Everything is generated here. */
'use strict';
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const BG = (() => {
  const cv = document.getElementById('bg'), gl = cv.getContext('webgl', { antialias: false, powerPreference: 'low-power' });
  const T = { menu: ['#d23a45', '#2b62b8', '#1d2547'], 0: ['#2f8f6a', '#1f6d5a', '#153f3d'], 1: ['#2f78a8', '#2a5590', '#1a2c57'], 2: ['#a53350', '#6c2c62', '#331b40'], run0: ['#2f8a8f', '#5b3f9c', '#2a2154'], run1: ['#c2662b', '#7d2f63', '#33204d'], run2: ['#8d1f36', '#3a1233', '#160d1f'], shop: ['#2f9a62', '#c98a1e', '#1f4a3c'], win: ['#ffbe2e', '#e8743a', '#a8323f'], lose: ['#5b6184', '#3d4062', '#22233c'] };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255), cur = T.menu.map(rgb); let to = cur.map(c => [...c]), u, last = 0, spin = 1, tt = 40;
  const set = k => { to = T[k].map(rgb); spin = k === 'win' ? 3 : 1; }; let ok = false, flat = null, lost = false;
  function build() { // also runs again after the phone takes the graphics away and gives them back
    ok = false; u = null;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, P = gl.createProgram();
    gl.attachShader(P, sh(gl.VERTEX_SHADER, 'attribute vec2 spot;void main(){gl_Position=vec4(spot,0.,1.);}'));
    gl.attachShader(P, sh(gl.FRAGMENT_SHADER, `precision highp float;uniform vec2 r;uniform float t;uniform vec3 a,b,c;
void main(){vec2 p=(gl_FragCoord.xy-.5*r)/min(r.x,r.y);float d=length(p);float g=atan(p.y,p.x)+2.6*exp(-d*1.1)+t*.045;p=d*vec2(cos(g),sin(g))*4.2;
vec2 q=p;for(int i=0;i<5;i++){float k=float(i);q+=.62*sin(q.yx*(1.05+.13*k)+vec2(t*.21+k,t*-.17+k*1.7));}
float v=.5+.5*sin(q.x*.9+q.y*.7),w=.5+.5*sin(length(q-p)*2.1-t*.2);
vec3 o=mix(b,a,smoothstep(.38,.62,v));o=mix(o,c,smoothstep(.55,.85,w)*.85);o+=.13*smoothstep(.93,1.,v)*(1.-w);o=floor(o*22.+.5)/22.;gl_FragColor=vec4(o*(1.-.18*d),1.);}`));
    gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) { console.warn('Background: using the simple version.', gl.getProgramInfoLog(P)); return; } gl.useProgram(P); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const l = gl.getAttribLocation(P, 'spot'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); u = Object.fromEntries([...'rtabc'].map(n => [n, gl.getUniformLocation(P, n)])); ok = true;
  }
  if (gl) { build(); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; }); cv.addEventListener('webglcontextrestored', () => { lost = false; cv.width = 0; build(); }); }
  function simple() { // the same swirl worked out without the graphics chip, small and soft
    if (!flat) { const c = document.createElement('canvas'); c.id = 'bg2'; c.setAttribute('aria-hidden', 'true'); c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;image-rendering:auto'; cv.after(c); flat = c.getContext('2d'); }
    const c = flat.canvas, w = 40, h = Math.round(40 * innerHeight / innerWidth), sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const im = flat.createImageData(w, h), d = im.data, n = Math.min(w, h);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      const X = (x - w / 2) / n, Y = (h / 2 - y) / n, q = Math.hypot(X, Y), g = Math.atan2(Y, X) + 2.6 * Math.exp(-q * 1.1) + tt * .045, px = q * Math.cos(g) * 4.2, py = q * Math.sin(g) * 4.2; let a = px, b = py;
      for (let k = 0; k < 5; k++) { const f = 1.05 + .13 * k, na = a + .62 * Math.sin(b * f + tt * .21 + k), nb = b + .62 * Math.sin(a * f - tt * .17 + k * 1.7); a = na; b = nb; }
      const v = sm(.38, .62, .5 + .5 * Math.sin(a * .9 + b * .7)), z = sm(.55, .85, .5 + .5 * Math.sin(Math.hypot(a - px, b - py) * 2.1 - tt * .2)) * .85; for (let k = 0; k < 3; k++) { const m = cur[1][k] + (cur[0][k] - cur[1][k]) * v; d[i + k] = 255 * (m + (cur[2][k] - m) * z) * (1 - .18 * q); } d[i + 3] = 255;
    } flat.putImageData(im, 0, 0);
  }
  return {
    set, draw(now) {
      if (lost || now - last < (ok ? 32 : 66)) return; const dt = Math.min(.1, (now - last) / 1000); last = now; if (!calm) tt += dt * spin * 1.4;
      cur.forEach((c, i) => c.forEach((_, j) => c[j] += (to[i][j] - c[j]) * Math.min(1, dt * 2.5))); if (!ok) return simple();
      const w = Math.ceil(innerWidth / 3), h = Math.ceil(innerHeight / 3); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
      gl.uniform2f(u.r, w, h); gl.uniform1f(u.t, tt); gl.uniform3fv(u.a, cur[0]); gl.uniform3fv(u.b, cur[1]); gl.uniform3fv(u.c, cur[2]); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };
})();
const SND = (() => {
  let ac, noise, on = true, mus = true, beat = 0, nextT = 0;
  const start = () => { if (!ac) { const A = self.AudioContext || self.webkitAudioContext; if (!A) return; try { ac = new A(); } catch (e) { return; } noise = ac.createBuffer(1, ac.sampleRate * .3, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; nextT = ac.currentTime + .2; setInterval(music, 120); } if (ac.state === 'suspended' && !document.hidden) ac.resume().catch(() => { }); };
  const env = (v, t, d) => { const g = ac.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); g.connect(ac.destination); return g; };
  const tone = (f, d, v, type = 'square', t = ac.currentTime, f2) => { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); o.connect(env(v, t, d)); o.start(t); o.stop(t + d); };
  const hiss = (f, d, v) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), t = ac.currentTime; s.buffer = noise; b.type = 'bandpass'; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f * .4, t + d); s.connect(b).connect(env(v, t, d)); s.start(t, Math.random() * .1); s.stop(t + d); };
  const gong = (f, v, t) => { tone(f, 1.1, v, 'sine', t); tone(f * 2.02, .6, v * .45, 'sine', t); tone(f * 2.97, .3, v * .3, 'triangle', t); };
  // a gentle loop in the spirit of kulintang gong music, five-note scale
  const SC = [220, 247, 294, 330, 392, 440, 494, 587], PAT = [0, 2, 4, 2, 5, 4, 2, 3, 0, 2, 4, 5, 7, 5, 4, 2, 1, 3, 5, 3, 6, 5, 3, 4, 1, 3, 5, 6, 4, 3, 2, 1];
  function music() { if (!ac || ac.state !== 'running') return; if (nextT < ac.currentTime) nextT = ac.currentTime + .05; while (nextT < ac.currentTime + .3) { if (mus) { const n = PAT[beat % 32]; if (beat % 8 !== 3 && beat % 8 !== 6) gong(SC[n], .028, nextT); if (beat % 8 === 0) gong(SC[n] / 4 < 60 ? 73 : SC[n] / 2, .06, nextT); if (beat % 4 === 2) tone(120, .06, .02, 'triangle', nextT, 60); } beat++; nextT += .27; } }
  const F = {
    hit: k => { tone(330 * 2 ** (Math.min(k, 26) / 12), .09, .06, 'square'); tone(660 * 2 ** (Math.min(k, 26) / 12), .12, .05, 'sine'); }, charm: k => gong(392 * 2 ** (Math.min(k, 20) / 12), .1, ac.currentTime), coin: () => { tone(988, .06, .05); tone(1319, .16, .05, 'square', ac.currentTime + .06); }, boom: () => { gong(98, .3, ac.currentTime); gong(196, .15, ac.currentTime + .03); hiss(500, .25, .3); },
    pick: () => { hiss(2600, .07, .22); tone(330, .07, .035, 'square', undefined, 520); }, place: () => { hiss(1300, .1, .4); tone(150, .09, .14, 'triangle', undefined, 70); },
    draw: () => hiss(3300, .13, .28), tap: () => tone(420, .05, .04), ui: () => { tone(260, .06, .05); tone(390, .07, .04, 'square', ac.currentTime + .05); }, no: () => { tone(150, .13, .06, 'square'); tone(110, .16, .06, 'square', ac.currentTime + .1); },
    meld: () => [0, 2, 4].forEach((n, i) => gong(SC[n] * 2, .09, ac.currentTime + i * .08)), sapaw: () => [4, 5].forEach((n, i) => gong(SC[n] * 2, .08, ac.currentTime + i * .07)), turn: () => gong(587, .07, ac.currentTime), fight: () => [73, 110, 147].forEach((f, i) => gong(f, .25, ac.currentTime + i * .14)),
    win: () => [0, 2, 4, 5, 7, 5, 7].forEach((n, i) => { gong(SC[n] * 2, .11, ac.currentTime + i * .13); tone(SC[n], .14, .035, 'square', ac.currentTime + i * .13); }), lose: () => [4, 3, 1, 0].forEach((n, i) => { gong(SC[n], .12, ac.currentTime + i * .24); tone(SC[n] / 2, .24, .04, 'square', ac.currentTime + i * .24); })
  };
  addEventListener('pointerdown', start, true); addEventListener('pointerup', start, true); addEventListener('keydown', start, true);
  document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume().catch(() => { }); });
  return { wake: start, play(n, k = 0) { if (on && ac && ac.state === 'running') try { F[n](k); } catch (e) { } }, set(s, m) { on = s; mus = m; } };
})();
