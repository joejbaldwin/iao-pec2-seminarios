/* PEC 2 · Seminarios — navegación, idioma, animaciones de entrada y motor de quiz */
(function () {
  "use strict";

  // Lista de seminarios: añade ready:true cuando su página exista.
  var SEMINARS = [
    { id: "s1", t: "IA y robótica autónoma", en: "AI and autonomous robotics", ready: true },
    { id: "s2", t: "Enjambre y MAS deliberativos", en: "Swarms and deliberative MAS", ready: true },
    { id: "s3", t: "Generación de código con IA", en: "AI code generation", ready: true },
    { id: "s4", t: "Actividades (HAR) y emociones", en: "Activities (HAR) and emotions", ready: true },
    { id: "s5", t: "Modelos multimodales y generativos", en: "Multimodal and generative models", ready: true },
    { id: "s6", t: "IA explicable y auditoría", en: "Explainable AI and auditing", ready: true },
    { id: "s7", t: "Sistemas RAG", en: "RAG systems", ready: true },
    { id: "s8", t: "Aprendizaje federado y privacidad", en: "Federated learning and privacy", ready: true }
  ];
  window.SEMINARS = SEMINARS;

  function store(k, v) {
    try {
      if (v === undefined) return JSON.parse(localStorage.getItem(k));
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) { return null; }
  }

  var root = document.documentElement;

  /* ----- idioma (ES por defecto; EN = traducción) -----
     En el HTML: <t-es>texto</t-es><t-en>text</t-en> (o clases l-es / l-en en SVG).
     En JS: L("español", "English") y escuchar el evento "langchange". */
  function lang() { return root.getAttribute("data-lang") === "en" ? "en" : "es"; }
  window.LANG = lang;
  window.L = function (es, en) { return lang() === "en" && en != null ? en : es; };
  var L = window.L;
  var esTitle = document.title;
  var langBtn = document.getElementById("lang");

  /* ----- tema ----- */
  var themeBtn = document.getElementById("theme");
  function isDark() {
    var t = root.getAttribute("data-theme");
    if (t) return t === "dark";
    return matchMedia("(prefers-color-scheme: dark)").matches;
  }
  function setTheme(next) {
    root.setAttribute("data-theme", next);
    store("pec2-theme", next);
    document.dispatchEvent(new Event("themechange"));
  }
  if (themeBtn) themeBtn.addEventListener("click", function () { setTheme(isDark() ? "light" : "dark"); });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () {
    document.dispatchEvent(new Event("themechange"));
  });

  /* ----- diseño: colores, letra y fondo (menú 🎨). Se guarda en este navegador. -----
     Los estilos están en designs.css. "auto" = uno por seminario (DMAP, definido en el
     <head> de cada página para que no parpadee al cargar). */
  var DMAP = window.DMAP || { s1: "pizarra", s2: "oceano", s3: "terminal", s4: "papel", s5: "neon", s6: "papel", s7: "neon", s8: "oceano" };
  var DESIGNS = [
    { id: "original", t: ["Original", "Original"], d: ["El de siempre: limpio y neutro", "The usual: clean and neutral"],
      c: [["#f6f5f1", "#1c1c21", "#4053d6"], ["#121316", "#ececf0", "#8c98ff"]], f: "system-ui,sans-serif" },
    { id: "auto", t: ["Uno por seminario", "One per seminar"], d: ["Cada seminario con su propio estilo: más fácil de recordar", "Each seminar has its own style, so it's easier to remember"] },
    { id: "papel", t: ["Papel", "Paper"], d: ["Cuaderno con letra de libro", "Notebook with book type"],
      c: [["#f4eddd", "#2b2418", "#1f4fa3"], ["#1c1914", "#efe6d4", "#9db9ff"]], f: "'Iowan Old Style',Charter,'Palatino Linotype',Georgia,serif" },
    { id: "pizarra", t: ["Pizarra", "Board"], d: ["Pizarra blanca; de tiza en modo oscuro", "Whiteboard; chalkboard in dark mode"],
      c: [["#f3f5f3", "#1d2733", "#1458b0"], ["#1f3127", "#eef2ea", "#ffe08a"]], f: "'Segoe Print','Ink Free','Chalkboard SE','Comic Sans MS',sans-serif" },
    { id: "terminal", t: ["Terminal", "Terminal"], d: ["Consola retro, títulos monoespaciados", "Retro console, monospaced headings"],
      c: [["#f3f7ee", "#16301e", "#0b6a92"], ["#0a0f0c", "#cfe8d4", "#5ad6ff"]], f: "ui-monospace,Consolas,Menlo,monospace" },
    { id: "neon", t: ["Neón", "Neon"], d: ["Synthwave con brillo", "Glowing synthwave"],
      c: [["#fbf5ff", "#22113a", "#a8107f"], ["#110a22", "#f4ecff", "#ff66d4"]], f: "'Avenir Next','Century Gothic','Trebuchet MS',sans-serif" },
    { id: "oceano", t: ["Océano", "Ocean"], d: ["Azules y verdes tranquilos", "Calm blues and greens"],
      c: [["#e9f3f4", "#0d2a33", "#0a6a80"], ["#061a22", "#e3f4f6", "#5ed6e8"]], f: "Seravek,'Gill Sans','Gill Sans MT','Trebuchet MS',sans-serif" }
  ];
  var sem = document.body.getAttribute("data-sem") || "";
  function dById(id) { return DESIGNS.filter(function (x) { return x.id === id; })[0]; }
  function dPref() { var p = store("pec2-design"); return dById(p) ? p : "original"; }
  function dResolve(p) { return p === "auto" ? (DMAP[sem] || "original") : p; }
  function setDesign(p) {
    var r = dResolve(p);
    if (r === "original") root.removeAttribute("data-design"); else root.setAttribute("data-design", r);
  }
  setDesign(dPref()); // por si el <head> no pudo leer localStorage

  var dBtn = null, dMenu = null;
  if (themeBtn) {
    dBtn = document.createElement("button");
    dBtn.type = "button"; dBtn.className = "btn sm"; dBtn.id = "design";
    dBtn.setAttribute("aria-haspopup", "true"); dBtn.setAttribute("aria-expanded", "false");
    dBtn.setAttribute("aria-controls", "dmenu");
    dBtn.setAttribute("aria-label", "Diseño"); dBtn.setAttribute("data-aria-en", "Design");
    dBtn.innerHTML = '<span aria-hidden="true">🎨</span>';
    themeBtn.parentNode.insertBefore(dBtn, themeBtn);
    dMenu = document.createElement("div");
    dMenu.className = "dmenu"; dMenu.id = "dmenu"; dMenu.hidden = true;
    dMenu.setAttribute("role", "radiogroup");
    themeBtn.parentNode.appendChild(dMenu);
  }
  function drawMenu() {
    if (!dMenu) return;
    var p = dPref(), k = isDark() ? 1 : 0;
    var h = '<p class="dm-h"><span>' + L("Diseño", "Design") + "</span><small>" + L("se guarda en este navegador", "saved in this browser") + "</small></p>";
    DESIGNS.forEach(function (x) {
      var sw = x.c
        ? '<span class="dm-sw" aria-hidden="true" style="background:' + x.c[k][0] + ";color:" + x.c[k][1] + ";font-family:" + x.f + '">Aa<i style="background:' + x.c[k][2] + '"></i></span>'
        : '<span class="dm-sw multi" aria-hidden="true"></span>';
      h += '<button type="button" class="dm-o" role="radio" data-d="' + x.id + '" aria-checked="' + (x.id === p) + '" tabindex="' + (x.id === p ? 0 : -1) + '">' +
        sw + "<span><b>" + L(x.t[0], x.t[1]) + "</b><small>" + L(x.d[0], x.d[1]) + "</small></span></button>";
    });
    var note;
    if (p === "auto" && sem) { var r = dById(dResolve(p)); note = L("Este seminario: ", "This seminar: ") + "<b>" + L(r.t[0], r.t[1]) + "</b>."; }
    else if (p === "auto") note = L("La portada usa el original; cada seminario, el suyo.", "The home page uses the original; each seminar uses its own.");
    else note = L("Cada diseño tiene versión clara y oscura.", "Each design has a light and a dark version.");
    var dk = isDark();
    h += '<div class="dm-mode"><span>' + L("Modo", "Mode") + '</span><div class="seg">' +
      '<button type="button" class="btn sm' + (dk ? "" : " on") + '" data-m="light" aria-pressed="' + !dk + '">☀ ' + L("Claro", "Light") + "</button>" +
      '<button type="button" class="btn sm' + (dk ? " on" : "") + '" data-m="dark" aria-pressed="' + dk + '">☾ ' + L("Oscuro", "Dark") + "</button></div></div>";
    dMenu.innerHTML = h + '<p class="dm-note">' + note + "</p>";
    dMenu.setAttribute("aria-label", L("Diseño", "Design"));
  }
  function menuOpen(o) {
    if (!dMenu) return;
    dMenu.hidden = !o;
    dBtn.setAttribute("aria-expanded", o ? "true" : "false");
    if (o) { drawMenu(); var c = dMenu.querySelector('[aria-checked="true"]'); if (c) c.focus(); }
  }
  if (dMenu) {
    dBtn.addEventListener("click", function () { menuOpen(dMenu.hidden); });
    dMenu.addEventListener("click", function (e) {
      var m = e.target.closest("[data-m]");
      if (m) { setTheme(m.dataset.m); var mb = dMenu.querySelector('[data-m="' + m.dataset.m + '"]'); if (mb) mb.focus(); return; }
      var b = e.target.closest(".dm-o"); if (!b) return;
      store("pec2-design", b.dataset.d);
      setDesign(b.dataset.d);
      document.dispatchEvent(new Event("themechange"));
      drawMenu();
      var c = dMenu.querySelector('[data-d="' + b.dataset.d + '"]'); if (c) c.focus();
    });
    dMenu.addEventListener("keydown", function (e) {
      var os = Array.prototype.slice.call(dMenu.querySelectorAll(".dm-o")), i = os.indexOf(document.activeElement);
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        var n = os[(i + (e.key === "ArrowDown" ? 1 : os.length - 1)) % os.length]; if (n) n.focus();
      }
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !dMenu.hidden) { menuOpen(false); dBtn.focus(); } });
    document.addEventListener("click", function (e) { if (!dMenu.hidden && e.target.isConnected && !dMenu.contains(e.target) && !dBtn.contains(e.target)) menuOpen(false); });
    document.addEventListener("themechange", function () { if (!dMenu.hidden) drawMenu(); });
    document.addEventListener("langchange", function () { if (!dMenu.hidden) drawMenu(); });
  }

  /* ----- pestañas ----- */
  var tabs = document.getElementById("tabs");
  var current = document.body.getAttribute("data-sem");
  var tabEls = [];
  if (tabs) {
    SEMINARS.forEach(function (s, i) {
      var el;
      if (s.ready) {
        el = document.createElement("a");
        el.href = s.id + ".html";
        if (s.id === current) { el.className = "tab on"; el.setAttribute("aria-current", "page"); }
        else el.className = "tab";
      } else {
        el = document.createElement("span");
        el.className = "tab soon";
        el.setAttribute("aria-disabled", "true");
      }
      el.textContent = "S" + (i + 1);
      tabs.appendChild(el);
      tabEls.push(el);
    });
    var on = tabs.querySelector(".on");
    if (on && on.scrollIntoView) on.scrollIntoView({ block: "nearest", inline: "center" });
  }
  function tabTitles() {
    tabEls.forEach(function (el, i) {
      var s = SEMINARS[i];
      el.title = "S" + (i + 1) + " · " + L(s.t, s.en) + (s.ready ? "" : L(" (pendiente)", " (coming soon)"));
    });
  }

  /* ----- altura de la barra y progreso de lectura ----- */
  var top = document.querySelector(".top");
  var prog = document.getElementById("prog");
  function setTopH() { if (top) root.style.setProperty("--topH", top.offsetHeight + "px"); }
  function setProg() {
    if (!prog) return;
    var h = document.documentElement.scrollHeight - innerHeight;
    prog.style.width = (h > 0 ? Math.min(100, (scrollY / h) * 100) : 0) + "%";
  }

  /* ----- aplicar idioma ----- */
  function applyLang(l) {
    if (l === "en") root.setAttribute("data-lang", "en"); else root.removeAttribute("data-lang");
    root.lang = l;
    var tEn = document.body.getAttribute("data-title-en");
    document.title = l === "en" && tEn ? tEn : esTitle;
    document.querySelectorAll("[data-aria-en]").forEach(function (el) {
      if (el.dataset.ariaEs == null) el.dataset.ariaEs = el.getAttribute("aria-label") || "";
      el.setAttribute("aria-label", l === "en" ? el.dataset.ariaEn : el.dataset.ariaEs);
    });
    if (langBtn) {
      langBtn.setAttribute("aria-pressed", l === "en" ? "true" : "false");
      langBtn.title = l === "en" ? "Cambiar a español" : "Switch to English";
    }
    tabTitles();
    setTopH();
  }
  applyLang(lang());
  if (langBtn) {
    langBtn.addEventListener("click", function () {
      var next = lang() === "en" ? "es" : "en";
      applyLang(next);
      store("pec2-lang", next);
      document.dispatchEvent(new Event("langchange"));
    });
  }

  setTopH(); setProg();
  addEventListener("resize", setTopH);
  addEventListener("scroll", setProg, { passive: true });

  /* ----- aparición al hacer scroll ----- */
  var revealEls = document.querySelectorAll(".reveal,.stagger");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  }

  /* ----- tarjetas giratorias ----- */
  document.querySelectorAll(".flip").forEach(function (b) {
    b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", function () {
      var on = b.classList.toggle("on");
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  });

  /* ----- fondo: partículas lentas a tres profundidades (solo decorativo) -----
     Lejos: pequeñas, tenues y lentas. Cerca: más grandes, suaves y algo más rápidas,
     y se desplazan más al hacer scroll (paralaje). Con "reducir movimiento" quedan quietas. */
  (function () {
    var cv = document.createElement("canvas");
    var ctx = cv.getContext && cv.getContext("2d");
    if (!ctx) return;
    cv.id = "bg-fx";
    cv.setAttribute("aria-hidden", "true");
    document.body.insertBefore(cv, document.body.firstChild);

    var RMq = matchMedia("(prefers-reduced-motion: reduce)");
    var LAYERS = [
      { share: 0.50, r: [0.9, 1.6], a: 0.7, v: 5, par: 0.04, soft: 0 },
      { share: 0.32, r: [1.6, 2.6], a: 0.6, v: 9, par: 0.10, soft: 0 },
      { share: 0.18, r: [3.2, 5.6], a: 0.32, v: 15, par: 0.20, soft: 1 }
    ];
    var PAL = ["--accent", "--accent", "--accent", "--accent", "--up", "--up", "--warn"];
    var M = 40, W = 0, H = 0, ps = [], sprites = {}, raf = 0, last = 0, t = 0, dark = true;

    function rnd(a, b) { return a + Math.random() * (b - a); }
    function mod(a, n) { return ((a % n) + n) % n; }
    function rgb(c) {
      var k = document.createElement("canvas"); k.width = k.height = 1;
      var x = k.getContext("2d"); x.fillStyle = "#888"; x.fillStyle = c; x.fillRect(0, 0, 1, 1);
      var d = x.getImageData(0, 0, 1, 1).data; return d[0] + "," + d[1] + "," + d[2];
    }
    function sprite(col, soft) {
      var S = 64, k = document.createElement("canvas"); k.width = k.height = S;
      var x = k.getContext("2d"), g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
      var stops = soft ? [[0, 0.9], [0.5, 0.7], [0.8, 0.12], [1, 0]] : [[0, 1], [0.5, 0.95], [0.7, 0.2], [1, 0]];
      stops.forEach(function (s) { g.addColorStop(s[0], "rgba(" + col + "," + s[1] + ")"); });
      x.fillStyle = g; x.fillRect(0, 0, S, S); return k;
    }
    function colours() {
      var cs = getComputedStyle(root); dark = isDark(); sprites = {};
      PAL.forEach(function (v) {
        if (!sprites[v]) { var c = rgb(cs.getPropertyValue(v).trim() || "#888"); sprites[v] = [sprite(c, 0), sprite(c, 1)]; }
      });
    }
    function make() {
      var u = Math.random(), li = u < LAYERS[0].share ? 0 : u < LAYERS[0].share + LAYERS[1].share ? 1 : 2, ly = LAYERS[li];
      var ang = -Math.PI / 2 + rnd(-0.7, 0.7), sp = ly.v * rnd(0.7, 1.3);
      return { l: li, x: Math.random() * (W + 2 * M), y: Math.random() * (H + 2 * M), r: rnd(ly.r[0], ly.r[1]),
        vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, sa: rnd(4, 12) * (li + 1) / 2, sw: rnd(0.08, 0.22),
        ph: rnd(0, 6.283), tw: rnd(0.15, 0.5), c: PAL[Math.floor(Math.random() * PAL.length)] };
    }
    function size() {
      var oW = W, oH = H, dpr = Math.min(2, window.devicePixelRatio || 1);
      W = innerWidth; H = innerHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (oW) ps.forEach(function (p) { p.x *= (W + 2 * M) / (oW + 2 * M); p.y *= (H + 2 * M) / (oH + 2 * M); });
      var n = Math.max(18, Math.min(Math.round(W * H / 9000), W < 600 ? 42 : 120));
      while (ps.length < n) ps.push(make());
      if (ps.length > n) ps.length = n;
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      var still = RMq.matches, sy = still ? 0 : scrollY, k = dark ? 1 : 0.75;
      for (var i = 0; i < ps.length; i++) {
        var p = ps[i], ly = LAYERS[p.l];
        var x = mod(p.x + (still ? 0 : Math.sin(t * p.sw + p.ph) * p.sa), W + 2 * M) - M;
        var y = mod(p.y - sy * ly.par, H + 2 * M) - M;
        var s = p.r * (ly.soft ? 2.2 : 2);
        ctx.globalAlpha = ly.a * k * (still ? 0.9 : 0.75 + 0.25 * Math.sin(t * p.tw + p.ph * 1.7));
        ctx.drawImage(sprites[p.c][ly.soft], x - s, y - s, 2 * s, 2 * s);
      }
      ctx.globalAlpha = 1;
    }
    function frame(now) {
      raf = 0;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now; t += dt;
      for (var i = 0; i < ps.length; i++) {
        var p = ps[i];
        p.x = mod(p.x + p.vx * dt, W + 2 * M); p.y = mod(p.y + p.vy * dt, H + 2 * M);
      }
      draw(); go();
    }
    function go() { if (!raf && !RMq.matches && !document.hidden) raf = requestAnimationFrame(frame); }
    function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; last = 0; }

    size(); colours(); draw(); go();
    requestAnimationFrame(function () { cv.classList.add("on"); });
    addEventListener("resize", function () { size(); draw(); });
    document.addEventListener("themechange", function () { colours(); draw(); });
    document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); else go(); });
    RMq.addEventListener("change", function () { stop(); draw(); go(); });
  })();

  /* ----- quiz ----- */
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  // questions: [{tag, q, o:[...], a: índice correcto, why, en:{tag?, q, o, why}}]
  window.mountQuiz = function (host, questions, key) {
    var saved = store(key) || {};
    var bar = el("div", "quiz-bar");
    var score = el("div", "quiz-score");
    var ctr = el("div", "seg");
    var bWrong = el("button", "btn sm");
    var bReset = el("button", "btn sm");
    ctr.appendChild(bWrong); ctr.appendChild(bReset);
    bar.appendChild(score); bar.appendChild(ctr);
    var list = el("div", "quiz-list");
    host.appendChild(bar); host.appendChild(list);
    var orders;
    function reshuffle() {
      orders = questions.map(function (q) { return shuffle(q.o.map(function (_, k) { return k; })); });
    }

    function update() {
      var done = 0, ok = 0;
      questions.forEach(function (q, i) {
        if (saved[i] != null) { done++; if (saved[i] === q.a) ok++; }
      });
      score.innerHTML = ok + " / " + questions.length + " <span class='muted'>" +
        L("correctas · ", "correct · ") + done + L(" respondidas", " answered") + "</span>";
    }

    function render() {
      bWrong.textContent = L("Solo falladas", "Wrong only");
      bReset.textContent = L("Reiniciar", "Reset");
      list.innerHTML = "";
      questions.forEach(function (q, i) {
        var t = lang() === "en" && q.en ? q.en : q;
        var box = el("div", "q");
        var topRow = el("div", "q-top");
        topRow.appendChild(el("span", "q-n", String(i + 1).padStart(2, "0")));
        var tag = t.tag || q.tag;
        if (tag) topRow.appendChild(el("span", "tag", tag));
        box.appendChild(topRow);
        box.appendChild(el("p", "q-t", t.q));
        var btns = [];
        orders[i].forEach(function (k) {
          var b = el("button", "opt", t.o[k]);
          b.dataset.k = k;
          b.addEventListener("click", function () { answer(k); });
          btns.push(b); box.appendChild(b);
        });
        box.appendChild(el("div", "why", (t.why || "")));
        function paint(k, animate) {
          box.classList.add("done", k === q.a ? "right" : "wrong");
          if (!animate) box.style.animation = "none";
          btns.forEach(function (b) {
            var bk = +b.dataset.k;
            b.disabled = true;
            if (bk === q.a) b.classList.add("ok");
            else if (bk === k) b.classList.add("bad");
            else b.classList.add("dim");
          });
        }
        function answer(k) {
          if (saved[i] != null) return;
          saved[i] = k; store(key, saved); paint(k, true); update();
        }
        if (saved[i] != null) paint(saved[i], false);
        list.appendChild(box);
      });
      update();
    }

    bWrong.addEventListener("click", function () {
      var on = list.classList.toggle("only-wrong");
      bWrong.classList.toggle("on", on);
    });
    bReset.addEventListener("click", function () {
      saved = {}; store(key, saved);
      list.classList.remove("only-wrong"); bWrong.classList.remove("on");
      reshuffle(); render();
    });
    document.addEventListener("langchange", render);
    reshuffle(); render();
  };
})();
