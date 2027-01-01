// The sky and field behind the TV. Drawn live, the way the TV app does it (SceneSky, SceneFront, SceneState and Wheat
// in github.com/tesmakerco/cleanyourtv): same pictures, same wind, same light. The land is
// a picture; about 180 stalks of wheat stand in front of it, and each one bends by itself.
const TvSky = (back, front, calm) => {
  const W = 1920, H = 1080, ART = W / 1344, DROP = 36, SKY = .56;
  const ROWS = [[676, .3, 41], [716, .4, 33], [768, .52, 28], [832, .66, 23], [908, .84, 19], [1000, 1.06, 15], [1104, 1.34, 12], [1220, 1.7, 8]];
  const LOOKS = { // the weather, as the app's own numbers from 0 to 1
    dawn: { day: .5, warm: 1, morning: 1, cloud: .4, wind: .25 },
    day: { day: 1, warm: 0, cloud: .5, wind: .4 },
    golden: { day: .45, warm: 1, cloud: .5, wind: .4 },
    windy: { day: 1, warm: 0, cloud: .5, wind: .9 },
    night: { day: 0, warm: 0, cloud: .25, wind: .25 },
    snow: { day: 1, warm: 0, cloud: 1, wind: .2, snow: .6, ground: 2 },
    thunderstorm: { day: 1, warm: 0, cloud: 1, wind: .6, rain: .8, thunder: 1 } };
  for (const k in LOOKS) LOOKS[k] = { morning: 0, rain: 0, snow: 0, ground: 0, thunder: 0, ...LOOKS[k] };

  // ---- small maths ----
  const { sin, cos, min, max, round, random, PI } = Math;
  const clamp = v => min(1, max(0, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * clamp(t)), scale = (a, k) => a.map(v => v * k), mul = (a, b) => a.map((v, i) => v * b[i] / 255);
  const css = (c, a = 1) => `rgba(${c.map(v => round(min(255, max(0, v)))).join()},${a})`;
  const range = (a, b) => a + random() * (b - a);
  const seeded = n => () => { n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = max(1, round(w)); c.height = max(1, round(h)); return c; };
  const rest = () => new Promise(r => setTimeout(r));

  // ---- the light ----
  const cover = s => smooth(.55, .95, s.cloud);
  function skyColour(s, top) {
    let c = top ? mix([5, 9, 22], [34, 98, 180], s.day) : mix([13, 21, 42], [132, 180, 222], s.day);
    const lit = .3 + .7 * s.day, glow = top ? (s.morning ? [58, 86, 150] : [74, 66, 132]) : (s.morning ? [246, 172, 108] : [238, 138, 112]);
    c = mix(c, scale(glow, lit), s.warm * (top ? .6 : .9));
    let grey = scale(mix([15, 17, 23], [142, 150, 160], s.day), 1 - .4 * s.rain - .15 * s.thunder);
    grey = mix(grey, scale(glow, .7 * lit), s.warm * .25);
    return mix(c, scale(grey, top ? .85 : 1.08), cover(s) * .92);
  }
  // A light is: saturation, a multiply per channel, then a mix towards a far-away colour.
  function landLight(s, haze) {
    let m = mix([30, 40, 74], [224, 224, 224], s.day ** .7);
    m = mix(m, mul(m, s.morning ? [255, 204, 170] : [255, 196, 142]), s.warm * .85);
    return { m: scale(m, 1 - .26 * cover(s) - .2 * s.rain - .08 * s.thunder), sat: clamp(1 - .3 * cover(s) - .2 * s.rain - .25 * (1 - s.day)), far: skyColour(s), haze };
  }
  function cloudLight(s) {
    let m = mix([34, 40, 62], [255, 255, 255], s.day);
    m = mix(m, mul(m, s.morning ? [255, 206, 176] : [255, 178, 150]), s.warm * .8);
    return { m: scale(m, 1 - .3 * clamp(.55 * cover(s) + .45 * s.rain + .2 * s.thunder)), sat: 1, far: [0, 0, 0], haze: 0 };
  }
  function relight({ m, sat, far, haze }, src, keep = 1) { // a picture in that light
    const c = canvas(src.width, src.height), g = c.getContext('2d'), out = g.createImageData(src.width, src.height), a = src.data, b = out.data;
    const k = m.map(v => v / 255 * (1 - haze) * keep), add = far.map(v => v * haze);
    for (let i = 0; i < a.length; i += 4) {
      if (!(b[i + 3] = a[i + 3])) continue;
      const grey = (.213 * a[i] + .715 * a[i + 1] + .072 * a[i + 2]) * (1 - sat);
      b[i] = (grey + a[i] * sat) * k[0] + add[0]; b[i + 1] = (grey + a[i + 1] * sat) * k[1] + add[1]; b[i + 2] = (grey + a[i + 2] * sat) * k[2] + add[2];
    }
    g.putImageData(out, 0, 0); return c;
  }
  const shadeAt = y => y <= .42 ? 0 : y <= .62 ? (y - .42) / .2 * .22 : .22 + (min(1, y) - .62) / .38 * .33; // darker towards the apps
  const stars = s => (1 - smooth(0, .35, s.day)) * (1 - cover(s)) * (1 - .6 * s.cloud);

  // ---- the pictures ----
  const art = {};
  const load = name => art[name] ||= new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `img/tv/sky/${name}`; })
    .then(i => { const c = canvas(i.naturalWidth, i.naturalHeight), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); return g.getImageData(0, 0, c.width, c.height); });

  function head(g, v) { // one head of wheat, 84 by 210, its stem end at the bottom
    const r = seeded(31 + v * 7), gold = [[226, 166, 70], [238, 184, 88], [212, 148, 58]][v % 3], n = 9 + v % 3, curve = (r() - .5) * .5, base = 196;
    const oval = (l, t, rt, b, k, a) => { g.fillStyle = css(scale(gold, k), a); g.beginPath(); g.ellipse((l + rt) / 2, (t + b) / 2, (rt - l) / 2, (b - t) / 2, 0, 0, 7); g.fill(); };
    const line = (x, y, x2, y2, w, k, a) => { g.strokeStyle = css(scale(gold, k), a); g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); };
    g.lineCap = 'round'; line(42, 204, 42, base, 3, .86, 1);
    for (let i = 0; i <= n; i++) for (const side of [-1, 1]) {
      const a = side * (.08 + r() * .22) + curve * .05 * i, len = (50 + r() * 40) * (.75 + .25 * i / n), x = 42 + curve * i * i + side * 5, y = base - i * 12.5 - 6;
      line(x, y, x + sin(a) * len, y - cos(a) * len, 1.2 + r() * .6, 1.12, .67 + r() * .27);
    }
    for (let i = 0; i < n; i++) for (const side of [-1, 1]) {
      const t = 1 - .42 * i / n, w = 6.2 * t, h = 10.5 * t;
      g.save(); g.translate(42 + curve * i * i + side * 5.6 * t, base - i * 12.5 - (side < 0 ? 6.25 : 0)); g.rotate(side * .419);
      oval(-w, -h, w, h, side < 0 ? 1 : .84, 1); oval(-w, h * .2, w, h, .52, .59); oval(-w * .5, -h * .8, w * .2, -h * .1, 1.25, .67); g.restore();
    }
    const x = 42 + curve * n * n, y = base - n * 12.5 - 2; oval(x - 4, y - 9, x + 4, y + 6, .96, 1);
  }

  // ---- the size of the screen: the whole scene, or its middle on a narrow one ----
  const sky = back.getContext('2d'), land = front.getContext('2d');
  let k = 0, left = 0, right = W, stalks = [], heads = [];
  function fit() {
    const w = back.clientWidth, h = back.clientHeight; if (!w || !h) return false;
    const q = min(devicePixelRatio || 1, 2, 1600 / w), cw = round(w * q), ch = round(h * q); if (back.width === cw && back.height === ch && k) return false;
    back.width = front.width = cw; back.height = front.height = ch;
    k = max(cw / W, ch / H); left = (W - cw / k) / 2; right = W - left;
    const r = seeded(11); stalks = [];
    ROWS.forEach(([y, size, n], row) => { for (let j = 0; j < n; j++) {
      const s = { x: (j + .15 + r() * .7) / n * W, y: y + (r() - .5) * 26 * size, h: (78 + r() * 52) * size, size: size * (.85 + r() * .3), phase: r() * 6.28, stiff: .75 + r() * .5, head: row * 5 + (r() * 5 | 0), row };
      if (s.x > left - 180 && s.x < right + 180) stalks.push(s);
    } });
    heads = []; // drawn at the size each row needs, so the far ones stay crisp
    for (const [, size] of ROWS) for (let v = 0; v < 5; v++) { const z = size * 108 / 210 * k * 1.15, c = canvas(84 * z, 210 * z), g = c.getContext('2d', { willReadFrequently: true }); g.scale(c.width / 84, c.height / 210); head(g, v); heads.push(g.getImageData(0, 0, c.width, c.height)); }
    return true;
  }

  // ---- one look, painted once: the still sky, the land, and the clouds and wheat in that light ----
  async function paint(s) {
    const light = landLight(s, 0), puff = cloudLight(s), files = [1, 2, 3].map(n => `cloud-${n}.webp`).concat('mountains.webp', s.ground ? 'land-snow.webp' : 'land-bare.webp');
    if (cover(s)) files.push('sky-overcast.jpg', 'sky-storm.jpg'); if (s.thunder) files.push('bolt-1.webp', 'bolt-2.webp');
    const px = await Promise.all(files.map(load)), look = { s, clouds: [] };

    look.sky = canvas(960, 540 * SKY); let g = look.sky.getContext('2d'); g.scale(.5, .5);
    let f = g.createLinearGradient(0, 0, 0, H / 2); f.addColorStop(0, css(skyColour(s, true))); f.addColorStop(1, css(skyColour(s))); g.fillStyle = f; g.fillRect(0, 0, W, H);
    const sun = s.warm * (s.morning ? .6 : .18) * (1 - .75 * cover(s));
    if (sun > .01) { g.save(); g.globalAlpha = sun; g.translate(W * .6, H * .49); g.scale(W * .44, W * .22); f = g.createRadialGradient(0, 0, 0, 0, 0, 1); f.addColorStop(0, '#ffd08a'); f.addColorStop(.45, '#ffb07066'); f.addColorStop(1, '#ff986000'); g.fillStyle = f; g.fillRect(-3, -3, 6, 6); g.restore(); }
    if (cover(s)) { g.globalAlpha = cover(s); g.drawImage(relight(puff, px[5]), 0, 0, W * 1.1, H * SKY); g.globalAlpha = cover(s) * clamp(s.rain * 1.2 + .5 * s.thunder); g.drawImage(relight(puff, px[6]), 0, 0, W * 1.1, H * SKY); }
    for (let i = 0; i < 3; i++) { await rest(); look.clouds.push(relight(puff, px[i])); }

    await rest(); const hills = relight(landLight(s, clamp(.06 + .5 * s.rain + .55 * s.snow + .1 * cover(s))), px[3]);
    await rest(); const ground = relight(light, px[4]), top = 382 * ART + DROP - 92 * ART * 1.15;
    await rest(); look.top = top; look.land = canvas(1344, (H - top) / ART); g = look.land.getContext('2d'); g.scale(1 / ART, 1 / ART); g.translate(0, -top);
    g.drawImage(hills, 0, top, W, 92 * ART * 1.15); g.drawImage(ground, 0, 350 * ART + DROP, W, ground.height * ART);
    g.globalCompositeOperation = 'source-atop'; f = g.createLinearGradient(0, 0, 0, H); [[.42, 0], [.62, .22], [1, .55]].forEach(([at, a]) => f.addColorStop(at, `rgba(0,0,0,${a})`)); g.fillStyle = f; g.fillRect(0, H * .4, W, H);

    const grey = .213 * 208 + .715 * 156 + .072 * 72, straw = [208, 156, 72].map((v, i) => (grey * (1 - light.sat) + v * light.sat) * light.m[i] / 255);
    look.stems = ROWS.map(([y, z]) => [.25, .75].map(p => scale(straw, 1 - shadeAt((y - 104 * z * p) / H))));
    look.heads = heads.map((h, i) => relight(light, h, 1 - shadeAt((ROWS[i / 5 | 0][0] - 104 * ROWS[i / 5 | 0][1]) / H)));
    look.bolts = s.thunder ? [7, 8].map(i => relight({ m: [255, 255, 255], sat: 1, far: [0, 0, 0], haze: 0 }, px[i])) : [];
    return look;
  }

  // ---- what moves ----
  const r7 = seeded(7), dots = Array.from({ length: 120 }, () => ({ x: r7(), y: r7() ** 1.4, r: .7 + r7() * r7() * 1.7, p: r7() * 6.28, v: .4 + r7() * 1.6, a: .35 + r7() * .6 }));
  const clouds = Array.from({ length: 7 }, (_, i) => ({ x: (i * .37 + r7() * .2) % 1.3 - .15, y: .05 + i * 3 % 7 / 7 * .27, z: .45 + r7() * .45, v: .7 + r7() * .6, at: .05 + i * .085, pic: i % 3 }));
  const now = { ...LOOKS.day }; let old, cur, fade = 1, wave = 0, flutter = 0, time = 0, flash = 0, again = false, nextFlash = 0, bolt = 0, boltX = 0;
  const drop = (d, anywhere) => Object.assign(d, { l: range(12, 22) * (1 + 2.2 * now.rain), x: range(-.35 * W, W + 60), y: anywhere ? range(0, H) : -40, v: range(13, 19) * (1 + 1.5 * now.rain), a: range(.1, .22) * (1 + .6 * now.rain), w: range(1, 1.3) * (1 + .5 * now.rain), hit: 0, big: range(3, 6) * (1 + 1.3 * now.rain) });
  const flake = (d, anywhere) => Object.assign(d, { x: range(-.3 * W, W + 50), y: anywhere ? range(0, H) : -10, r: range(1.6, 4), v: range(1, 2.4), own: range(-.4, .4), p: range(0, 6.28), pv: range(.015, .035), a: range(.35, .8) });
  const rain = Array.from({ length: 150 }, () => drop({}, true)), snow = Array.from({ length: 150 }, () => flake({}, true));

  function drawSky(dt) {
    sky.setTransform(k, 0, 0, k, -left * k, 0); sky.globalAlpha = 1;
    if (old) sky.drawImage(old.sky, 0, 0, W, H * SKY); sky.globalAlpha = old ? fade : 1; sky.drawImage(cur.sky, 0, 0, W, H * SKY);
    const dark = (old ? stars(old.s) * (1 - fade) : 0) + stars(cur.s) * (old ? fade : 1), skyH = H * SKY;
    if (dark > .01) {
      sky.fillStyle = '#e8eeff';
      for (const d of dots) { sky.globalAlpha = clamp(d.a * (.55 + .45 * sin(d.p + time * d.v)) * dark); sky.beginPath(); sky.arc(d.x * W, d.y * skyH * .82, d.r, 0, 7); sky.fill(); }
      const x = min(W * .815, right - 110), y = skyH * .47, r = 21, f = sky.createRadialGradient(x, y, r * .7, x, y, r * 7); f.addColorStop(0, '#dce6ff66'); f.addColorStop(.34, '#c8d8ff22'); f.addColorStop(1, '#c8d8ff00');
      const disc = (x, y, r, c, a) => { sky.globalAlpha = a * dark; sky.fillStyle = c; sky.beginPath(); sky.arc(x, y, r, 0, 7); sky.fill(); };
      disc(x, y, r * 7, f, 1); disc(x, y, r, '#ecf0fa', .95); disc(x - r * .25, y - r * .2, r * .28, '#7882a0', .1); disc(x + r * .3, y + r * .3, r * .2, '#7882a0', .1);
    }
    for (const c of clouds) {
      const pic = cur.clouds[c.pic], z = c.z * ART * (c.pic === 2 ? 1.4 : 1), w = pic.width * z, h = pic.height * z;
      c.x += (4 + 70 * now.wind) * dt * c.v / W; if (c.x * W > W + 20) c.x = -w / W - .02;
      const a = smooth(c.at, c.at + .1, now.cloud) * (1 - .75 * cover(now)); if (a < .01) continue;
      if (old) { sky.globalAlpha = a; sky.drawImage(old.clouds[c.pic], c.x * W, c.y * H, w, h); }
      sky.globalAlpha = old ? a * fade : a; sky.drawImage(pic, c.x * W, c.y * H, w, h);
    }
    if (flash > 0) { sky.globalAlpha = flash; sky.fillStyle = '#e2e8ff'; sky.fillRect(0, 0, W, H); if (flash > .14 && cur.bolts.length) { const b = cur.bolts[bolt]; sky.globalAlpha = 1; sky.drawImage(b, boltX, 0, H * .5 * b.width / b.height, H * .5); } }
    const f = sky.createLinearGradient(0, 0, 0, H); [[0, .44], [.2, .19], [.36, 0]].forEach(([at, a]) => f.addColorStop(at, `rgba(0,0,0,${a})`)); sky.globalAlpha = 1; sky.fillStyle = f; sky.fillRect(0, 0, W, H * .36); // so the date and the buttons read
  }

  // Gusts cross the field as two waves, so stalks next to each other lean together and the far side follows a moment later.
  function drawWheat(dt) {
    const w = now.wind; wave += dt * (.35 + 3.2 * w); flutter += dt * (1.3 + 5.5 * w);
    const lean = .03 + .5 * w, swing = .035 + .34 * w, shiver = .012 + .07 * w;
    const ink = cur.stems.map((row, r) => row.map((c, i) => css(old ? mix(old.stems[r][i], c, fade) : c)));
    land.lineCap = 'round';
    for (const d of stalks) {
      const off = d.row * .9, gust = sin(d.x * 6.28 / 760 - wave + off) * .65 + sin(d.x * 6.28 / 290 - wave * 1.7 + off * 2.1) * .35;
      const bend = lean * (.7 + .3 * gust) + swing * gust * d.stiff + shiver * sin(flutter * d.stiff + d.phase), len = d.h / 4;
      let x = d.x, y = d.y, a = 0; land.lineWidth = max(1 / k, 2.4 * d.size);
      for (let half = 0; half < 2; half++) {
        land.strokeStyle = ink[d.row][half]; land.beginPath(); land.moveTo(x, y);
        for (let i = 1; i < 3; i++) { a = bend * (half * 2 + i) ** 2 / 16 * 1.25; x += len * sin(a); y -= len * cos(a); land.lineTo(x, y); }
        land.stroke();
      }
      const nod = a * 1.2 + .1 + .5 * shiver * sin(flutter * 1.3 + d.phase * 2), z = d.size * 108 / 210, c = cos(nod) * k, s = sin(nod) * k;
      land.setTransform(c, s, -s, c, (x - left) * k, y * k); const box = [-42 * z, -204 * z, 84 * z, 210 * z];
      if (old) land.drawImage(old.heads[d.head], ...box); land.globalAlpha = old ? fade : 1; land.drawImage(cur.heads[d.head], ...box); land.globalAlpha = 1;
      land.setTransform(k, 0, 0, k, -left * k, 0);
    }
  }

  function drawWeather(dt) {
    const f = dt * 60;
    if (now.rain > .02) {
      const slant = .05 + .6 * now.wind, n = min(150, round(14 + 140 * now.rain));
      for (let i = 0; i < n; i++) { const d = rain[i];
        if (d.hit) {
          d.hit += dt * 30; if (d.hit >= d.big) { drop(d); continue; }
          land.strokeStyle = `rgba(220,235,255,${(1 - d.hit / d.big) * d.a * .7})`; land.lineWidth = 1.4; land.beginPath(); land.ellipse(d.x, d.y, d.hit * 1.5, d.hit * .6, 0, 0, 7); land.stroke();
        } else {
          d.y += d.v * f; d.x += d.v * f * slant; if (d.y >= H - range(10, 80)) { d.hit = 1; continue; }
          land.strokeStyle = `rgba(205,225,255,${d.a})`; land.lineWidth = d.w; land.beginPath(); land.moveTo(d.x, d.y); land.lineTo(d.x - d.l * slant, d.y - d.l); land.stroke();
        } }
    }
    if (now.snow > .02) {
      const n = min(150, round(18 + 132 * now.snow)), fall = 1 + .8 * now.snow, big = 1 + .35 * now.snow; land.fillStyle = '#f6faff';
      for (let i = 0; i < n; i++) { const d = snow[i]; d.p += d.pv * f; d.y += d.v * fall * f; d.x += (sin(d.p) * .75 + d.own + 7 * now.wind) * f; if (d.y > H + 10 || d.x > W + 60) flake(d); land.globalAlpha = d.a; land.beginPath(); land.arc(d.x, d.y, d.r * big, 0, 7); land.fill(); }
      land.globalAlpha = 1;
    }
  }

  function draw(dt) {
    time += dt; if (old && (fade += dt / 1.4) >= 1) { old = null; fade = 1; if (wanted !== cur.s) repaint(); }
    const e = calm ? 1 : 1 - Math.exp(-dt / .8); for (const n of ['cloud', 'wind', 'rain', 'snow']) now[n] += (cur.s[n] - now[n]) * e;
    if (cur.s.thunder && time > nextFlash) { flash = range(.3, .42); again = random() < .5; bolt = random() < .5 ? 0 : 1; const room = right - left; boltX = left + room * (random() < .5 ? range(.04, .18) : range(.7, .82)); nextFlash = time + range(8, 18); } // minutes apart on the real one
    if (flash > 0) { flash = max(0, flash - dt * 1.5); if (flash < .08 && again) { again = false; flash = range(.16, .24); } }
    drawSky(dt);
    land.setTransform(1, 0, 0, 1, 0, 0); land.globalAlpha = 1; land.clearRect(0, 0, front.width, front.height); land.setTransform(k, 0, 0, k, -left * k, 0);
    if (old) land.drawImage(old.land, 0, old.top, W, H - old.top); land.globalAlpha = old ? fade : 1; land.drawImage(cur.land, 0, cur.top, W, H - cur.top); land.globalAlpha = 1;
    drawWheat(dt); if (!calm) drawWeather(dt);
  }

  // ---- running it ----
  let wanted = LOOKS.day, busy = false, on = false, raf = 0, last = 0, stale = false;
  async function repaint() {
    if (busy || old) return; busy = true;
    try {
      const s = wanted, first = !cur || stale; stale = false; const next = await paint(s);
      if (calm || first || !on) { cur = next; old = null; fade = 1; if (!on || calm) Object.assign(now, s); } else if (next.s !== cur.s) { old = cur; cur = next; fade = 0; }
      if (next.s.thunder) nextFlash = time + 2; else flash = 0;
      back.classList.add('ready'); if (!raf) draw(0);
    } catch { /* a picture didn't load: what was there stays */ } finally { busy = false; }
    if (!old && cur && (stale || wanted !== cur.s)) repaint();
  }
  const frame = t => { raf = requestAnimationFrame(frame); if (t - last < 14 || !cur) return; draw(min(.1, (t - last) / 1000)); last = t; }; // 60 a second is plenty
  new ResizeObserver(() => { if (fit()) { stale = true; old = null; fade = 1; if (cur) repaint(); } }).observe(back);
  return {
    set(name) { wanted = LOOKS[name]; if (cur) repaint(); },
    load() { if (!k) fit(); if (!cur) repaint(); },
    run(v) { v = v && !calm; if (v === on) return; on = v; cancelAnimationFrame(raf); raf = 0; if (on) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  };
};
