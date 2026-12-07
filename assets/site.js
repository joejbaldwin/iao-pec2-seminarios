/* PEC 2 · Seminarios — navegación, animaciones de entrada y motor de quiz */
(function () {
  "use strict";

  // Lista de seminarios: añade ready:true cuando su página exista.
  var SEMINARS = [
    { id: "s1", t: "IA y robótica autónoma" },
    { id: "s2", t: "Enjambre y MAS deliberativos" },
    { id: "s3", t: "Generación de código con IA" },
    { id: "s4", t: "Actividades (HAR) y emociones" },
    { id: "s5", t: "Modelos multimodales y generativos" },
    { id: "s6", t: "IA explicable y auditoría", ready: true },
    { id: "s7", t: "Sistemas RAG" },
    { id: "s8", t: "Aprendizaje federado y privacidad" }
  ];
  window.SEMINARS = SEMINARS;

  function store(k, v) {
    try {
      if (v === undefined) return JSON.parse(localStorage.getItem(k));
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) { return null; }
  }

  /* ----- tema ----- */
  var root = document.documentElement;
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
  if (tabs) {
    SEMINARS.forEach(function (s, i) {
      var label = "S" + (i + 1);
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
      el.textContent = label;
      el.title = label + " · " + s.t + (s.ready ? "" : " (pendiente)");
      tabs.appendChild(el);
    });
    var on = tabs.querySelector(".on");
    if (on && on.scrollIntoView) on.scrollIntoView({ block: "nearest", inline: "center" });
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

  // questions: [{tag, q, o:[...], a: índice correcto, why}]
  window.mountQuiz = function (host, questions, key) {
    var saved = store(key) || {};
    var bar = el("div", "quiz-bar");
    var score = el("div", "quiz-score");
    var ctr = el("div", "seg");
    var bWrong = el("button", "btn sm", "Solo falladas");
    var bReset = el("button", "btn sm", "Reiniciar");
    ctr.appendChild(bWrong); ctr.appendChild(bReset);
    bar.appendChild(score); bar.appendChild(ctr);
    var list = el("div", "quiz-list");
    host.appendChild(bar); host.appendChild(list);

    function update() {
      var done = 0, ok = 0;
      questions.forEach(function (q, i) {
        if (saved[i] != null) { done++; if (saved[i] === q.a) ok++; }
      });
      score.innerHTML = ok + " / " + questions.length + " <span class='muted'>correctas · " + done + " respondidas</span>";
    }

    function render() {
      list.innerHTML = "";
      questions.forEach(function (q, i) {
        var box = el("div", "q");
        var topRow = el("div", "q-top");
        topRow.appendChild(el("span", "q-n", String(i + 1).padStart(2, "0")));
        if (q.tag) topRow.appendChild(el("span", "tag", q.tag));
        box.appendChild(topRow);
        box.appendChild(el("p", "q-t", q.q));
        var order = shuffle(q.o.map(function (_, k) { return k; }));
        var btns = [];
        order.forEach(function (k) {
          var b = el("button", "opt", q.o[k]);
          b.dataset.k = k;
          b.addEventListener("click", function () { answer(k); });
          btns.push(b); box.appendChild(b);
        });
        box.appendChild(el("div", "why", (q.why || "")));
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
      render();
    });
    render();
  };
})();
