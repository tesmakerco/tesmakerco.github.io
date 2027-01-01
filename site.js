{
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Clips play only while they are on screen, and never for people who asked for less motion.
  const clips = document.querySelectorAll('video');
  // Wait a moment first, so jumping past a clip does not start it.
  const soon = new Map();
  const watch = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting: on }) => {
    clearTimeout(soon.get(v));
    if (on) soon.set(v, setTimeout(() => v.play().catch(() => {}), 250)); else v.pause();
  }), { threshold: .4 });
  if (!calm) clips.forEach(v => watch.observe(v));

  const all = (q, el = document) => [...el.querySelectorAll(q)];
  const press = (list, b) => list.forEach(t => t.setAttribute('aria-pressed', t === b));
  const swap = (v, clip) => { v.poster = `img/${clip}.jpg`; v.src = `vid/${clip}.mp4`; if (!calm || !v.controls) v.play().catch(() => {}); };

  if (matchMedia('(max-width:640px)').matches) document.querySelector('#atlas-demo video')?.setAttribute('poster', 'img/atlas-tall.jpg');

  // Vivariums: being played, or on their own.
  all('.card').forEach(s => { const bs = all('[data-clip]', s); bs.forEach(b => b.addEventListener('click', () => { press(bs, b); swap(s.querySelector('video'), b.dataset.clip); })); });

  // Stillness: pick a scene. The sound stays off until somebody asks for it.
  const scene = document.getElementById('scene'), sound = document.getElementById('sound'), views = all('[data-scene]');
  views.forEach(b => b.addEventListener('click', () => { press(views, b); scene.setAttribute('aria-label', b.textContent); swap(scene, `still-${b.dataset.scene}`); }));
  sound.addEventListener('click', () => {
    scene.muted = !scene.muted;
    sound.setAttribute('aria-pressed', !scene.muted);
    sound.textContent = scene.muted ? 'Turn the sound on' : 'Turn the sound off';
    if (!scene.muted) scene.play().catch(() => {});
  });

  // The menu: mark the section you are looking at, and keep its name in view on a phone.
  const bar = document.querySelector('#menu div'), links = all('#menu a[href^="#"]:not(.up)');
  const spots = links.map(a => document.querySelector(a.getAttribute('href')));
  let here = null, due = 0;
  const mark = () => {
    due = 0;
    const tops = spots.map(s => s.getBoundingClientRect().top), end = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
    let n = tops.findLastIndex(t => t <= innerHeight * .4);
    if (end) n = tops.length - 1;
    // The last two share the end of the page: show the one that was asked for.
    const last = links.findIndex(a => a.hash === location.hash);
    if (n >= tops.length - 2 && last >= tops.length - 2) n = last;
    bar.parentNode.classList.toggle('past', n >= 0);
    if (links[n] === here) return;
    here?.removeAttribute('aria-current'); here = links[n]; here?.setAttribute('aria-current', 'true');
    bar.scrollTo({ left: here ? here.offsetLeft - bar.clientWidth / 2 + here.offsetWidth / 2 : 0, behavior: calm ? 'auto' : 'smooth' });
  };
  // Jump in about half a second however far it is. Touching the wheel or the screen takes over.
  let ride = 0;
  const halt = () => { cancelAnimationFrame(ride); ride = 0; };
  ['wheel', 'touchstart', 'keydown'].forEach(n => addEventListener(n, halt, { passive: true }));
  all('#menu a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); halt();
    const goal = document.querySelector(a.hash), from = scrollY, t0 = performance.now(), ms = calm ? 0 : Math.min(650, 300 + Math.abs(goal.getBoundingClientRect().top) / 12);
    history.pushState(null, '', a.hash);
    const go = now => {
      const k = ms ? Math.min(1, Math.max(0, (now - t0) / ms)) : 1, ease = k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2;
      const to = goal.getBoundingClientRect().top + scrollY - (goal.id === 'top' ? 0 : parseFloat(getComputedStyle(goal).scrollMarginTop));
      scrollTo(0, from + (to - from) * ease);
      if (k < 1) ride = requestAnimationFrame(go); else { ride = 0; goal.tabIndex = -1; goal.focus({ preventScroll: true }); mark(); }
    };
    ride = requestAnimationFrame(go);
  }));
  addEventListener('scroll', () => { if (!due) due = requestAnimationFrame(mark); }, { passive: true });
  addEventListener('resize', mark); addEventListener('hashchange', mark); mark();

  // The game's server naps when nobody is around. Wake it once per visit, after this page is done loading. If that fails, nobody needs to know.
  const wake = () => {
    try { if (sessionStorage.getItem('woke')) return; sessionStorage.setItem('woke', '1'); } catch { /* no storage: once per page is fine */ }
    fetch('https://play.tesmakerco.com/healthz', { mode: 'no-cors', credentials: 'omit', cache: 'no-store', priority: 'low' }).catch(() => {});
  };
  if (document.readyState === 'complete') wake(); else addEventListener('load', wake, { once: true });

  // Strike the anvil: square sparks fly from where the hammer lands.
  const btn = document.getElementById('anvil'), c = document.getElementById('sparks'), g = c.getContext('2d');
  let bits = [], on = false;
  const step = () => {
    g.clearRect(0, 0, 600, 600);
    bits = bits.filter(b => b.life-- > 0 && b.y < 600);
    for (const b of bits) {
      b.x += b.vx; b.y += b.vy; b.vy += .35;
      g.fillStyle = b.life > 44 ? '#fff6d8' : b.life > 32 ? '#ffc861' : b.life > 16 ? '#ff7a33' : '#d9502e';
      g.fillRect(Math.round(b.x / 6) * 6, Math.round(b.y / 6) * 6, b.s, b.s);
    }
    on = bits.length > 0;
    if (on) requestAnimationFrame(step);
  };
  btn.addEventListener('click', () => {
    if (calm) return;
    btn.classList.remove('hit'); void btn.offsetWidth; btn.classList.add('hit');
    for (let i = 0; i < 34; i++) bits.push({ x: 300, y: 323, vx: (Math.random() - .5) * 15, vy: -3 - Math.random() * 10, s: Math.random() < .5 ? 6 : 12, life: 30 + Math.random() * 30 });
    if (!on) { on = true; requestAnimationFrame(step); }
  });
}
