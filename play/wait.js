"use strict";
// The page people see while the free game server wakes up. It lives on the main site, which never sleeps.
//
// Waking took 13 seconds when it was timed; the host says it can be a minute. The joke fits in the first ten.
//
// Opening it asks the game for one small picture. Only the game itself can answer with that picture, so when it
// arrives the game is ready. It asks one thing at a time and gives up after a while, so a page left open does not
// keep the server awake.
//
// To look at it without waiting: ?pretend=20 acts as if waking takes 20 seconds, ?pretend=never as if it fails.
const GAME = "https://play.tesmakerco.com/wormiero/", PROOF = GAME + "icon-192.png", WIDE = 192;
const GIVE_UP = 150e3, ONE_TRY = 30e3, PAUSE = 2500;
const LINES = [[8, "Almost done…"], [25, "Any second now…"], [60, "It's a heavy sleeper today. Still trying."]];
const $ = id => document.getElementById(id);
const pretend = new URLSearchParams(location.search).get("pretend");
const sleep = ms => new Promise(r => setTimeout(r, ms));
let began, happy = false, sad = false;

function ask() {
  if (pretend !== null) return sleep(300).then(() => pretend !== "never" && performance.now() - began > pretend * 1e3);
  return new Promise(done => {
    const i = new Image(), t = setTimeout(() => { i.onload = i.onerror = null; i.src = ""; done(false); }, ONE_TRY);
    i.onload = () => { clearTimeout(t); done(i.naturalWidth === WIDE); };
    i.onerror = () => { clearTimeout(t); done(false); };
    i.referrerPolicy = "no-referrer";
    i.src = PROOF + "?" + Date.now();
  });
}
async function wake() {
  began = performance.now(); sad = false;
  $("big").textContent = "Sorry for the delay!"; $("why").hidden = false; $("stuck").hidden = true; $("now").textContent = "Waking it up…";
  const limit = pretend === "never" ? 8e3 : GIVE_UP;
  const talk = setInterval(() => { const l = LINES.findLast(l => performance.now() - began > l[0] * 1e3); if (l && $("now").textContent !== l[1]) $("now").textContent = l[1]; }, 500);
  let ready = false;
  while (!(ready = await ask()) && performance.now() - began < limit) await sleep(PAUSE);
  clearInterval(talk);
  if (ready) {
    // replace, so that Back goes to where they came from and not to here
    const go = () => location.replace(GAME);
    if (performance.now() - began < 1000) return go();
    happy = true; $("big").textContent = "It's awake!"; $("why").hidden = true; $("now").textContent = "Here we go.";
    return setTimeout(go, 900);
  }
  sad = true; $("big").textContent = "It won't get up"; $("why").hidden = true; $("now").textContent = "Sorry about that. Give it a few minutes and try again."; $("stuck").hidden = false;
}
$("again").onclick = wake;
addEventListener("pageshow", e => { if (e.persisted) { happy = false; wake(); } });
wake();

// ---- a worm with a savings plan --------------------------------------------------
// It piles the pennies on its head and carries them to the piggy bank. With the last one in, the pig sneezes them all out again.
const c = $("c"), g = c.getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)");
const LONG = 92, SHORT = 42, STEP = .5, FLY = .3, N = 5;
let W = 800, H = 300, S = 1, floor = 200, pigX = 700;
const worm = { a: 60, b: 60 + SHORT, face: 1, way: 1, t: 0, from: 0, hop: 0 };
let coins = [], pile = [], saved = 0, mood = "seek", clock = 0, pop = 0, bits = [], squash = 0;
const rnd = (a, b) => a + Math.random() * (b - a), ease = t => t * t * (3 - 2 * t), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function size() {
  const r = c.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
  c.width = r.width * d; c.height = r.height * d;
  S = clamp(r.height / 250, .7, 1.5) * Math.min(1, r.width / 640 + .15); W = r.width / S; H = r.height / S; floor = H * .68; pigX = Math.min(W - 78, W / 2 + 250);
  g.setTransform(d * S, 0, 0, d * S, 0, 0);
  for (const k of coins) k.x = clamp(k.x, left(), pigX - 110);
}
const left = () => Math.max(24, W / 2 - 270);
function start() { coins = Array.from({ length: N }, (_, i) => ({ x: left() + 20 + (pigX - 130 - left()) * (i + .5) / N, y: 0, vx: 0, vy: 0, r: rnd(0, 6) })); worm.a = left() - 90; worm.b = worm.a + SHORT; }

