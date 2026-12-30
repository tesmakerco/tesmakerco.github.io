// The TV: a drawn copy of the launcher's home screen that you can drive. The shows and apps are made up.
{
  const box = document.getElementById('tv'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = matchMedia('(max-width:640px)');
  const el = (cls, html = '', tag = 'div') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
  const art = n => `img/show/${n}.svg`;

  const SHOWS = [
    { a: 'worm', t: 'Worm Country', l: 'S1 E4 · The Long Tunnel', left: '18 min left', p: .62 },
    { a: 'snowman', t: "Snowmen Can't Swim", l: 'Film', left: '52 min left', p: .44 },
    { a: 'light', t: 'Lighthouse on Wheels', l: 'S2 E1 · Wrong Coast', left: '31 min left', p: .3 },
    { a: 'crab', t: 'The Crab Cleans Up', l: 'S3 E7 · Low Tide', left: '9 min left', p: .81 },
    { a: 'toast', t: 'Two Slices', l: 'Film', left: '1 h 12 min left', p: .2 },
    { a: 'mars', t: 'Last Bus to Mars', l: 'S1 E2 · Exact Change', left: '27 min left', p: .38 },
    { a: 'moose', t: 'Moose Court', l: 'S5 E11 · Order, Order', left: '14 min left', p: .7 }];
  const ROWS = [
    ['Trending', [['llamas', 'Forty Llamas', 'There were thirty-nine this morning.'], ['bakery', 'The Night Bakery', 'Somebody has to make the bread.'], ['cactus', 'Cactus Dentist', 'He has never had a happy patient.'], ['volcano', 'A Very Small Volcano', 'It does its best.'], ['sub', "Gary's Submarine", 'Gary has not told anyone where he is going.'], ['toast', 'Two Slices', 'They went in together.']]],
    ['Coming soon', [['mars', 'Last Bus to Mars', 'Exact change only.'], ['moose', 'Moose Court', 'All rise. Mind the lights.'], ['crab', 'The Crab Cleans Up', 'He works sideways.'], ['light', 'Lighthouse on Wheels', 'It turns up when you need it.'], ['snowman', "Snowmen Can't Swim", 'He should have stayed home.'], ['worm', 'Worm Country', 'You would not like it up there.']]]];
  const I = {
    play: '<path d="M8 5l12 7-12 7z"/>', film: '<path d="M3 5h18v14H3zM7 5v14M17 5v14M3 12h18" fill="none" stroke="currentColor" stroke-width="2"/>',
    flag: '<path d="M5 3v18M5 4h14l-3 4 3 4H5" fill="none" stroke="currentColor" stroke-width="2"/>', note: '<path d="M9 18V5l11-2v13" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="17.500" cy="16" r="2.500"/>',
    calm: '<circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="8.500" fill="none" stroke="currentColor" stroke-width="1.500"/>', star: '<path d="M12 3l2.700 6 6.300.6-4.800 4.300 1.500 6.300L12 16.800 6.300 20.200l1.500-6.300L3 9.600 9.300 9z"/>',
    sun: '<path d="M3 5h18v14H3z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 18l5-6 4 4 3-3 4 5z"/><circle cx="16" cy="9" r="1.600"/>', pad: '<path d="M7 8h10a5 5 0 0 1 0 10l-3-3h-4l-3 3A5 5 0 0 1 7 8z"/>' };
  const APPS = [['Clips', 'play', '#c8372d'], ['Films', 'film', '#b9791a'], ['Racing', 'flag', '#24384f'], ['Music', 'note', '#7a3fb0'], ['Stillness', 'calm', '#a34f4a'], ['Cartoons', 'star', '#2465b8'], ['Photos', 'sun', '#25806a'], ['Games', 'pad', '#444c63']];
  const ROOMS = { living_room: ['Living room', 1046, 548], kitchen: ['Kitchen', 909, 206], dining: ['Dining', 1258, 225], bedroom: ['Bedroom', 305, 517], office: ['Office', 312, 183], bathroom: ['Bathroom', 606, 195], laundry: ['Laundry', 1570, 392], porch: ['Porch', 1287, 887] };
  const MOODS = [['Movie', ['living_room']], ['Cozy', ['living_room', 'dining', 'bedroom']], ['Goodnight', []], ['All on', Object.keys(ROOMS)]];
  const SKIES = { dawn: 'Clear · 48°', day: 'Partly cloudy · 71°', golden: 'Partly cloudy · 64°', night: 'Clear · 52°', snow: 'Snow · 29°', thunderstorm: 'Thunderstorms · 58°' };

  // ---- build ----
  const ui = el('ui'), back = el('back drift'), front = el('front drift'), clock = el('glass-clock'), date = el('date'), fx = el('fx', '', 'canvas'), dim = el('dim');
  const chrome = el('chrome'), home = el('home'), disc = el('page discover'), lights = el('page lights'), app = el('app');
  const pills = ['Home', 'Discover', 'Lights'].map((n, i) => { const b = el('pill', n); b.onclick = () => { mine(); f = { z: 'tabs', i }; key('ok', 1); }; return b; });
  const mini = el('mini');
  chrome.append(...pills, el('gap'), mini, el('pill mute', 'Wi-Fi'), el('pill mute', 'Settings'));

  const deck = el('deck'), words = el('words');
  const posters = SHOWS.map((s, i) => { const p = el('poster', `<img src="${art(s.a)}" alt=""><i><b style="width:${s.p * 100}%"></b></i>`); p.onclick = () => { mine(); if (f.z === 'deck' && at === i) return key('ok', 1); f = { z: 'deck' }; at = i; draw(); }; return p; });
  deck.append(...posters, words);
  const row = el('apps'), ring = el('ring');
  const tiles = APPS.map(([n, ic, c], i) => { const t = el('tile', `<svg viewBox="0 0 24 24" fill="currentColor">${I[ic]}</svg><span>${n}</span>`); t.style.background = c; t.onclick = () => { mine(); f = { z: 'apps', i }; key('ok', 1); }; return t; });
  row.append(el('band'), ...tiles, ring);
  const shelf = el('shelf', '<h4>Trending</h4>');
  const shelfP = ROWS[0][1].map(([a, t], i) => { const p = el('sp', `<img src="${art(a)}" alt=""><em>✓</em>`); p.onclick = () => { mine(); f = { z: 'shelf', i }; key('ok', 1); }; return p; });
  shelf.append(...shelfP);
  home.append(deck, row, shelf);

  const spot = el('spot'), spotT = el('spot-t');
  const rows = ROWS.map(([n, list], r) => { const d = el('drow', `<h4>${n}</h4>`); d.items = list.map(([a], i) => { const p = el('sp', `<img src="${art(a)}" alt=""><em>✓</em>`); p.onclick = () => { mine(); f = { z: 'rows', r, i }; key('ok', 1); }; return p; }); d.append(...d.items); return d; });
  const dscroll = el('dscroll'); dscroll.append(...rows); disc.append(spot, spotT, dscroll);

  const house = document.getElementById('house'), tag = el('tag'), moods = el('moods');
  const lamps = {}; house.querySelectorAll('img[data-room]').forEach(i => lamps[i.dataset.room] = i);
  const shapes = {}; house.querySelectorAll('polygon').forEach(p => { shapes[p.dataset.room] = p; p.onclick = () => { mine(); f = { z: 'rooms', k: p.dataset.room }; key('ok', 1); }; });
  const moodB = MOODS.map(([n], i) => { const b = el('pill', n); b.onclick = () => { mine(); f = { z: 'moods', i }; key('ok', 1); }; return b; });
  house.append(tag); house.hidden = false; moods.append(...moodB); lights.append(house, moods);

  ui.append(back, clock, front, fx, dim, date, home, disc, lights, chrome, app);
  box.querySelector('.poster-frame')?.remove(); box.append(ui);

  // ---- state ----
  let page = 0, f = { z: 'deck' }, at = 0, lastApp = 0, lastTab = 0, sky = 'golden', open = false, asked = new Set();
  const say = document.getElementById('tv-say');
  const W = () => small.matches ? 520 : 960;
  const on = (e, c, v) => e.classList.toggle(c, !!v);

  const slot = s => { // where a poster sits: -1 has gone left, 0 is the front, 1 and up is the queue
    if (s < 0) return [-60, .86, 0];
    if (s === 0) return [36, 1, 1];
    let x = small.matches ? 356 : 470, k = .8; for (let n = 1; n < s; n++) { x += 96 * k + 13; k *= .88; }
    const start = W() * .66; return [x, k, Math.max(0, Math.min(.94, 1 - (x - start) / (W() - start - 10)))];
  };

  function draw() {
    const sh = f.z === 'shelf';
    [home, disc, lights].forEach((p, i) => on(p, 'on', i === page));
    on(ui, 'away', page > 0); on(ui, 'low', sh);
    pills.forEach((p, i) => { on(p, 'here', i === page); on(p, 'focus', f.z === 'tabs' && f.i === i); });
    posters.forEach((p, i) => { const [x, k, o] = slot(i - at); p.style.cssText = `--x:${x};--k:${k};opacity:${o};z-index:${i === at ? 20 : 19 - Math.abs(i - at)}`; on(p, 'focus', f.z === 'deck' && i === at); });
    const s = SHOWS[at];
    if (words.dataset.at !== String(at)) { words.dataset.at = at; words.innerHTML = `<div><small>CONTINUE WATCHING &nbsp; ${at + 1} / ${SHOWS.length}</small><strong>${s.t}</strong><span>${s.l}</span><i><b style="width:${s.p * 100}%"></b></i><small>${s.left}</small></div>`; }
    const fit = small.matches ? 4 : 7, first = Math.max(0, Math.min(APPS.length - fit, lastApp - fit + 2));
    row.style.setProperty('--x', -first * 124);
    tiles.forEach((t, i) => on(t, 'focus', f.z === 'apps' && f.i === i));
    ring.style.setProperty('--x', 36 + lastApp * 124); on(ring, 'on', f.z === 'apps');
    shelfP.forEach((p, i) => { on(p, 'focus', sh && f.i === i); on(p, 'asked', asked.has(ROWS[0][1][i][1])); });
    if (sh) shelf.style.setProperty('--x', -Math.max(0, f.i - (small.matches ? 2 : 5)) * 112);
    const r = f.z === 'rows' ? f.r : 0;
    rows.forEach((d, n) => d.items.forEach((p, i) => { on(p, 'focus', f.z === 'rows' && f.r === n && f.i === i); on(p, 'asked', asked.has(ROWS[n][1][i][1])); }));
    if (f.z === 'rows') rows[f.r].style.setProperty('--x', -Math.max(0, f.i - (small.matches ? 2 : 5)) * 112);
    dscroll.style.setProperty('--y', -r * 192);
    const pick = ROWS[r][1][f.z === 'rows' ? f.i : 0];
    if (spotT.dataset.t !== r + pick[1]) { spotT.dataset.t = r + pick[1]; spot.style.backgroundImage = `url(${art(pick[0])})`; }
    spotT.innerHTML = `<strong>${pick[1]}</strong><span>${pick[2]}</span><small>${asked.has(pick[1]) ? 'Asked for. It will turn up.' : 'OK to ask for it'}</small>`;
    for (const k in shapes) on(shapes[k], 'focus', f.z === 'rooms' && f.k === k);
    const room = f.z === 'rooms' && ROOMS[f.k]; on(tag, 'on', room);
    if (room) { tag.textContent = `${room[0]} · ${lamps[f.k].classList.contains('on') ? 'On' : 'Off'}`; tag.style.left = `${Math.min(88, Math.max(12, room[1] / 17.6))}%`; tag.style.top = `${room[2] / 9.7}%`; }
    moodB.forEach((b, i) => on(b, 'focus', f.z === 'moods' && f.i === i));
  }

  const where = () => open ? '' : f.z === 'tabs' ? pills[f.i].textContent : f.z === 'deck' ? SHOWS[at].t : f.z === 'apps' ? APPS[f.i][0] : f.z === 'shelf' ? ROWS[0][1][f.i][1] : f.z === 'rows' ? ROWS[f.r][1][f.i][1] : f.z === 'rooms' ? tag.textContent : MOODS[f.i][0];

  function launch(html, from, bg) {
    const a = ui.getBoundingClientRect(), b = from.getBoundingClientRect();
    app.style.transformOrigin = `${(b.x + b.width / 2 - a.x) / a.width * 100}% ${(b.y + b.height / 2 - a.y) / a.height * 100}%`;
    app.style.background = bg; app.innerHTML = html + '<small class="hint">Press Back to come home</small>'; void app.offsetWidth; on(app, 'on', open = true);
  }
  const shut = () => on(app, 'on', open = false);
  const ask = t => asked.has(t) ? asked.delete(t) : asked.add(t);
  const nearest = (k, dx, dy) => { // the closest room in that direction
    const [, x, y] = ROOMS[k]; let best, d = 1e9;
    for (const n in ROOMS) { const ax = (ROOMS[n][1] - x) * dx + (ROOMS[n][2] - y) * dy, ay = Math.abs((ROOMS[n][1] - x) * dy) + Math.abs((ROOMS[n][2] - y) * dx); if (n !== k && ax > 60 && ax + ay * 2 < d) { d = ax + ay * 2; best = n; } }
    return best;
  };

  function key(k) {
    const dx = k === 'right' ? 1 : k === 'left' ? -1 : 0, dy = k === 'down' ? 1 : k === 'up' ? -1 : 0, clamp = (v, n) => Math.max(0, Math.min(n - 1, v));
    if (open) { if (k === 'back' || k === 'home') shut(); if (k !== 'home') { draw(); return; } }
    if (k === 'home') { page = 0; f = { z: 'apps', i: lastApp = 0 }; }
    else if (k === 'back') { if (page) { page = 0; f = { z: 'tabs', i: 0 }; } else f = f.z === 'shelf' || f.z === 'apps' ? { z: 'deck' } : { z: 'tabs', i: 0 }; }
    else if (f.z === 'tabs') {
      if (dx) f.i = clamp(f.i + dx, 3);
      if (k === 'ok') { page = f.i; }
      if (dy > 0) f = page === 0 ? { z: 'deck' } : page === 1 ? { z: 'rows', r: 0, i: 0 } : { z: 'rooms', k: 'living_room' };
    } else if (f.z === 'deck') {
      at = clamp(at + dx, SHOWS.length);
      if (dy > 0) f = { z: 'apps', i: lastApp }; if (dy < 0) f = { z: 'tabs', i: page };
      if (k === 'ok') { const s = SHOWS[at]; launch(`<img src="${art(s.a)}" alt=""><strong>${s.t}</strong><span>Picking up where you left off</span><i><b style="--from:${s.p * 100}%"></b></i>`, posters[at], '#0c0e14'); }
    } else if (f.z === 'apps') {
      if (dx) lastApp = f.i = clamp(f.i + dx, APPS.length); lastApp = f.i;
      if (dy < 0) f = { z: 'deck' }; if (dy > 0) f = { z: 'shelf', i: 0 };
      if (k === 'ok') { const [n, ic, c] = APPS[f.i]; launch(`<svg viewBox="0 0 24 24" fill="currentColor">${I[ic]}</svg><strong>${n}</strong>`, tiles[f.i], c); }
    } else if (f.z === 'shelf') {
      f.i = clamp(f.i + dx, 6); if (dy < 0) f = { z: 'apps', i: lastApp }; if (k === 'ok') ask(ROWS[0][1][f.i][1]);
    } else if (f.z === 'rows') {
      f.i = clamp(f.i + dx, 6); if (k === 'ok') ask(ROWS[f.r][1][f.i][1]);
      if (dy < 0 && f.r === 0) f = { z: 'tabs', i: 1 }; else if (dy) f = { z: 'rows', r: clamp(f.r + dy, 2), i: f.i };
    } else if (f.z === 'rooms') {
      if (k === 'ok') lamps[f.k].classList.toggle('on');
      else { const n = nearest(f.k, dx, dy); if (n) f = { z: 'rooms', k: n }; else if (dy > 0) f = { z: 'moods', i: 0 }; else if (dy < 0) f = { z: 'tabs', i: 2 }; }
    } else if (f.z === 'moods') {
      f.i = clamp(f.i + dx, MOODS.length); if (dy < 0) f = { z: 'rooms', k: 'living_room' };
      if (k === 'ok') for (const n in lamps) on(lamps[n], 'on', MOODS[f.i][1].includes(n));
    }
    draw();
  }

  // ---- sky and clock ----
  const skies = [...document.querySelectorAll('[data-sky]')];
  function setSky(n) {
    sky = n; const cut = !['dawn', 'snow'].includes(n);
    back.style.backgroundImage = `url(img/tv/${n}.jpg)`; front.style.backgroundImage = cut ? `url(img/tv/${n}.jpg)` : 'none';
    front.style.maskImage = front.style.webkitMaskImage = cut ? `url(img/tv/m-${n}.png)` : 'none';
    skies.forEach(b => b.setAttribute('aria-pressed', b.dataset.sky === n)); tick(); bits.length = 0; if (seen) weather();
  }
  skies.forEach(b => b.addEventListener('click', () => { mine(); setSky(b.dataset.sky); }));
  function tick() {
    const d = new Date(), t = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).replace(/\s?[AP]M$/i, '');
    clock.textContent = mini.textContent = t; date.textContent = d.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' }) + '   ·   ' + SKIES[sky];
  }
  setInterval(tick, 5000);

  // Snow, rain and lightning, only while the TV is on screen.
  const g = fx.getContext('2d'), bits = []; let raf = 0, seen = false, flash = 0;
  function weather() {
    cancelAnimationFrame(raf); fx.width = 960; fx.height = 540; g.clearRect(0, 0, 960, 540);
    const snow = sky === 'snow'; if (calm || !seen || !(snow || sky === 'thunderstorm')) return;
    if (!bits.length) for (let i = 0; i < (snow ? 130 : 170); i++) bits.push({ x: Math.random() * 1000, y: Math.random() * 540, z: .4 + Math.random() * .6 });
    let last = performance.now();
    const step = now => {
      const dt = Math.min(50, now - last) / 16.7; last = now; g.clearRect(0, 0, 960, 540);
      if (!snow) { if (Math.random() < .003 * dt) flash = 1; if (flash > .02) { g.fillStyle = `rgba(225,215,255,${flash * .28})`; g.fillRect(0, 0, 960, 540); flash *= Math.pow(.9, dt); } }
      g.fillStyle = '#fff'; g.strokeStyle = 'rgba(210,220,245,.42)'; g.lineWidth = 1.2; g.beginPath();
      for (const b of bits) {
        b.y += (snow ? 1.1 : 13) * b.z * dt; b.x += (snow ? Math.sin(b.y / 40 + b.z * 9) * .5 : -2 * b.z) * dt;
        if (b.y > 545) { b.y = -8; b.x = Math.random() * 1000; }
        if (snow) { g.globalAlpha = b.z * .9; g.fillRect(b.x, b.y, 3.2 * b.z, 3.2 * b.z); } else { g.moveTo(b.x, b.y); g.lineTo(b.x - 2, b.y + 14 * b.z); }
      }
      g.globalAlpha = 1; if (!snow) g.stroke(); raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }

  // ---- it plays by itself until somebody takes the remote ----
  const TOUR = 'right right right down right right ok . back right right down right ok up up left up right ok down right ok . down back . up right right ok down ok right ok left down right right ok . sky:night home up . sky:snow right . . sky:thunderstorm left . . sky:golden left left left'.split(' ');
  const status = document.getElementById('tv-status'), auto = document.getElementById('tv-auto');
  let step = 0, timer = 0, playing = !calm, idle = 0;
  const label = () => { auto.textContent = playing ? 'Pause' : 'Let it play'; status.textContent = playing ? "It's playing by itself. Take the remote whenever you want." : 'Your turn.'; };
  function next() {
    clearTimeout(timer); if (!playing || !seen || document.hidden) return;
    const s = TOUR[step++ % TOUR.length];
    if (s.startsWith('sky:')) setSky(s.slice(4)); else if (s !== '.') { press(s); key(s); }
    timer = setTimeout(next, s === '.' ? 1300 : s === 'ok' ? 1500 : s.startsWith('sky') ? 900 : 850);
  }
  const reset = () => { shut(); page = 0; f = { z: 'deck' }; at = lastApp = step = 0; asked.clear(); draw(); };
  const play = v => { playing = v; clearTimeout(timer); clearTimeout(idle); label(); if (v) { reset(); timer = setTimeout(next, 900); } };
  function mine() { if (playing) play(false); clearTimeout(idle); if (!calm) idle = setTimeout(() => { if (seen) play(true); }, 60000); }
  auto.addEventListener('click', () => { const v = !playing; play(v); });

  // ---- remote and keyboard ----
  const keys = [...document.querySelectorAll('[data-key]')];
  function press(k) { const b = keys.find(b => b.dataset.key === k); if (!b) return; on(b, 'down', true); setTimeout(() => on(b, 'down', false), 180); }
  const hand = k => { mine(); press(k); key(k); say.textContent = where(); };
  keys.forEach(b => b.addEventListener('click', () => hand(b.dataset.key)));
  const MAP = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'ok', ' ': 'ok', Backspace: 'back', Escape: 'back', Home: 'home' };
  box.addEventListener('keydown', e => { const k = MAP[e.key]; if (!k || e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'Escape' && !open && !page && f.z === 'tabs') { box.blur(); return; } e.preventDefault(); hand(k); });
  let sx = 0, sy = 0; // a swipe across the TV works as an arrow
  box.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  box.addEventListener('touchend', e => { const x = e.changedTouches[0].clientX - sx, y = e.changedTouches[0].clientY - sy; if (Math.abs(x) > 40 && Math.abs(x) > Math.abs(y) * 1.5) hand(x < 0 ? 'right' : 'left'); }, { passive: true });

  small.addEventListener('change', draw);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { clearTimeout(timer); timer = setTimeout(next, 600); } });
  new IntersectionObserver(es => { seen = es[0].isIntersecting; on(ui, 'run', seen); weather(); clearTimeout(timer); if (seen) timer = setTimeout(next, 900); }, { threshold: .35 }).observe(box);
  label(); setSky('golden'); draw();
}
