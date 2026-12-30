// The guided look around. It only presses what a visitor could press.
(() => {
  const $ = s => document.querySelector(s), card = $("#tour"), show = $("#show"), A = window.atlasDemo;
  const clear = () => { A.mend(true); A.hush(); };
  const visit = id => { clear(); if (decodeURIComponent(location.hash.slice(1) || "home") !== id) location.hash = id; };
  const steps = [
    ["This is Sam's house", "Sam is made up, but the map works like the real one. It finds the computers, the TVs, the lights and everything running on them, then draws all of this by itself.", () => visit("home")],
    ["Click something, see what it touches", "Biscuit is Sam's little voice helper. The lines go to everything it needs, around the house and out on the internet.", () => visit("biscuit")],
    ["It shows you why", "It doesn't just say they're connected. This is the exact line of code that proves it.", () => { visit("biscuit"); setTimeout(() => $('#panel [data-at="biscuit:biscuit.py"][data-n="7"]')?.click(), 60); }],
    ["Now watch it do something", "It's movie night. One button, and you can follow every message through the house. These little stories are just for the demo.", () => A.story("movie")],
    ["What if the NAS died?", "This follows the lines back to everything that needs it. You can try it on almost anything you click. This one is just for the demo too.", () => A.unplug("nas")],
    ["Sam has a treehouse", "It has its own little computer, a telescope and a snack fridge. Obviously. A second building is just for the demo: the real Atlas puts everything in one house.", () => visit("the-treehouse")],
    ["Your turn", "Click anything, zoom in, switch lamps on and off, or press the buttons on the map. Nothing you do here leaves this page.", () => visit("home")],
  ];
  let at = 0;
  const draw = move => {
    const [title, words, act] = steps[at], last = at === steps.length - 1;
    card.innerHTML = `<h2></h2><p></p><div><small>${at + 1} of ${steps.length}</small>${at ? '<button type="button" data-t="back">Back</button>' : '<button type="button" data-t="shut">Skip</button>'}<button type="button" class="go" data-t="${last ? "shut" : "next"}">${last ? "Let me play" : at ? "Next" : "Show me"}</button></div>`;
    card.querySelector("h2").textContent = title; card.querySelector("p").textContent = words;
    card.hidden = false; show.hidden = true; if (move) { act(); card.querySelector(".go").focus({ preventScroll: true }); }
  };
  const shut = () => { card.hidden = true; show.hidden = false; };
  card.addEventListener("click", e => { const t = e.target.dataset.t; if (t === "shut") shut(); else if (t) { at += t === "next" ? 1 : -1; draw(true); } });
  show.addEventListener("click", () => { at = 0; draw(true); });
  if (location.hash.length > 1 && location.hash !== "#home") shut(); else draw(false);
})();