/** One stretch and pull towards x. True when the front end is there. */
function crawl(dt, x) {
  const w = worm, right = x > (w.a + w.b) / 2;
  if (w.t === 0) { w.way = right ? 1 : -1; w.from = right ? w.b : w.a; w.to = right ? Math.min(w.a + LONG, Math.max(x, w.b)) : Math.max(w.b - LONG, Math.min(x, w.a)); }
  w.face = clamp(w.face + w.way * dt * 5, 0, 1);
  w.t += dt / STEP / clamp(Math.abs(w.to - w.from) / (LONG - SHORT), .45, 1);
  const lead = w.way > 0 ? "b" : "a", tail = w.way > 0 ? "a" : "b";
  if (w.t < .5) w[lead] = w.from + (w.to - w.from) * ease(w.t * 2);
  else {
    if (w.tail0 == null) { w[lead] = w.to; w.tail0 = w[tail]; }
    w[tail] = w.tail0 + (w.to - w.way * SHORT - w.tail0) * ease(Math.min(1, w.t * 2 - 1));
    if (w.t >= 1) { w.t = 0; w.tail0 = null; return Math.abs(w[lead] - x) < 3; }
  }
  return false;
}
/** A point along the worm, 0 at its left end and 1 at its right. */
function body(t) {
  const w = worm, gap = w.b - w.a, up = Math.sqrt(Math.max(0, LONG * LONG - gap * gap)) * .62 + 3, q = 1 - t;
  return [w.a + gap * (3 * q * q * t * .2 + 3 * q * t * t * .8 + t * t * t), floor - 13 - w.hop - up * 4 * q * t];
}
function mouth() { const [x, y] = body(worm.face); return [x, y - 30]; }

function step(dt) {
  clock += dt; pop = Math.max(0, pop - dt); squash = Math.max(0, squash - dt * 4);
  for (const k of coins) {
    if (k.y <= 0 && k.vy === 0) continue;
    k.vy -= 620 * dt; k.y += k.vy * dt; k.x += k.vx * dt; k.r += k.vx * dt * .09;
    if (k.x < left() || k.x > pigX - 70 && k.y < 40) { k.vx = -Math.abs(k.vx) * Math.sign(k.x - W / 2); k.x = clamp(k.x, left(), pigX - 70); }
    if (k.y < 0) { k.y = 0; k.vy = k.vy < -90 ? -k.vy * .45 : 0; k.vx *= .6; if (!k.vy) k.vx = 0; }
  }
  for (const b of bits) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 300 * dt; }
  bits = bits.filter(b => b.t < b.life);
  worm.hop = happy ? Math.abs(Math.sin(clock * 9)) * 26 : 0;
  if (happy) return;
  if (sad) { worm.t || (worm.face = clamp(worm.face + dt, 0, 1)); return; }
  if (mood === "seek") {
    const at = (worm.a + worm.b) / 2, k = coins.filter(k => !k.vy && !k.y).sort((p, q) => Math.abs(p.x - at) - Math.abs(q.x - at))[0];
    if (k && worm.t === 0) worm.goal = k;
    if (worm.goal && crawl(dt, worm.goal.x)) { pile.push(worm.goal); coins.splice(coins.indexOf(worm.goal), 1); worm.goal = null; pop = .25; if (!coins.length) mood = "carry"; }
  } else if (mood === "carry") {
    if (crawl(dt, pigX - 88)) { mood = "toss"; clock = 0; }
  } else if (mood === "toss") {
    if (clock > FLY) { pile.pop(); saved++; squash = 1; clock = 0; if (!pile.length) mood = "tickle"; }
  } else if (mood === "tickle") {
    if (clock > 1.3) {
      for (let i = 0; i < N; i++) coins.push({ x: pigX - 50, y: 44, vx: -rnd(.12, .95) * (pigX - 90 - left()), vy: rnd(150, 330), r: 0 });
      for (let i = 0; i < 16; i++) bits.push({ x: pigX - 50, y: floor - 42, vx: -rnd(40, 260), vy: rnd(-110, 40), t: 0, life: rnd(.3, .8) });
      saved = 0; squash = 1; clock = 0; mood = "stare";
    }
  } else if (mood === "stare" && clock > 2.3) { mood = "seek"; }
}

