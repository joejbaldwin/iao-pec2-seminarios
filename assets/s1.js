/* S1 · IA y robótica autónoma — widgets y test */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const EN = () => document.documentElement.getAttribute("data-lang") === "en";
  const L = (es, en) => (EN() ? en : es);
  const T = (a) => (EN() ? a[1] : a[0]);
  const onLang = (fn) => document.addEventListener("langchange", fn);
  // Decimales: coma en ES, punto en EN.
  const fix = (v, d) => { const s = v.toFixed(d); return EN() ? s : s.replace(".", ","); };
  const pc = (v) => Math.round(v * 100) + (EN() ? "%" : " %");
  const RM = matchMedia("(prefers-reduced-motion: reduce)");
  const pill = (cls, txt) => '<span class="pill ' + cls + '">' + txt + "</span>";

  // Segmentado simple: llama a fn(valor) al pulsar.
  function seg(root, attr, fn) {
    const btns = $$(".btn", root);
    btns.forEach((b) => b.addEventListener("click", () => {
      btns.forEach((x) => x.classList.toggle("on", x === b));
      fn(b.getAttribute(attr));
    }));
  }
  // Generador pseudoaleatorio con semilla (para que las demos sean reproducibles).
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // Texto alternativo de las imágenes según el idioma.
  function alts() {
    $$("img[data-alt-en]").forEach((im) => {
      if (im.dataset.altEs == null) im.dataset.altEs = im.alt;
      im.alt = EN() ? im.dataset.altEn : im.dataset.altEs;
    });
  }

  /* ---------- 01 · cadena de navegación ---------- */
  function pipe() {
    const box = $("#pipe"); if (!box) return;
    const D = [
      { q: ["¿Qué hay a mi alrededor y cuánto me he movido?", "What's around me and how far have I moved?"],
        how: ["LiDAR (nube de puntos láser), cámaras, odometría de las ruedas e IMU (giroscopio).", "LiDAR (laser point cloud), cameras, wheel odometry and an IMU (gyroscope)."],
        fail: ["Láser sucio o superficies reflectantes: falsas paradas de seguridad (caso Locus).", "A dirty laser or reflective surfaces: false safety stops (Locus case)."] },
      { q: ["¿Dónde estoy y cómo es el sitio?", "Where am I and what is this place like?"],
        how: ["SLAM construye el mapa de ocupación; AMCL localiza al robot en un mapa ya hecho. En Nav2: SLAM Toolbox y AMCL.", "SLAM builds the occupancy map; AMCL locates the robot on an existing map. In Nav2: SLAM Toolbox and AMCL."],
        fail: ["Deriva o pasillos repetidos (perceptual aliasing): posición equivocada o mapa deformado, y todo lo que sigue falla.", "Drift or repeated aisles (perceptual aliasing): a wrong position or a warped map, and everything downstream fails."] },
      { q: ["¿Por dónde voy hasta el objetivo?", "Which way do I go to reach the goal?"],
        how: ["A* sobre el mapa de costes global. En Nav2: Planner Server (NavFn, Smac, Theta*), una vez por segundo.", "A* over the global costmap. In Nav2: the Planner Server (NavFn, Smac, Theta*), once a second."],
        fail: ["Mapa desactualizado: rutas que ya no existen. Sin ruta, el behavior tree lanza recuperaciones.", "An out-of-date map: routes that no longer exist. With no route, the behaviour tree triggers recoveries."] },
      { q: ["¿Qué velocidad mando ahora para seguir la ruta sin chocar?", "What speed do I command right now to follow the route without hitting anything?"],
        how: ["Controller Server (DWB, TEB, Regulated Pure Pursuit, MPPI) sobre el mapa de costes local, a alta frecuencia. Behavior Server: recuperaciones (limpiar el mapa, girar, retroceder, esperar).", "Controller Server (DWB, TEB, Regulated Pure Pursuit, MPPI) over the local costmap, at high frequency. Behavior Server: recoveries (clear the map, spin, back up, wait)."],
        fail: ["Un obstáculo imprevisto: lo esquiva en local o se replanifica; si no puede, recuperación.", "An unexpected obstacle: it's dodged locally or the route is replanned; failing that, a recovery."] }
    ];
    const btns = $$(".pipe-st", box), det = $("#pipe-det");
    let cur = 2;
    function draw() {
      btns.forEach((b, i) => { b.classList.toggle("on", i === cur); b.setAttribute("aria-pressed", i === cur ? "true" : "false"); });
      const d = D[cur];
      det.innerHTML = "<p><span class='lbl'>" + L("Responde a", "Answers") + "</span>" + T(d.q) + "</p>" +
        "<p><span class='lbl'>" + L("Cómo", "How") + "</span>" + T(d.how) + "</p>" +
        "<p><span class='lbl'>" + L("Si falla", "If it fails") + "</span>" + T(d.fail) + "</p>";
      det.style.animation = "none"; void det.offsetWidth; det.style.animation = "";
    }
    btns.forEach((b, i) => b.addEventListener("click", () => { cur = i; draw(); }));
    onLang(draw); draw();
  }

  /* ---------- 01 · behavior tree ---------- */
  function bt() {
    const box = $("#bt"); if (!box) return;
    const rows = {};
    $$(".bt-r", box).forEach((r) => {
      rows[r.dataset.k] = r;
      const s = document.createElement("span"); s.className = "bt-s"; r.appendChild(s);
    });
    // [nodo, estado] en orden de tick. S = éxito, F = fallo, R = en ejecución.
    const SC = {
      ok: [["root", "R"], ["nav", "R"], ["rate", "S"], ["plan", "S"], ["astar", "S"], ["ctrl", "R"], ["teb", "R"]],
      plan: [["root", "R"], ["nav", "R"], ["rate", "R"], ["plan", "R"], ["astar", "F"], ["cg", "R"]],
      ctrl: [["root", "R"], ["nav", "R"], ["rate", "S"], ["plan", "S"], ["astar", "S"], ["ctrl", "R"], ["teb", "F"], ["cl", "R"]],
      all: [["root", "R"], ["nav", "F"], ["rate", "F"], ["plan", "F"], ["astar", "F"], ["cg", "F"], ["rec", "R"], ["ca", "F"], ["spin", "R"]]
    };
    const MSG = {
      ok: ["La secuencia «Navegar» primero planifica (como mucho una vez por segundo, por el decorador) y luego controla. TEB devuelve «en ejecución» mientras sigue la ruta, y eso sube hasta la raíz. La rama de recuperación ni se toca.",
        "The “Navigate” sequence first plans (at most once a second, because of the decorator) and then controls. TEB returns “running” while following the route, and that propagates up to the root. The recovery branch isn't touched."],
      plan: ["A* falla (p. ej., por un obstáculo que ya no está en el mapa global). El fallback «Planificar» prueba su alternativa: limpiar el mapa de costes global. Mientras tanto la secuencia espera: el controlador no recibe tick.",
        "A* fails (e.g. because of an obstacle that's no longer there in the global map). The “Plan” fallback tries its alternative: clearing the global costmap. Meanwhile the sequence waits: the controller gets no tick."],
      ctrl: ["El controlador no consigue seguir la ruta. Su fallback limpia el mapa de costes local (obstáculos viejos) para reintentar; la planificación sigue igual.",
        "The controller can't follow the route. Its fallback clears the local costmap (stale obstacles) to try again; planning carries on as before."],
      all: ["Fallan A* y su alternativa, así que «Planificar» falla y la secuencia «Navegar» falla entera (el controlador ni se prueba). La raíz, un fallback, pasa a su otro hijo: recuperaciones en orden, hasta que una funcione.",
        "A* and its alternative both fail, so “Plan” fails and the whole “Navigate” sequence fails (the controller isn't even tried). The root, a fallback, moves to its other child: recoveries in order, until one works."]
    };
    const LB = { S: ["✓ éxito", "✓ success"], F: ["✕ fallo", "✕ failure"], R: ["⟳ en ejecución", "⟳ running"], 0: ["· sin tick", "· not ticked"] };
    let cur = "ok", timers = [];
    function paint(k, s, anim) {
      const r = rows[k];
      r.className = r.className.replace(/\bs-\w\b/g, "").replace(/\btick\b/g, "").trim() + " s-" + s;
      r.querySelector(".bt-s").textContent = T(LB[s]);
      if (anim) { void r.offsetWidth; r.classList.add("tick"); }
    }
    function run(anim) {
      timers.forEach(clearTimeout); timers = [];
      Object.keys(rows).forEach((k) => paint(k, "0", false));
      const seq = SC[cur], go = anim && !RM.matches;
      seq.forEach(([k, s], i) => {
        if (go) timers.push(setTimeout(() => paint(k, s, true), 120 + i * 160));
        else paint(k, s, false);
      });
      $("#bt-msg").textContent = T(MSG[cur]);
    }
    seg($("#bt-seg"), "data-s", (v) => { cur = v; run(true); });
    onLang(() => run(false));
    run(false);
  }

  /* ---------- 02 · mapa de ocupación ---------- */
  function occ() {
    const box = $("#occ"); if (!box) return;
    const W = 16, H = 10, grid = $("#occ-grid");
    const wall = new Set();
    for (let x = 0; x < W; x++) { wall.add(x); wall.add((H - 1) * W + x); }
    for (let y = 0; y < H; y++) { wall.add(y * W); wall.add(y * W + W - 1); }
    for (let y = 2; y <= 5; y++) for (let x = 7; x <= 8; x++) wall.add(y * W + x); // estantería
    [[11, 6], [11, 7], [4, 7]].forEach(([x, y]) => wall.add(y * W + x)); // palé y columna
    const POS = [[3, 4], [12, 2], [10, 8]];
    const LO = 1.2, LF = -0.7, CAP = 4;
    let lo, pi, sweeps, noise = false, rnd, msg = "init", last = null;
    let h = ""; for (let i = 0; i < W * H; i++) h += "<i></i>";
    grid.innerHTML = h;
    const cells = $$("i", grid);
    const prob = (l) => 1 - 1 / (1 + Math.exp(l));
    function reset() { lo = new Float32Array(W * H); pi = 0; sweeps = 0; rnd = rng(11); msg = "init"; last = null; draw(); }
    function draw() {
      const rid = POS[pi][1] * W + POS[pi][0];
      let known = 0;
      cells.forEach((el, i) => {
        const p = prob(lo[i]);
        if (Math.abs(p - 0.5) > 0.15) known++;
        el.style.backgroundColor = "color-mix(in srgb, var(--occ-full) " + Math.round(p * 100) + "%, var(--occ-free))";
        el.classList.toggle("rb", i === rid);
        el.classList.toggle("gh", !!last && i === last.c);
        el.title = fix(p, 2);
      });
      $("#occ-st").textContent = L("Barridos: ", "Sweeps: ") + sweeps + " · " + L("conocido: ", "known: ") + pc(known / (W * H));
      const m = $("#occ-msg");
      if (msg === "init") m.textContent = L("Todo empieza en 0,5 (gris, desconocido). Pulsa «Barrido del láser».", "Everything starts at 0.5 (grey, unknown). Press “Laser sweep”.");
      else if (msg === "move") m.textContent = L("Desde otra posición ve lo que antes quedaba oculto: el mapa se completa y las celdas ya vistas se mantienen.", "From another position it sees what was hidden before: the map fills in and cells already seen are kept.");
      else if (last) {
        const a = fix(last.p0, 2), b = fix(last.p1, 2);
        m.innerHTML = last.p1 > 0.55
          ? L("Lectura falsa (borde rojo): esa celda pasa de " + a + " a <b>" + b + "</b> y parece ocupada… pero es una sola lectura. Haz otro barrido: los rayos que la cruzan la vuelven a bajar.", "False reading (red outline): that cell goes from " + a + " to <b>" + b + "</b> and looks occupied… but it's a single reading. Sweep again: the rays crossing it bring it back down.")
          : L("Lectura falsa (borde rojo): la celda solo pasa de " + a + " a <b>" + b + "</b>. Una lectura aislada no crea un obstáculo fantasma: pesa más la evidencia acumulada (regla de Bayes).", "False reading (red outline): the cell only goes from " + a + " to <b>" + b + "</b>. An isolated reading doesn't create a phantom obstacle: the accumulated evidence weighs more (Bayes' rule).");
      } else if (sweeps === 1) m.textContent = L("Las celdas que cruza el rayo bajan hacia 0 (libre) y la del impacto sube hacia 1. Detrás de los obstáculos sigue gris: desconocido.", "Cells the ray crosses drop towards 0 (free) and the one it hits rises towards 1. Behind obstacles it stays grey: unknown.");
      else m.textContent = L("Cada barrido confirma lo anterior: lo libre se aclara y los obstáculos se oscurecen.", "Each sweep confirms the last: free space gets lighter and obstacles darker.");
    }
    function sweep() {
      const [px, py] = POS[pi], rid = py * W + px, R = 7.5, NR = 90;
      const rays = [];
      for (let k = 0; k < NR; k++) {
        const a = (k / NR) * 2 * Math.PI, dx = Math.cos(a), dy = Math.sin(a), cs = [];
        let hit = -1;
        for (let s = 0.3; s <= R; s += 0.2) {
          const x = Math.floor(px + 0.5 + dx * s), y = Math.floor(py + 0.5 + dy * s);
          if (x < 0 || y < 0 || x >= W || y >= H) break;
          const id = y * W + x;
          if (id === rid) continue;
          if (wall.has(id)) { hit = id; break; }
          if (cs[cs.length - 1] !== id && !cs.includes(id)) cs.push(id);
        }
        rays.push({ cs, hit });
      }
      last = null;
      if (noise) {
        const cand = rays.filter((r) => r.cs.length >= 4);
        const r = cand[Math.floor(rnd() * cand.length)];
        const c = r.cs[2 + Math.floor(rnd() * (r.cs.length - 3))];
        r.cs = r.cs.slice(0, r.cs.indexOf(c)); r.hit = c;
        last = { c, p0: prob(lo[c]) };
      }
      const free = new Set([rid]), hit = new Set();
      rays.forEach((r) => { r.cs.forEach((c) => free.add(c)); if (r.hit >= 0) hit.add(r.hit); });
      hit.forEach((c) => free.delete(c));
      free.forEach((c) => { lo[c] = Math.max(-CAP, lo[c] + LF); });
      hit.forEach((c) => { lo[c] = Math.min(CAP, lo[c] + LO); });
      if (last) last.p1 = prob(lo[last.c]);
      sweeps++; msg = "sweep"; draw();
    }
    $("#occ-sweep").addEventListener("click", sweep);
    $("#occ-move").addEventListener("click", () => { pi = (pi + 1) % POS.length; last = null; msg = "move"; draw(); });
    $("#occ-noise").addEventListener("click", (e) => { noise = !noise; e.currentTarget.classList.toggle("on", noise); e.currentTarget.setAttribute("aria-pressed", noise ? "true" : "false"); });
    $("#occ-noise").setAttribute("aria-pressed", "false");
    $("#occ-reset").addEventListener("click", reset);
    onLang(draw);
    reset();
  }

  /* ---------- 02 · AMCL en 1D ---------- */
  function amcl() {
    const svg = $("#amcl-svg"); if (!svg) return;
    const N = 40, P = 400, DOOR = 31, END = N - 2;
    const obs = (i) => (i === DOOR ? "D" : i % 4 < 2 ? "S" : "G");
    let h = "";
    for (let i = 0; i < N; i++) h += '<rect class="bar" x="' + (i * 10 + 1.5) + '" y="88" width="7" height="0"></rect>';
    h += '<line class="base" x1="0" y1="88.5" x2="400" y2="88.5"></line>';
    for (let i = 0; i < N; i++) {
      const o = obs(i);
      h += o === "G" ? '<rect class="gp" x="' + (i * 10 + 0.5) + '" y="99" width="9" height="6" rx="1.5"></rect>'
        : '<rect class="' + (o === "D" ? "dr" : "sh") + '" x="' + (i * 10 + 0.5) + '" y="92" width="9" height="14" rx="1.5"></rect>';
    }
    h += '<path class="rb" d="M0 0 l5 9 h-10z"></path>';
    svg.innerHTML = h;
    const bars = $$(".bar", svg), robot = $(".rb", svg);
    let rnd, parts, pos, steps, timer = 0;
    function reset() {
      stop(); rnd = rng(7); pos = 1; steps = 0;
      parts = Array.from({ length: P }, () => Math.floor(rnd() * N));
      draw();
    }
    function step() {
      if (pos >= END) return false;
      pos++;
      const z = obs(pos);
      for (let k = 0; k < P; k++) {
        const r = rnd(); let p = parts[k] + (r < 0.06 ? 0 : r < 0.12 ? 2 : 1);
        if (p >= N) p = Math.floor(rnd() * N);
        parts[k] = p;
      }
      // Pesos: encaja con lo que ve el láser o no. Remuestreo sistemático.
      const w = parts.map((p) => (obs(p) === z ? 1 : 0.03));
      const sum = w.reduce((a, b) => a + b, 0), out = new Array(P), u0 = rnd() / P;
      let c = w[0] / sum, i = 0;
      for (let k = 0; k < P; k++) { const u = u0 + k / P; while (u > c && i < P - 1) { i++; c += w[i] / sum; } out[k] = parts[i]; }
      // Un 2 % de partículas nuevas al azar (por si el robot estuviera en otro sitio).
      for (let k = 0; k < P; k++) if (rnd() < 0.02) out[k] = Math.floor(rnd() * N);
      parts = out; steps++;
      return true;
    }
    function draw() {
      const cnt = new Array(N).fill(0);
      parts.forEach((p) => cnt[p]++);
      bars.forEach((b, i) => { const hh = Math.min(80, cnt[i] * 0.8); b.setAttribute("height", hh.toFixed(1)); b.setAttribute("y", (88 - hh).toFixed(1)); });
      robot.setAttribute("transform", "translate(" + (pos * 10 + 5) + ",110)");
      let m = 0; cnt.forEach((v, i) => { if (v > cnt[m]) m = i; });
      const conf = ((cnt[m - 1] || 0) + cnt[m] + (cnt[m + 1] || 0)) / P;
      $("#amcl-cf").textContent = L("Paso ", "Step ") + steps + " · " + L("confianza: ", "confidence: ") + pc(conf);
      const el = $("#amcl-msg");
      if (steps === 0) el.textContent = L("Al empezar no sabe dónde está: partículas repartidas por todo el pasillo.", "At the start it doesn't know where it is: particles spread along the whole aisle.");
      else if (conf >= 0.75 && pos >= DOOR) el.innerHTML = L("<b>Localizado.</b> Al pasar por la puerta, solo una hipótesis encaja con lo que ve: las demás partículas se descartan.", "<b>Localised.</b> Passing the door, only one hypothesis matches what it sees: the other particles are dropped.");
      else if (conf < 0.4) el.innerHTML = L("<b>Varias hipótesis a la vez:</b> el patrón estantería–hueco se repite y varias posiciones encajan con lo que ve (perceptual aliasing). Las que «verían» la puerta donde el robot no la ve se descartan.", "<b>Several hypotheses at once:</b> the shelf–gap pattern repeats and several positions match what it sees (perceptual aliasing). The ones that would “see” the door where the robot doesn't are dropped.");
      else el.textContent = L("Quedan pocas hipótesis: las partículas se concentran, pero aún hay dudas.", "Only a few hypotheses are left: the particles are concentrating, but there's still doubt.");
    }
    function stop() { clearInterval(timer); timer = 0; const b = $("#amcl-play"); if (b) b.innerHTML = "▶ " + L("Recorrer", "Drive"); }
    $("#amcl-step").addEventListener("click", () => { stop(); step(); draw(); });
    $("#amcl-play").addEventListener("click", () => {
      if (timer) { stop(); return; }
      if (pos >= END) reset();
      $("#amcl-play").innerHTML = "⏸ " + L("Pausa", "Pause");
      timer = setInterval(() => { if (!step()) { stop(); return; } draw(); }, RM.matches ? 60 : 260);
    });
    $("#amcl-reset").addEventListener("click", reset);
    onLang(() => { draw(); if (!timer) stop(); else $("#amcl-play").innerHTML = "⏸ " + L("Pausa", "Pause"); });
    reset();
  }

  /* ---------- 02 · A* frente a Dijkstra ---------- */
  function astar() {
    const box = $("#astar"); if (!box) return;
    const W = 15, H = 9, S = [0, 4], G = [14, 4];
    const rack = (x, y) => x >= 2 && x <= 12 && x % 2 === 0 && ((y >= 1 && y <= 3) || (y >= 5 && y <= 7));
    const slow = (x, y) => y === 4 && x >= 5 && x <= 9;
    const grid = $("#as-grid");
    let h = "";
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const se = x === S[0] && y === S[1] ? "S" : x === G[0] && y === G[1] ? "G" : "";
      h += '<i class="' + (rack(x, y) ? "rk" : slow(x, y) ? "sl" : "") + (se ? " se" : "") + '">' + se + "</i>";
    }
    grid.innerHTML = h;
    const cells = $$("i", grid);
    let alg = "astar", crit = "dist", timer = 0;
    function search(a, c) {
      const id = (x, y) => y * W + x, h0 = (x, y) => Math.abs(x - G[0]) + Math.abs(y - G[1]);
      const hf = a === "dij" ? () => 0 : a === "inf" ? (x, y) => 3 * h0(x, y) : h0;
      const g = new Map(), par = new Map(), closed = new Set(), order = [];
      let open = [{ x: S[0], y: S[1], g: 0, f: hf(S[0], S[1]), n: 0 }], n = 1;
      g.set(id(S[0], S[1]), 0);
      while (open.length) {
        open.sort((p, q) => p.f - q.f || q.g - p.g || p.n - q.n);
        const cur = open.shift(), k = id(cur.x, cur.y);
        if (closed.has(k)) continue;
        closed.add(k); order.push(k);
        if (cur.x === G[0] && cur.y === G[1]) break;
        [[1, 0], [0, -1], [0, 1], [-1, 0]].forEach(([dx, dy]) => {
          const x = cur.x + dx, y = cur.y + dy;
          if (x < 0 || y < 0 || x >= W || y >= H || rack(x, y)) return;
          const nk = id(x, y); if (closed.has(nk)) return;
          const ng = cur.g + (c === "time" && slow(x, y) ? 4 : 1);
          if (!g.has(nk) || ng < g.get(nk)) { g.set(nk, ng); par.set(nk, k); open.push({ x, y, g: ng, f: ng + hf(x, y), n: n++ }); }
        });
      }
      const path = []; let k = id(G[0], G[1]);
      while (k !== undefined) { path.unshift(k); k = par.get(k); }
      const front = new Set(); g.forEach((_, kk) => { if (!closed.has(kk)) front.add(kk); });
      return { order, path, front, cost: g.get(id(G[0], G[1])), steps: path.length - 1 };
    }
    const MSG = {
      astar: { dist: ["A* va casi en línea recta: la heurística le dice hacia dónde está la meta. Ruta óptima expandiendo muy pocas celdas.", "A* goes almost straight: the heuristic tells it where the goal is. The optimal route, expanding very few cells."],
        time: ["Con el criterio «tiempo», cada paso por el cruce con operarios cuesta ×4: la ruta óptima rodea por el pasillo de arriba. Más pasos, pero menos coste.", "Under the “time” criterion, each step through the staff crossing costs ×4: the optimal route goes round via the top aisle. More steps, but less cost."] },
      dij: { dist: ["Dijkstra (h = 0) llega a la misma ruta óptima, pero sin pista de dónde está la meta explora en todas direcciones: muchas más celdas.", "Dijkstra (h = 0) reaches the same optimal route, but with no hint of where the goal is it explores in every direction: many more cells."],
        time: ["Dijkstra también encuentra el rodeo óptimo, pero expandiendo bastantes más celdas que A*.", "Dijkstra also finds the optimal detour, but expanding quite a few more cells than A*."] },
      inf: { dist: ["Aquí la h inflada acierta con muy pocas expansiones… pero por suerte: el camino recto también era el óptimo.", "Here the inflated h gets it right with very few expansions… but by luck: the straight path was also the optimal one."],
        time: ["Con h inflada (sobreestima lo que falta), A* se lanza hacia la meta y cruza la zona lenta: más caro que el óptimo. Sin h admisible, no hay garantía.", "With an inflated h (it overestimates what's left), A* rushes towards the goal and crosses the slow zone: dearer than the optimum. Without an admissible h, there's no guarantee."] }
    };
    let res = null, best = 0, shown = 0;
    function stats() {
      if (!res) return;
      const ok = res.cost === best;
      $("#as-st").innerHTML = pill("", L("Expandidas: ", "Expanded: ") + "<b>" + shown + "</b>") +
        pill("", L("Ruta: ", "Route: ") + res.steps + L(" pasos", " steps")) + pill("", L("Coste: ", "Cost: ") + res.cost) +
        (shown < res.order.length ? "" : ok ? pill("ok", "✓ " + L("óptima", "optimal")) : pill("no", "✕ " + L("no óptima (óptimo: ", "not optimal (optimum: ") + best + ")"));
      $("#as-msg").textContent = shown < res.order.length ? L("Buscando…", "Searching…") : T(MSG[alg][crit]);
    }
    function run(anim) {
      clearInterval(timer);
      cells.forEach((c) => c.classList.remove("cl", "op", "pa"));
      grid.classList.toggle("time", crit === "time");
      res = search(alg, crit); best = search("dij", crit).cost; shown = 0;
      const finish = () => {
        res.front.forEach((k) => cells[k].classList.add("op"));
        res.path.forEach((k) => { if (!cells[k].classList.contains("se")) cells[k].classList.add("pa"); });
        shown = res.order.length; stats();
      };
      if (!anim || RM.matches) { res.order.forEach((k) => cells[k].classList.add("cl")); finish(); return; }
      const dt = Math.max(8, Math.min(60, 1100 / res.order.length));
      timer = setInterval(() => {
        if (shown >= res.order.length) { clearInterval(timer); finish(); return; }
        cells[res.order[shown++]].classList.add("cl"); stats();
      }, dt);
    }
    seg($("#as-alg"), "data-a", (v) => { alg = v; run(true); });
    seg($("#as-crit"), "data-c", (v) => { crit = v; run(true); });
    onLang(stats);
    run(false); // estado final al cargar; se anima al cambiar de opción
  }

  /* ---------- 03/04 · el pasillo con hueco ---------- */
  const CELL = { P1: [0, 1], P2: [1, 1], P3: [2, 1], P4: [3, 1], P5: [4, 1], N: [2, 0] };
  const at = (p, t) => p[Math.min(t, p.length - 1)];
  function corridor(host, robots) {
    let h = '<div class="cgrid">';
    for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
      const n = Object.keys(CELL).find((k) => CELL[k][0] === c && CELL[k][1] === r);
      h += n ? '<div class="cc fr' + (n === "N" ? " gap" : "") + '" data-c="' + n + '"><small></small><span class="cv"></span></div>'
        : '<div class="cc sh" aria-hidden="true"></div>';
    }
    robots.forEach((id) => { h += '<div class="gl ' + id.toLowerCase() + '" data-g="' + id + '" hidden>★</div>'; });
    h += '<div class="fov" hidden></div>';
    robots.forEach((id) => { h += '<div class="rb ' + id.toLowerCase() + '" data-r="' + id + '"><span>' + id + "</span></div>"; });
    h += '<div class="cx" hidden aria-hidden="true">✕</div></div>';
    host.innerHTML = h;
    const tr = (c, dx) => "translate(" + (CELL[c][0] * 100 + (dx || 0)) + "%," + CELL[c][1] * 100 + "%)";
    const rb = (id) => $('.rb[data-r="' + id + '"]', host);
    function labels() { $$(".cc[data-c]", host).forEach((el) => { el.firstChild.textContent = el.dataset.c === "N" ? L("hueco N", "gap N") : el.dataset.c; }); }
    labels(); onLang(labels);
    return {
      place(id, c, dup) { const el = rb(id); el.hidden = !c; if (c) el.style.transform = tr(c, dup === 1 ? -24 : dup === 2 ? 24 : 0); },
      goal(id, c) { const el = $('.gl[data-g="' + id + '"]', host); el.hidden = !c; if (c) el.style.transform = tr(c); },
      cls(id, k, on) { rb(id).classList.toggle(k, !!on); },
      vals(map) { $(".cgrid", host).classList.toggle("vals", !!map); $$(".cc[data-c]", host).forEach((el) => { el.querySelector(".cv").innerHTML = (map && map[el.dataset.c]) || ""; el.classList.toggle("dim", !!(map && map._dim === el.dataset.c)); }); },
      route(cells, cls) { $$(".cc[data-c]", host).forEach((el) => el.classList.toggle(cls, !!cells && cells.includes(el.dataset.c))); },
      cx(a, b) {
        const el = $(".cx", host); el.hidden = !a; if (!a) return;
        if (b) { const x = (CELL[a][0] + CELL[b][0]) / 2, y = (CELL[a][1] + CELL[b][1]) / 2; el.style.transform = "translate(" + x * 100 + "%," + y * 100 + "%)"; }
        else el.style.transform = tr(a);
      },
      fov(c) {
        const el = $(".fov", host); el.hidden = !c; if (!c) return;
        const [x, y] = CELL[c], x0 = Math.max(0, x - 1), x1 = Math.min(4, x + 1), y0 = Math.max(0, y - 1), y1 = Math.min(2, y + 1);
        const w = x1 - x0 + 1, hh = y1 - y0 + 1;
        el.style.width = w * 20 + "%"; el.style.height = hh * 33.333 + "%";
        el.style.transform = "translate(" + (x0 / w) * 100 + "%," + (y0 / hh) * 100 + "%)";
      }
    };
  }
  // Barra de tiempo con reproducir/pausa.
  function timeline(play, range, label, onT) {
    let t = 0, max = 0, timer = 0;
    function set(v) { t = v; range.value = v; label.textContent = "t = " + v; onT(v); }
    function stop() { clearInterval(timer); timer = 0; play.textContent = "▶"; }
    function start() {
      if (t >= max) set(0);
      play.textContent = "⏸";
      timer = setInterval(() => { if (t >= max) { stop(); return; } set(t + 1); }, 850);
    }
    play.addEventListener("click", () => (timer ? stop() : start()));
    range.addEventListener("input", () => { stop(); set(+range.value); });
    return { reset(m, auto) { stop(); max = m; range.max = m; set(0); if (auto && !RM.matches) start(); }, redraw() { onT(t); } };
  }
  function conflict(pl) {
    if (!pl.R2) return null;
    const n = Math.max(pl.R1.length, pl.R2.length);
    for (let t = 0; t < n; t++) {
      if (at(pl.R1, t) === at(pl.R2, t)) return { t, v: at(pl.R1, t) };
      if (t + 1 < n && at(pl.R1, t) === at(pl.R2, t + 1) && at(pl.R2, t) === at(pl.R1, t + 1) && at(pl.R1, t) !== at(pl.R1, t + 1)) return { t: t + 1, a: at(pl.R1, t), b: at(pl.R1, t + 1) };
    }
    return null;
  }

  function corr() {
    const box = $("#corr"); if (!box) return;
    const cw = corridor($("#corr-grid"), ["R1", "R2"]);
    const D1 = ["P1", "P2", "P3", "P4", "P5"], D2 = ["P4", "P3", "P2", "P1"], N2 = ["P4", "P3", "N", "P3", "P2", "P1"];
    const P = {
      solo: { R1: D1 }, indep: { R1: D1, R2: D2 }, pp12: { R1: D1, R2: N2 }, pp21: { R1: ["P1"], R2: D2 },
      root: { R1: D1, R2: D2 }, A: { R1: ["P1", "P2", "P2", "P3", "P4", "P5"], R2: D2 }, B: { R1: D1, R2: ["P4", "P3", "P3", "P2", "P1"] }, B2: { R1: D1, R2: N2 }
    };
    const VALS = { P1: "g=0 h=4<br><b>f=4</b>", P2: "g=1 h=3<br><b>f=4</b>", P3: "g=2 h=2<br><b>f=4</b>", P4: "g=3 h=1<br><b>f=4</b>", P5: "g=4 h=0<br><b>f=4</b>", N: "g=3 h=3<br><b>f=6</b>", _dim: "N" };
    const MSG = {
      solo: ["Un solo robot: A* avanza por el pasillo con f = 4 en cada celda. El hueco N tiene f = 6 y nunca llega a expandirse (Dijkstra, con h = 0, sí lo evaluaría al empatar en g = 3).",
        "A single robot: A* moves down the corridor with f = 4 in every cell. Gap N has f = 6 and is never expanded (Dijkstra, with h = 0, would evaluate it because it ties at g = 3)."],
      indep: ["Cada robot calcula su ruta más corta ignorando al otro (coste 4 + 3 = 7). Entre t = 1 y t = 2 quieren intercambiarse P2 y P3: <b>conflicto de arista</b>. Cada ruta está bien; el sistema, no.",
        "Each robot computes its shortest route ignoring the other (cost 4 + 3 = 7). Between t = 1 and t = 2 they try to swap P2 and P3: an <b>edge conflict</b>. Each route is fine; the system isn't."],
      pp12: ["R1 tiene prioridad y fija su ruta directa. R2 la trata como un obstáculo móvil y se aparta al hueco N: P4 → P3 → N → P3 → P2 → P1. Coste 4 + 5 = 9, sin conflictos.",
        "R1 has priority and fixes its direct route. R2 treats it as a moving obstacle and steps aside into gap N: P4 → P3 → N → P3 → P2 → P1. Cost 4 + 5 = 9, no conflicts."],
      pp21: ["Con R2 primero, su ruta directa (recuadro) deja a R1 atrapado al fondo: no llega al hueco N a tiempo y no hay ruta posible para él. El problema <b>sí tenía solución</b> (orden R1 &gt; R2): la priorizada es incompleta.",
        "With R2 first, its direct route (outlined) leaves R1 trapped at the end: it can't reach gap N in time and there's no possible route for it. The problem <b>did have a solution</b> (order R1 &gt; R2): prioritised planning is incomplete."],
      root: ["Raíz del árbol de conflictos: cada robot con su ruta óptima, sin restricciones. Coste 7, pero hay un conflicto de arista (P2 ↔ P3, t = 2). CBS ramifica en dos hijos.",
        "Root of the conflict tree: each robot on its optimal route, no constraints. Cost 7, but there's an edge conflict (P2 ↔ P3, t = 2). CBS branches into two children."],
      A: ["Hijo A: se prohíbe a R1 pasar de P2 a P3 en t = 2, así que espera un paso. Coste 8, pero sigue habiendo conflicto (ahora se encuentran en P2).",
        "Child A: R1 may not move from P2 to P3 at t = 2, so it waits one step. Cost 8, but there's still a conflict (now they meet in P2)."],
      B: ["Hijo B: la restricción recíproca, para R2, que espera un paso. Coste 8 y sigue habiendo conflicto (en P3). Empata con A; expandimos B.",
        "Child B: the mirror constraint, for R2, which waits one step. Cost 8 and still a conflict (in P3). It ties with A; we expand B."],
      B2: ["Nueva restricción para R2 (no estar en P3 en t = 2): su nivel bajo (A*) encuentra la ruta por el hueco N. Coste 9 y <b>sin conflictos</b>: la solución óptima, la misma que la priorizada con buen orden.",
        "A new constraint for R2 (not in P3 at t = 2): its low level (A*) finds the route through gap N. Cost 9 and <b>no conflicts</b>: the optimal solution, the same as prioritised planning with a good order."]
    };
    const tree = $("#cbs");
    let mode = "solo", node = "root", lvl = 0, plan = P.solo, cf = null;
    const tl = timeline($("#corr-play"), $("#corr-t"), $("#corr-tv"), show);
    function show(t) {
      const edge = cf && cf.a && t >= cf.t, tt = edge ? cf.t - 1 : t;
      const p1 = at(plan.R1, tt), p2 = plan.R2 ? at(plan.R2, tt) : null, same = p2 && p1 === p2;
      cw.place("R1", p1, same ? 1 : 0); cw.place("R2", p2, same ? 2 : 0);
      const hit = cf && t >= cf.t;
      cw.cx(hit ? cf.a || cf.v : null, hit && cf.a ? cf.b : null);
      cw.cls("R1", "bump", hit); cw.cls("R2", "bump", hit);
    }
    function info() {
      const key = mode === "cbs" ? node : mode, c = (p) => p.length - 1;
      let st = "";
      if (mode === "solo") st = pill("", L("Coste: 4 pasos", "Cost: 4 steps")) + pill("ok", "✓ " + L("ruta óptima", "optimal route"));
      else if (mode === "pp21") st = pill("", "R2: 3") + pill("no", "R1: " + L("sin ruta", "no route")) + pill("no", "✕ " + L("sin solución", "no solution"));
      else {
        const a = c(plan.R1), b = c(plan.R2);
        st = pill("", L("Suma de costes: ", "Sum of costs: ") + "<b>" + (a + b) + "</b> (" + a + " + " + b + ")") + pill("", "Makespan: " + Math.max(a, b)) +
          (cf ? pill("no", "✕ " + (cf.a ? L("conflicto de arista", "edge conflict") : L("conflicto de vértice", "vertex conflict")) + " (t = " + cf.t + ")") : pill("ok", "✓ " + L("sin conflictos", "no conflicts")));
      }
      $("#corr-st").innerHTML = st;
      $("#corr-msg").innerHTML = T(MSG[key]);
      $("#corr-goal").innerHTML = mode === "solo"
        ? L("<b class='r1t'>R1</b>: P1 → P5 · 1 paso = coste 1 · 4 direcciones · h = Manhattan", "<b class='r1t'>R1</b>: P1 → P5 · 1 step = cost 1 · 4 directions · h = Manhattan")
        : L("<b class='r1t'>R1</b>: P1 → P5 · <b class='r2t'>R2</b>: P4 → P1 · cada paso (o espera) cuesta 1", "<b class='r1t'>R1</b>: P1 → P5 · <b class='r2t'>R2</b>: P4 → P1 · each step (or wait) costs 1");
    }
    function load(auto) {
      const key = mode === "cbs" ? node : mode;
      plan = P[key]; cf = conflict(plan);
      $$(".cn", tree).forEach((b) => { b.classList.toggle("on", b.dataset.n === node); b.setAttribute("aria-pressed", b.dataset.n === node ? "true" : "false"); });
      cw.goal("R1", "P5"); cw.goal("R2", plan.R2 ? "P1" : null);
      cw.vals(mode === "solo" ? VALS : null);
      cw.route(mode === "pp21" ? D2 : null, "rt2");
      cw.cls("R1", "stuck", mode === "pp21");
      const max = cf ? cf.t : Math.max(...Object.values(plan).map((p) => p.length - 1));
      tl.reset(max, auto);
      info();
    }
    seg($("#corr-mode"), "data-m", (v) => {
      mode = v; tree.hidden = v !== "cbs";
      if (v === "cbs") { lvl = 0; node = "root"; tree.classList.remove("s1", "s2"); }
      load(true);
    });
    $$(".cn", tree).forEach((b) => b.addEventListener("click", () => { node = b.dataset.n; load(true); }));
    $("#cbs-next").addEventListener("click", () => {
      lvl = Math.min(2, lvl + 1);
      tree.classList.toggle("s1", lvl >= 1); tree.classList.toggle("s2", lvl >= 2);
      node = lvl === 1 ? "A" : "B2"; load(true);
    });
    onLang(info);
    load(false);
  }

  /* ---------- 04 · PRIMAL: egoísta frente a cooperativo ---------- */
  function primal() {
    const box = $("#primal"); if (!box) return;
    const cw = corridor($("#pr-grid"), ["R1", "R2"]);
    const P = { ego: { R1: ["P3"], R2: ["P2"] }, coop: { R1: ["P3", "N", "P3"], R2: ["P2", "P3", "P4", "P5"] } };
    let mode = "ego";
    const tl = timeline($("#pr-play"), $("#pr-t"), $("#pr-tv"), show);
    function show(t) {
      const p = P[mode], a = at(p.R1, t), b = at(p.R2, t);
      cw.place("R1", a); cw.place("R2", b); cw.fov(b);
      const blocked = mode === "ego" && t >= 10;
      cw.cls("R1", "stuck", blocked);
      const m = $("#pr-msg");
      if (mode === "ego") {
        m.innerHTML = blocked
          ? L("<b>Bloqueo:</b> R2 ya se ha retrasado 10 pasos o más por culpa de R1. Con la penalización por bloqueo, a R1 le sale caro quedarse quieto en su meta.", "<b>Blocking:</b> R2 has now been delayed 10 steps or more because of R1. With the blocking penalty, sitting still on its goal costs R1 dearly.")
          : L("Recompensa egoísta: R1 ya cobró su recompensa y no se mueve. R2 solo ve su ventana: R1 delante y el hueco cerca, pero no puede pasar. R2 lleva <b>" + t + "</b> pasos esperando.", "Selfish reward: R1 has already collected its reward and won't move. R2 only sees its window: R1 ahead and the gap nearby, but it can't get past. R2 has been waiting <b>" + t + "</b> steps.");
      } else {
        m.innerHTML = t < 3
          ? L("R1 reconoce el patrón (un robot parado en su meta bloquea a otro, y hay un hueco al lado) y se aparta a N…", "R1 recognises the pattern (a robot parked on its goal is blocking another, and there's a gap beside it) and moves into N…")
          : L("R1 se aparta a N, R2 pasa y R1 vuelve: <b>2 pasos extra</b> para R1, sin penalización, y la flota sigue. Lo aprendió imitando al experto (que aparta a robots parados en su meta) y por la penalización por bloqueo.", "R1 steps into N, R2 gets past and R1 returns: <b>2 extra steps</b> for R1, no penalty, and the fleet keeps moving. It learned this by imitating the expert (who moves robots parked on their goal out of the way) and from the blocking penalty.");
      }
    }
    cw.goal("R1", "P3"); cw.goal("R2", "P5");
    seg($("#pr-mode"), "data-m", (v) => { mode = v; tl.reset(v === "ego" ? 12 : 3, true); });
    onLang(tl.redraw);
    tl.reset(12, false);

    // Episodios de entrenamiento: imitación o refuerzo, al azar.
    const eps = $("#eps"); let r = rng(3);
    function draw() {
      let h = "";
      for (let i = 0; i < 16; i++) {
        const im = r() < 0.5;
        h += '<i class="' + (im ? "im" : "rl") + '" style="animation-delay:' + i * 0.04 + 's" title="' + (im ? L("Imitación", "Imitation") : L("Refuerzo", "Reinforcement")) + '">' + (im ? "I" : "R") + "</i>";
      }
      eps.innerHTML = h;
    }
    $("#eps-new").addEventListener("click", () => { r = Math.random; draw(); });
    onLang(() => { $$("i", eps).forEach((i) => { i.title = i.classList.contains("im") ? L("Imitación", "Imitation") : L("Refuerzo", "Reinforcement"); }); });
    draw();
  }

  /* ---------- 05 · criterios ---------- */
  function crit() {
    const box = $("#crit"); if (!box) return;
    const COLS = [[["Planificación", "Planning"], ["A*, CBS, priorizada", "A*, CBS, prioritised"]], [["Aprendizaje", "Learning"], ["PRIMAL", "PRIMAL"]], [["Combinación", "Combining"], ["híbrida", "hybrid"]]];
    const C = [
      { k: ["Eficiencia", "Efficiency"], d: [
        ["ok", ["Óptima", "Optimal"], ["A* (con h admisible) y CBS dan la ruta óptima; la priorizada es rápida pero subóptima.", "A* (with an admissible h) and CBS give the optimal route; prioritised planning is fast but suboptimal."]],
        ["pa", ["Buena, no óptima", "Good, not optimal"], ["Imita a un experto sin garantía de igualarlo o superarlo.", "It imitates an expert with no guarantee of matching or beating it."]],
        ["pa", ["Buena, sin garantía", "Good, no guarantee"], ["El planificador da la solución global y la política resuelve rápido los conflictos locales.", "The planner gives the global solution and the policy quickly resolves local conflicts."]]] },
      { k: ["Escalabilidad", "Scalability"], d: [
        ["no", ["Mala", "Poor"], ["MAPF óptimo es NP-difícil y el árbol de CBS crece con los conflictos.", "Optimal MAPF is NP-hard and CBS's tree grows with the conflicts."]],
        ["ok", ["Buena", "Good"], ["Cada robot ejecuta la misma política con un cálculo rápido, sin replanificar toda la flota.", "Each robot runs the same policy with a quick computation, without replanning the whole fleet."]],
        ["ok", ["Buena", "Good"], ["Permite escalar la flota sin renunciar a las garantías del plan central.", "Lets the fleet scale without giving up the central plan's guarantees."]]] },
      { k: ["Adaptabilidad", "Adaptability"], d: [
        ["no", ["Baja", "Low"], ["Supone un mundo estático y un plan exacto: cada cambio obliga a replanificar, con su coste.", "Assumes a static world and an exact plan: every change means replanning, at a cost."]],
        ["pa", ["Media", "Mixed"], ["Buena ante cambios locales; mala si la situación se aleja del entrenamiento.", "Good with local changes; poor if the situation drifts away from the training."]],
        ["ok", ["Buena", "Good"], ["La capa local resuelve los imprevistos y la global reajusta el plan sin mucho coste.", "The local layer handles surprises and the global one readjusts the plan cheaply."]]] },
      { k: ["Seguridad", "Safety"], d: [
        ["ok", ["Lógica alta", "High (logical)"], ["Sin colisiones si se ejecuta tal cual; un retraso o un fallo la rompe. La física depende de sensores y frenado.", "No collisions if executed exactly; a delay or a failure breaks it. Physical safety depends on sensors and braking."]],
        ["no", ["Sin garantías", "No guarantees"], ["Puede entrar en bucles o ciclos; la penalización por bloqueo lo mitiga.", "It can fall into loops or cycles; the blocking penalty mitigates this."]],
        ["pa", ["Parcial", "Partial"], ["Mantiene las garantías del plan central y gana flexibilidad, pero la seguridad física sigue siendo independiente.", "It keeps the central plan's guarantees and gains flexibility, but physical safety is still separate."]]] },
      { k: ["Coste", "Cost"], d: [
        ["pa", ["Mapas y mantenimiento", "Maps and upkeep"], ["Mapas, calibración y mantenimiento; replanificar mucho también cuesta.", "Maps, calibration and maintenance; heavy replanning costs too."]],
        ["pa", ["Entrenar", "Training"], ["Lo caro es entrenar y reentrenar ante cambios; ejecutar es barato.", "The expensive part is training and retraining after changes; running it is cheap."]],
        ["no", ["Suma de ambos", "Both combined"], ["Suma los dos costes y añade complejidad de integración.", "Adds both costs together, plus integration complexity."]]] },
      { k: ["Explicabilidad", "Explainability"], d: [
        ["ok", ["Muy alta", "Very high"], ["Cada ruta se puede seguir, reconstruir y justificar.", "Every route can be traced, rebuilt and justified."]],
        ["no", ["Baja", "Low"], ["La política es una red neuronal: una «caja negra».", "The policy is a neural network: a “black box”."]],
        ["pa", ["Mixta", "Mixed"], ["El plan central se puede explicar; la capa aprendida, menos.", "The central plan can be explained; the learned layer less so."]]] }
    ];
    const IC = { ok: "▲", pa: "■", no: "▼" }, PC = { ok: "ok", pa: "wa", no: "no" };
    let cur = 1;
    function draw() {
      $("#crit-seg").innerHTML = C.map((c, i) => '<button class="btn sm' + (i === cur ? " on" : "") + '" data-i="' + i + '">' + T(c.k) + "</button>").join("");
      $$("#crit-seg .btn").forEach((b) => b.addEventListener("click", () => { cur = +b.dataset.i; draw(); }));
      $("#crit-cols").innerHTML = C[cur].d.map((d, j) => '<div class="crit-c"><h5>' + T(COLS[j][0]) + ' <span style="font-weight:500">· ' + T(COLS[j][1]) + "</span></h5>" + pill(PC[d[0]], IC[d[0]] + " " + T(d[1])) + "<p>" + T(d[2]) + "</p></div>").join("");
    }
    onLang(draw); draw();
  }

  /* ---------- 05 · ¿qué enfoque encaja? ---------- */
  function choose() {
    const box = $("#choose"); if (!box) return;
    const st = { fleet: "big", env: "change", pri: "guar" };
    const A = [
      { n: ["Planificar", "Plan"], c: [[(s) => s.fleet !== "big", ["1 robot o flota pequeña/mediana", "1 robot or a small/medium fleet"]], [(s) => s.env === "stable", ["entorno estable y estructurado", "stable, structured environment"]], [(s) => s.pri === "guar", ["se exigen explicabilidad y seguridad", "explainability and safety required"]]] },
      { n: ["Aprender", "Learn"], c: [[(s) => s.fleet === "big", ["flota grande", "large fleet"]], [(s) => s.env === "change", ["entorno con cambios", "changing environment"]], [(s) => s.pri === "fast", ["adaptación rápida y escala", "fast adaptation and scale"]]] },
      { n: ["Combinar", "Combine"], c: [[(s) => s.fleet === "big", ["instalación muy grande", "very large site"]], [(s) => s.env === "change", ["capa local que reaccione a imprevistos", "a local layer to react to surprises"]], [(s) => s.pri === "guar", ["capa central que dé garantías", "a central layer for guarantees"]]] }
    ];
    function draw() {
      const sc = A.map((a) => a.c.filter((c) => c[0](st)).length), top = Math.max(...sc), wins = A.filter((_, i) => sc[i] === top);
      $("#ch-out").innerHTML = A.map((a, i) => '<div class="cho' + (sc[i] === top ? " win" : "") + '"><b>' + T(a.n) + '</b><div class="cho-bar">' +
        [0, 1, 2].map((k) => '<i class="' + (k < sc[i] ? "on" : "") + '"></i>').join("") + "<span>" + sc[i] + "/3</span></div><ul>" +
        a.c.map((c) => '<li class="' + (c[0](st) ? "y" : "n") + '">' + T(c[1]) + "</li>").join("") + "</ul></div>").join("");
      const m = $("#ch-msg"), names = wins.map((w) => "<b>" + T(w.n).toLowerCase() + "</b>").join(L(" y ", " and "));
      if (wins.length > 1) m.innerHTML = L("Empate entre " + names + ": no hay un enfoque mejor en general. Haría falta más información: densidad de la flota, frecuencia de imprevistos, latencia aceptable para replanificar, explicabilidad exigida y si un híbrido es viable.", "A tie between " + names + ": there's no generally better approach. You'd need more information: fleet density, how often surprises happen, acceptable replanning latency, required explainability and whether a hybrid is feasible.");
      else if (top === 3) m.innerHTML = L("Encaja del todo: " + names + ".", "A full fit: " + names + ".") + (wins[0] === A[2] ? L(" Ojo: combinar no garantiza por sí solo la optimalidad ni la seguridad física.", " Careful: combining doesn't on its own guarantee optimality or physical safety.") : "");
      else m.innerHTML = L("Lo más razonable: " + names + ", aunque no encaja del todo.", "The most reasonable: " + names + ", though it isn't a full fit.");
    }
    seg($("#ch-fleet"), "data-v", (v) => { st.fleet = v; draw(); });
    seg($("#ch-env"), "data-v", (v) => { st.env = v; draw(); });
    seg($("#ch-pri"), "data-v", (v) => { st.pri = v; draw(); });
    onLang(draw); draw();
  }

  /* ---------- 06 · comparación justa ---------- */
  function fair() {
    const box = $("#fair"); if (!box) return;
    const I = [
      [["Mapa: geometría y resolución", "Map: geometry and resolution"], ["Un mapa más denso o con más resolución cambia la dificultad (más conflictos para CBS, más nodos para A*).", "A denser or higher-resolution map changes the difficulty (more conflicts for CBS, more nodes for A*)."]],
      [["Número de robots", "Number of robots"], ["Más robots = más conflictos: medirías la carga, no el método.", "More robots = more conflicts: you'd be measuring the load, not the method."]],
      [["Pares origen–destino", "Start–goal pairs"], ["Unas tareas son más fáciles que otras (rutas que se cruzan o no).", "Some tasks are easier than others (routes that cross or don't)."]],
      [["Reglas de movimiento y colisión", "Movement and collision rules"], ["Si uno puede esperar o ir en diagonal y otro no, o cuentan conflictos distintos, los costes no son comparables.", "If one can wait or move diagonally and the other can't, or they count different conflicts, the costs aren't comparable."]],
      [["Métricas: suma de costes, makespan, tasa de éxito, tiempo de cómputo", "Metrics: sum of costs, makespan, success rate, compute time"], ["Con métricas distintas, o una sola, cada método «gana» en la suya: CBS en coste, PRIMAL en rapidez.", "With different metrics, or just one, each method “wins” on its own: CBS on cost, PRIMAL on speed."]]
    ];
    const on = I.map(() => false);
    function draw() {
      $("#fair-chk").innerHTML = I.map((it, i) => '<button class="chk' + (on[i] ? " on" : "") + '" data-i="' + i + '" aria-pressed="' + on[i] + '">' + T(it[0]) + "</button>").join("");
      $$("#fair-chk .chk").forEach((b) => b.addEventListener("click", () => { on[+b.dataset.i] = !on[+b.dataset.i]; draw(); $('#fair-chk .chk[data-i="' + b.dataset.i + '"]').focus(); }));
      const miss = I.filter((_, i) => !on[i]), n = I.length - miss.length, m = $("#fair-msg");
      if (!miss.length) m.innerHTML = "<b>✓ " + L("Comparación justa:", "Fair comparison:") + "</b> " + L("solo cambia el método. Mide las cuatro métricas a la vez, porque cada enfoque destaca en una distinta.", "only the method changes. Measure all four metrics together, because each approach shines on a different one.");
      else m.innerHTML = "<b>" + n + "/5</b> " + L("constantes. Si no fijas el resto:", "held constant. If you don't fix the rest:") + '<ul class="fair-w">' + miss.map((it) => "<li>" + T(it[1]) + "</li>").join("") + "</ul>";
    }
    onLang(draw); draw();
  }

  /* ---------- 08 · test ---------- */
  const Q = [
    { tag: "P1", q: "¿En qué orden se encadenan las capacidades de la navegación autónoma clásica?",
      o: ["Sensores → localización y mapa → planificación de la ruta → navegación y control.",
          "Sensores → planificación de la ruta → localización y mapa → navegación y control.",
          "Localización y mapa → sensores → navegación y control → planificación de la ruta.",
          "Planificación de la ruta → navegación y control → sensores → localización y mapa."], a: 0,
      why: "Percibir, saber dónde estás y cómo es el entorno, calcular la ruta y ejecutarla. Cada capacidad usa la salida de la anterior: sin una posición fiable no hay ruta útil." },
    { tag: "P1", q: "¿Qué es ROS2 dentro del software de un robot?",
      o: ["Un middleware: organiza el software en nodos que se comunican entre sí.",
          "Un sistema operativo de tiempo real que sustituye a Linux en el robot.",
          "Un algoritmo de búsqueda que calcula rutas sin colisiones para toda la flota.",
          "Un modelo de aprendizaje que decide la siguiente acción de cada robot."], a: 0,
      why: "Pese al nombre no es un sistema operativo: es una capa intermedia (sobre DDS) en la que los nodos se comunican por topics, servicios y acciones." },
    { tag: "P1", q: "En el behavior tree de Nav2, ¿qué hace un nodo fallback (?)?",
      o: ["Prueba sus hijos en orden hasta que uno tenga éxito o siga en ejecución.",
          "Ejecuta sus hijos en orden y se detiene en cuanto uno de ellos falla.",
          "Repite a su único hijo a una frecuencia fija, por ejemplo una vez por segundo.",
          "Ejecuta una acción concreta, como girar o esperar, y devuelve su resultado."], a: 0,
      why: "Fallback = alternativas: si A* falla, prueba a limpiar el mapa global; si toda la navegación falla, la raíz pasa a las recuperaciones. La secuencia (→) para al primer fallo y el decorador (1 Hz) modifica a un hijo." },
    { tag: "P2", q: "¿Por qué no basta con contar las vueltas de las ruedas, y cómo lo corrige SLAM?",
      o: ["Por la deriva acumulada; SLAM la corrige al reconocer una zona ya visitada (cierre de bucle).",
          "Porque las ruedas no miden distancias; SLAM las sustituye por un mapa de ocupación fijo cargado de antemano.",
          "Por el ruido del láser; SLAM lo elimina descartando todas las lecturas aisladas.",
          "Porque el robot es holónomo; SLAM añade sus dimensiones reales al cálculo de la ruta."], a: 0,
      why: "El deslizamiento y los cambios de carga acumulan error (drift). SLAM combina odometría y sensores, y al cerrar un bucle corrige la deriva de todo el recorrido." },
    { tag: "P2", q: "En un almacén con decenas de pasillos casi idénticos, ¿qué riesgo tiene SLAM?",
      o: ["Confundir un pasillo con otro y cerrar un bucle falso que deforma todo el mapa.",
          "Quedarse sin memoria, porque cada pasillo idéntico se guarda varias veces.",
          "No detectar las estanterías, porque el LiDAR no distingue superficies iguales.",
          "Planificar rutas más largas, porque A* no puede usar Manhattan allí."], a: 0,
      why: "Es el perceptual aliasing: lugares distintos producen la misma lectura. También baja la confianza de AMCL en pasillos largos y repetitivos (causa de recuperaciones en el experimento de Nav2)." },
    { tag: "P2", q: "En un mapa de ocupación, una celda con valor 0,5 significa que…",
      o: ["es desconocida: aún no hay evidencia de si está libre u ocupada.",
          "está medio ocupada: hay un obstáculo pequeño que ocupa la mitad.",
          "está inflada: es libre pero cercana a un obstáculo, con coste alto.",
          "la han visto dos sensores distintos y no se ponen de acuerdo."], a: 0,
      why: "Cada celda guarda la probabilidad de estar ocupada (0 libre, 0,5 desconocida, 1 obstáculo) y se actualiza con la regla de Bayes. Las celdas «infladas» son del mapa de costes de Nav2, no del mapa de ocupación." },
    { tag: "P2", q: "¿Qué diferencia a AMCL de SLAM en Nav2?",
      o: ["AMCL se localiza en un mapa ya construido con un filtro de partículas; no crea mapas.",
          "AMCL construye el mapa a partir del láser y SLAM solo se encarga de localizar al robot sobre él.",
          "AMCL planifica la ruta global y SLAM genera las órdenes de velocidad.",
          "Son lo mismo: AMCL es el nombre que recibe SLAM dentro de ROS2."], a: 0,
      why: "Cada partícula es una posición posible; se mueven con la odometría y sobreviven las que encajan con lo que mide el láser. El mapa estático lo construye SLAM (p. ej., SLAM Toolbox)." },
    { tag: "P2", q: "¿Qué condición debe cumplir la heurística h(n) para que A* garantice la ruta óptima?",
      o: ["Ser admisible: no sobreestimar nunca el coste real que queda.",
          "Ser siempre igual a cero, como en el algoritmo de Dijkstra.",
          "Sobreestimar un poco el coste, para llegar antes a la meta.",
          "Usar la distancia euclídea, porque es la más precisa."], a: 0,
      why: "Con h admisible A* es óptimo y, si además es consistente, no reabre nodos. Manhattan es admisible con 4 direcciones; la euclídea se usa con diagonales. Dijkstra (h = 0) también es óptimo, pero explora más." },
    { tag: "P5", q: "Un almacén con un robot por zona, distribución estable, operarios cerca y exigencia alta de explicar cada movimiento. ¿Qué enfoque encaja mejor?",
      o: ["Planificación clásica (A* con Nav2): óptima, trazable y fácil de depurar.",
          "Una política aprendida tipo PRIMAL, porque siempre escala mejor que planificar.",
          "Una arquitectura híbrida, porque combinar garantiza optimalidad y seguridad.",
          "Ninguno: con operarios cerca no se puede usar navegación autónoma."], a: 0,
      why: "Para un robot (o flotas pequeñas) en entornos estructurados y estables, con alta exigencia de explicabilidad y seguridad, la planificación clásica es la mejor elección. La seguridad física con personas va aparte (sensores, frenado, zonas)." },
    { tag: "P3", q: "En el pasillo, R1 va de P1 a P5 y R2 de P4 a P1, cada uno con su ruta A* más corta. ¿Qué pasa?",
      o: ["Entre t = 1 y t = 2 quieren intercambiarse P2 y P3: conflicto de arista.",
          "Nada: si cada ruta es óptima por separado, el conjunto también.",
          "Coinciden en P5 al final: conflicto de vértice en la meta de R1.",
          "A* detecta al otro robot y R2 se aparta solo al hueco N."], a: 0,
      why: "Coste 4 + 3 = 7, pero inválido: en t = 1 R1 está en P2 y R2 en P3, y ambos quieren pasar a la celda del otro. Rutas óptimas por separado pueden chocar: eso es MAPF." },
    { tag: "P3", q: "¿Por qué se dice que la planificación priorizada es incompleta?",
      o: ["Porque un mal orden de prioridad puede dejar sin solución un problema que sí la tenía.",
          "Porque solo planifica a los robots de mayor prioridad y deja quietos a los demás.",
          "Porque no usa A* en el nivel bajo, sino una búsqueda aleatoria que a veces no termina nunca.",
          "Porque necesita conocer de antemano todos los pedidos del día."], a: 0,
      why: "Cada robot se planifica una vez, tratando las rutas ya fijadas como obstáculos móviles: muy rápido, pero subóptimo e incompleto. En el pasillo, con R2 primero, R1 queda atrapado aunque existía solución (coste 9 con R1 primero)." },
    { tag: "P3", q: "¿Qué afirmación sobre CBS (Conflict-Based Search) es correcta?",
      o: ["Es completo y óptimo en suma de costes, pero su árbol crece rápido si hay muchos conflictos.",
          "Es rápido pero incompleto, porque depende del orden en que se planifican los robots.",
          "Explora a la vez el espacio conjunto de todas las posiciones posibles de todos los robots de la flota.",
          "Es una política aprendida que cada robot ejecuta con su observación local."], a: 0,
      why: "Dos niveles: un árbol de conflictos (alto) y A* por robot con restricciones (bajo). Es exponencial en el número de conflictos, no de robots: por eso sufre en pasillos estrechos y zonas densas." },
    { tag: "P3", q: "En MAPF, ¿qué mide el makespan?",
      o: ["El instante en que llega a su meta el último robot.",
          "La suma de los pasos de todos los robots hasta su meta.",
          "El número de conflictos que hubo que resolver en el árbol.",
          "El tiempo que tarda el ordenador en calcular el plan."], a: 0,
      why: "Son las dos funciones de coste habituales: makespan (cuándo termina el último) y suma de costes (pasos de todos). En el pasillo con R1 primero: makespan 5 y suma 9." },
    { tag: "P4", q: "¿Cómo combina PRIMAL el aprendizaje por imitación y por refuerzo?",
      o: ["En cada episodio se decide al azar si es de imitación o de refuerzo.",
          "Primero imita al experto y, cuando termina esa fase, pasa a refuerzo.",
          "Cada robot elige un tipo de aprendizaje según su prioridad en la flota.",
          "Usa refuerzo para planificar y la imitación solo para detectar conflictos."], a: 0,
      why: "No son fases sucesivas: el tipo se sortea al empezar cada episodio. La imitación (del experto ODrM*) da una base para no chocar y el refuerzo (A3C) refina la cooperación." },
    { tag: "P4", q: "Si la recompensa solo premia llegar pronto a la meta, ¿qué comportamiento aparece y cómo se corrige?",
      o: ["Egoísta: llega y se queda quieto en su meta aunque bloquee a otros; se penaliza el bloqueo.",
          "Prudente: el robot avanza muy despacio para no chocar; se aumenta la recompensa por llegar.",
          "Aleatorio: el robot se mueve sin rumbo fijo por el almacén; se sustituye el refuerzo por un planificador central.",
          "Ninguno: con esa recompensa la flota ya coopera, porque todos quieren llegar antes."], a: 0,
      why: "Quedarse sobre la meta maximiza su propia recompensa pero frena a la flota. En PRIMAL hay bloqueo si otro robot se retrasa 10 pasos o más (medido con A* quitando hipotéticamente a cada robot)." },
    { tag: "P4", q: "Una política entrenada en un almacén se despliega en otro con otra distribución y otros pedidos. ¿Qué cabe esperar?",
      o: ["Puede fallar o comportarse de forma imprevista: quizá haya que reentrenarla.",
          "Funcionará igual, porque solo usa información local.",
          "Mejorará: al imitar al experto supera lo que el experto sabe.",
          "Será óptima, porque el refuerzo garantiza la mejor ruta en cualquier mapa."], a: 0,
      why: "Las políticas aprendidas tienen límites de generalización: son fiables en situaciones parecidas al entrenamiento. Entrenar con más variedad lo reduce, no lo elimina; y la imitación solo enseña lo que el experto sabe resolver." },
    { tag: "P5", q: "Según la aclaración del profesorado, ¿qué afirmación es correcta?",
      o: ["La trayectoria óptima minimiza el coste fijado, que no tiene por qué ser la distancia.",
          "La planificación clásica no es IA: la inteligencia artificial empieza cuando el robot aprende de los datos.",
          "Un plan clásico no puede adaptarse a cambios: hay que sustituirlo por aprendizaje.",
          "Combinar planificación y aprendizaje garantiza la optimalidad y la seguridad física."], a: 0,
      why: "La planificación clásica también es IA; la óptima minimiza el criterio de coste (tiempo, zonas lentas…); la planificación se adapta replanificando; y combinar no garantiza optimalidad ni seguridad física." },
    { tag: "P5", q: "Amazon y Locus usan arquitecturas híbridas (coordinación central + autonomía local). ¿Qué se puede afirmar?",
      o: ["Aprovechan ambos enfoques, pero suman costes y no garantizan la seguridad física.",
          "Son siempre óptimas, porque la capa central corrige cualquier error de la capa local.",
          "Eliminan la necesidad de sensores de seguridad, porque el plan central evita colisiones.",
          "Solo sirven para flotas pequeñas; con miles de robots hay que aprender sin planificar."], a: 0,
      why: "Una capa central reparte tareas y fija el plan; una local reacciona rápido. Pero combinar no garantiza automáticamente optimalidad ni seguridad física (que depende de sensores, frenado y zonas restringidas) y añade complejidad de integración." },
    { tag: "P6", q: "Para comparar CBS con PRIMAL en un almacén, ¿qué deberías mantener constante?",
      o: ["Mapa y resolución, nº de robots, pares origen-destino, reglas de movimiento y métricas.",
          "Solo el número de robots; el resto puede cambiar porque no afecta al resultado.",
          "El tiempo de cómputo, dándole a CBS exactamente el mismo tiempo que tardó PRIMAL en entrenarse.",
          "Nada: cada método debe probarse en el escenario que mejor le va."], a: 0,
      why: "Para que solo cambie el método: geometría y resolución del mapa, número de robots, pares origen-destino, reglas de movimiento y colisión, y las mismas métricas (suma de costes, makespan, tasa de éxito y tiempo de cómputo)." },
    { tag: "P6", q: "Amazon informa de que DeepFleet reduce en torno a un 10 % los tiempos de desplazamiento. ¿Cómo debe interpretarlo otra organización?",
      o: ["Con cautela: aprende de datos de Amazon y predice; no sustituye la coordinación.",
          "Como un resultado universal: el 10 % se obtendrá en cualquier almacén.",
          "Como prueba definitiva de que el aprendizaje ya no necesita ninguna planificación central en el almacén.",
          "Como un benchmark público, comparable con los resultados de Ocado."], a: 0,
      why: "Se entrenó y evaluó con datos reales de los centros de Amazon: refleja cómo trabajan ellos y puede generalizar mal a otros almacenes, volúmenes o tareas. Además, ni Amazon ni Ocado publican protocolos de ensayo comparables." }
  ];
  const QEN = [
    { q: "In what order are the capabilities of classical autonomous navigation chained?",
      o: ["Sensors → localisation and map → route planning → navigation and control.",
          "Sensors → route planning → localisation and map → navigation and control.",
          "Localisation and map → sensors → navigation and control → route planning.",
          "Route planning → navigation and control → sensors → localisation and map."],
      why: "Perceive, work out where you are and what the surroundings are like, compute the route and carry it out. Each capability uses the previous one's output: without a reliable position there's no useful route." },
    { q: "What is ROS2 within a robot's software?",
      o: ["Middleware: it organises the software into nodes that talk to each other.",
          "A real-time operating system that replaces Linux on board the robot.",
          "A search algorithm that computes collision-free routes for the whole fleet.",
          "A learning model that decides each robot's next action."],
      why: "Despite the name it isn't an operating system: it's an intermediate layer (on top of DDS) where nodes communicate through topics, services and actions." },
    { q: "In Nav2's behaviour tree, what does a fallback node (?) do?",
      o: ["It tries its children in order until one succeeds or is still running.",
          "It runs its children in order and stops as soon as one of them fails.",
          "It repeats its single child at a fixed rate, for example once a second.",
          "It carries out a concrete action, such as spinning or waiting, and returns the result."],
      why: "Fallback = alternatives: if A* fails, it tries clearing the global map; if the whole navigation branch fails, the root moves on to recoveries. A sequence (→) stops at the first failure and a decorator (1 Hz) modifies a child." },
    { q: "Why isn't counting wheel turns enough, and how does SLAM fix it?",
      o: ["Accumulated drift; SLAM corrects it on recognising an area it has already visited (loop closure).",
          "Wheels don't measure distance; SLAM replaces them with a fixed occupancy map loaded in advance from disk.",
          "Laser noise; SLAM removes it by discarding every isolated reading.",
          "The robot is holonomic; SLAM adds its real dimensions to the route calculation."],
      why: "Slipping and load changes accumulate error (drift). SLAM combines odometry and sensors, and closing a loop corrects the drift over the whole route." },
    { q: "In a warehouse with dozens of near-identical aisles, what's the risk for SLAM?",
      o: ["Mistaking one aisle for another and closing a false loop that warps the whole map.",
          "Running out of memory, because each identical aisle is stored several times in the map.",
          "Failing to detect the shelves, because LiDAR can't tell identical surfaces apart.",
          "Planning longer routes, because A* can't use Manhattan there."],
      why: "That's perceptual aliasing: different places give the same reading. It also lowers AMCL's confidence in long, repetitive aisles (a cause of recoveries in the Nav2 experiment)." },
    { q: "In an occupancy map, a cell with value 0.5 means that…",
      o: ["it's unknown: there's no evidence yet of whether it's free or occupied.",
          "it's half occupied: there's a small obstacle taking up half of the cell.",
          "it's inflated: free but close to an obstacle, with a high cost.",
          "two different sensors have seen it and they disagree."],
      why: "Each cell stores the probability of being occupied (0 free, 0.5 unknown, 1 obstacle) and is updated with Bayes' rule. “Inflated” cells belong to Nav2's costmap, not the occupancy map." },
    { q: "What sets AMCL apart from SLAM in Nav2?",
      o: ["AMCL locates the robot on an existing map with a particle filter; it doesn't build maps.",
          "AMCL builds the map from the laser and SLAM only takes care of locating the robot on it.",
          "AMCL plans the global route and SLAM generates the velocity commands.",
          "They're the same: AMCL is SLAM's name inside ROS2."],
      why: "Each particle is a possible position; they move with odometry and the ones that match what the laser measures survive. SLAM builds the static map (e.g. SLAM Toolbox)." },
    { q: "What condition must the heuristic h(n) meet for A* to guarantee the optimal route?",
      o: ["Be admissible: never overestimate the real cost that remains.",
          "Always be zero, as in Dijkstra's algorithm.",
          "Overestimate the cost a little, to reach the goal sooner.",
          "Use the Euclidean distance, because it's more accurate."],
      why: "With an admissible h, A* is optimal and, if h is also consistent, it never reopens nodes. Manhattan is admissible with 4 directions; Euclidean is used with diagonals. Dijkstra (h = 0) is optimal too, but explores more." },
    { q: "A warehouse with one robot per zone, a stable layout, staff nearby and a strict need to explain every move. Which approach fits best?",
      o: ["Classical planning (A* with Nav2): optimal, traceable and easy to debug.",
          "A PRIMAL-style learned policy, because it always scales better than planning.",
          "A hybrid architecture, because combining guarantees optimality and safety.",
          "None: autonomous navigation can't be used with staff nearby."],
      why: "For one robot (or small fleets) in structured, stable environments, with strict explainability and safety requirements, classical planning is the best choice. Physical safety around people is handled separately (sensors, braking, zones)." },
    { q: "In the corridor, R1 goes from P1 to P5 and R2 from P4 to P1, each on its shortest A* route. What happens?",
      o: ["Between t = 1 and t = 2 they try to swap P2 and P3: an edge conflict.",
          "Nothing: if each route is optimal on its own, so is the whole.",
          "They meet in P5 at the end: a vertex conflict at R1's goal.",
          "A* detects the other robot and R2 moves aside into gap N on its own."],
      why: "Cost 4 + 3 = 7, but invalid: at t = 1 R1 is in P2 and R2 in P3, and both want to move into the other's cell. Routes that are optimal on their own can collide: that's MAPF." },
    { q: "Why is prioritised planning said to be incomplete?",
      o: ["A bad priority order can leave a solvable problem with no solution.",
          "It only plans the highest-priority robots and leaves the rest standing still.",
          "It doesn't use A* at the low level, but a random search that sometimes never ends.",
          "It needs to know all the day's orders in advance."],
      why: "Each robot is planned once, treating routes already fixed as moving obstacles: very fast, but suboptimal and incomplete. In the corridor, with R2 first, R1 is trapped even though a solution existed (cost 9 with R1 first)." },
    { q: "Which statement about CBS (Conflict-Based Search) is correct?",
      o: ["It's complete and optimal in sum of costs, but its tree grows fast when there are many conflicts.",
          "It's fast but incomplete, because it depends on the order in which robots are planned.",
          "It explores at once the joint space of every possible position of every robot in the fleet.",
          "It's a learned policy that each robot runs on its local observation."],
      why: "Two levels: a conflict tree (high) and A* per robot with constraints (low). It's exponential in the number of conflicts, not robots: that's why it struggles in narrow aisles and dense areas." },
    { q: "In MAPF, what does makespan measure?",
      o: ["The moment the last robot reaches its goal.",
          "The sum of all the robots' steps to their goals.",
          "The number of conflicts resolved in the tree.",
          "The time the computer takes to compute the plan."],
      why: "These are the two usual cost functions: makespan (when the last one finishes) and sum of costs (everyone's steps). In the corridor with R1 first: makespan 5 and sum 9." },
    { q: "How does PRIMAL combine imitation and reinforcement learning?",
      o: ["Each episode is randomly chosen to be imitation or reinforcement.",
          "First it imitates the expert and, once that phase ends, moves on to reinforcement.",
          "Each robot picks a type of learning according to its priority in the fleet.",
          "It uses reinforcement for planning and imitation only to detect conflicts."],
      why: "They aren't successive phases: the type is drawn at the start of each episode. Imitation (of the ODrM* expert) gives a baseline for avoiding collisions and reinforcement (A3C) refines cooperation." },
    { q: "If the reward only pays for reaching the goal quickly, what behaviour appears and how is it fixed?",
      o: ["Selfish: it arrives and sits on its goal even if it blocks others; blocking is penalised.",
          "Cautious: the robot moves very slowly to avoid collisions; the reward for arriving is increased.",
          "Random: the robot wanders aimlessly around the warehouse; reinforcement is replaced by a central planner.",
          "None: with that reward the fleet already cooperates, because they all want to arrive sooner."],
      why: "Sitting on its goal maximises its own reward but holds up the fleet. In PRIMAL it counts as blocking if another robot is delayed 10 steps or more (measured with A* by hypothetically removing each robot)." },
    { q: "A policy trained in one warehouse is deployed in another with a different layout and different orders. What should you expect?",
      o: ["It may fail or behave unexpectedly: it may need retraining.",
          "It'll work the same, because it only uses local information.",
          "It'll improve: by imitating the expert it outdoes what the expert knows.",
          "It'll be optimal, because reinforcement guarantees the best route on any map."],
      why: "Learned policies have limited generalisation: they're reliable in situations similar to training. Training on more variety reduces this, it doesn't remove it; and imitation only teaches what the expert can solve." },
    { q: "According to the teaching staff's clarification, which statement is correct?",
      o: ["The optimal trajectory minimises the chosen cost, which needn't be distance.",
          "Classical planning isn't AI: artificial intelligence starts when the robot learns from data.",
          "A classical plan can't adapt to changes: it has to be replaced by learning.",
          "Combining planning and learning guarantees optimality and physical safety."],
      why: "Classical planning is AI too; the optimal route minimises the cost criterion (time, slow zones…); planning adapts by replanning; and combining guarantees neither optimality nor physical safety." },
    { q: "Amazon and Locus use hybrid architectures (central coordination + local autonomy). What can be said?",
      o: ["They draw on both approaches, but add up costs and don't guarantee physical safety.",
          "They're always optimal, because the central layer corrects any mistake by the local one.",
          "They remove the need for safety sensors, because the central plan prevents collisions.",
          "They only suit small fleets; with thousands of robots you must learn without planning."],
      why: "A central layer hands out tasks and sets the plan; a local one reacts quickly. But combining doesn't automatically guarantee optimality or physical safety (which depends on sensors, braking and restricted zones) and adds integration complexity." },
    { q: "To compare CBS with PRIMAL in a warehouse, what should you hold constant?",
      o: ["Map and resolution, number of robots, start–goal pairs, movement rules and metrics.",
          "Only the number of robots; the rest can change because it doesn't affect the result.",
          "Compute time, giving CBS exactly the same time that PRIMAL took to train.",
          "Nothing: each method should be tested in the scenario that suits it best."],
      why: "So that only the method changes: map geometry and resolution, number of robots, start–goal pairs, movement and collision rules, and the same metrics (sum of costs, makespan, success rate and compute time)." },
    { q: "Amazon reports that DeepFleet cuts travel times by around 10%. How should another organisation read this?",
      o: ["With caution: it learns from Amazon's data and predicts; it doesn't replace coordination.",
          "As a universal result: the 10% will be achieved in any warehouse.",
          "As definitive proof that learning no longer needs any central planning in the warehouse.",
          "As a public benchmark, comparable with Ocado's results."],
      why: "It was trained and evaluated on real data from Amazon's centres: it reflects how they work and may generalise poorly to other warehouses, volumes or tasks. Also, neither Amazon nor Ocado publishes comparable test protocols." }
  ];
  QEN.forEach((e, i) => { Q[i].en = e; });

  alts(); onLang(alts);
  pipe();
  bt();
  occ();
  amcl();
  astar();
  corr();
  primal();
  crit();
  choose();
  fair();
  if (window.mountQuiz) window.mountQuiz($("#quiz-host"), Q, "pec2-s1-quiz-v1");
})();
