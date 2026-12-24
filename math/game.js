/* Игра «Путешествие кота Синуса». Кот задаёт вопросы, верный ответ поднимает из воды остров,
   и кот прыгает на него. Три ошибки — и путешествие начинается заново. */
(function(){
'use strict';
const {h, shuffle, pick, plural} = ENT;
const M = ENT.math, S = ENT.state;
const NS = 'http://www.w3.org/2000/svg';
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (tag, at = {}, ...kids) => { const e = document.createElementNS(NS, tag); for (const k in at) if (at[k] != null) e.setAttribute(k, at[k]); kids.flat().forEach(k => k && e.append(k)); return e; };
const wait = ms => new Promise(r => setTimeout(r, calm() ? Math.min(ms, 80) : ms));

/* ---------- кот ---------- */
const FUR = '#f39a3d', DARK = '#d97a1e', CREAM = '#fff1dc', INK = '#2b2233';
const EYES = {   // [зрачок dx, dy, форма глаза]
  idle:[2, 0], think:[3, -4], happy:'arc', sad:[0, 3], wow:[1, 0, 1.18]
};
M.Cat = ({hat = 'scarf'} = {}) => {
  const tail = el('path', {fill:'none', stroke:FUR, 'stroke-width':10, 'stroke-linecap':'round'});
  const tip = el('path', {fill:'none', stroke:CREAM, 'stroke-width':10, 'stroke-linecap':'round'});
  const legs = [el('ellipse', {cx:-12, cy:-4, rx:10, ry:5.5, fill:DARK}), el('ellipse', {cx:13, cy:-4, rx:10, ry:5.5, fill:FUR})];
  const paw = el('g', {}, el('ellipse', {cx:0, cy:9, rx:6, ry:12, fill:FUR, stroke:DARK, 'stroke-width':1.5}));
  const face = el('g'), eyes = el('g'), mouth = el('path', {fill:'none', stroke:INK, 'stroke-width':2.2, 'stroke-linecap':'round'}), extra = el('g'), back = el('g');
  const head = el('g', {},
    el('path', {d:'M-19 -80 L-23 -108 L-1 -90Z', fill:FUR}), el('path', {d:'M33 -80 L39 -107 L15 -90Z', fill:FUR}),
    el('path', {d:'M-17 -86 L-19 -100 L-7 -90Z', fill:'#f7b7a3'}), el('path', {d:'M31 -86 L35 -99 L22 -90Z', fill:'#f7b7a3'}),
    el('ellipse', {cx:8, cy:-67, rx:32, ry:26, fill:FUR}),
    el('path', {d:'M1 -92 q2 7 1 11 M8 -93 v13 M15 -92 q-2 7 -1 11', fill:'none', stroke:DARK, 'stroke-width':3.4, 'stroke-linecap':'round'}),
    el('ellipse', {cx:10, cy:-56, rx:16, ry:11, fill:CREAM}),
    el('path', {d:'M-24 -62 l-15 -3 M-24 -56 l-14 3 M40 -62 l14 -4 M40 -56 l14 2', stroke:DARK, 'stroke-width':1.6, 'stroke-linecap':'round'}),
    face, el('path', {d:'M6.500 -62 h7 l-3.500 4.200z', fill:'#d6536d'}), mouth);
  face.append(eyes);
  const body = el('g', {},
    el('ellipse', {cx:0, cy:-26, rx:25, ry:23, fill:FUR}), el('ellipse', {cx:7, cy:-22, rx:14, ry:16, fill:CREAM}));
  const armL = el('g', {transform:'translate(-14 -36)'}, el('ellipse', {cx:0, cy:9, rx:6, ry:12, fill:DARK}));
  const rig = el('g', {}, back, tail, tip, legs, armL, body, paw, head, extra);
  const g = el('g', {class:'cat'}, rig);
  let mood = 'idle', t0 = Math.random() * 9, wave = 0, raf = 0, blink = 2;
  const drawEyes = shut => {
    eyes.replaceChildren(); const e = EYES[mood];
    [-6, 22].forEach(x => {
      if (e === 'arc' || shut) eyes.append(el('path', {d:e === 'arc' ? `M${x - 7} -69 q7 -9 14 0` : `M${x - 7} -71 h14`, fill:'none', stroke:INK, 'stroke-width':3, 'stroke-linecap':'round'}));
      else { const k = e[2] || 1; eyes.append(el('ellipse', {cx:x, cy:-71, rx:8 * k, ry:9.5 * k, fill:'#fff'}), el('circle', {cx:x + e[0], cy:-71 + e[1], r:4.8, fill:INK}), el('circle', {cx:x + e[0] + 1.6, cy:-73 + e[1], r:1.6, fill:'#fff'})); }
    });
    if (mood === 'sad') eyes.append(el('path', {d:'M-15 -83 l11 -5 M31 -83 l-11 -5', stroke:INK, 'stroke-width':2.6, 'stroke-linecap':'round'}));
  };
  const setMood = m => {
    mood = EYES[m] ? m : 'idle'; drawEyes();
    mouth.setAttribute('d', {happy:'M1 -54 q9 11 18 0', sad:'M4 -49 q6 -6 12 0', wow:'M7 -51 a3.500 4 0 1 0 6 0 a3.500 4 0 1 0 -6 0', think:'M6 -51 h9'}[mood] || 'M3 -54 q3.500 4 7 0 q3.500 4 7 0');
    mouth.setAttribute('fill', mood === 'wow' ? '#7a2338' : 'none');
  };
  const setHat = id => {
    extra.replaceChildren(); back.replaceChildren();
    extra.append(el('path', {d:'M-15 -46 q20 12 42 1 l1 8 q-21 11 -44 0z', fill:'#1f8a8a'}), el('path', {d:'M-9 -38 l-8 17 9 3 5 -17z', fill:'#17706f'}));
    if (id === 'cap') extra.append(el('path', {d:'M-19 -84 q3 -24 27 -24 t28 23z', fill:'#3b6fd8'}), el('path', {d:'M22 -88 q26 -2 32 8 q-18 3 -36 -1z', fill:'#2a53ad'}), el('circle', {cx:8, cy:-108, r:3.5, fill:'#2a53ad'}));
    if (id === 'glasses') extra.append(el('g', {fill:'#ffffff30', stroke:'#4a2f8f', 'stroke-width':3.2}, el('circle', {cx:-6, cy:-71, r:12.5}), el('circle', {cx:22, cy:-71, r:12.5}), el('path', {d:'M6.500 -72 q1.500 -3 3 0', fill:'none'})));
    if (id === 'crown') extra.append(el('path', {d:'M-12 -89 l-5 -24 13 11 12 -17 12 17 13 -11 -5 24 q-20 -7 -40 0z', fill:'#f6c12c', stroke:'#c98a00', 'stroke-width':1.8, 'stroke-linejoin':'round'}), el('circle', {cx:8, cy:-98, r:3.6, fill:'#e0364d'}));
    if (id === 'space'){ back.append(el('rect', {x:-30, y:-48, width:18, height:30, rx:6, fill:'#aab4c8'})); extra.append(el('ellipse', {cx:8, cy:-74, rx:44, ry:42, fill:'#bfe3ff38', stroke:'#e9eef7', 'stroke-width':5}), el('path', {d:'M-20 -92 q8 -15 24 -17', fill:'none', stroke:'#fff', 'stroke-width':4, 'stroke-linecap':'round'}), el('ellipse', {cx:8, cy:-36, rx:25, ry:6, fill:'#dfe5ef'})); }
  };
  const frame = ms => {
    const t = ms / 1000 + t0, sp = mood === 'happy' ? 6 : mood === 'sad' ? 1.4 : 3;
    // хвост — настоящая синусоида
    const P = []; for (let i = 0; i <= 16; i++){ const u = i / 16; P.push([-18 - 44 * u, -15 - 24 * u + Math.sin(u * 7.5 - t * sp) * 10 * Math.min(1, u * 1.8)]); }
    const line = p => 'M' + p.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L');
    tail.setAttribute('d', line(P)); tip.setAttribute('d', line(P.slice(13)));
    head.setAttribute('transform', `translate(0 ${(Math.sin(t * 2) * 1.1).toFixed(2)})`); extra.setAttribute('transform', head.getAttribute('transform'));
    paw.setAttribute('transform', wave > ms ? `translate(23 -40) rotate(${-140 + Math.sin(t * 13) * 20})` : mood === 'think' ? 'translate(20 -36) rotate(-150)' : 'translate(19 -37) rotate(-14)');
    if (t > blink){ drawEyes(true); setTimeout(() => drawEyes(), 130); blink = t + 2.5 + Math.random() * 3; }
  };
  const loop = ms => { frame(ms); if (g.isConnected || ms - born < 3000) raf = requestAnimationFrame(loop); else raf = 0; };
  let born = 0;
  setMood('idle'); setHat(hat); frame(0);
  const api = {g, rig, mood:setMood, hat:setHat,
    start(){ if (!raf && !calm()){ born = performance.now(); raf = requestAnimationFrame(loop); } return api; },
    wave(ms = 1500){ wave = performance.now() + ms; },
    svg:(w, hh) => { const s = el('svg', {viewBox:'-68 -124 132 128', width:w, height:hh, class:'m-cat', 'aria-hidden':'true'}); s.append(g); return s; }};
  return api;
};

/* ---------- звуки ---------- */
let AC = null;
const muted = () => !!S.games['math:mute'];
function beep(notes, type = 'triangle'){
  if (muted()) return;
  try {
    AC ||= new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume();
    notes.forEach(([f, at, d]) => { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + at; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(.07, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d); });
  } catch(e){}
}
const SND = {ok:() => beep([[523, 0, .12], [659, .09, .12], [784, .18, .22]]), bad:() => beep([[220, 0, .18], [165, .14, .3]], 'sine'), win:() => beep([[523, 0, .15], [659, .13, .15], [784, .26, .15], [1047, .39, .4]])};

/* ---------- мир уровня ---------- */
const WORLDS = [   // небо сверху, небо снизу, холмы, трава, земля, вода, что растёт
  ['#a5dcff', '#eafbe0', '#a9dba0', '#4fae55', '#8a6240', '#4aa8d8', 'tree'], ['#b8d8e8', '#f3efdf', '#b9c3b4', '#7d9a78', '#7b7f86', '#3f97a8', 'rock'], ['#bfe3ff', '#f4fbff', '#cfe4f3', '#e8f6ff', '#86a9c6', '#3f86c9', 'pine'],
  ['#ffd9a8', '#fff3dc', '#efb98a', '#d98a4a', '#9a5a32', '#4f9ec4', 'cactus'], ['#a8e0ef', '#fff4d6', '#f0cf96', '#e3b965', '#a87a45', '#2f9fc0', 'palm'], ['#ffc9dc', '#fff0ee', '#e9a6bd', '#c4688a', '#7d4a66', '#6d8fd4', 'lamp'],
  ['#cfc8ff', '#f6efff', '#b7addf', '#7f9f6a', '#6d5a55', '#5b7fc9', 'pine'], ['#ff9d7a', '#ffe0b0', '#c4574a', '#7a3b3b', '#4b2a30', '#e2592f', 'rock'], ['#8a6fd1', '#e4c8ff', '#6f56b5', '#9d7be0', '#4d3a80', '#3d7fd0', 'crystal'],
  ['#9fd8c0', '#f0fbe6', '#7fbf9c', '#3f9160', '#6b5138', '#3a93a5', 'mush'], ['#f3cf9c', '#fff5df', '#cda77a', '#8c9a56', '#77593c', '#4f8fb5', 'lamp'], ['#9ccff2', '#eef8ff', '#9db9cf', '#5f9d86', '#66727d', '#2f78b0', 'tree'],
  ['#ffd98a', '#fff6d8', '#e6bd6a', '#dba94a', '#a5763a', '#3fa0b5', 'palm'], ['#8fe0ec', '#eafcff', '#79c6d8', '#4fb58f', '#7a6a50', '#1f93b8', 'palm'], ['#1b1d4d', '#5b4fa8', '#3a3580', '#8d86d8', '#4a4690', '#2b2f7a', 'crystal']];
const flora = {
  tree:() => [el('rect', {x:-3, y:-22, width:6, height:22, fill:'#7d5536'}), el('circle', {cx:0, cy:-32, r:16, fill:'#3f9a4c'}), el('circle', {cx:-9, cy:-24, r:10, fill:'#4fae55'})],
  pine:() => [el('rect', {x:-2.5, y:-8, width:5, height:8, fill:'#6d4c34'}), el('path', {d:'M0 -48 L13 -22 H-13Z M0 -34 L16 -7 H-16Z', fill:'#2f7d6b'})],
  rock:() => [el('path', {d:'M-15 0 L-9 -17 L3 -22 L14 -8 L16 0Z', fill:'#8b8f98'}), el('path', {d:'M3 -22 L14 -8 L16 0 H4Z', fill:'#6f737d'})],
  cactus:() => [el('path', {d:'M0 0 V-36 M0 -14 H-11 V-25 M0 -19 H11 V-31', fill:'none', stroke:'#4d9a5b', 'stroke-width':8, 'stroke-linecap':'round', 'stroke-linejoin':'round'})],
  palm:() => [el('path', {d:'M0 0 Q6 -20 1 -38', fill:'none', stroke:'#9a6b3d', 'stroke-width':5}), el('path', {d:'M1 -38 q-20 -10 -24 8 q12 -8 24 -8 q20 -12 26 6 q-12 -7 -26 -6 q-4 -16 -18 -12 q12 2 18 12 q6 -14 18 -10 q-12 2 -18 10', fill:'#3f9a4c'})],
  lamp:() => [el('rect', {x:-2, y:-36, width:4, height:36, fill:'#4a4658'}), el('circle', {cx:0, cy:-40, r:8, fill:'#ffe08a'}), el('circle', {cx:0, cy:-40, r:14, fill:'#ffe08a40'})],
  crystal:() => [el('path', {d:'M-10 0 L-13 -20 L-5 -32 L2 0Z', fill:'#8ff0ec'}), el('path', {d:'M0 0 L4 -40 L14 -26 L12 0Z', fill:'#d79bff'}), el('path', {d:'M4 -40 L7 0 H12 L14 -26Z', fill:'#b673e8'})],
  mush:() => [el('rect', {x:-4, y:-18, width:8, height:18, rx:3, fill:'#fff1dc'}), el('path', {d:'M-17 -16 Q0 -44 17 -16Z', fill:'#d6455a'}), el('circle', {cx:-4, cy:-25, r:3, fill:'#fff'}), el('circle', {cx:6, cy:-22, r:2.500, fill:'#fff'})]
};
const GAP = 210, H = 300, WATER = 252;
function Scene(l, n){
  const [sky1, sky2, hill, grass, soil, water, plant] = WORLDS[(l.id - 1) % WORLDS.length];
  const uid = 'mg' + l.id, svg = el('svg', {'aria-hidden':'true', preserveAspectRatio:'none'});
  const far = el('g'), mid = el('g'), world = el('g'), sea = el('path', {fill:water, opacity:.92}), sea2 = el('path', {fill:'#ffffff', opacity:.18});
  svg.append(el('defs', {}, el('linearGradient', {id:uid, x1:0, y1:0, x2:0, y2:1}, el('stop', {offset:0, 'stop-color':sky1}), el('stop', {offset:1, 'stop-color':sky2}))),
    el('rect', {x:0, y:0, width:4000, height:H, fill:`url(#${uid})`}), far, mid, world);
  const W = GAP * (n + 6);
  if (l.id === 15) for (let i = 0; i < 90; i++) far.append(el('circle', {cx:Math.random() * W, cy:Math.random() * 170, r:.7 + Math.random() * 1.5, fill:'#fff', opacity:.8}));
  else { far.append(el('circle', {cx:330, cy:62, r:24, fill:'#fff6c9'})); for (let i = 0; i < 16; i++){ const x = i * 190 - 200 + Math.random() * 80, y = 62 + Math.random() * 60; far.append(el('g', {fill:'#fff', opacity:.75}, el('ellipse', {cx:x, cy:y, rx:32, ry:10}), el('ellipse', {cx:x + 14, cy:y - 8, rx:17, ry:11}))); } }
  let d = `M-500 ${H}`; for (let x = -500; x < W; x += 20) d += `L${x} ${(196 + Math.sin(x / 95) * 22 + Math.sin(x / 41 + l.id) * 8).toFixed(1)}`;
  mid.append(el('path', {d:d + `L${W} ${H}Z`, fill:hill}));
  const isl = [], top = i => 200 + (i % 2 ? -14 : 6) + (i % 3 ? 0 : -8);
  const tokens = [];
  for (let i = 0; i <= n; i++){
    const last = i === n, w = last ? 92 : 66, g = el('g');
    const F = flora[plant]();
    g.append(el('path', {d:`M${-w} 4 Q${-w * .7} 44 ${-w * .25} 62 Q0 90 ${w * .3} 60 Q${w * .75} 42 ${w} 4Z`, fill:soil}), el('path', {d:`M${-w - 3} 5 Q${-w} -7 ${-w + 16} -6 H${w - 16} Q${w} -7 ${w + 3} 5 Q${w * .8} 15 ${w * .55} 8 Q${w * .3} 17 0 9 Q${-w * .35} 18 ${-w * .6} 8 Q${-w * .85} 15 ${-w - 3} 5Z`, fill:grass}));
    g.append(el('g', {transform:`translate(${last ? -62 : i % 2 ? 46 : -48} -4)`}, F));
    if (last) g.append(el('g', {transform:'translate(56 -5)'}, el('rect', {x:-2, y:-66, width:4, height:66, fill:'#6d4c34'}), el('path', {d:'M2 -66 h36 l-9 11 9 11 h-36z', fill:'#e0364d'}), el('path', {d:'M9 -52 l4 6 8 -14 h12', fill:'none', stroke:'#fff', 'stroke-width':2.4})));
    const fish = i ? el('g', {transform:'translate(0 -34)'}, el('path', {d:'M-14 0 Q-2 -12 12 0 Q-2 12 -14 0Z', fill:'#59c3e8'}), el('path', {d:'M-12 0 l-10 -8 v16z', fill:'#3a9fc7'}), el('circle', {cx:6, cy:-2, r:1.8, fill:INK})) : null;
    if (fish) g.append(fish); tokens.push(fish);
    isl.push({g, x:130 + i * GAP, y:top(i), up:i ? 0 : 1}); world.append(g);
  }
  const place = q => q.g.setAttribute('transform', `translate(${q.x} ${q.y + (1 - q.up) * 118})`);
  isl.forEach(place);
  const cat = M.Cat({hat:M.hat()}), shadow = el('ellipse', {rx:24, ry:4, fill:'#00000022'});
  isl[0].g.append(); world.append(shadow, cat.g, sea, sea2);
  const pos = {x:isl[0].x, y:isl[0].y - 5, sx:1, sy:1, r:0}; let cam = 0, vw = 900, at = 0, dead = false;
  const parts = [];
  const setCat = () => { cat.g.setAttribute('transform', `translate(${pos.x.toFixed(1)} ${pos.y.toFixed(1)}) rotate(${pos.r.toFixed(1)}) scale(${pos.sx.toFixed(3)} ${pos.sy.toFixed(3)})`); shadow.setAttribute('cx', pos.x); shadow.setAttribute('cy', isl[at].y - 4); shadow.setAttribute('opacity', Math.abs(pos.y - isl[at].y + 5) < 30 ? 1 : 0); };
  const size = () => { const r = svg.getBoundingClientRect(); if (r.height) vw = H * r.width / r.height; svg.setAttribute('viewBox', `0 0 ${vw.toFixed(0)} ${H}`); };
  const wv = (t, k, y) => { const a = cam - 40; let s = `M${a} ${H + 10}`; for (let x = a; x < cam + vw + 60; x += 14) s += `L${x.toFixed(0)} ${(y + Math.sin(x / 38 + t * k) * 5).toFixed(1)}`; return s + `L${cam + vw + 60} ${H + 10}Z`; };
  let lastT = 0;
  const tick = ms => {
    if (dead) return; const t = ms / 1000, dt = Math.min(.05, t - lastT); lastT = t;
    const want = pos.x - vw * .3; cam += (want - cam) * (calm() ? 1 : Math.min(1, dt * 4)); if (!isFinite(cam)) cam = want;
    world.setAttribute('transform', `translate(${-cam.toFixed(1)} 0)`); mid.setAttribute('transform', `translate(${(-cam * .35).toFixed(1)} 0)`); far.setAttribute('transform', `translate(${(-cam * .12).toFixed(1)} 0)`);
    sea.setAttribute('d', wv(t, 1.6, WATER)); sea2.setAttribute('d', wv(-t, 1.1, WATER + 13)); setCat();
    tokens.forEach((f, i) => f && f.setAttribute('transform', `translate(0 ${(-34 + Math.sin(t * 3 + i) * 4).toFixed(1)})`));
    for (let i = parts.length; i--;){ const p = parts[i]; p.vy += 420 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.e.setAttribute('cx', p.x); p.e.setAttribute('cy', p.y); if (p.y > H){ p.e.remove(); parts.splice(i, 1); } }
    requestAnimationFrame(tick);
  };
  const tween = (ms, fn) => new Promise(res => { if (calm()) ms = 1; const s = performance.now(); const step = now => { if (dead) return res(); const k = Math.min(1, Math.max(0, (now - s) / ms)); fn(k); k < 1 ? requestAnimationFrame(step) : res(); }; requestAnimationFrame(step); });
  const ease = k => 1 - Math.pow(1 - k, 3);
  const splash = (x, n, c) => { if (!calm()) for (let i = 0; i < n; i++){ const e = el('circle', {r:2 + Math.random() * 4, fill:c}); world.append(e); parts.push({e, x:x + Math.random() * 40 - 20, y:WATER, vx:Math.random() * 180 - 90, vy:-120 - Math.random() * 190}); } };
  const api = {svg, cat,
    start(){ size(); cam = pos.x - vw * .3; window.addEventListener('resize', size); cat.start(); requestAnimationFrame(tick); },
    stop(){ dead = true; window.removeEventListener('resize', size); },
    async next(){
      const to = isl[at + 1]; splash(to.x, 14, '#ffffffc0');
      await tween(520, k => { to.up = ease(k); place(to); });
      const from = isl[at], x0 = pos.x;
      await tween(150, k => { pos.sy = 1 - .2 * k; pos.sx = 1 + .12 * k; });
      cat.mood('wow');
      await tween(640, k => { pos.x = x0 + (to.x - x0) * k; pos.y = from.y - 5 + (to.y - from.y) * k - Math.sin(Math.PI * k) * 50; pos.sy = 1 + .1 * Math.sin(Math.PI * k); pos.sx = 1 - .06 * Math.sin(Math.PI * k); });
      at++; if (tokens[at]){ tokens[at].remove(); tokens[at] = null; }
      cat.mood('happy'); await tween(200, k => { const b = Math.sin(Math.PI * k); pos.sy = 1 - .16 * b; pos.sx = 1 + .1 * b; });
    },
    async fail(){
      const to = isl[at + 1]; cat.mood('wow');
      if (to){ await tween(380, k => { to.up = .45 * ease(k); place(to); }); splash(to.x, 22, water); await tween(420, k => { to.up = .45 * (1 - k * k); place(to); }); }
      cat.mood('sad'); splash(pos.x + 40, 12, water);
      await tween(420, k => { pos.r = Math.sin(k * Math.PI * 6) * 5 * (1 - k); });
      pos.r = 0;
    },
    async dance(){ cat.mood('happy'); cat.wave(3000); for (let i = 0; i < 3; i++) await tween(380, k => { pos.y = isl[at].y - 5 - Math.sin(Math.PI * k) * 30; }); }
  };
  setCat();
  return api;
}

/* ---------- вопросы ---------- */
const NUM = /^(-?\d+(?:\.\d+)?)(?:\s?([а-я°%][^;]*))?$/;
const isNum = a => { const m = NUM.exec(a); return m ? {v:+m[1], u:m[2] || ''} : null; };
const ru = s => String(s).replace('.', ',').replace(/^-/, '−');
/* план игры: разные темы уровня и разные виды вопросов, без одинаковых подряд */
function plan(l){
  const used = new Set(); let gi = 0, last = '', order = shuffle(l.groups); const count = {};
  const free = g => { const a = shuffle(l.items.filter(q => q.g === g && !used.has(q.id))); return a.sort((x, y) => rank(x) - rank(y)); };
  const rank = q => { const a = S.ans[q.id]; return !a ? 1 : a.s < 1 ? 0 : 2; };   // сначала ошибки, потом новые
  return () => {
    let qs = [], g;
    for (let k = 0; k < order.length && !qs.length; k++){ g = order[gi++ % order.length]; qs = free(g); }
    if (!qs.length){ used.clear(); qs = free(g); }
    const q = qs[0], can = ['choice'], n = isNum(q.a);
    if (n && (g.kind === 'word' || g.kind === 'calc' || g.kind === 'eq')) can.push('input');
    if (g.kind === 'calc'){
      can.push('claim');
      const uniq = qs.filter((x, i) => qs.findIndex(y => y.a === x.a) === i); if (uniq.length >= 3) can.push('pairs');
      if (n && qs.some(x => isNum(x.a) && isNum(x.a).v !== n.v)) can.push('compare');
    }
    const opts = can.filter(k => k !== last || can.length === 1), min = Math.min(...opts.map(k => count[k] || 0));
    const type = pick(opts.filter(k => (count[k] || 0) === min)); last = type; count[type] = (count[type] || 0) + 1;
    const set = [q];
    if (type === 'pairs') for (const x of qs) if (set.length < 3 && !set.some(y => y.a === x.a)) set.push(x);
    if (type === 'compare') set.push(qs.find(x => isNum(x.a) && isNum(x.a).v !== n.v));
    set.forEach(x => used.add(x.id));
    return {type, set, q, g};
  };
}
const SAY = {
  choice:['Выбирай с умом, следующий остров ждёт!', 'Только один ответ держится на воде. Какой?', 'Усы подсказывают: тут есть ловушка.', 'Нам нужен верный ответ, иначе я промокну.'],
  input:['Теперь без подсказок. Впиши ответ сам!', 'Вариантов нет, лапы коту не помогут. Считай!', 'Проверим, умеешь ли ты без вариантов.'],
  claim:['Я тут посчитал… Верить мне или нет?', 'Говорю уверенно, но иногда я вру. Верно?', 'Спорим на рыбку? Проверь меня!'],
  pairs:['Всё перемешалось! Соедини пример с ответом.', 'Я уронил карточки. Собери три пары.'],
  compare:['На какой чаше больше? Нажми на неё.', 'Возьмём то, что больше. Что выбираешь?'],
  ok:['Мур! Верно!', 'Прыжок удался!', 'Вот это голова!', 'Есть! Рыбка моя.', 'Синус доволен.', 'Чисто сработано!'],
  bad:['Ой, остров утонул!', 'Брр, мокрые лапы!', 'Плюх! Давай разберёмся.', 'Не держит… Смотри, как надо.']
};

/* ---------- сама игра ---------- */
M.play = (box, l, jump) => {
  const total = jump ? 5 : 8, lives = jump ? 1 : 3, next = plan(l);
  let step = 0, hp = lives, fish = 0, row = 0, tips = 2, dead = false; const missed = [];
  const sc = Scene(l, total);
  const hud = h('div', {class:'m-hud'}), talk = h('div', {class:'m-talk', 'aria-live':'polite'}), scene = h('div', {class:'m-scene'}, sc.svg, hud);
  box.replaceChildren(h('div', {class:'m-game'}, scene, talk));
  ENT.onLeave(() => { dead = true; sc.stop(); });
  sc.start();
  const drawHud = () => hud.replaceChildren(
    h('span', {}, `${step} / ${total}`), h('span', {class:'hp', role:'img', 'aria-label':`Осталось жизней: ${hp}`}, Array.from({length:lives}, (_, i) => h('i', {class:i < hp ? '' : 'off'}, '♥'))),
    h('span', {}, `Рыбок: ${fish}`), h('span', {class:'pl'}, l.place),
    h('button', {type:'button', onclick:() => { S.games['math:mute'] = muted() ? 0 : 1; ENT.save(); drawHud(); }}, muted() ? 'Звук выкл.' : 'Звук вкл.'));
  drawHud();

  const intro = () => {
    sc.cat.mood('happy'); sc.cat.wave(4000);
    talk.replaceChildren(h('div', {class:'m-line'}, jump ? 'Испытание без права на ошибку' : `${l.place}: уровень ${l.id}`),
      h('div', {class:'m-q'}, jump ? 'Пять верных ответов подряд, и уровень твой. Одна ошибка — и возвращаемся. Готов ли ты?'
        : `Нужно пройти ${total} островов. Каждый верный ответ поднимает новый остров и даёт рыбку. Три ошибки, и я окончательно промокну.`),
      h('div', {class:'row'}, h('button', {class:'btn pri', type:'button', onclick:ask}, 'Поплыли!'), h('a', {class:'btn', href:`#/math/${l.id}/theory`}, 'Сначала теория')));
  };

  function ask(){
    const t = next(), {type, q, g, set} = t; sc.cat.mood('think');
    let done = false;
    const line = h('div', {class:'m-line'}, pick(SAY[type])), qBox = h('div', {class:'m-q'}), ans = h('div'), foot = h('div', {class:'m-foot'}), tip = h('div');
    const tipBtn = tips > 0 && !jump ? h('button', {class:'btn ghost', type:'button', onclick:() => { tips--; tipBtn.remove(); tip.replaceChildren(h('div', {class:'m-tip'}, h('b', {}, 'Подсказка.'), h('span', {html:M.text(g.hint)}))); }}, `Подсказка (${tips})`) : null;
    foot.append(tipBtn || '');
    talk.replaceChildren(line, qBox, ans, tip, foot);
    const btn = (html, on) => h('button', {class:'m-b', type:'button', html, onclick:on});
    const freeze = () => { done = true; ans.querySelectorAll('button,input').forEach(b => b.disabled = true); tipBtn && tipBtn.remove(); };
    const mark = (items, s) => { items.forEach(x => { S.ans[x.id] = {s, t:Date.now()}; }); ENT.save(); };

    const finish = async (ok, right) => {
      if (done) return; freeze(); mark(set, ok ? 1 : 0);
      line.textContent = pick(ok ? SAY.ok : SAY.bad); line.style.color = `var(${ok ? '--ok' : '--bad'})`;
      if (ok){
        SND.ok(); row++; fish += row >= 3 ? 2 : 1; step++; drawHud(); tip.replaceChildren();
        await Promise.all([sc.next(), wait(900)]); if (dead) return;
        step >= total ? end(true) : ask();
      } else {
        SND.bad(); row = 0; hp--; missed.push({t, right}); drawHud();
        tip.replaceChildren(h('div', {class:'m-tip', html:(right ? `<b>Правильно:</b> ${right}<br>` : '') + M.text(g.hint)}));
        const go = h('button', {class:'btn pri', type:'button', disabled:true, onclick:() => hp > 0 ? ask() : end(false)}, hp > 0 ? 'Понятно, дальше' : 'К итогам');
        foot.append(go); await sc.fail(); if (dead) return; go.disabled = false; go.focus({preventScroll:true});
      }
    };

    if (type === 'choice'){
      qBox.innerHTML = M.qHtml(q); ans.className = 'm-ans';
      shuffle([q.a, ...q.w]).forEach(o => { const b = btn(M.f(o), () => { if (done) return; b.classList.add(o === q.a ? 'ok' : 'bad'); if (o !== q.a) [...ans.children].find(x => x._o === q.a).classList.add('ok'); finish(o === q.a, M.f(q.a)); }); b._o = o; ans.append(b); });
    } else if (type === 'input'){
      const n = isNum(q.a); qBox.innerHTML = M.qHtml(q); ans.className = 'm-in';
      const inp = h('input', {type:'text', inputmode:n.v < 0 || g.items.some(i => i[1].startsWith('-')) ? 'text' : 'decimal', autocomplete:'off', maxlength:14, 'aria-label':'Ваш ответ'});
      const go = () => {
        if (done) return; const s = inp.value.trim().replace(/\s/g, '').replace(/[−–—]/g, '-').replace(',', '.');
        if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(s)){ ENT.toast('Впишите число, например 12 или −0,5'); inp.focus(); return; }
        const ok = Math.abs(+s - n.v) < 1e-9; inp.classList.add(ok ? 'ok' : 'bad'); finish(ok, M.f(q.a));
      };
      inp.addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); go(); } });
      ans.append(inp, n.u ? h('span', {class:'u'}, n.u) : '', h('button', {class:'btn pri', type:'button', onclick:go}, 'Ответить'));
      if (matchMedia('(hover:hover)').matches) inp.focus({preventScroll:true});
    } else if (type === 'claim'){
      const truth = Math.random() < .5, v = truth ? q.a : pick(q.w), ex = q.q.replace(/`/g, '');
      qBox.innerHTML = `<span class="m-ask">Кот утверждает:</span><span class="m-claim">${M.f(ex + ' = ' + v)}</span>`; ans.className = 'm-ans';
      [['Верю', true], ['Не верю', false]].forEach(([s, y]) => { const b = btn(s, () => { if (done) return; b.classList.add(y === truth ? 'ok' : 'bad'); finish(y === truth, M.f(ex + ' = ' + q.a)); }); ans.append(b); });
    } else if (type === 'compare'){
      qBox.textContent = 'Где получится больше?'; ans.className = 'm-ans';
      const [a, b] = set, big = isNum(a.a).v > isNum(b.a).v ? a : b;
      const right = M.f(a.q.replace(/`/g, '') + ' = ' + a.a) + '; ' + M.f(b.q.replace(/`/g, '') + ' = ' + b.a);
      shuffle([a, b]).forEach(x => { const e = btn(M.text(x.q), () => { if (done) return; e.classList.add(x === big ? 'ok' : 'bad'); finish(x === big, right); }); ans.append(e); });
    } else {
      qBox.textContent = 'Нажми на пример, потом на его ответ.'; ans.className = 'm-pairs';
      const L = h('div'), R = h('div'); let sel = null, left = set.length; ans.append(L, R);
      const right = set.map(x => M.f(x.q.replace(/`/g, '') + ' = ' + x.a)).join('; ');
      shuffle(set).forEach(x => { const b = btn(M.text(x.q), () => { if (done || b._k) return; [...L.children].forEach(c => c.classList.remove('sel')); b.classList.add('sel'); sel = [x, b]; }); L.append(b); });
      shuffle(set).forEach(x => { const b = btn(M.f(x.a), () => {
        if (done || b._k) return; if (!sel) return ENT.toast('Сначала выберите пример слева');
        const [p, pb] = sel; pb.classList.remove('sel'); sel = null;
        if (p !== x){ pb.classList.add('bad'); b.classList.add('bad'); return finish(false, right); }
        [pb, b].forEach(e => { e._k = 1; e.classList.add('ok'); }); if (!--left) finish(true);
      }); R.append(b); });
    }
  }

  async function end(win){
    const st = win ? (jump ? 1 : hp) : 0, before = M.stars();
    if (win && jump) M.open(l.id); else if (!jump) M.saveGame(l.id, st, fish);
    if (win){ SND.win(); await sc.dance(); if (dead) return; if (ENT.K && ENT.K.confetti) ENT.K.confetti(scene); } else sc.cat.mood('sad');
    const fresh = M.HATS.filter(x => x[2] > before && x[2] <= M.stars()), nx = M.levels[l.id];
    const again = () => M.play(box, l, false);
    const retry = () => { sc.stop(); jump && !win ? M.play(box, l, true) : again(); };
    const replay = h('button', {class:'btn' + (win ? '' : ' pri'), type:'button', onclick:retry}, 'Сыграть ещё раз');
    talk.replaceChildren(h('div', {class:'m-end'},
      !jump ? M.starRow(st) : null,
      h('h2', {}, win ? (jump ? 'Уровень открыт!' : 'Мы на берегу!') : 'Кот промок до усов'),
      h('p', {class:'muted'}, win ? (jump ? 'Ты прошёл испытание. Теперь уровень можно проходить на звёзды.' : `Рыбок за уровень: ${fish}. ${st === 3 ? 'Ни одной ошибки!' : 'Пройди без ошибок, чтобы получить три звезды.'}`)
        : 'Загляни в теорию или попробуй сразу: вопросы будут другими.'),
      fresh.length ? h('p', {}, 'Новая вещь в гардеробе: ', h('b', {}, fresh.map(x => x[1]).join(', '))) : null,
      missed.length ? h('div', {class:'m-miss'}, h('b', {}, 'Разбор ошибок'), missed.map(({t, right}) => h('div', {html:(t.set.length > 1 ? '' : M.qHtml(t.q) + ' ') + `<b>Ответ:</b> ${right}`}))) : null,
      h('div', {class:'row', style:'justify-content:center'},
        win && jump ? h('button', {class:'btn pri', type:'button', onclick:() => { location.hash = `#/math/${l.id}/game`; }}, 'Играть уровень') : null,
        win && !jump && nx ? h('a', {class:'btn pri', href:`#/math/${nx.id}/game`}, `Дальше: ${nx.title}`) : null,
        win && jump ? null : replay, win ? null : h('a', {class:'btn', href:`#/math/${l.id}/theory`}, 'Теория'), h('a', {class:'btn', href:'#/math'}, 'Карта уровней'))));
    drawHud();
  }
  intro();
};
})();