const disc = (x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const oval = (x, y, a, b, f, r = 0) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fill(); };
function say(t, x, y, s, f) { g.font = `400 ${s}px "Jersey 10", system-ui, sans-serif`; g.textAlign = "center"; g.fillStyle = f; g.fillText(t, x, y); }
function penny(x, y, r) {
  g.save(); g.translate(x, y); g.rotate(r);
  disc(0, 0, 11, "#7a3c1b"); disc(0, 0, 9.5, "#d5813f"); g.strokeStyle = "#f0ad6c"; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, 7.2, 2.6, 5); g.stroke();
  say("1", 0, 5, 16, "#7a3c1b"); g.restore();
}
function ground() {
  g.fillStyle = "#4a3026"; g.fillRect(0, floor, W, H);
  g.fillStyle = "#62402f"; g.fillRect(0, floor, W, 7);
  for (let i = 0; i < W / 34; i++) { const a = Math.sin(i * 91.7) * .5 + .5, b = Math.sin(i * 47.3 + 2) * .5 + .5; oval(i * 34 + a * 26, floor + 22 + b * (H - floor - 30), 4 + a * 8, 3 + b * 4, i % 3 ? "#3c261e" : "#7b7f8a"); }
}
function pig() {
  const ill = mood === "tickle", shake = ill ? Math.sin(clock * 46) * clock * 1.6 : 0, lean = ill ? clock * .07 : mood === "stare" && clock < .3 ? -.16 : 0;
  g.save(); g.translate(pigX + shake, floor); g.rotate(lean); g.scale(1 + squash * .07, 1 - squash * .09);
  const P = "#7fb2c9", D = "#5d8fa8";
  for (const x of [-26, -12, 16, 30]) { g.fillStyle = D; g.fillRect(x - 5, -16, 10, 16); }
  g.strokeStyle = D; g.lineWidth = 4; g.beginPath(); g.arc(47, -44, 7, 2, 7.4); g.stroke();
  oval(2, -42, 46, 33, P); oval(8, -33, 34, 20, "#93c3d8");
  g.fillStyle = D; g.beginPath(); g.moveTo(-32, -62); g.lineTo(-25, -84); g.lineTo(-10, -70); g.fill();
  oval(-44, -40, 9, 12, D); disc(-46, -44, 2, "#35596c"); disc(-46, -36, 2, "#35596c");
  g.fillStyle = "#35596c"; g.fillRect(-4, -76, 22, 4);
  if (ill || squash > .5) { g.strokeStyle = "#1b1f2a"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-31, -55); g.lineTo(-24, -51); g.lineTo(-31, -47); g.stroke(); }
  else { disc(-27, -51, 3.4, "#1b1f2a"); disc(-28, -52.2, 1.1, "#fff"); }
  g.restore();
  say(saved + "¢", pigX, floor + 30, 26, "#f6eedf");
  if (ill && clock > .2) say(clock < .75 ? "ah…" : "AH…", pigX - 62, floor - 96, clock < .75 ? 24 : 34, "#cfc8bb");
  if (mood === "stare" && clock < 1) say("CHOO!", pigX - 78, floor - 92 - clock * 12, 46, "#ff7a30");
}
function draw() {
  g.clearRect(0, 0, W, H); ground(); pig();
  for (const k of coins) penny(k.x, floor - 11 - k.y, k.r);
  for (const b of bits) { g.globalAlpha = 1 - b.t / b.life; disc(b.x, b.y, 3, "#bfe0ee"); g.globalAlpha = 1; }
  // the worm: a row of discs from tail to head, darker ones first
  const w = worm, K = 22, at = i => body(w.face > .5 ? i / K : 1 - i / K), fat = i => 9 + 4 * Math.sin(Math.min(1, i / K + .18) * Math.PI * .62);
  for (let i = 0; i <= K; i++) { const [x, y] = at(i); disc(x, y + 1.5, fat(i) + 2, "#8d443d"); }
  for (let i = 0; i <= K; i++) { const [x, y] = at(i); disc(x, y, fat(i), i % 4 === 1 ? "#dd7468" : "#ee8b7d"); }
  const [x, y] = body(w.face), stare = mood === "stare" || sad, look = mood === "tickle" || stare || mood === "toss" ? 1 : w.way, hy = y - 9;
  disc(x, hy, 17, "#8d443d"); disc(x, hy, 15, "#f29a8c");
  const blink = !stare && clock % 2.9 > 2.78;
  for (const e of [-1, 1]) {
    const ex = x + e * 6.4 + look * 3.5, big = stare ? 7.4 : 6.2;
    if (blink) { g.strokeStyle = "#1b1f2a"; g.lineWidth = 2; g.beginPath(); g.moveTo(ex - 4, hy - 4); g.lineTo(ex + 4, hy - 4); g.stroke(); }
    else { disc(ex, hy - 4, big, "#fbf7ee"); disc(ex + (stare ? 0 : look * 2.2), hy - 4 + (pile.length ? -2.4 : sad ? 2 : 0), stare ? 2 : 3, "#1b1f2a"); }
  }
  g.strokeStyle = "#8d443d"; g.lineWidth = 2.2; g.lineCap = "round"; g.beginPath();
  if (happy) g.arc(x + look * 3, hy + 5, 5, .2, 2.9); else if (stare) g.arc(x + look * 3, hy + 10, 4, 3.5, 5.9); else g.arc(x + look * 3, hy + 4, 4, .5, 2.6);
  g.stroke();
  if (mood === "stare" && clock > .9 && !happy) say("…", x, hy - 24, 34, "#f6eedf");
  const [mx, my] = mouth(), sway = i => Math.sin(clock * 6 - i * .7) * (1.5 + i * i * .8) - (w.t ? w.way * i * 1.2 : 0), up = i => my - 6 - i * 13 - (i === pile.length - 1 ? pop * 60 : 0);
  pile.forEach((k, i) => {
    if (mood === "toss" && i === pile.length - 1) { const q = Math.min(1, clock / FLY), x = mx + sway(i); penny(x + (pigX + 7 - x) * q, up(i) + (floor - 78 - up(i)) * q - Math.sin(q * Math.PI) * 46, q * 8); }
    else penny(mx + sway(i), up(i), Math.sin(clock * 5 + i) * .25);
  });
}
let then = 0;
function frame(t) {
  const dt = Math.min(.05, (t - then) / 1000 || 0); then = t;
  if (!calm.matches) step(dt);
  draw(); requestAnimationFrame(frame);
}
size(); start(); if (calm.matches) { worm.a = left() + 40; worm.b = worm.a + 66; }
addEventListener("resize", size); requestAnimationFrame(frame);
