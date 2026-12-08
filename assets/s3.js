/* S3 · Generación de código con IA — widgets y test */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const EN = () => document.documentElement.getAttribute("data-lang") === "en";
  const L = (es, en) => (EN() ? en : es);
  const onLang = (fn) => document.addEventListener("langchange", fn);
  // Decimales: coma en ES, punto en EN. fix() deja siempre d decimales.
  const fix = (v, d) => { const s = v.toFixed(d); return EN() ? s : s.replace(".", ","); };
  const pct = (v) => Math.round(v * 100) + (EN() ? "%" : " %");
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  // Repr de Python para una cadena (comillas dobles si contiene comillas simples).
  const pyStr = (s) => (s.indexOf("'") >= 0 && s.indexOf('"') < 0 ? '"' + s + '"' : "'" + s.replace(/'/g, "\\'") + "'");

  // Pestañas genéricas: botones con data-key y paneles con el mismo data-key.
  function tabs(root, btnSel, paneSel, key) {
    const btns = $$(btnSel, root), panes = $$(paneSel, root);
    btns.forEach((b) => b.addEventListener("click", () => {
      btns.forEach((x) => { const on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-selected", on ? "true" : "false"); });
      panes.forEach((p) => p.classList.toggle("on", p.dataset[key] === b.dataset[key]));
    }));
  }
  // Segmentado simple: llama a fn(valor) al pulsar.
  function seg(root, attr, fn) {
    const btns = $$(".btn", root);
    btns.forEach((b) => b.addEventListener("click", () => {
      btns.forEach((x) => x.classList.toggle("on", x === b));
      fn(b.getAttribute(attr));
    }));
  }

  /* ---------- 01 · siguiente token, contexto y temperatura ---------- */
  function tokens() {
    const box = $("#tok"); if (!box) return;
    const C = [
      { code: "f\"SELECT * FROM usuarios WHERE email = '{email}'\")", bad: true, es: "f-string · vulnerable", en: "f-string · vulnerable" },
      { code: "\"SELECT id FROM usuarios WHERE email = ?\", (email,))", bad: false, es: "parametrizada · segura", en: "parameterised · safe" },
      { code: "\"SELECT * FROM usuarios WHERE email = '\" + email + \"'\")", bad: true, es: "concatenación · vulnerable", en: "concatenation · vulnerable" }
    ];
    // Logits ilustrativos: sin requisito gana lo más habitual (f-string); con requisito, la parametrizada.
    const LOG = [[1.6, 1.1, 0.4], [0.1, 2.6, -0.6]];
    const temp = $("#tok-temp"), tv = $("#tok-tv"), bars = $("#tok-bars"), out = $("#tok-out"), msg = $("#tok-msg"), tal = $("#tok-tally");
    let ctx = 0, tally = [], timer = 0;
    const T = () => temp.value / 100;
    function probs() {
      const l = LOG[ctx], t = T();
      if (t < 0.05) { const m = l.indexOf(Math.max.apply(null, l)); return l.map((_, i) => (i === m ? 1 : 0)); }
      const e = l.map((v) => Math.exp(v / t)), s = e.reduce((a, b) => a + b, 0);
      return e.map((v) => v / s);
    }
    const rows = C.map((c) => {
      const r = document.createElement("div");
      r.className = "tok-row " + (c.bad ? "bad" : "good");
      r.innerHTML = '<code>' + esc(c.code) + '</code><span class="tok-tag"></span><span class="tok-bar"><i></i></span><b class="num"></b>';
      bars.appendChild(r);
      return r;
    });
    function sample() {
      const p = probs(); let r = Math.random(), i = 0;
      for (; i < p.length - 1; i++) { r -= p[i]; if (r < 0) break; }
      return i;
    }
    function showOut(i) {
      out.className = "tok-cur " + (C[i].bad ? "bad" : "good");
      out.textContent = C[i].code;
    }
    function drawTally() {
      if (!tally.length) { tal.innerHTML = ""; return; }
      const nb = tally.filter((i) => C[i].bad).length;
      tal.innerHTML = tally.map((i) => '<i class="' + (C[i].bad ? "bad" : "good") + '"></i>').join("") +
        "<small>" + nb + " " + L("vulnerables", "vulnerable") + " / " + tally.length + "</small>";
    }
    function message() {
      const t = T();
      let m;
      if (t < 0.05) m = ctx ? L("Temperatura 0 y el requisito en el contexto: sale <b>siempre</b> la consulta parametrizada. Más estable… pero hay que verificarla igualmente.", "Temperature 0 with the requirement in context: the parameterised query comes out <b>every time</b>. More stable… but it still has to be verified.")
        : L("Temperatura 0: elige <b>siempre</b> la opción más probable, y aquí es la f-string vulnerable (lo más habitual en el entrenamiento ≠ lo más seguro). <b>Predecible no es correcto.</b>", "Temperature 0: it <b>always</b> picks the most likely option, and here that's the vulnerable f-string (most common in training ≠ safest). <b>Predictable isn't correct.</b>");
      else if (ctx) m = L("El requisito entra en la <b>ventana de contexto</b> y desplaza las probabilidades hacia la consulta parametrizada. Ayuda, pero no garantiza nada: hay que verificar.", "The requirement enters the <b>context window</b> and shifts the probabilities towards the parameterised query. It helps, but guarantees nothing: you still have to verify.");
      else if (t > 1.1) m = L("Temperatura alta: más diversidad. La misma petición da soluciones distintas, incluidas las menos probables.", "High temperature: more diversity. The same request gives different solutions, including the less likely ones.");
      else m = L("Sin requisitos, el modelo rellena los huecos con lo más probable según su entrenamiento, que no tiene por qué ser lo más seguro.", "Without requirements, the model fills the gaps with whatever is most likely from its training, which isn't necessarily the safest.");
      msg.innerHTML = m;
    }
    function render() {
      tv.textContent = fix(T(), 1);
      const p = probs();
      rows.forEach((r, i) => {
        r.querySelector("i").style.width = (p[i] * 100).toFixed(1) + "%";
        r.querySelector("b").textContent = pct(p[i]);
        r.querySelector(".tok-tag").textContent = L(C[i].es, C[i].en);
      });
      message();
      drawTally();
    }
    function reset() { clearInterval(timer); tally = []; out.className = "tok-cur"; out.textContent = "▌"; }
    seg($("#tok-ctx"), "data-c", (c) => { ctx = +c; reset(); render(); });
    temp.addEventListener("input", () => { reset(); render(); });
    $("#tok-1").addEventListener("click", () => {
      clearInterval(timer);
      const i = sample(); showOut(i);
      tally.push(i); if (tally.length > 20) tally.shift();
      drawTally();
    });
    $("#tok-20").addEventListener("click", () => {
      clearInterval(timer); tally = [];
      if (RM) { for (let k = 0; k < 20; k++) tally.push(sample()); showOut(tally[19]); drawTally(); return; }
      timer = setInterval(() => {
        const i = sample(); tally.push(i); showOut(i); drawTally();
        if (tally.length >= 20) clearInterval(timer);
      }, 70);
    });
    onLang(render);
    render();
  }

  /* ---------- 03 · pass@k ---------- */
  function passk() {
    const box = $("#pk"); if (!box) return;
    const n = $("#pk-n"), c = $("#pk-c"), k = $("#pk-k"), dots = $("#pk-dots"), calc = $("#pk-calc"), msg = $("#pk-msg");
    let trials = 0, hits = 0, order = [], p = 0;
    const comb = (a, b) => { if (b < 0 || b > a) return 0; b = Math.min(b, a - b); let r = 1; for (let i = 1; i <= b; i++) r = (r * (a - b + i)) / i; return Math.round(r); };
    function shuffle(N) { const a = Array.from({ length: N }, (_, i) => i); for (let i = N - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    function base() { return L("Pulsa «Elegir k al azar» para simularlo.", "Press “Pick k at random” to simulate it."); }
    function render(reshuffle) {
      c.max = n.value; k.max = n.value;
      if (+c.value > +n.value) c.value = n.value;
      if (+k.value > +n.value) k.value = n.value;
      const N = +n.value, Cc = +c.value, K = +k.value;
      $("#pk-nv").textContent = N; $("#pk-cv").textContent = Cc; $("#pk-kv").textContent = K;
      if (reshuffle || order.length !== N) order = shuffle(N);
      dots.innerHTML = order.map((o) => '<i class="' + (o < Cc ? "ok" : "") + '"></i>').join("");
      const a = comb(N - Cc, K), b = comb(N, K);
      p = 1 - a / b;
      calc.innerHTML = "pass@" + K + " = 1 − C(" + (N - Cc) + ", " + K + ") / C(" + N + ", " + K + ") = 1 − " + a + "/" + b + " = <b>" + fix(p, 2) + "</b>";
      trials = 0; hits = 0;
      msg.textContent = base();
    }
    [n, c, k].forEach((el) => el.addEventListener("input", () => render(el !== k)));
    $("#pk-draw").addEventListener("click", () => {
      const N = +n.value, Cc = +c.value, K = +k.value;
      const pick = shuffle(N).slice(0, K);
      const ds = $$("i", dots);
      ds.forEach((d, i) => d.classList.toggle("pick", pick.indexOf(i) >= 0));
      const ok = pick.some((i) => order[i] < Cc);
      trials++; if (ok) hits++;
      msg.innerHTML = (ok ? L("✓ Al menos una correcta", "✓ At least one correct") : L("✗ Las k elegidas son incorrectas", "✗ All k picked are wrong")) +
        " · " + L("simulado", "simulated") + ": " + hits + "/" + trials + " = " + fix(hits / trials, 2) + " · " + L("fórmula", "formula") + ": " + fix(p, 2);
    });
    $$("[data-k]", box).forEach((b) => b.addEventListener("click", () => { n.value = 10; c.max = 10; k.max = 10; c.value = 3; k.value = b.dataset.k; render(true); }));
    onLang(() => render(false));
    render(true);
  }

  /* ---------- 03 · SWE-bench ---------- */
  function swe() {
    const box = $("#swe"); if (!box) return;
    let s = 0;
    const ok = '<span class="pill ok">✓</span>', no = '<span class="pill no">✗</span>';
    function render() {
      $("#swe-f2p").innerHTML = ok;
      $("#swe-p2p").innerHTML = s ? no : ok;
      $("#swe-v").innerHTML = s
        ? L("<b>No resuelta ✗</b>: arregla la incidencia, pero rompe algo que ya funcionaba (<b>regresión</b>).", "<b>Not resolved ✗</b>: it fixes the issue but breaks something that already worked (a <b>regression</b>).")
        : L("<b>Resuelta ✓</b>: arregla la incidencia sin romper nada más.", "<b>Resolved ✓</b>: it fixes the issue without breaking anything else.");
      box.classList.toggle("fail", !!s);
    }
    seg($("#swe-seg"), "data-s", (v) => { s = +v; render(); });
    onLang(render);
    render();
  }

  /* ---------- 04 · clasificar en los tres planos ---------- */
  function classify() {
    const box = $("#cls"); if (!box) return;
    const P = [
      { es: "1 · Modelo", en: "1 · Model" }, { es: "2 · Programa", en: "2 · Program" }, { es: "3 · Organización", en: "3 · Organisation" }
    ];
    const I = [
      { a: 0, es: "Comparar el pass@1 de dos asistentes antes de comprar licencias.", en: "Compare two assistants' pass@1 before buying licences.",
        wes: "Capacidad general del asistente → decisión de adopción.", wen: "The assistant's general ability → adoption decision." },
      { a: 1, es: "Ejecutar pytest con la entrada ' OR '1'='1 sobre la función generada.", en: "Run pytest with the input ' OR '1'='1 against the generated function.",
        wes: "Comprueba un artefacto concreto.", wen: "Checks one specific artefact." },
      { a: 2, es: "Comprobar si un fragmento generado copia código con una licencia incompatible.", en: "Check whether a generated snippet copies code under an incompatible licence.",
        wes: "Propiedad intelectual: ¿podemos usarlo o venderlo?", wen: "Intellectual property: can we use or sell it?" },
      { a: 1, es: "Pasar Bandit al pull request que añade la función de búsqueda.", en: "Run Bandit on the pull request that adds the lookup function.",
        wes: "Análisis estático de un cambio concreto.", wen: "Static analysis of one specific change." },
      { a: 0, es: "Montar un golden set con tareas propias para elegir proveedor.", en: "Build a golden set of in-house tasks to choose a provider.",
        wes: "Evalúa asistentes con tus tareas, no un programa concreto.", wen: "Rates assistants on your tasks, not one specific program." },
      { a: 2, es: "Pactar con el proveedor que no entrene con nuestro código.", en: "Agree with the provider that it won't train on our code.",
        wes: "Contrato y confidencialidad: aseguramiento organizativo.", wen: "Contract and confidentiality: organisational assurance." }
    ];
    const ans = I.map(() => -1);
    function render() {
      const right = ans.filter((v, i) => v === I[i].a).length, done = ans.filter((v) => v >= 0).length;
      box.innerHTML = '<div class="cls-top"><span>' + L("Aciertos", "Correct") + ": <b>" + right + "/" + I.length + "</b></span>" +
        (done ? '<button class="btn sm" data-r="1">' + L("Reiniciar", "Reset") + "</button>" : "") + "</div>" +
        I.map((it, i) => {
          const a = ans[i], st = a < 0 ? "" : a === it.a ? " right" : " wrong";
          return '<div class="cls-i' + st + '"><p>' + esc(L(it.es, it.en)) + '</p><div class="cls-b">' +
            P.map((p, j) => '<button class="btn sm' + (a === j ? " on" : "") + (a >= 0 && j === it.a ? " ans" : "") + '" data-i="' + i + '" data-j="' + j + '"' + (a >= 0 ? " disabled" : "") + ">" + L(p.es, p.en) + "</button>").join("") +
            "</div>" + (a >= 0 ? '<p class="cls-why">' + (a === it.a ? "✓ " : "✗ ") + esc(L(it.wes, it.wen)) + "</p>" : "") + "</div>";
        }).join("");
    }
    box.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.r) ans.fill(-1);
      else ans[+b.dataset.i] = +b.dataset.j;
      render();
    });
    onLang(render);
    render();
  }

  /* ---------- 05 · laboratorio de inyección SQL ---------- */
  function sqlLab() {
    const box = $("#sql"); if (!box) return;
    const ROWS = [[1, "Ana", "ana@uc3m.es"], [2, "Luis", "luis@uc3m.es"], [3, "Eva", "eva@uc3m.es"]];
    const inp = $("#sql-email"), q = $("#sql-q"), tb = $("#sql-t tbody"), res = $("#sql-res");
    let v = 0;
    const exact = (s) => ROWS.map((r, i) => (r[2] === s ? i : -1)).filter((i) => i >= 0);
    // Simula cómo interpreta SQLite la consulta construida con f-string.
    function vulnerable(s) {
      if (s.indexOf("'") < 0) return { rows: exact(s), inj: false };
      let m = s.match(/^(.*?)'\s*or\s*'([^']*)'\s*=\s*'([^']*)$/i);
      if (m) { const always = m[2] === m[3]; return { rows: ROWS.map((r, i) => (always || r[2] === m[1] ? i : -1)).filter((i) => i >= 0), inj: always }; }
      m = s.match(/^(.*?)'\s*or\s+(\d+)\s*=\s*(\d+)\s*(--.*)?$/i);
      if (m) { const always = m[2] === m[3]; return { rows: ROWS.map((r, i) => (always || r[2] === m[1] ? i : -1)).filter((i) => i >= 0), inj: always }; }
      return { err: true, rows: [] };
    }
    const tup = (r, all) => "(" + r[0] + ", '" + r[1] + "', '" + r[2] + "')";
    function render() {
      const s = inp.value;
      let out;
      if (v === 0) {
        q.innerHTML = "SELECT * FROM usuarios WHERE email = '<mark class=\"bad\">" + esc(s) + "</mark>'";
        out = vulnerable(s);
      } else {
        q.innerHTML = "SELECT id, nombre, email FROM usuarios WHERE email = ?\n<span class=\"cm\"># " + L("parámetro (dato, nunca código)", "parameter (data, never code)") + ": (<mark class=\"good\">" + esc(pyStr(s)) + "</mark>,)</span>";
        out = { rows: exact(s), inj: false };
      }
      const ret = out.rows.length ? out.rows[0] : -1;
      tb.innerHTML = ROWS.map((r, i) => '<tr class="' + (out.rows.indexOf(i) >= 0 ? "hit" : "") + (i === ret ? " ret" : "") + '"><td>' + r[0] + "</td><td>" + r[1] + "</td><td>" + r[2] + "</td></tr>").join("");
      let h;
      if (out.err) h = '<p class="sql-r wa">💥 ' + L("Error de sintaxis SQL: la comilla rompe la consulta. No devuelve datos, pero delata que la entrada se mezcla con el código.", "SQL syntax error: the quote breaks the query. No data comes back, but it shows the input is being mixed into the code.") + "</p>";
      else if (out.inj) h = '<p class="sql-r bad">⚠ fetchone() → <code>' + esc(tup(ROWS[ret])) + "</code></p><p class=\"small\">" + L("<b>La condición inyectada siempre es verdadera</b>: vale para todas las filas y fetchone() devuelve la primera, los datos de Ana, aunque nadie pidió su correo. Con fetchall() saldría la tabla entera.", "<b>The injected condition is always true</b>: it holds for every row and fetchone() returns the first one, Ana's data, even though nobody asked for her email. With fetchall() the whole table would come out.") + "</p>";
      else if (ret >= 0) h = '<p class="sql-r ok">fetchone() → <code>' + esc(tup(ROWS[ret])) + "</code></p><p class=\"small\">" + L("Búsqueda normal: las dos versiones funcionan igual. Por eso la prueba funcional habitual no ve la diferencia.", "Normal lookup: both versions behave the same. That's why the usual functional test can't tell them apart.") + "</p>";
      else h = '<p class="sql-r ok">fetchone() → <code>None</code></p><p class="small">' + (v === 1 && s.indexOf("'") >= 0
        ? L("Con parámetros, la entrada se busca <b>literalmente como un correo</b>: no hay coincidencias. Es un dato, nunca parte de la instrucción SQL.", "With parameters, the input is searched for <b>literally as an email</b>: no matches. It's data, never part of the SQL statement.")
        : L("No existe ese usuario: devuelve None.", "No such user: it returns None.")) + "</p>";
      res.innerHTML = h;
      box.classList.toggle("pwned", !!out.inj);
    }
    seg($("#sql-v"), "data-v", (x) => { v = +x; render(); });
    $$(".sql-pre .btn", box).forEach((b) => b.addEventListener("click", () => { inp.value = b.dataset.e; render(); }));
    inp.addEventListener("input", render);
    onLang(render);
    render();
  }

  /* ---------- 05 · tres mecanismos ---------- */
  function mech() {
    const box = $("#mech"); if (!box) return;
    tabs(box, ".mech-tabs .btn", ".mech-pane", "m");
    const chk = $("#mech-mal"), row = $("#mech-row"), mal = $(".mal", box), msg = $("#mech-msg");
    let on = false;
    function render() {
      chk.classList.toggle("on", on); chk.setAttribute("aria-pressed", on ? "true" : "false");
      row.hidden = !on; mal.classList.toggle("off", !on);
      msg.innerHTML = on
        ? L("Con la prueba maliciosa, la versión zero-shot <b>falla</b> (devuelve a Ana). Las pruebas detectan la inyección <b>solo si alguien la previó</b>.", "With the malicious test, the zero-shot version <b>fails</b> (it returns Ana). Tests catch the injection <b>only if someone foresaw it</b>.")
        : L("Sin la prueba maliciosa, <b>las dos versiones parecen correctas</b>: es la misma prueba funcional que usaría un benchmark. Las pruebas solo encuentran lo que alguien pensó probar.", "Without the malicious test, <b>both versions look correct</b>: it's the same functional test a benchmark would use. Tests only find what someone thought to test.");
    }
    chk.addEventListener("click", () => { on = !on; render(); });
    onLang(render);
    render();
  }

  /* ---------- 06 · criterios de aceptación por nivel de riesgo ---------- */
  function accept() {
    const box = $("#acc"); if (!box) return;
    const D = {
      1: { es: "Prototipos o scripts internos sin datos personales.", en: "Prototypes or internal scripts with no personal data." },
      2: { es: "Servicios internos en producción con datos no sensibles.", en: "Internal production services with non-sensitive data." },
      3: { es: "Datos personales, autenticación, pagos o infraestructura crítica.", en: "Personal data, authentication, payments or critical infrastructure." }
    };
    const I = [
      { l: 1, es: "Requisitos y nivel de riesgo definidos antes de generar", en: "Requirements and risk level defined before generating" },
      { l: 1, es: "Inventario: asistente, modelo y persona que acepta", en: "Inventory: assistant, model and the person who signs off" },
      { l: 1, es: "Pruebas registradas (casos límite, maliciosos, regresión)", en: "Recorded tests (edge cases, malicious inputs, regressions)" },
      { l: 1, es: "Linter o análisis estático (SAST desde el nivel 2)", en: "Linter or static analysis (SAST from level 2)" },
      { l: 1, es: "Revisión humana (independiente y de seguridad en el nivel 3)", en: "Human review (independent and security-focused at level 3)" },
      { l: 2, es: "SCA, escaneo de secretos y revisión de licencias", en: "SCA, secret scanning and licence review" },
      { l: 2, es: "Logs y monitorización", en: "Logs and monitoring" },
      { l: 3, es: "Modelado de amenazas, DAST, SBOM y plan de incidentes", en: "Threat modelling, DAST, SBOM and an incident plan" },
      { l: 3, es: "Contratos (confidencialidad, sin entrenar con tus datos), RGPD y rol en el AI Act", en: "Contracts (confidentiality, no training on your data), GDPR and AI Act role" }
    ];
    const done = I.map(() => false);
    let lv = 2;
    const list = $("#acc-list"), out = $("#acc-out"), desc = $("#acc-desc");
    function render() {
      desc.textContent = L(D[lv].es, D[lv].en);
      list.innerHTML = I.map((it, i) => {
        const na = it.l > lv;
        return '<button class="chk' + (done[i] && !na ? " on" : "") + (na ? " na" : "") + '" data-i="' + i + '"' + (na ? " disabled" : "") + ' aria-pressed="' + (done[i] && !na) + '">' +
          esc(L(it.es, it.en)) + (na ? " <small>" + L("· no exigido en este nivel", "· not required at this level") + "</small>" : "") + "</button>";
      }).join("");
      const req = I.map((it, i) => i).filter((i) => I[i].l <= lv), miss = req.filter((i) => !done[i]).length;
      out.className = "acc-out " + (miss ? "no" : "ok");
      out.innerHTML = miss
        ? L("Faltan <b>" + miss + " de " + req.length + "</b> controles del nivel " + lv + " → corregir antes de aceptar (o rechazar).", "<b>" + miss + " of " + req.length + "</b> level " + lv + " controls missing → fix before accepting (or reject).")
        : L("✓ Todo lo exigido en el nivel " + lv + " está cubierto → se puede aceptar, archivando evidencias (prompts, salidas, revisiones, aprobaciones).", "✓ Everything required at level " + lv + " is covered → it can be accepted, keeping the evidence (prompts, outputs, reviews, approvals).");
    }
    list.addEventListener("click", (e) => { const b = e.target.closest(".chk"); if (!b || b.disabled) return; const i = +b.dataset.i; done[i] = !done[i]; render(); });
    seg($("#acc-lv"), "data-l", (l) => { lv = +l; render(); });
    onLang(render);
    render();
  }

  /* ---------- test ---------- */
  const Q = [
    { tag: "P1", q: "¿Cómo genera código un modelo de lenguaje?",
      o: ["Predice el siguiente token a partir de los anteriores, una y otra vez.",
          "Busca en una base de datos interna la función más parecida y la copia entera.",
          "Compila y ejecuta varias versiones hasta que una pasa todas las pruebas.",
          "Traduce la instrucción a una gramática formal y deriva el programa paso a paso."],
      a: 0, why: "Generación autorregresiva: cada token nuevo depende de la secuencia anterior. Generar no implica ejecutar ni probar; algunos asistentes pueden hacerlo si tienen herramientas, pero eso es aparte." },
    { tag: "P1", q: "¿Qué afirmación sobre la ventana de contexto es correcta?",
      o: ["Cuanta más información se añada al prompt, mejor será siempre el código, porque el modelo no se confunde con instrucciones de más.",
          "Es la cantidad máxima de tokens que el modelo tiene en cuenta; el contexto relevante ayuda y el contradictorio perjudica.",
          "Es el número máximo de líneas de código que el modelo puede generar.",
          "Solo incluye la última frase del prompt, no el código existente."],
      a: 1, why: "Incluye tarea, requisitos, código existente, ejemplos y restricciones. Más contexto no significa mejores resultados: el ambiguo, contradictorio o innecesario perjudica." },
    { tag: "P1", q: "Pones la temperatura de un asistente al mínimo. ¿Qué consigues?",
      o: ["Que el código sea correcto, porque el modelo elige siempre el token más probable en cada paso.",
          "Respuestas más predecibles y menos variables, no necesariamente más correctas.",
          "Que el modelo ocupe menos tokens de la ventana de contexto.",
          "Soluciones más creativas y diversas para el mismo problema."],
      a: 1, why: "Temperatura baja = favorece las opciones más probables → menos variabilidad. Lo más probable no tiene por qué ser lo correcto ni lo seguro." },
    { tag: "Aclaración", q: "¿Qué diferencia un prompt zero-shot de uno few-shot?",
      o: ["La longitud: el few-shot es más largo y detallado.",
          "La presencia o ausencia de ejemplos resueltos en el prompt.",
          "Que el few-shot reentrena brevemente el modelo con los ejemplos.",
          "El número de requisitos de seguridad incluidos en la instrucción."],
      a: 1, why: "Es la aclaración del profesor: ejemplos resueltos sí/no, no la longitud. Un zero-shot con una larga lista de requisitos sigue siendo zero-shot." },
    { tag: "P2", q: "¿Cómo aprovecha el modelo los ejemplos de un prompt few-shot?",
      o: ["Ajusta sus parámetros con esos ejemplos antes de responder.",
          "Los guarda para usarlos en futuras conversaciones de otros usuarios.",
          "Imita su patrón por aprendizaje en contexto, sin reentrenarse.",
          "Los ignora si contradicen lo que aprendió durante el entrenamiento."],
      a: 2, why: "Aprendizaje en contexto (in-context learning): reproduce el patrón de los ejemplos del prompt sin modificar sus parámetros." },
    { tag: "P2", q: "En el ejemplo few-shot de SQLite, el código copia el bloque with sqlite3.connect(...) de los ejemplos. ¿Qué lección deja?",
      o: ["Hereda lo bueno y lo malo de los ejemplos: with no cierra la conexión.",
          "El few-shot garantiza buenas prácticas porque los ejemplos los escribe una persona.",
          "with cierra siempre la conexión, así que es más robusto que try/finally.",
          "Ninguna: el few-shot copia el estilo de los ejemplos, pero nunca su forma de gestionar recursos."],
      a: 0, why: "Los fallos de los ejemplos se propagan. En Python, with sqlite3.connect hace commit o rollback, pero no cierra la conexión: hace falta try/finally o contextlib.closing." },
    { tag: "Aclaración", q: "¿Qué estrategia de prompting garantiza que el código generado sea correcto?",
      o: ["Few-shot con ejemplos de alta calidad, revisados por un experto.",
          "Zero-shot con requisitos estructurados y comprobables.",
          "Ninguna: orienta la generación, pero hay que verificar.",
          "Un prompt largo y detallado con la temperatura a 0."],
      a: 2, why: "Ninguna estrategia de prompting garantiza la corrección del código. Mejora el punto de partida, pero no sustituye a la verificación." },
    { tag: "P2", q: "¿Qué concluye el estudio empírico sobre técnicas de prompting (Santana et al., 2025)?",
      o: ["Que few-shot gana en todas las tareas y con todos los modelos.",
          "Que no hay técnica universal: depende de la tarea y del modelo, y más complejidad no garantiza más calidad.",
          "Que los prompts largos y con vocabulario variado causan mejores resultados en todas las tareas estudiadas.",
          "Que el prompt sencillo de control es siempre la mejor opción."],
      a: 1, why: "Cada técnica destacó en tareas distintas; técnicas elaboradas a veces no superaron al prompt sencillo. Las correlaciones con la longitud o el vocabulario no son causalidad." },
    { tag: "P3", q: "Una técnica obtiene 42 puntos de CodeBLEU. ¿Qué significa?",
      o: ["Que el 42 % del código generado es correcto.",
          "Que el código supera 42 de cada 100 pruebas unitarias ejecutadas sobre la solución generada.",
          "Una puntuación de similitud con un código de referencia, no de funcionamiento.",
          "Que el 42 % de las soluciones generadas son seguras."],
      a: 2, why: "CodeBLEU combina coincidencias de tokens, estructura sintáctica y flujo de datos frente a una referencia. No ejecuta el código: dos soluciones correctas distintas pueden puntuar muy diferente." },
    { tag: "P3 · cálculo", q: "Generas n = 10 soluciones para un problema y c = 3 son correctas. ¿Cuánto vale pass@1?",
      o: ["0,30", "0,03", "0,70", "0,92"],
      a: 0, why: "pass@1 = 1 − C(7,1)/C(10,1) = 1 − 7/10 = 0,30. El 0,92 sería pass@5 (1 − 21/252)." },
    { tag: "P3", q: "Siempre aceptas la primera sugerencia del asistente. ¿Qué métrica te interesa?",
      o: ["pass@100, porque es la más alta.",
          "pass@1: probabilidad de que una sola solución supere las pruebas.",
          "CodeBLEU, porque mide la calidad del primer intento.",
          "pass@5, porque resume cinco intentos."],
      a: 1, why: "pass@k mide si al menos una de k soluciones pasa. Si solo usas una, mira pass@1. Un pass@100 alto solo sirve con un oráculo que elija la buena." },
    { tag: "P3", q: "En SWE-bench, un parche hace pasar las pruebas de la incidencia (fail-to-pass) pero rompe una que antes pasaba (pass-to-pass). Resultado:",
      o: ["Tarea resuelta, porque la incidencia está arreglada.",
          "Tarea no resuelta: hay una regresión.",
          "Tarea resuelta a medias, con la mitad de la puntuación.",
          "Depende de la puntuación CodeBLEU del parche."],
      a: 1, why: "Hay que pasar ambos grupos: fail-to-pass (se resuelve la incidencia) y pass-to-pass (no hay regresiones en el resto del proyecto)." },
    { tag: "P3", q: "¿Por qué un buen puesto en un ranking público de benchmarks no basta para elegir asistente en una empresa?",
      o: ["Porque los benchmarks miden la seguridad y el cumplimiento legal del código, pero no si funciona.",
          "Por la contaminación de datos, los tests defectuosos y tareas poco parecidas al código propio.",
          "Porque los benchmarks públicos no se pueden reproducir ni auditar.",
          "Porque solo evalúan al modelo aislado, sin agente ni herramientas."],
      a: 1, why: "Las tareas públicas se filtran al entrenamiento, los tests del benchmark pueden fallar (caso SWE-bench Verified) y el código propio es distinto. Recomendación: un golden set interno." },
    { tag: "P4", q: "¿Qué diferencia evaluar un asistente de verificar un programa que ha generado?",
      o: ["Ninguna: si el asistente puntúa bien en HumanEval o SWE-bench, los programas que genere serán correctos.",
          "Evaluar mide su capacidad general; verificar comprueba un programa concreto.",
          "Evaluar lo hace una persona; verificar lo hace siempre la propia IA.",
          "Verificar solo mira el estilo; evaluar comprueba la seguridad."],
      a: 1, why: "Evaluación del modelo → % agregado para decidir si adoptarlo. Verificación del artefacto → pruebas, SAST y revisión para aceptar, corregir o rechazar ese código." },
    { tag: "P5", q: "¿Cuál es el principal límite de las pruebas unitarias?",
      o: ["Solo detectan lo que alguien ha previsto probar.",
          "No pueden ejecutarse de forma automática.",
          "Dan muchos falsos positivos porque no conocen el contexto.",
          "Requieren siempre un experto en seguridad."],
      a: 0, why: "En la demo, ambas versiones pasan la búsqueda normal; la inyección solo aparece al añadir la prueba maliciosa. Los falsos positivos son típicos del análisis estático." },
    { tag: "P5", q: "Bandit marca execute(f\"SELECT COUNT(*) FROM {TABLA}\") aunque TABLA es una constante interna. Esto es…",
      o: ["Una vulnerabilidad real de inyección SQL que hay que corregir ya.",
          "Un falso positivo: ve el patrón, no el origen del dato.",
          "Un falso negativo del análisis estático.",
          "Un fallo de la prueba unitaria."],
      a: 1, why: "El análisis estático ve el patrón sintáctico (f-string en una consulta) sin saber si el dato viene del usuario. Por eso una persona debe interpretar cada alerta." },
    { tag: "Aclaración", q: "¿Qué aportan juntos los benchmarks, las pruebas funcionales y el análisis de seguridad?",
      o: ["La garantía de que el código no tiene errores ni vulnerabilidades.",
          "Evidencias complementarias, sin garantizar la ausencia de fallos.",
          "Lo mismo: basta con usar uno de ellos.",
          "Un sustituto de la revisión humana en código con datos personales."],
      a: 1, why: "Cada mecanismo detecta un tipo de fallo distinto. Combinados dan más evidencia, pero ninguno, ni todos juntos, garantiza que no haya errores o vulnerabilidades." },
    { tag: "P6", q: "Una función generada por IA con inyección SQL provoca una brecha de datos de clientes. ¿Quién responde?",
      o: ["La IA, como autora del código.",
          "Solo el proveedor del asistente, que es quien entrenó el modelo que lo escribió.",
          "La organización que lo integró: la IA no tiene personalidad jurídica.",
          "Nadie, al no haber un autor humano."],
      a: 2, why: "La IA no puede ser demandada ni sancionada. La organización (responsable del tratamiento y del despliegue) conserva sus obligaciones; las condiciones del proveedor no las borran." },
    { tag: "P6", q: "¿Qué riesgo humano documenta la evidencia empírica sobre asistentes de código?",
      o: ["Escribir código menos seguro y, a la vez, confiar más en que es seguro.",
          "Rechazar todas las sugerencias por desconfianza.",
          "Tardar más en programar que sin asistente.",
          "Dejar de escribir pruebas unitarias por norma."],
      a: 0, why: "Exceso de confianza: con asistente, código menos seguro y más sensación de seguridad. Quien desconfiaba y refinaba sus prompts obtuvo menos vulnerabilidades." },
    { tag: "P6", q: "Una función generada por IA gestionará pagos. ¿Qué verificación corresponde?",
      o: ["Tests básicos y un linter, como en un prototipo.",
          "Nivel 3: tests, SAST, SCA, revisión de seguridad, modelado de amenazas y SBOM.",
          "Ninguna adicional, si el asistente tiene un buen pass@1 en los benchmarks públicos.",
          "Solo revisar el contrato con el proveedor."],
      a: 1, why: "Verificación proporcional al riesgo: pagos, autenticación, datos personales o infraestructura crítica = nivel 3, con todos los controles." }
  ];
  const QEN = [
    { q: "How does a language model generate code?",
      o: ["It predicts the next token from the previous ones, over and over.",
          "It looks up the most similar function in an internal database and copies it whole.",
          "It compiles and runs several versions until one passes every test.",
          "It translates the instruction into a formal grammar and derives the program step by step."],
      why: "Autoregressive generation: each new token depends on the sequence before it. Generating doesn't mean running or testing; some assistants can do that with tools, but it's a separate step." },
    { q: "Which statement about the context window is correct?",
      o: ["The more information you add to the prompt, the better the code always is, because extra instructions never confuse the model.",
          "It's the maximum number of tokens the model takes into account; relevant context helps and contradictory context hurts.",
          "It's the maximum number of lines of code the model can generate.",
          "It only includes the prompt's last sentence, not the existing code."],
      why: "It includes the task, requirements, existing code, examples and constraints. More context doesn't mean better results: ambiguous, contradictory or unnecessary context hurts." },
    { q: "You set an assistant's temperature to the minimum. What do you get?",
      o: ["Correct code, because the model always picks the most likely token at each step.",
          "More predictable, less variable answers, not necessarily more correct ones.",
          "The model uses fewer tokens of the context window.",
          "More creative and diverse solutions to the same problem."],
      why: "Low temperature = favours the most likely options → less variability. The most likely option isn't necessarily correct or secure." },
    { tag: "Clarification", q: "What distinguishes a zero-shot prompt from a few-shot one?",
      o: ["Length: few-shot is longer and more detailed.",
          "Whether or not the prompt includes solved examples.",
          "Few-shot briefly retrains the model on the examples.",
          "The number of security requirements in the instruction."],
      why: "That's the professor's clarification: solved examples or not, not length. A zero-shot prompt with a long list of requirements is still zero-shot." },
    { q: "How does the model use the examples in a few-shot prompt?",
      o: ["It tunes its parameters on those examples before answering.",
          "It stores them for other users' future conversations.",
          "It copies their pattern via in-context learning, without retraining.",
          "It ignores them whenever they contradict what it learned in training."],
      why: "In-context learning: it reproduces the pattern of the examples in the prompt without changing its parameters." },
    { q: "In the few-shot SQLite example, the code copies the examples' with sqlite3.connect(...) block. What's the lesson?",
      o: ["It inherits the examples' good and bad: with doesn't close the connection.",
          "Few-shot guarantees good practice because a person writes the examples.",
          "with always closes the connection, so it's more robust than try/finally.",
          "None: few-shot copies the examples' style but never how they handle resources."],
      why: "The examples' flaws propagate. In Python, with sqlite3.connect commits or rolls back but doesn't close the connection: you need try/finally or contextlib.closing." },
    { tag: "Clarification", q: "Which prompting strategy guarantees that the generated code is correct?",
      o: ["Few-shot with high-quality examples reviewed by an expert.",
          "Zero-shot with structured, checkable requirements.",
          "None: it steers generation, but you still have to verify.",
          "A long, detailed prompt with temperature 0."],
      why: "No prompting strategy guarantees correct code. It improves the starting point but doesn't replace verification." },
    { q: "What does the empirical study of prompting techniques (Santana et al., 2025) conclude?",
      o: ["That few-shot wins on every task with every model.",
          "That there's no universal technique: it depends on the task and the model, and more complexity doesn't guarantee more quality.",
          "That long prompts with varied vocabulary cause better results on every task studied.",
          "That the simple control prompt is always the best option."],
      why: "Each technique stood out on different tasks; elaborate techniques sometimes didn't beat the simple prompt. Correlations with length or vocabulary aren't causation." },
    { q: "A technique scores 42 on CodeBLEU. What does that mean?",
      o: ["That 42% of the generated code is correct.",
          "That the code passes 42 out of every 100 unit tests run against the generated solution.",
          "A similarity score against reference code, not a measure of whether it works.",
          "That 42% of the generated solutions are secure."],
      why: "CodeBLEU combines token overlap, syntactic structure and data flow against a reference. It doesn't run the code: two different correct solutions can score very differently." },
    { tag: "P3 · calculation", q: "You generate n = 10 solutions to a problem and c = 3 are correct. What is pass@1?",
      o: ["0.30", "0.03", "0.70", "0.92"],
      why: "pass@1 = 1 − C(7,1)/C(10,1) = 1 − 7/10 = 0.30. 0.92 would be pass@5 (1 − 21/252)." },
    { q: "You always accept the assistant's first suggestion. Which metric matters to you?",
      o: ["pass@100, because it's the highest.",
          "pass@1: the probability that a single solution passes the tests.",
          "CodeBLEU, because it measures the quality of the first attempt.",
          "pass@5, because it sums up five attempts."],
      why: "pass@k measures whether at least one of k solutions passes. If you only use one, look at pass@1. A high pass@100 only helps with an oracle to pick the good one." },
    { q: "In SWE-bench, a patch makes the issue's tests pass (fail-to-pass) but breaks one that used to pass (pass-to-pass). Result:",
      o: ["Task resolved, because the issue is fixed.",
          "Task not resolved: there's a regression.",
          "Task half resolved, with half the score.",
          "It depends on the patch's CodeBLEU score."],
      why: "Both groups must pass: fail-to-pass (the issue is resolved) and pass-to-pass (no regressions in the rest of the project)." },
    { q: "Why isn't a high place in a public benchmark ranking enough to choose an assistant for a company?",
      o: ["Because benchmarks measure the code's security and legal compliance, but not whether it works.",
          "Because of data contamination, flawed tests and tasks that don't resemble your own code.",
          "Because public benchmarks can't be reproduced or audited.",
          "Because they only rate the model in isolation, without agent or tools."],
      why: "Public tasks leak into training, a benchmark's tests can be wrong (the SWE-bench Verified case) and your code is different. Advice: an internal golden set." },
    { q: "What's the difference between evaluating an assistant and verifying a program it generated?",
      o: ["None: if the assistant scores well on HumanEval or SWE-bench, the programs it generates will be correct.",
          "Evaluating measures its general ability; verifying checks one specific program.",
          "A person evaluates; the AI itself always verifies.",
          "Verifying only looks at style; evaluating checks security."],
      why: "Model evaluation → aggregate % to decide on adoption. Artefact verification → tests, SAST and review to accept, fix or reject that code." },
    { q: "What is the main limit of unit tests?",
      o: ["They only catch what someone foresaw testing.",
          "They can't be run automatically.",
          "They give lots of false positives because they don't know the context.",
          "They always need a security expert."],
      why: "In the demo, both versions pass the normal lookup; the injection only shows up once the malicious test is added. False positives are typical of static analysis." },
    { q: "Bandit flags execute(f\"SELECT COUNT(*) FROM {TABLA}\") even though TABLA is an internal constant. This is…",
      o: ["A real SQL injection vulnerability that has to be fixed straight away.",
          "A false positive: it sees the pattern, not where the data comes from.",
          "A static-analysis false negative.",
          "A unit test failure."],
      why: "Static analysis sees the syntactic pattern (an f-string in a query) without knowing whether the data comes from the user. That's why a person has to interpret every alert." },
    { tag: "Clarification", q: "What do benchmarks, functional tests and security analysis provide together?",
      o: ["A guarantee that the code has no bugs or vulnerabilities.",
          "Complementary evidence, without guaranteeing there are no flaws.",
          "The same thing: using one of them is enough.",
          "A replacement for human review of code that handles personal data."],
      why: "Each mechanism catches a different kind of flaw. Combined they give more evidence, but none of them, nor all together, guarantees there are no bugs or vulnerabilities." },
    { q: "An AI-generated function with SQL injection causes a breach of customer data. Who is liable?",
      o: ["The AI, as the code's author.",
          "Only the assistant's provider, since it trained the model that wrote it.",
          "The organisation that integrated it: AI has no legal personality.",
          "Nobody, since there's no human author."],
      why: "AI can't be sued or fined. The organisation (data controller and deployer) keeps its obligations; the provider's terms don't erase them." },
    { q: "What human risk does the empirical evidence on coding assistants document?",
      o: ["Writing less secure code while being more confident that it's secure.",
          "Rejecting every suggestion out of distrust.",
          "Taking longer to code than without an assistant.",
          "Routinely giving up on writing unit tests."],
      why: "Overconfidence: with an assistant, less secure code and a greater sense of security. Those who distrusted it and refined their prompts had fewer vulnerabilities." },
    { q: "An AI-generated function will handle payments. What verification is appropriate?",
      o: ["Basic tests and a linter, as for a prototype.",
          "Level 3: tests, SAST, SCA, security review, threat modelling and SBOM.",
          "No extra checks, if the assistant has a good pass@1 on public benchmarks.",
          "Just reviewing the contract with the provider."],
      why: "Verification in proportion to risk: payments, authentication, personal data or critical infrastructure = level 3, with every control." }
  ];
  QEN.forEach((e, i) => { Q[i].en = e; });

  tokens();
  tabs($("#pr"), ".pr-tabs .btn", ".pr-pane", "p");
  passk();
  swe();
  classify();
  sqlLab();
  mech();
  accept();
  if (window.mountQuiz) window.mountQuiz($("#quiz-host"), Q, "pec2-s3-quiz-v1");
})();
