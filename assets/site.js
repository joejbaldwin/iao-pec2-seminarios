/* PEC 2 · Seminarios — navegación, idioma, animaciones de entrada y motor de quiz */
(function () {
  "use strict";

  // Lista de seminarios: añade ready:true cuando su página exista.
  var SEMINARS = [
    { id: "s1", t: "IA y robótica autónoma", en: "AI and autonomous robotics", ready: true },
    { id: "s2", t: "Enjambre y MAS deliberativos", en: "Swarms and deliberative MAS" },
    { id: "s3", t: "Generación de código con IA", en: "AI code generation", ready: true },
    { id: "s4", t: "Actividades (HAR) y emociones", en: "Activities (HAR) and emotions" },
    { id: "s5", t: "Modelos multimodales y generativos", en: "Multimodal and generative models" },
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
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var next = isDark() ? "light" : "dark";
      root.setAttribute("data-theme", next);
      store("pec2-theme", next);
      document.dispatchEvent(new Event("themechange"));
    });
  }
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () {
    document.dispatchEvent(new Event("themechange"));
  });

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
