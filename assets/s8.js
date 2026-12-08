/* S8 · Aprendizaje federado y privacidad — widgets y test */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Idioma: ES (coma decimal) o EN (punto decimal).
  const EN = () => document.documentElement.getAttribute("data-lang") === "en";
  const L = (es, en) => (EN() ? en : es);
  const onLang = (fn) => document.addEventListener("langchange", fn);
  // 0.40 → "0,4" (ES) / "0.4" (EN): redondea a d decimales y quita ceros finales.
  const num = (v, d = 2) => {
    let s = (Math.round(v * Math.pow(10, d)) / Math.pow(10, d)).toFixed(d);
    if (d > 0) s = s.replace(/0+$/, "").replace(/\.$/, "");
    if (s === "-0") s = "0";
    return EN() ? s : s.replace(".", ",");
  };
  const fix = (v, d) => { let s = Math.abs(v).toFixed(d); if (+s !== 0 && v < 0) s = "−" + s; return EN() ? s : s.replace(".", ","); };
  const signed = (v, d = 1) => (v < 0 ? "−" : "+") + fix(Math.abs(v), d);
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const lerp = (a, b, t) => a + (b - a) * t;
  const cssVar = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const SUB = "₀₁₂₃₄₅₆₇₈₉";
  const sub = (n) => String(n).split("").map((d) => SUB[+d]).join("");
  const NS = "http://www.w3.org/2000/svg";

  function S(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  // Texto SVG en los dos idiomas (clases l-es / l-en).
  function T(parent, x, y, es, en, cls, anchor) {
    const mk = (txt, extra) => {
      const t = S("text", { x, y, "text-anchor": anchor || "middle", class: ((cls || "") + extra).trim() }, parent);
      t.textContent = txt;
      return t;
    };
    if (en == null || en === es) return mk(es, "");
    mk(es, " l-es");
    return mk(en, " l-en");
  }
  function onVisible(el, cb, th) {
    if (!el) return;
    if (!("IntersectionObserver" in window)) { cb(); return; }
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) { io.disconnect(); cb(); } });
    }, { threshold: th || 0.35 });
    io.observe(el);
  }
  function watchVisible(el, cb) {
    if (!("IntersectionObserver" in window)) { cb(true); return; }
    new IntersectionObserver((es) => es.forEach((e) => cb(e.isIntersecting)), { threshold: 0.1 }).observe(el);
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function gauss(rng) {
    return () => { let u = 0; while (!u) u = rng(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng()); };
  }
  function hex(c) {
    c = c.replace("#", "");
    if (c.length === 3) c = c.split("").map((x) => x + x).join("");
    const n = parseInt(c, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  // Paquete que viaja por una línea (SMIL). Con movimiento reducido queda quieto a mitad de camino.
  function packet(svg, cls, x1, y1, x2, y2, dur, offset, square) {
    const el = square
      ? S("rect", { x: -3.5, y: -3.5, width: 7, height: 7, rx: 1.5, class: cls }, svg)
      : S("circle", { r: 3.8, class: cls }, svg);
    if (RM) { el.setAttribute("transform", "translate(" + (x1 + x2) / 2 + "," + (y1 + y2) / 2 + ")"); return; }
    S("animateMotion", { dur: dur + "s", begin: -offset + "s", repeatCount: "indefinite", path: "M" + x1 + " " + y1 + " L" + x2 + " " + y2 }, el);
  }
  function db(svg, x, y) {
    S("path", { d: "M" + (x - 6) + " " + (y + 3) + " v9 a6 3 0 0 0 12 0 v-9", class: "s-db" }, svg);
    S("ellipse", { cx: x, cy: y + 3, rx: 6, ry: 3, class: "s-db" }, svg);
  }

  /* ---------- 01 · tres paradigmas ---------- */
  function paradigms() {
    $$(".para").forEach((fig) => {
      const kind = fig.dataset.p;
      const svg = S("svg", { viewBox: "0 0 220 128", "aria-hidden": "true" });
      fig.querySelector(".para-vis").appendChild(svg);
      const SX = 110, SY = 34, CY = 90, XS = [40, 110, 180];
      const COL = ["var(--accent)", "var(--up)", "var(--warn)"];
      // enlaces
      if (kind === "cen") XS.forEach((x) => S("line", { x1: x, y1: CY, x2: SX, y2: SY, class: "s-link" }, svg));
      if (kind === "fed") XS.forEach((x) => {
        S("line", { x1: x - 5, y1: CY, x2: SX - 5, y2: SY, class: "s-link" }, svg);
        S("line", { x1: x + 5, y1: CY, x2: SX + 5, y2: SY, class: "s-link" }, svg);
      });
      // servidor
      const g = S("g", {}, svg);
      if (kind === "iso") g.setAttribute("opacity", ".3");
      const sr = S("rect", { x: 66, y: 6, width: 88, height: 28, rx: 8, class: "s-srv" }, g);
      if (kind === "iso") sr.setAttribute("stroke-dasharray", "4 3");
      T(g, kind === "cen" ? 103 : 110, 24, "Servidor", "Server", "s-t");
      if (kind === "cen") S("circle", { cx: 141, cy: 20, r: 6, class: "s-model" }, svg);
      if (kind === "fed") S("circle", { cx: 141, cy: 20, r: 6, class: "s-model" }, svg);
      // paquetes
      if (kind === "cen") {
        XS.forEach((x, i) => packet(svg, "s-data", x, CY, SX, SY, 2.4, i * 0.8, true));
        T(svg, 34, 60, "datos", "data", "s-ld");
      }
      if (kind === "fed") {
        XS.forEach((x, i) => {
          packet(svg, "s-w", SX - 5, SY, x - 5, CY, 2.4, i * 0.5);
          packet(svg, "s-dw", x + 5, CY, SX + 5, SY, 2.4, 1.2 + i * 0.5);
        });
        T(svg, 40, 60, "w ↓", null, "s-lw");
        T(svg, 184, 60, "Δw ↑", null, "s-lu");
      }
      if (kind === "iso") T(svg, 110, 60, "sin colaboración", "no collaboration", "s-st");
      // clientes
      XS.forEach((x, i) => {
        S("rect", { x: x - 28, y: CY, width: 56, height: 32, rx: 7, class: "s-cli" }, svg);
        db(svg, x - 12, CY + 9);
        if (kind === "fed") { const t = S("text", { x: x - 12, y: CY + 30, "text-anchor": "middle", class: "s-lock" }, svg); t.textContent = "🔒"; }
        if (kind !== "cen") {
          const c = S("circle", { cx: x + 12, cy: CY + 16, r: 6.5, class: "s-model" }, svg);
          if (kind === "iso") c.setAttribute("style", "fill:" + COL[i]);
        }
      });
    });
  }

  /* ---------- 02 · animación de una ronda ---------- */
  function round() {
    const box = $("#round"); if (!box) return;
    const svg = $("#rd-svg"), steps = $$("#rd-steps li"), tEl = $("#rd-t"), spark = $("#rd-spark"), btn = $("#rd-play");
    const SX = 210, SY = 50, CY = 164, XS = [60, 160, 260, 360], NK = [120, 300, 80, 200];
    const RC = 2 * Math.PI * 6.5;
    const cl = XS.map((x, i) => {
      const link = S("line", { x1: SX, y1: SY, x2: x, y2: CY, class: "s-link" }, svg);
      return { x, link };
    });
    const srv = S("rect", { x: 150, y: 6, width: 120, height: 44, rx: 11, class: "s-srv" }, svg);
    T(svg, SX, 25, "Servidor", "Server", "s-t");
    const wl = S("text", { x: SX, y: 42, "text-anchor": "middle", class: "s-wt" }, svg);
    cl.forEach((c, i) => {
      c.rect = S("rect", { x: c.x - 44, y: CY, width: 88, height: 60, rx: 10, class: "s-cli" }, svg);
      T(svg, c.x - 8, CY + 19, "Cliente " + (i + 1), "Client " + (i + 1), "s-t");
      T(svg, c.x, CY + 35, "n" + sub(i + 1) + " = " + NK[i], null, "s-st");
      T(svg, c.x, CY + 51, "D" + sub(i + 1) + " 🔒", null, "s-st");
      S("circle", { cx: c.x + 32, cy: CY + 14, r: 6.5, class: "s-ring0" }, svg);
      c.ring = S("circle", { cx: c.x + 32, cy: CY + 14, r: 6.5, class: "s-ring", "stroke-dasharray": RC.toFixed(1), "stroke-dashoffset": RC.toFixed(1), transform: "rotate(-90 " + (c.x + 32) + " " + (CY + 14) + ")" }, svg);
      c.down = S("g", { class: "s-pk", opacity: 0 }, svg);
      S("circle", { r: 10, class: "s-w" }, c.down);
      T(c.down, 0, 3.5, "w", null, "s-pkt");
      c.up = S("g", { class: "s-pk", opacity: 0 }, svg);
      S("circle", { r: 11, class: "s-dw" }, c.up);
      T(c.up, 0, 3.5, "Δw", null, "s-pkt");
    });
    const D = RM ? 1700 : 1150;
    let playing = !RM, vis = false, t0 = null, elapsed = 0, raf = 0, shown = -1, lastAgg = 0;
    const loss = [];
    const lossAt = (r) => 0.12 + 0.85 * Math.exp(-0.32 * (r - 1));
    function pushSpark(r) {
      loss.push(lossAt(r)); if (loss.length > 10) loss.shift();
      spark.innerHTML = loss.map((v) => '<i style="height:' + Math.round(3 + 23 * v / 0.97) + 'px"></i>').join("");
    }
    function draw(r, ph, p) {
      if (r !== shown) { shown = r; tEl.textContent = r; }
      const skip = (r + 2) % 4;
      cl.forEach((c, i) => {
        const sel = i !== skip;
        c.rect.classList.toggle("off", !sel);
        c.link.classList.toggle("off", !sel);
        c.rect.classList.toggle("on", sel && ph === 1);
        const e = RM ? 1 : ease(p);
        if (sel && ph === 0) {
          c.down.setAttribute("opacity", 1);
          c.down.setAttribute("transform", "translate(" + lerp(SX, c.x, e) + "," + lerp(SY, CY, e) + ")");
        } else c.down.setAttribute("opacity", 0);
        if (sel && ph === 2) {
          c.up.setAttribute("opacity", 1);
          c.up.setAttribute("transform", "translate(" + lerp(c.x, SX, e) + "," + lerp(CY, SY, e) + ")");
        } else c.up.setAttribute("opacity", 0);
        const prog = !sel ? 0 : ph === 0 ? 0 : ph === 1 ? (RM ? 1 : p) : 1;
        c.ring.setAttribute("stroke-dashoffset", (RC * (1 - prog)).toFixed(1));
        c.ring.style.opacity = sel ? 1 : 0;
      });
      steps.forEach((li, i) => li.classList.toggle("on", i === ph));
      srv.classList.toggle("pulse", ph === 3);
      const agg = ph === 3 && p > 0.45;
      wl.textContent = "w" + sub(agg ? r + 1 : r);
      if (agg && lastAgg !== r) { lastAgg = r; pushSpark(r + 1); }
    }
    function frame(now) {
      if (t0 == null) t0 = now - elapsed;
      elapsed = now - t0;
      const tot = elapsed / D, k = Math.floor(tot);
      draw(1 + Math.floor(k / 4), k % 4, tot - k);
      raf = requestAnimationFrame(frame);
    }
    function sync() {
      cancelAnimationFrame(raf);
      if (playing && vis) { t0 = null; raf = requestAnimationFrame(frame); }
    }
    function label() { btn.textContent = playing ? L("⏸ Pausa", "⏸ Pause") : L("▶ Reproducir", "▶ Play"); }
    btn.addEventListener("click", () => { playing = !playing; label(); sync(); });
    onLang(label);
    pushSpark(1);
    draw(1, 0, 0);
    label();
    watchVisible(box, (v) => { vis = v; sync(); });
  }

  /* ---------- 02 · calculadora FedAvg ---------- */
  function fedavg() {
    const box = $("#fa"); if (!box) return;
    const rows = $("#fa-rows"), line = $("#fa-line"), calc = $("#fa-calc"), bC = $("#fa-c");
    const NAMES = ["A", "B", "C"];
    const EX = [{ n: 100, w: 0.4, on: true }, { n: 300, w: 0.8, on: true }, { n: 200, w: 0.2, on: false }];
    let st = EX.map((c) => Object.assign({}, c));
    const els = NAMES.map((nm, k) => {
      const r = document.createElement("div");
      r.className = "fa-row c" + k;
      r.innerHTML =
        '<span class="fa-name">' + nm + "</span>" +
        '<label><span class="math">n<sub>' + nm + '</sub></span><input type="range" min="10" max="500" step="10" aria-label="n ' + nm + '"></label><b class="num"></b>' +
        '<label><span class="math">w<sub>' + nm + '</sub></span><input type="range" min="0" max="1" step="0.05" aria-label="w ' + nm + '"></label><b class="num"></b>';
      rows.appendChild(r);
      const [iN, iW] = $$("input", r), [vN, vW] = $$("b", r);
      iN.addEventListener("input", () => { st[k].n = +iN.value; render(); });
      iW.addEventListener("input", () => { st[k].w = +iW.value; render(); });
      const dot = document.createElement("div");
      dot.className = "fa-dot c" + k;
      line.appendChild(dot);
      return { r, iN, iW, vN, vW, dot };
    });
    const mAvg = document.createElement("div"); mAvg.className = "fa-mk avg"; mAvg.innerHTML = "<span></span>";
    const mFed = document.createElement("div"); mFed.className = "fa-mk fed"; mFed.innerHTML = "<span></span>";
    line.appendChild(mAvg); line.appendChild(mFed);
    function render() {
      const act = st.map((c, k) => Object.assign({ k }, c)).filter((c) => c.on);
      const n = act.reduce((s, c) => s + c.n, 0);
      const sw = act.reduce((s, c) => s + c.n * c.w, 0);
      const fed = sw / n, avg = act.reduce((s, c) => s + c.w, 0) / act.length;
      els.forEach((e, k) => {
        const c = st[k];
        e.r.classList.toggle("hide", !c.on);
        e.iN.value = c.n; e.iW.value = c.w;
        e.vN.textContent = c.n; e.vW.textContent = num(c.w, 2);
        e.dot.style.display = c.on ? "" : "none";
        const d = 12 + 26 * Math.sqrt(c.n / 500);
        e.dot.style.width = e.dot.style.height = d + "px";
        e.dot.style.left = c.w * 100 + "%";
        e.dot.title = NAMES[k] + ": n = " + c.n + ", w = " + num(c.w, 2);
      });
      mAvg.style.left = avg * 100 + "%";
      mFed.style.left = fed * 100 + "%";
      mAvg.firstChild.textContent = L("media simple ", "simple mean ") + num(avg, 3);
      mFed.firstChild.textContent = "FedAvg " + num(fed, 3);
      const terms = act.map((c) => c.n + " × " + num(c.w, 2)).join(" + ");
      calc.innerHTML = "(" + terms + ") / " + n + " = " + num(sw, 2) + " / " + n + " = <b>" + num(fed, 3) + "</b>" +
        '<br><small class="muted">' + L("media simple", "simple mean") + " = (" + act.map((c) => num(c.w, 2)).join(" + ") + ") / " + act.length + " = " + num(avg, 3) + "</small>";
      bC.textContent = st[2].on ? L("− Quitar cliente C", "− Remove client C") : L("+ Añadir cliente C", "+ Add client C");
    }
    $("#fa-ex").addEventListener("click", () => { st = EX.map((c) => Object.assign({}, c)); render(); });
    bC.addEventListener("click", () => { st[2].on = !st[2].on; render(); });
    onLang(render);
    render();
  }

  /* ---------- 02 · cross-device: participación parcial ---------- */
  function devgrid() {
    const g = $("#devgrid"); if (!g) return;
    const cells = [];
    for (let i = 0; i < 36; i++) { const c = document.createElement("i"); g.appendChild(c); cells.push(c); }
    const rng = mulberry32(7);
    function tick() {
      cells.forEach((c) => (c.className = ""));
      const idx = cells.map((_, i) => i).sort(() => rng() - 0.5);
      idx.slice(0, 7).forEach((i) => (cells[i].className = "on"));
      idx.slice(7, 11).forEach((i) => (cells[i].className = "off"));
    }
    tick();
    if (RM) return;
    let timer = 0;
    watchVisible(g, (v) => { clearInterval(timer); if (v) timer = setInterval(tick, 1300); });
  }

  /* ---------- 03 · deriva de clientes (Non-IID) ---------- */
  function drift() {
    const box = $("#drift"); if (!box) return;
    const svg = $("#dr-svg"), eIn = $("#dr-e"), eV = $("#dr-ev"), msg = $("#dr-msg"), read = $("#dr-read");
    const COL = ["var(--accent)", "var(--up)", "var(--down)"];
    const P = [0.3, 0.3, 0.4], W0 = [30, 228], ROUNDS = 14;
    const A = (th, a, b) => { const c = Math.cos(th), s = Math.sin(th); return { th, a, b, M: [[a * c * c + b * s * s, (a - b) * c * s], [(a - b) * c * s, a * s * s + b * c * c]] }; };
    const SETS = {
      non: [{ c: [70, 62], ...A(3.02, 0.32, 0.05) }, { c: [345, 70], ...A(1.84, 0.32, 0.05) }, { c: [215, 218], ...A(1.99, 0.32, 0.05) }],
      iid: [{ c: [205, 112], ...A(0, 0.16, 0.12) }, { c: [222, 126], ...A(1, 0.16, 0.12) }, { c: [198, 130], ...A(2, 0.16, 0.12) }]
    };
    const mv = (M, v) => [M[0][0] * v[0] + M[0][1] * v[1], M[1][0] * v[0] + M[1][1] * v[1]];
    function optimum(cs) {
      const H = [[0, 0], [0, 0]], g = [0, 0];
      cs.forEach((c, k) => {
        for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) H[i][j] += P[k] * c.M[i][j];
        const Ac = mv(c.M, c.c); g[0] += P[k] * Ac[0]; g[1] += P[k] * Ac[1];
      });
      const det = H[0][0] * H[1][1] - H[0][1] * H[1][0];
      return mv([[H[1][1] / det, -H[0][1] / det], [-H[1][0] / det, H[0][0] / det]], g);
    }
    function localPath(c, w, E) {
      const pts = [w.slice()]; let v = w.slice();
      for (let e = 0; e < E; e++) { const d = mv(c.M, [v[0] - c.c[0], v[1] - c.c[1]]); v = [v[0] - d[0], v[1] - d[1]]; pts.push(v.slice()); }
      return pts;
    }
    let mode = "non", E = +eIn.value, token = 0, last = null;
    let gStatic, gPaths, trail, gdot, opt, d0;
    function build() {
      svg.innerHTML = "";
      const cs = SETS[mode];
      opt = optimum(cs);
      d0 = Math.hypot(W0[0] - opt[0], W0[1] - opt[1]);
      gStatic = S("g", {}, svg);
      cs.forEach((c, k) => {
        [60, 260].forEach((lv) => S("ellipse", {
          cx: c.c[0], cy: c.c[1], rx: Math.sqrt(lv / c.a).toFixed(1), ry: Math.sqrt(lv / c.b).toFixed(1),
          transform: "rotate(" + (c.th * 180 / Math.PI).toFixed(1) + " " + c.c[0] + " " + c.c[1] + ")",
          class: "d-ell", style: "stroke:" + COL[k]
        }, gStatic));
        const x = S("text", { x: c.c[0], y: c.c[1] + 5, "text-anchor": "middle", style: "fill:" + COL[k] + ";font-size:15px;font-weight:800" }, gStatic);
        x.textContent = "✕";
      });
      const st = S("text", { x: opt[0], y: opt[1] + 8, "text-anchor": "middle", class: "d-star" }, gStatic);
      st.textContent = "★";
      gPaths = S("g", {}, svg);
      trail = S("polyline", { points: W0.join(","), class: "d-trail" }, svg);
      gdot = S("circle", { cx: W0[0], cy: W0[1], r: 6, class: "d-g" }, svg);
    }
    function setRead(r, w) {
      const d = Math.hypot(w[0] - opt[0], w[1] - opt[1]) / d0;
      read.textContent = L("Ronda ", "Round ") + r + L(" · distancia a ★: ", " · distance to ★: ") + Math.round(d * 100) + (EN() ? "%" : " %");
      return d;
    }
    function setMsg(d) {
      if (d == null) { msg.textContent = L("Cada cliente da varios pasos hacia su propio óptimo (✕); luego el servidor promedia.", "Each client takes several steps towards its own optimum (✕); then the server averages."); return; }
      if (mode === "iid") msg.innerHTML = L("<b>IID:</b> todos tiran hacia el mismo sitio, así que la media avanza recta hacia ★ en pocas rondas.", "<b>IID:</b> everyone pulls towards the same place, so the average heads straight for ★ in a few rounds.");
      else if (d > 0.12) msg.innerHTML = L("<b>Deriva de clientes:</b> cada cliente tira hacia su propio óptimo y, con muchas épocas locales, la media se estanca a " + Math.round(d * 100) + " % de ★. Prueba con 1 época.", "<b>Client drift:</b> each client pulls towards its own optimum and, with many local epochs, the average stalls " + Math.round(d * 100) + "% away from ★. Try 1 epoch.");
      else msg.innerHTML = L("<b>Pocas épocas locales:</b> casi no hay deriva y la media llega a ★, pero necesita más rondas, es decir, más comunicación.", "<b>Few local epochs:</b> there's almost no drift and the average reaches ★, but it needs more rounds, i.e. more communication.");
    }
    function anim(dur, fn) {
      return new Promise((res) => {
        if (RM) { fn(1); res(); return; }
        const s = performance.now();
        (function f(now) { const t = Math.min(1, (now - s) / dur); fn(t); if (t < 1) requestAnimationFrame(f); else res(); })(s);
      });
    }
    const wait = (ms) => new Promise((r) => setTimeout(r, RM ? 0 : ms));
    async function run() {
      const my = ++token;
      build(); setMsg(null);
      const cs = SETS[mode];
      let w = W0.slice(); const tr = [w.slice()];
      setRead(0, w);
      for (let r = 1; r <= ROUNDS; r++) {
        if (my !== token) return;
        $$("polyline.d-path, line.d-avg", gPaths).forEach((el) => { el.style.opacity = 0.18; });
        $$(".old", gPaths).forEach((el) => el.remove());
        $$("*", gPaths).forEach((el) => el.classList.add("old"));
        const paths = cs.map((c) => localPath(c, w, E));
        const nw = [0, 0]; paths.forEach((p, k) => { const e = p[p.length - 1]; nw[0] += P[k] * e[0]; nw[1] += P[k] * e[1]; });
        const lines = paths.map((p, k) => S("polyline", { points: "", class: "d-path", style: "stroke:" + COL[k] }, gPaths));
        await anim(RM ? 0 : 520, (t) => {
          paths.forEach((p, k) => {
            const m = Math.max(1, Math.round(t * (p.length - 1)));
            lines[k].setAttribute("points", p.slice(0, m + 1).map((q) => q[0].toFixed(1) + "," + q[1].toFixed(1)).join(" "));
          });
        });
        if (my !== token) return;
        paths.forEach((p) => { const e = p[p.length - 1]; S("line", { x1: e[0], y1: e[1], x2: nw[0], y2: nw[1], class: "d-avg" }, gPaths); });
        const from = w.slice();
        await anim(RM ? 0 : 300, (t) => {
          const q = ease(t);
          gdot.setAttribute("cx", lerp(from[0], nw[0], q)); gdot.setAttribute("cy", lerp(from[1], nw[1], q));
        });
        if (my !== token) return;
        w = nw; tr.push(w.slice());
        trail.setAttribute("points", tr.map((q) => q[0].toFixed(1) + "," + q[1].toFixed(1)).join(" "));
        last = setRead(r, w);
        await wait(140);
      }
      if (my === token) { setMsg(last); box.dataset.done = "1"; }
    }
    $$(".seg .btn", box).forEach((b) => b.addEventListener("click", () => {
      $$(".seg .btn", box).forEach((x) => x.classList.toggle("on", x === b));
      mode = b.dataset.m; run();
    }));
    eIn.addEventListener("input", () => { E = +eIn.value; eV.textContent = E; });
    eIn.addEventListener("change", run);
    $("#dr-play").addEventListener("click", run);
    onLang(() => { if (box.dataset.done) setMsg(last); else setMsg(null); if (last != null || read.textContent) setRead(+read.textContent.match(/\d+/)[0], [+gdot.getAttribute("cx"), +gdot.getAttribute("cy")]); });
    build(); setRead(0, W0); setMsg(null);
    onVisible(box, run, 0.4);
  }

  /* ---------- 03 · rezagados ---------- */
  function stragglers() {
    const box = $("#strag"); if (!box) return;
    const rowsEl = $("#sg-rows"), msg = $("#sg-msg");
    const MAX = 5, DL = 2.5;
    const DEV = [
      { es: "Servidor de hospital", en: "Hospital server", t: 0.8 },
      { es: "Móvil nuevo", en: "New phone", t: 1.3 },
      { es: "Móvil antiguo", en: "Old phone", t: 2.1 },
      { es: "Reloj (batería baja)", en: "Watch (low battery)", t: 4.4, slow: true },
      { es: "Sensor IoT", en: "IoT sensor", t: 1.7, drop: true }
    ];
    let mode = "all", shown = false;
    const rows = DEV.map((d) => {
      const r = document.createElement("div"); r.className = "sg-row";
      r.innerHTML = "<span></span><div class='sg-tr'><i class='sg-bar" + (d.slow ? " slow" : "") + (d.drop ? " drop" : "") + "'></i></div><span class='sg-v'></span>";
      rowsEl.appendChild(r);
      const x = d.drop ? Object.assign(document.createElement("b"), { className: "sg-x", textContent: "✕" }) : null;
      if (x) { x.style.left = (d.t / MAX) * 100 + "%"; r.querySelector(".sg-tr").appendChild(x); }
      return { r, name: r.firstChild, bar: r.querySelector(".sg-bar"), v: r.querySelector(".sg-v") };
    });
    const dl = document.createElement("div"); dl.className = "sg-dl"; dl.innerHTML = "<span></span>";
    function place() {
      // la línea va sobre las pistas: calcula su posición con la primera pista
      const tr = rows[0].r.querySelector(".sg-tr");
      const left = tr.offsetLeft, w = tr.offsetWidth;
      const at = mode === "all" ? 4.4 : DL;
      dl.style.left = left + (at / MAX) * w + "px";
    }
    rowsEl.appendChild(dl);
    function render() {
      rows.forEach((o, i) => {
        const d = DEV[i];
        o.name.textContent = L(d.es, d.en);
        const cut = mode === "dl" && !d.drop && d.t > DL;
        const tt = cut ? DL : d.t;
        o.bar.style.width = shown ? (tt / MAX) * 100 + "%" : 0;
        o.bar.classList.toggle("cut", cut);
        o.v.classList.toggle("cut", cut || !!d.drop);
        o.v.textContent = d.drop ? L("perdido", "lost") : cut ? L("excluido", "excluded") : fix(d.t, 1) + " s";
      });
      dl.firstChild.textContent = mode === "all" ? L("fin de ronda: 4,4 s", "round ends: 4.4 s") : L("plazo: 2,5 s", "deadline: 2.5 s");
      place();
      msg.innerHTML = mode === "all"
        ? L("<b>Esperar a todos:</b> la ronda dura lo que tarda el más lento (4,4 s). Y el sensor se desconectó antes de enviar: su actualización se pierde igualmente.", "<b>Wait for everyone:</b> the round lasts as long as the slowest device (4.4 s). And the sensor disconnected before sending: its update is lost anyway.")
        : L("<b>Plazo fijo:</b> la ronda acaba a los 2,5 s, más rápida, pero el reloj queda fuera de esta ronda. Hay que tolerar rezagados y desconexiones.", "<b>Fixed deadline:</b> the round ends at 2.5 s, faster, but the watch is left out of this round. Stragglers and disconnections have to be tolerated.");
    }
    $$(".seg .btn", box).forEach((b) => b.addEventListener("click", () => {
      $$(".seg .btn", box).forEach((x) => x.classList.toggle("on", x === b));
      mode = b.dataset.s; render();
    }));
    onLang(render);
    addEventListener("resize", place);
    render();
    onVisible(box, () => { shown = true; render(); }, 0.4);
  }

  /* ---------- 04 · inversión de gradientes ---------- */
  function inversion() {
    const box = $("#inv"); if (!box) return;
    const cx = $("#inv-x"), cg = $("#inv-g"), cr = $("#inv-r"), itEl = $("#inv-it"), msg = $("#inv-msg");
    const ART = [
      "............",
      "...######...",
      "..#......#..",
      ".#........#.",
      ".#.##..##.#.",
      ".#.##..##.#.",
      ".#........#.",
      ".#.#....#.#.",
      ".#..####..#.",
      "..#......#..",
      "...######...",
      "............"
    ];
    const X = []; ART.forEach((row) => row.split("").forEach((ch) => X.push(ch === "#" ? 1 : 0)));
    const NPX = X.length, NG = 24, IT = 80;
    const rng = mulberry32(11), gr = gauss(mulberry32(5));
    const R = []; for (let j = 0; j < NG; j++) { const row = []; for (let i = 0; i < NPX; i++) row.push((rng() * 2 - 1) / Math.sqrt(NPX) * 2.2); R.push(row); }
    const proj = (v) => R.map((row) => row.reduce((s, r, i) => s + r * v[i], 0));
    let dp = false, it = 0, timer = 0, D0, noise, target, gObs, dist0, ink, bg, up, down;
    function colors() { ink = hex(cssVar("--text")); bg = hex(cssVar("--surface-2")); up = cssVar("--accent"); down = cssVar("--down"); }
    function paint(cv, v) {
      const ctx = cv.getContext("2d"), img = ctx.createImageData(12, 12);
      v.forEach((p, i) => {
        const t = Math.max(0, Math.min(1, p));
        for (let c = 0; c < 3; c++) img.data[i * 4 + c] = Math.round(bg[c] + (ink[c] - bg[c]) * t);
        img.data[i * 4 + 3] = 255;
      });
      ctx.putImageData(img, 0, 0);
    }
    function paintG(gCur) {
      const ctx = cg.getContext("2d"), W = cg.width, H = cg.height;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "rgb(" + bg.join(",") + ")"; ctx.fillRect(0, 0, W, H);
      const bw = W / NG, mid = H / 2, sc = H * 0.42 / Math.max(...gObs.map(Math.abs));
      ctx.strokeStyle = "rgba(" + ink.join(",") + ",.25)"; ctx.beginPath(); ctx.moveTo(0, mid); ctx.lineTo(W, mid); ctx.stroke();
      gObs.forEach((g, j) => { ctx.fillStyle = g >= 0 ? up : down; const h = g * sc; ctx.fillRect(j * bw + 2, h >= 0 ? mid - h : mid, bw - 4, Math.abs(h)); });
      ctx.fillStyle = "rgb(" + ink.join(",") + ")";
      gCur.forEach((g, j) => { const y = mid - Math.max(-mid + 2, Math.min(mid - 2, g * sc)); ctx.fillRect(j * bw + 1, y - 1.5, bw - 2, 3); });
    }
    function reset() {
      const r2 = mulberry32(dp ? 21 : 3), gn = gauss(mulberry32(dp ? 33 : 9));
      D0 = X.map(() => r2());
      noise = X.map(() => gn() * 0.95);
      target = dp ? X.map((x, i) => x + noise[i]) : X.slice();
      gObs = proj(target);
      dist0 = Math.hypot(...proj(D0).map((g, j) => g - gObs[j]));
      it = 0;
    }
    function step() {
      const k = Math.exp(-it / 14);
      const cur = target.map((t, i) => t + (D0[i] - t) * k);
      const gCur = proj(cur);
      const d = Math.hypot(...gCur.map((g, j) => g - gObs[j])) / dist0;
      paint(cr, cur); paintG(gCur);
      itEl.textContent = L("iteración ", "iteration ") + it + L(" · distancia entre gradientes ", " · gradient distance ") + fix(d, 2);
      if (it >= IT) {
        msg.innerHTML = dp
          ? L("<b>Con ruido DP</b> el gradiente encaja igual, pero lo reconstruido es ruido: la cara no se reconoce. A cambio, el modelo aprende con ruido (menos precisión).", "<b>With DP noise</b> the gradient still matches, but what's rebuilt is noise: the face can't be recognised. The price: the model learns with noise (less accuracy).")
          : L("<b>Reconstruido.</b> Bastó el gradiente para recuperar el dato privado. Por eso compartir pesos o gradientes no garantiza la privacidad.", "<b>Rebuilt.</b> The gradient alone was enough to recover the private data. That's why sharing weights or gradients doesn't guarantee privacy.");
      } else msg.textContent = L("El atacante ajusta una entrada falsa para que su gradiente (rayas) coincida con el interceptado (barras)…", "The attacker tunes a fake input so its gradient (dashes) matches the intercepted one (bars)…");
    }
    function play() {
      clearInterval(timer); reset();
      if (RM) { it = IT; step(); return; }
      step();
      timer = setInterval(() => { it++; step(); if (it >= IT) clearInterval(timer); }, 55);
    }
    $$(".seg .btn", box).forEach((b) => b.addEventListener("click", () => {
      $$(".seg .btn", box).forEach((x) => x.classList.toggle("on", x === b));
      dp = b.dataset.dp === "1"; play();
    }));
    $("#inv-play").addEventListener("click", play);
    document.addEventListener("themechange", () => { colors(); paint(cx, X); step(); });
    onLang(step);
    colors(); paint(cx, X); reset(); step();
    onVisible(box, play, 0.4);
  }

  /* ---------- 05 · PETs ---------- */
  function pets() {
    const box = $("#pet"); if (!box) return;
    const tabs = $$(".pet-tabs .btn", box), panes = $$(".pet-pane", box);
    tabs.forEach((b) => {
      b.setAttribute("aria-selected", b.classList.contains("on") ? "true" : "false");
      b.addEventListener("click", () => {
        tabs.forEach((x) => { const on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-selected", on ? "true" : "false"); });
        panes.forEach((p) => p.classList.toggle("on", p.dataset.p === b.dataset.p));
      });
    });
    dp(); sa();
  }

  function dp() {
    const inp = $("#dp-eps"); if (!inp) return;
    const sa = $("#dp-arrows"), sc = $("#dp-curve"), read = $("#dp-read");
    const O = [28, 122], E0 = [150, 38], gz = gauss(mulberry32(42));
    const Z = []; for (let i = 0; i < 16; i++) Z.push([gz(), gz()]);
    // flechas
    const defs = S("defs", {}, sa);
    const mk = S("marker", { id: "dpHead", viewBox: "0 0 10 10", refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: "auto-start-reverse" }, defs);
    S("path", { d: "M0 0L10 5L0 10z", style: "fill:var(--text)" }, mk);
    const noisy = Z.map(() => S("line", { x1: O[0], y1: O[1], x2: E0[0], y2: E0[1], class: "dp-noisy" }, sa));
    S("line", { x1: O[0], y1: O[1], x2: E0[0], y2: E0[1], class: "dp-true", "marker-end": "url(#dpHead)" }, sa);
    T(sa, 154, 26, "actualización real", "real update", "dp-lab m", "end");
    T(sa, 30, 142, "con ruido →", "with noise →", "dp-lab m", "start");
    // curvas
    const X0 = 26, X1 = 208, Y0 = 118, Y1 = 14;
    const xOf = (e) => X0 + (Math.log10(e) + 1) / 2 * (X1 - X0);
    const yOf = (v) => Y0 - v * (Y0 - Y1);
    const u = (e) => 0.15 + 0.8 * (1 - Math.exp(-e / 0.9));
    const rk = (e) => 0.05 + 0.88 * (1 - Math.exp(-e / 3));
    S("line", { x1: X0, y1: Y0, x2: X1, y2: Y0, class: "dp-ax" }, sc);
    S("line", { x1: X0, y1: Y0, x2: X0, y2: Y1 - 4, class: "dp-ax" }, sc);
    const ptsU = [], ptsR = [];
    for (let i = 0; i <= 40; i++) { const e = Math.pow(10, -1 + i / 20); ptsU.push(xOf(e).toFixed(1) + "," + yOf(u(e)).toFixed(1)); ptsR.push(xOf(e).toFixed(1) + "," + yOf(rk(e)).toFixed(1)); }
    S("polyline", { points: ptsU.join(" "), class: "dp-u" }, sc);
    S("polyline", { points: ptsR.join(" "), class: "dp-r" }, sc);
    T(sc, 72, 52, "utilidad (F1)", "utility (F1)", "dp-lab u", "start");
    T(sc, 120, 108, "riesgo de fuga", "leak risk", "dp-lab r", "start");
    T(sc, X1, 134, "ε → menos ruido", "ε → less noise", "dp-lab m", "end");
    T(sc, X0, 134, "ilustrativo", "illustrative", "dp-lab m", "start");
    const mLine = S("line", { x1: 0, y1: Y0, x2: 0, y2: Y1, class: "dp-m" }, sc);
    const dU = S("circle", { r: 4, style: "fill:var(--up)" }, sc);
    const dR = S("circle", { r: 4, style: "fill:var(--down)" }, sc);
    function render() {
      const s = +inp.value, e = Math.pow(10, -1 + 2 * s / 100);
      const sig = Math.min(70, 26 / e);
      noisy.forEach((ln, i) => { ln.setAttribute("x2", (E0[0] + Z[i][0] * sig).toFixed(1)); ln.setAttribute("y2", (E0[1] + Z[i][1] * sig).toFixed(1)); });
      const x = xOf(e);
      mLine.setAttribute("x1", x); mLine.setAttribute("x2", x);
      dU.setAttribute("cx", x); dU.setAttribute("cy", yOf(u(e)));
      dR.setAttribute("cx", x); dR.setAttribute("cy", yOf(rk(e)));
      const es = "ε = " + num(e, e < 1 ? 2 : 1);
      read.innerHTML = "<b>" + es + "</b> · " + (e < 0.4
        ? L("mucho ruido: el atacante apenas reconstruye nada, pero el modelo aprende bastante peor.", "lots of noise: the attacker can barely rebuild anything, but the model learns much worse.")
        : e < 3
          ? L("compromiso: ruido moderado, protección razonable y precisión aceptable.", "a compromise: moderate noise, reasonable protection and acceptable accuracy.")
          : L("poco ruido: casi la precisión original, pero menos protección frente a reconstrucción e inferencia.", "little noise: almost the original accuracy, but less protection against reconstruction and inference."));
    }
    inp.addEventListener("input", render);
    onLang(render);
    render();
  }

  function sa() {
    const host = $("#sa"); if (!host) return;
    const bNew = $("#sa-new"), bDrop = $("#sa-drop");
    const V = [0.4, 0.8, 0.6], NM = ["A", "B", "C"];
    // pares de máscaras: m0 = A–B, m1 = A–C, m2 = B–C (signo + para el primero, − para el segundo)
    const PAIRS = [[0, 1], [0, 2], [1, 2]];
    let rng = mulberry32(123), M = [], drop = false;
    const newMasks = () => { M = PAIRS.map(() => Math.round((rng() * 16 - 8) * 10) / 10 || 1.3); };
    function render() {
      const sent = V.map((v, k) => {
        let s = v; const parts = [];
        PAIRS.forEach((p, m) => {
          if (p[0] === k) { s += M[m]; parts.push([m, M[m]]); }
          if (p[1] === k) { s -= M[m]; parts.push([m, -M[m]]); }
        });
        return { s: Math.round(s * 10) / 10, parts };
      });
      const act = [0, 1, 2].filter((k) => !(drop && k === 2));
      const sum = Math.round(act.reduce((t, k) => t + sent[k].s, 0) * 10) / 10;
      const real = Math.round(act.reduce((t, k) => t + V[k], 0) * 10) / 10;
      const ok = !drop;
      host.innerHTML =
        "<div class='sa-cl'>" + sent.map((o, k) =>
          "<div class='sa-c c" + k + (drop && k === 2 ? " gone" : "") + "'><span class='fa-name'>" + NM[k] + "</span>" +
          "<span class='sa-eq'>🔒" + num(V[k], 1) + " " + o.parts.map((p) => "<span class='mk m" + p[0] + "'>" + signed(p[1]) + "</span>").join(" ") + "</span>" +
          "<span class='sa-send'>= " + fix(o.s, 1) + "</span></div>").join("") + "</div>" +
        "<span class='sa-ar' aria-hidden='true'>→</span>" +
        "<div class='sa-srv'><small>" + L("El servidor recibe", "The server receives") + "</small>" +
        act.map((k) => "<span class='num'>" + fix(sent[k].s, 1) + "</span>").join(" · ") +
        "<div class='sa-sum'>" + L("Suma", "Sum") + " = <b class='num " + (ok ? "ok" : "no") + "'>" + fix(sum, 1) + (ok ? " ✓" : " ✗") + "</b><br><small>" +
        (ok ? L("= 0,4 + 0,8 + 0,6: las máscaras se cancelan y no ve ningún valor suelto.", "= 0.4 + 0.8 + 0.6: the masks cancel out and it never sees a single value.")
          : L("≠ " + fix(real, 1) + ": C se desconectó y sus máscaras no se cancelan. El protocolo debe recuperarlas.", "≠ " + fix(real, 1) + ": C disconnected and its masks don't cancel. The protocol has to recover them.")) +
        "</small></div></div>";
      bDrop.textContent = drop ? L("Reconectar C", "Reconnect C") : L("Desconectar C", "Disconnect C");
    }
    bNew.addEventListener("click", () => { newMasks(); render(); });
    bDrop.addEventListener("click", () => { drop = !drop; render(); });
    onLang(render);
    newMasks(); render();
  }

  /* ---------- 06 · ¿cuándo usarlo? ---------- */
  function decision() {
    const box = $("#dec"); if (!box) return;
    const out = $("#dec-out"), chks = $$(".chk", box);
    chks.forEach((c) => {
      c.setAttribute("aria-pressed", c.classList.contains("on") ? "true" : "false");
      c.addEventListener("click", () => { const on = c.classList.toggle("on"); c.setAttribute("aria-pressed", on ? "true" : "false"); render(true); });
    });
    function render(pop) {
      const k = {}; chks.forEach((c) => (k[c.dataset.k] = c.classList.contains("on")));
      const fl = k.sens || k.move || k.own || k.dev;
      let h;
      if (!fl) {
        h = "<div class='dec-v cen'>" + L("Centralizado", "Centralised") + "</div><ul class='ticks ok'><li>" +
          L("Sin datos sensibles, sin trabas para moverlos y con un solo dueño: centralizar es más simple y eficiente.", "No sensitive data, nothing stopping it being moved and a single owner: centralising is simpler and more efficient.") + "</li>" +
          (k.niid ? "<li>" + L("Los datos distintos se tratan en el propio modelo; no justifican federar.", "Differing data is handled within the model itself; it doesn't justify federating.") + "</li>" : "") + "</ul>";
      } else {
        const li = [];
        li.push(k.dev
          ? L("<b>Cross-device:</b> solo una fracción de dispositivos por ronda; tolerar rezagados y desconexiones.", "<b>Cross-device:</b> only a fraction of devices per round; tolerate stragglers and disconnections.")
          : L("<b>Cross-silo:</b> pocas organizaciones estables que participan todas; acuerdos de consorcio y auditoría.", "<b>Cross-silo:</b> a few stable organisations that all take part; consortium agreements and auditing."));
        li.push(k.dev
          ? L("<b>PETs ligeras:</b> DP (poco cómputo, cuesta algo de precisión) + agregación segura que tolere desconexiones.", "<b>Lightweight PETs:</b> DP (little computation, costs some accuracy) + secure aggregation that tolerates disconnections.")
          : L("<b>PETs:</b> HE o SMPC son asumibles (más cómputo, sin perder precisión); añade DP si preocupa el modelo final.", "<b>PETs:</b> HE or SMPC are affordable (more computation, no accuracy loss); add DP if the final model is a concern."));
        li.push(k.niid
          ? L("<b>Personalización:</b> ajuste fino local (transfer learning), FedProx o Clustered FL.", "<b>Personalisation:</b> local fine-tuning (transfer learning), FedProx or Clustered FL.")
          : L("Si los datos de los clientes se parecen, un único modelo global puede bastar.", "If the clients' data is similar, a single global model may be enough."));
        li.push(L("<b>Requisitos:</b> cómputo, batería y ancho de banda locales; coordinación; gobernanza y auditoría. FL por sí solo no garantiza privacidad ni cumplimiento.", "<b>Requirements:</b> local computation, battery and bandwidth; coordination; governance and auditing. FL alone doesn't guarantee privacy or compliance."));
        h = "<div class='dec-v fl'>" + L("Aprendizaje federado ✓", "Federated learning ✓") + "</div><ul class='ticks'>" + li.map((x) => "<li>" + x + "</li>").join("") + "</ul>";
      }
      out.innerHTML = h;
      if (pop) { const v = out.firstChild; v.classList.add("pop"); }
    }
    onLang(() => render(false));
    render(false);
  }

  /* ---------- 06 · FedHealth ---------- */
  function fedhealth() {
    const box = $("#fh"); if (!box) return;
    const steps = $$("#fh-steps li");
    let ph = 0, auto = !RM, timer = 0;
    function set(i) {
      ph = i;
      box.classList.remove("p0", "p1", "p2", "p3"); box.classList.add("p" + i);
      steps.forEach((li, k) => li.classList.toggle("on", k === i));
    }
    steps.forEach((li, i) => {
      li.setAttribute("tabindex", "0"); li.setAttribute("role", "button");
      const go = () => { auto = false; clearInterval(timer); set(i); };
      li.addEventListener("click", go);
      li.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
    });
    set(RM ? 3 : 0);
    watchVisible(box, (v) => { clearInterval(timer); if (v && auto) timer = setInterval(() => set((ph + 1) % 4), 2300); });
  }

  /* ---------- test ---------- */
  const Q = [
    { tag: "P1", q: "¿Qué invierte el aprendizaje federado respecto al aprendizaje centralizado?",
      o: ["Lleva el modelo a donde están los datos, en lugar de mover los datos al modelo.",
          "Sigue moviendo los datos a un servidor central, pero cifrados con cifrado homomórfico para que la nube no pueda leerlos.",
          "Entrena un modelo distinto en cada nodo y nunca los combina.",
          "Sustituye el descenso de gradiente por reglas escritas a mano."],
      a: 0, why: "Viajan pesos o gradientes; los datos en bruto se quedan en el dispositivo o la institución. Mover datos cifrados sigue siendo centralizar; entrenar sin combinar es aprendizaje local aislado." },
    { tag: "P1", q: "Frente al aprendizaje local aislado, ¿qué aporta el aprendizaje federado?",
      o: ["Más privacidad, porque en el federado no se transmite absolutamente nada.",
          "Aprovecha el conocimiento colectivo: generaliza mejor y sobreajusta menos.",
          "Elimina la necesidad de un coordinador en cualquier topología.",
          "Garantiza el mismo rendimiento que si se centralizaran los datos, sin necesitar ninguna técnica adicional de privacidad."],
      a: 1, why: "Aislado = cada nodo con sus pocos datos → sobreajuste y sin colaboración. El federado combina lo aprendido sin compartir datos, pero no garantiza igualar al centralizado." },
    { tag: "Aclaración", q: "Según el profesorado, ¿qué garantiza por sí solo el aprendizaje federado?",
      o: ["La privacidad de los participantes.",
          "El cumplimiento del RGPD y del Reglamento europeo de IA.",
          "Un rendimiento superior al centralizado, porque combina datos de más fuentes.",
          "Nada de lo anterior por sí solo."],
      a: 3, why: "No garantiza por sí solo la privacidad, el cumplimiento normativo ni un rendimiento superior: hacen falta PETs, gobernanza y evaluación." },
    { tag: "P2 · cálculo", q: "Dos clientes aportan 100 y 300 muestras, con valores locales de un parámetro de 0,4 y 0,8. ¿Qué valor da FedAvg?",
      o: ["0,6", "0,7", "0,75", "1,2"],
      a: 1, why: "(100 × 0,4 + 300 × 0,8) / 400 = (40 + 240) / 400 = 0,7. 0,6 es la media simple y 1,2 la suma." },
    { tag: "P2 · cálculo", q: "Tres clientes: 200 muestras con w = 0,5; 200 con w = 0,9; y 100 con w = 0,2. ¿Qué valor da FedAvg?",
      o: ["0,53", "0,60", "0,65", "0,70"],
      a: 1, why: "(100 + 180 + 20) / 500 = 300 / 500 = 0,60. La media simple daría ≈ 0,53." },
    { tag: "P2", q: "¿Cuál es el orden de una ronda de aprendizaje federado?",
      o: ["Entrenamiento local → difusión del modelo → agregación → envío de actualizaciones",
          "Difusión → entrenamiento local → envío → agregación",
          "Envío de actualizaciones → difusión → entrenamiento local → agregación",
          "Agregación → entrenamiento local → difusión del modelo → envío de actualizaciones"],
      a: 1, why: "El servidor difunde w_t, cada cliente entrena con sus datos, devuelve solo los pesos (o Δw) y el servidor agrega en w_{t+1}." },
    { tag: "P2", q: "¿Qué distingue al aprendizaje federado cross-silo del cross-device?",
      o: ["Cross-silo: millones de móviles con conexión intermitente; cross-device: decenas de hospitales.",
          "Cross-silo: decenas de organizaciones con servidores estables, que suelen participar todas en cada ronda.",
          "Cross-silo no usa servidor central y cross-device sí.",
          "Cross-silo no puede usar privacidad diferencial."],
      a: 1, why: "Cross-device: miles o millones de dispositivos con batería y red limitadas; solo participa una fracción por ronda. Cross-silo: pocas instituciones, acuerdos de consorcio y auditoría." },
    { tag: "P3", q: "¿Qué es la deriva de clientes (client drift)?",
      o: ["Que los clientes cambian de servidor entre rondas porque su conexión es intermitente.",
          "Que el modelo global acaba pareciéndose al cliente que responde más rápido.",
          "Con datos Non-IID, cada cliente tira hacia su propio óptimo y la media se desvía.",
          "Un ataque bizantino en el que un cliente manipula sus gradientes a propósito."],
      a: 2, why: "Datos no independientes ni idénticamente distribuidos → actualizaciones en direcciones distintas → peor precisión y convergencia más lenta. Manipular gradientes a propósito es envenenamiento." },
    { tag: "P3", q: "Un reloj inteligente con poca batería tarda mucho más que el resto en terminar su ronda. ¿Qué es?",
      o: ["Un nodo bizantino: envenena el modelo global con gradientes falsos aunque no lo pretenda.",
          "Un dato Non-IID: su distribución estadística difiere y provoca sobreajuste local.",
          "Un rezagado: retrasa la ronda o se desconecta sin enviar.",
          "Una inferencia de propiedades: su lentitud revela atributos sensibles del usuario."],
      a: 2, why: "Heterogeneidad de sistemas: diferencias de CPU, memoria, batería o red generan rezagados (stragglers) que retrasan la sincronización o se desconectan." },
    { tag: "P3", q: "¿Qué técnica NO está pensada para mitigar la heterogeneidad Non-IID?",
      o: ["Transfer learning local (ajuste fino personalizado)", "Regularización proximal (FedProx)", "Agrupar clientes similares (Clustered FL)", "Cifrado homomórfico"],
      a: 3, why: "El cifrado homomórfico protege la privacidad de las actualizaciones; no corrige que los datos de cada cliente sean distintos." },
    { tag: "P4", q: "¿Por qué compartir gradientes no garantiza por sí solo la privacidad?",
      o: ["Porque los gradientes siempre se envían sin cifrar por la red.",
          "Porque contienen información sobre las muestras que los generaron y se pueden invertir.",
          "Porque el servidor puede pedir los datos originales al cliente si el gradiente le parece sospechoso.",
          "No es cierto: los gradientes son números agregados que no se pueden relacionar con ningún dato concreto del cliente."],
      a: 1, why: "Con inversión de gradientes o inferencia de pertenencia, un servidor curioso o un atacante puede reconstruir datos o saber si alguien estaba en el entrenamiento." },
    { tag: "P4", q: "Un atacante averigua con alta probabilidad si el registro de una persona concreta se usó para entrenar el modelo de un hospital. ¿Qué ataque es?",
      o: ["Inversión de gradientes", "Inferencia de pertenencia", "Inferencia de propiedades", "Envenenamiento de datos"],
      a: 1, why: "Pertenencia = ¿estaba este registro? Propiedades = atributos no declarados de un grupo. Inversión = reconstruir la entrada." },
    { tag: "P4", q: "¿Cómo funciona un ataque de inversión de gradientes (deep leakage)?",
      o: ["Descifra los pesos del modelo global probando claves por fuerza bruta hasta obtener los datos.",
          "Optimiza una entrada sintética hasta que su gradiente coincide con el interceptado.",
          "Envía gradientes manipulados para introducir una puerta trasera (backdoor) en el modelo global.",
          "Compara cómo evolucionan los parámetros de un grupo para deducir una patología común."],
      a: 1, why: "Así reconstruye imágenes, textos o bioseñales. La puerta trasera es envenenamiento del modelo; deducir una patología de grupo es inferencia de propiedades." },
    { tag: "Aclaración", q: "Un consorcio usa agregación segura, así que el servidor nunca ve actualizaciones individuales. ¿Desaparece todo riesgo de fuga?",
      o: ["Sí: si nadie ve las actualizaciones individuales, ninguna información de los participantes puede filtrarse.",
          "No: el modelo final aún puede filtrar información (p. ej. por inferencia de pertenencia).",
          "Sí, siempre que además se cifre el tráfico con TLS.",
          "No, porque la agregación segura añade ruido que se puede eliminar."],
      a: 1, why: "Proteger las actualizaciones durante la agregación no elimina necesariamente las fugas a través del modelo final. La agregación segura no añade ruido." },
    { tag: "P5", q: "En privacidad diferencial, ¿qué ocurre al hacer ε más pequeño (más estricto)?",
      o: ["Menos ruido y más precisión.",
          "Más ruido: más protección, pero menos precisión.",
          "No cambia la precisión: ε solo regula el coste de CPU y el tamaño de los mensajes enviados.",
          "El servidor puede descifrar las actualizaciones."],
      a: 1, why: "ε es el presupuesto de privacidad: cuanto menor, más ruido calibrado, más garantía frente a reconstrucción e inferencia y menos utilidad (p. ej. F1)." },
    { tag: "P5", q: "¿Qué técnica permite al servidor sumar y promediar parámetros cifrados sin descifrarlos, sin añadir ruido, pero con mucho cómputo y mensajes más grandes?",
      o: ["Privacidad diferencial local", "Cifrado homomórfico", "Agregación segura con máscaras", "FedProx"],
      a: 1, why: "El HE no degrada la exactitud y oculta cada actualización al servidor, a cambio de una gran sobrecarga de cómputo y de tamaño de mensaje." },
    { tag: "P5", q: "En la agregación segura (SMPC), ¿por qué el servidor obtiene la suma correcta aunque cada valor recibido parezca aleatorio?",
      o: ["Porque las máscaras aleatorias de los clientes se cancelan al sumarlas.",
          "Porque el servidor tiene la clave para quitar las máscaras una a una.",
          "Porque cada cliente envía su valor sin máscara al final de la ronda.",
          "Porque añade ruido gaussiano que se compensa con la media de muchos clientes."],
      a: 0, why: "Un cliente suma +r y otro resta r: al sumar desaparecen. Por eso necesita coordinación entre pares y tolerar desconexiones (si uno cae, sus máscaras no se cancelan)." },
    { tag: "P5", q: "Un fabricante de pulseras quiere proteger las actualizaciones de miles de dispositivos con poca batería. ¿Qué afirmación es correcta?",
      o: ["HE: mantiene la precisión intacta con un coste bajísimo, así que es la opción ideal para pulseras con poca batería.",
          "DP: ligera en cómputo y viable en wearables, pero el ruido reduce la precisión si ε es estricto.",
          "SMPC: no requiere coordinación entre clientes ni tiene problemas con las desconexiones.",
          "Ninguna técnica es aplicable en cross-device."],
      a: 1, why: "DP = poco cómputo, coste en precisión. HE y SMPC conservan la precisión pero piden mucho más cálculo y comunicación: encajan mejor en cross-silo." },
    { tag: "P6", q: "¿Por qué FedHealth congela las capas inferiores de la CNN y reentrena localmente las superiores?",
      o: ["Para reducir el tamaño de los mensajes cifrados con HE y ahorrar batería en cada ronda.",
          "Porque las capas inferiores guardan copias de los datos privados del usuario.",
          "Las inferiores aprenden rasgos generales; las superiores se adaptan a cada usuario.",
          "Para que el servidor no pueda ver las capas superiores durante la agregación."],
      a: 2, why: "Personalización por transfer learning: rasgos generales compartidos + clasificación ajustada a la fisiología de cada persona. Así se afronta el Non-IID entre usuarios." },
    { tag: "P6", q: "¿En qué situación tiene más sentido el aprendizaje federado?",
      o: ["Un único hospital con todos sus datos ya centralizados y sin socios.",
          "Varias farmacéuticas competidoras quieren un modelo común sin revelar sus moléculas.",
          "Entrenar con un conjunto de datos público de imágenes.",
          "Una startup con pocos datos, homogéneos, públicos y sin ningún requisito de privacidad ni normativo."],
      a: 1, why: "Datos sensibles o propietarios repartidos entre dueños que no los comparten. Con datos públicos, homogéneos y no sensibles, centralizar es más simple." }
  ];
  const QEN = [
    { q: "What does federated learning reverse compared with centralised learning?",
      o: ["It takes the model to where the data is, instead of moving the data to the model.",
          "It still moves the data to a central server, but encrypted with homomorphic encryption so the cloud can't read it.",
          "It trains a different model on each node and never combines them.",
          "It replaces gradient descent with hand-written rules."],
      why: "Weights or gradients travel; the raw data stays on the device or at the institution. Moving encrypted data is still centralising; training without combining is isolated local learning." },
    { q: "Compared with isolated local learning, what does federated learning add?",
      o: ["More privacy, because absolutely nothing is transmitted in federated learning.",
          "It uses collective knowledge: it generalises better and overfits less.",
          "It removes the need for a coordinator in any topology.",
          "It guarantees the same performance as centralising the data, without needing any additional privacy technique."],
      why: "Isolated = each node with its little data → overfitting and no collaboration. Federated learning combines what was learnt without sharing data, but isn't guaranteed to match centralised training." },
    { tag: "Clarification", q: "According to the teaching staff, what does federated learning guarantee on its own?",
      o: ["The participants' privacy.",
          "Compliance with GDPR and the EU AI Act.",
          "Better performance than centralised training, because it combines data from more sources.",
          "None of the above on its own."],
      why: "On its own it doesn't guarantee privacy, regulatory compliance or better performance: PETs, governance and evaluation are needed." },
    { tag: "P2 · calculation", q: "Two clients contribute 100 and 300 samples, with local values of a parameter of 0.4 and 0.8. What value does FedAvg give?",
      o: ["0.6", "0.7", "0.75", "1.2"],
      why: "(100 × 0.4 + 300 × 0.8) / 400 = (40 + 240) / 400 = 0.7. 0.6 is the simple mean and 1.2 the sum." },
    { tag: "P2 · calculation", q: "Three clients: 200 samples with w = 0.5; 200 with w = 0.9; and 100 with w = 0.2. What value does FedAvg give?",
      o: ["0.53", "0.60", "0.65", "0.70"],
      why: "(100 + 180 + 20) / 500 = 300 / 500 = 0.60. The simple mean would give ≈ 0.53." },
    { q: "What is the order of a federated learning round?",
      o: ["Local training → model broadcast → aggregation → sending updates",
          "Broadcast → local training → upload → aggregation",
          "Sending updates → broadcast → local training → aggregation",
          "Aggregation → local training → model broadcast → sending updates"],
      why: "The server broadcasts w_t, each client trains on its data, sends back only the weights (or Δw) and the server aggregates them into w_{t+1}." },
    { q: "What distinguishes cross-silo from cross-device federated learning?",
      o: ["Cross-silo: millions of phones with intermittent connections; cross-device: dozens of hospitals.",
          "Cross-silo: dozens of organisations with stable servers, which usually all take part in each round.",
          "Cross-silo uses no central server and cross-device does.",
          "Cross-silo can't use differential privacy."],
      why: "Cross-device: thousands or millions of devices with limited battery and network; only a fraction takes part per round. Cross-silo: a few institutions, consortium agreements and auditing." },
    { q: "What is client drift?",
      o: ["Clients switching servers between rounds because their connection is intermittent.",
          "The global model ending up resembling whichever client responds fastest.",
          "With non-IID data, each client pulls towards its own optimum and the average drifts.",
          "A Byzantine attack in which a client deliberately tampers with its gradients."],
      why: "Data that isn't independent and identically distributed → updates in different directions → worse accuracy and slower convergence. Deliberately tampering with gradients is poisoning." },
    { q: "A low-battery smartwatch takes much longer than the others to finish its round. What is it?",
      o: ["A Byzantine node: it poisons the global model with false gradients even if it doesn't mean to.",
          "A non-IID data point: its statistical distribution differs and causes local overfitting.",
          "A straggler: it delays the round or disconnects without sending.",
          "Property inference: its slowness reveals the user's sensitive attributes."],
      why: "Systems heterogeneity: differences in CPU, memory, battery or network create stragglers that delay synchronisation or disconnect." },
    { q: "Which technique is NOT designed to mitigate non-IID heterogeneity?",
      o: ["Local transfer learning (personalised fine-tuning)", "Proximal regularisation (FedProx)", "Grouping similar clients (Clustered FL)", "Homomorphic encryption"],
      why: "Homomorphic encryption protects the privacy of the updates; it doesn't fix the fact that each client's data is different." },
    { q: "Why doesn't sharing gradients guarantee privacy on its own?",
      o: ["Because gradients are always sent unencrypted over the network.",
          "Because they contain information about the samples that produced them and can be inverted.",
          "Because the server can ask the client for the original data if the gradient looks suspicious.",
          "That's not true: gradients are aggregated numbers that can't be linked to any specific piece of the client's data."],
      why: "With gradient inversion or membership inference, a curious server or an attacker can rebuild data or find out whether someone was in the training set." },
    { q: "An attacker works out, with high probability, whether a specific person's record was used to train a hospital's model. Which attack is it?",
      o: ["Gradient inversion", "Membership inference", "Property inference", "Data poisoning"],
      why: "Membership = was this record in it? Property = undeclared attributes of a group. Inversion = rebuilding the input." },
    { q: "How does a gradient inversion (deep leakage) attack work?",
      o: ["It decrypts the global model's weights by brute-forcing keys until it gets the data.",
          "It optimises a synthetic input until its gradient matches the intercepted one.",
          "It sends tampered gradients to plant a backdoor in the global model.",
          "It compares how a group's parameters evolve to deduce a shared medical condition."],
      why: "That's how it rebuilds images, text or biosignals. A backdoor is model poisoning; deducing a group's condition is property inference." },
    { tag: "Clarification", q: "A consortium uses secure aggregation, so the server never sees individual updates. Is every leakage risk gone?",
      o: ["Yes: if nobody sees the individual updates, no information about the participants can leak.",
          "No: the final model can still leak information (e.g. through membership inference).",
          "Yes, as long as the traffic is also encrypted with TLS.",
          "No, because secure aggregation adds noise that can be removed."],
      why: "Protecting the updates during aggregation doesn't necessarily remove leaks through the final model. Secure aggregation doesn't add noise." },
    { q: "In differential privacy, what happens when ε is made smaller (stricter)?",
      o: ["Less noise and more accuracy.",
          "More noise: more protection, but less accuracy.",
          "Accuracy doesn't change: ε only controls CPU cost and the size of the messages sent.",
          "The server can decrypt the updates."],
      why: "ε is the privacy budget: the smaller it is, the more calibrated noise, the stronger the guarantee against reconstruction and inference, and the lower the utility (e.g. F1)." },
    { q: "Which technique lets the server add and average encrypted parameters without decrypting them, without adding noise, but with heavy computation and larger messages?",
      o: ["Local differential privacy", "Homomorphic encryption", "Secure aggregation with masks", "FedProx"],
      why: "HE doesn't degrade accuracy and hides each update from the server, at the cost of large computational and message-size overhead." },
    { q: "In secure aggregation (SMPC), why does the server get the right sum even though each value it receives looks random?",
      o: ["Because the clients' random masks cancel out when added together.",
          "Because the server holds the key to remove the masks one by one.",
          "Because each client sends its unmasked value at the end of the round.",
          "Because it adds Gaussian noise that averages out over many clients."],
      why: "One client adds +r and another subtracts r: added together, they vanish. That's why it needs coordination between peers and tolerance of disconnections (if one drops out, its masks don't cancel)." },
    { q: "A wristband maker wants to protect the updates from thousands of low-battery devices. Which statement is correct?",
      o: ["HE: keeps accuracy intact at a tiny cost, so it's the ideal option for low-battery wristbands.",
          "DP: computationally light and viable on wearables, but the noise reduces accuracy if ε is strict.",
          "SMPC: needs no coordination between clients and has no problems with disconnections.",
          "No technique can be used in cross-device settings."],
      why: "DP = little computation, a cost in accuracy. HE and SMPC keep accuracy but need much more computation and communication: they suit cross-silo better." },
    { q: "Why does FedHealth freeze the CNN's lower layers and retrain the upper ones locally?",
      o: ["To shrink the HE-encrypted messages and save battery each round.",
          "Because the lower layers store copies of the user's private data.",
          "The lower layers learn general features; the upper ones adapt to each user.",
          "So the server can't see the upper layers during aggregation."],
      why: "Personalisation through transfer learning: shared general features + classification tuned to each person's physiology. That's how it tackles non-IID differences between users." },
    { q: "In which situation does federated learning make most sense?",
      o: ["A single hospital with all its data already centralised and no partners.",
          "Several competing pharma companies want a shared model without revealing their molecules.",
          "Training on a public image dataset.",
          "A start-up with little data that is homogeneous, public and has no privacy or regulatory requirements."],
      why: "Sensitive or proprietary data spread across owners who won't share it. With public, homogeneous, non-sensitive data, centralising is simpler." }
  ];
  QEN.forEach((e, i) => { Q[i].en = e; });

  paradigms();
  round();
  fedavg();
  devgrid();
  drift();
  stragglers();
  inversion();
  pets();
  decision();
  fedhealth();
  if (window.mountQuiz) window.mountQuiz($("#quiz-host"), Q, "pec2-s8-quiz-v1");
})();
