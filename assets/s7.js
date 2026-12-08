/* S7 · Sistemas RAG — widgets y test */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const EN = () => document.documentElement.getAttribute("data-lang") === "en";
  const L = (es, en) => (EN() ? en : es);
  const onLang = (fn) => document.addEventListener("langchange", fn);
  // Decimales: coma en ES, punto en EN. fix() deja siempre d decimales.
  const fix = (v, d) => { const s = v.toFixed(d); return EN() ? s : s.replace(".", ","); };
  const pc = (n, t) => Math.round((n / t) * 100) + (EN() ? "%" : " %");
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const ord = (n) => (EN() ? n + (n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th") : n + ".º");

  // Segmentado simple: llama a fn(valor) al pulsar.
  function seg(root, attr, fn) {
    const btns = $$(".btn", root);
    btns.forEach((b) => b.addEventListener("click", () => {
      btns.forEach((x) => x.classList.toggle("on", x === b));
      fn(b.getAttribute(attr));
    }));
  }

  /* ---------- 01 · con y sin RAG + las 52 preguntas ---------- */
  function rag() {
    const box = $("#rag"); if (!box) return;
    seg($("#rag-seg"), "data-r", (v) => box.classList.toggle("norag", v === "0"));
    const d = $("#d52");
    if (d) { let h = ""; for (let i = 0; i < 52; i++) h += '<i class="' + (i < 28 ? "lx" : "pa") + '"></i>'; d.innerHTML = h; }
  }

  /* ---------- 02 · fragmentación ---------- */
  function chunker() {
    const box = $("#chunk"); if (!box) return;
    // [encabezado, texto]; la respuesta va entre corchetes.
    const ART = {
      es: [["Art. 21. Obligación de resolver.", "La Administración está obligada a dictar resolución expresa y a notificarla en todos los procedimientos. [Cuando las normas reguladoras no fijen el plazo máximo, este será de tres meses.]"],
           ["Art. 24. Silencio administrativo.", "Si vence el plazo máximo sin haberse notificado resolución expresa, en los procedimientos iniciados a solicitud del interesado la solicitud se entiende estimada, por regla general."],
           ["Art. 44. Notificación infructuosa.", "Cuando se ignore el lugar de la notificación o, intentada esta, no se haya podido practicar, la notificación se hará mediante un anuncio en el Boletín Oficial del Estado."]],
      en: [["Art. 21. Duty to decide.", "The Administration must issue an express decision and notify it in every procedure. [Where the governing rules set no maximum time limit, it shall be three months.]"],
           ["Art. 24. Administrative silence.", "If the maximum time limit expires without an express decision being notified, in procedures started at the applicant's request the application is deemed granted, as a general rule."],
           ["Art. 44. Failed notification.", "Where the place of notification is unknown or, once attempted, it could not be made, notification shall be by an announcement in the Official State Gazette."]]
    };
    const size = $("#ch-size"), sv = $("#ch-sv"), ov = $("#ch-ov"), txt = $("#ch-txt"), st = $("#ch-st"), msg = $("#ch-msg");
    let mode = "fix", overlap = false;
    function words() {
      const out = [];
      ART[EN() ? "en" : "es"].forEach((a, ai) => {
        a[0].split(" ").forEach((w) => out.push({ w: w, a: ai, h: true, ans: false }));
        let inAns = false;
        a[1].split(" ").forEach((w) => {
          let x = w, end = false;
          if (x.charAt(0) === "[") { inAns = true; x = x.slice(1); }
          if (x.slice(-1) === "]") { end = true; x = x.slice(0, -1); }
          out.push({ w: x, a: ai, h: false, ans: inAns });
          if (end) inAns = false;
        });
      });
      return out;
    }
    function chunks(W) {
      const C = [];
      if (mode === "str") {
        let s = 0;
        for (let i = 1; i <= W.length; i++) if (i === W.length || W[i].a !== W[i - 1].a) { C.push([s, i - 1]); s = i; }
        return C;
      }
      const n = +size.value, o = overlap ? Math.round(n * 0.4) : 0, step = Math.max(1, n - o);
      for (let s = 0; s < W.length; s += step) { C.push([s, Math.min(W.length, s + n) - 1]); if (s + n >= W.length) break; }
      return C;
    }
    function render() {
      const W = words(), C = chunks(W);
      sv.textContent = size.value;
      box.classList.toggle("str", mode === "str");
      const own = W.map(() => []);
      C.forEach((c, ci) => { for (let i = c[0]; i <= c[1]; i++) own[i].push(ci); });
      const starts = {};
      C.forEach((c, ci) => { (starts[c[0]] = starts[c[0]] || []).push(ci); });
      let h = "";
      W.forEach((x, i) => {
        if (i > 0 && x.a !== W[i - 1].a) h += "<br>";
        if (starts[i]) h += starts[i].map((ci) => '<b class="ch-mk m' + (ci % 3) + '">' + (ci + 1) + "</b>").join("");
        const o = own[i], cls = ["c" + (o[0] % 3)];
        if (o.length > 1) cls.push("dup");
        if (x.h) cls.push("hd");
        if (x.ans) cls.push("ans");
        h += '<span class="' + cls.join(" ") + '">' + esc(x.w) + " </span>";
      });
      txt.innerHTML = h;
      // estadísticas
      const a0 = W.findIndex((x) => x.ans), a1 = W.length - 1 - W.slice().reverse().findIndex((x) => x.ans);
      const intact = C.some((c) => c[0] <= a0 && c[1] >= a1);
      const mixed = C.filter((c) => W[c[0]].a !== W[c[1]].a).length;
      const lens = C.map((c) => c[1] - c[0] + 1), dup = lens.reduce((a, b) => a + b, 0) - W.length;
      st.innerHTML =
        '<span class="pill ab">' + C.length + " " + L("fragmentos", "chunks") + "</span>" +
        '<span class="pill ab">' + L("tamaño ", "size ") + Math.min.apply(null, lens) + (Math.min.apply(null, lens) === Math.max.apply(null, lens) ? "" : "–" + Math.max.apply(null, lens)) + L(" palabras", " words") + "</span>" +
        '<span class="pill ' + (intact ? "ok" : "no") + '">' + (intact ? L("✓ respuesta entera", "✓ answer intact") : L("✗ respuesta partida", "✗ answer split")) + "</span>" +
        '<span class="pill ' + (mixed ? "wa" : "ok") + '">' + (mixed ? mixed + L(" mezclan artículos", " mix articles") : L("ninguno mezcla artículos", "none mix articles")) + "</span>" +
        (dup ? '<span class="pill wa">' + dup + L(" palabras duplicadas", " duplicated words") + "</span>" : "");
      let m;
      if (mode === "str") m = L("Un fragmento por artículo: la respuesta queda entera y cada fragmento trata un solo tema. A cambio, los tamaños varían (en la ley real, de 16 a 777 palabras). Es lo habitual en textos normativos.",
        "One chunk per article: the answer stays whole and each chunk covers a single topic. In exchange, sizes vary (in the real law, 16 to 777 words). It's the usual choice for legal texts.");
      else if (!intact) m = L("El corte parte la respuesta en dos fragmentos: ninguno la contiene entera, así que la búsqueda puede no encontrarla o el modelo recibirla a medias.", "The cut splits the answer across two chunks: neither holds it whole, so search may miss it or the model may get half of it.") +
        (overlap ? L(" Prueba otro tamaño.", " Try another size.") : L(" Prueba el solapamiento.", " Try overlap."));
      else if (overlap) m = L("Con solapamiento la idea no se corta, a costa de duplicar " + dup + " palabras en el índice.", "With overlap the idea isn't cut, at the cost of duplicating " + dup + " words in the index.") +
        (mixed ? L(" Aun así, hay fragmentos que mezclan artículos.", " Even so, some chunks mix articles.") : "");
      else m = L("La respuesta queda entera, pero " + mixed + " fragmento" + (mixed === 1 ? " mezcla" : "s mezclan") + " artículos: más contexto, menos precisión (su vector o su puntuación mezcla temas).",
        "The answer stays whole, but " + mixed + " chunk" + (mixed === 1 ? " mixes" : "s mix") + " articles: more context, less precision (its vector or score blends topics).");
      if (mode === "fix" && intact && !overlap && !mixed) m = L("Respuesta entera y sin mezclar artículos con este tamaño, pero es casualidad: con longitud fija, otro texto se cortaría en otro sitio.", "Whole answer and no mixed articles at this size, but that's luck: with fixed length, another text would be cut somewhere else.");
      msg.textContent = m;
    }
    seg($("#ch-mode"), "data-m", (v) => { mode = v; render(); });
    size.addEventListener("input", render);
    ov.addEventListener("click", () => { overlap = !overlap; ov.classList.toggle("on", overlap); ov.setAttribute("aria-pressed", overlap ? "true" : "false"); render(); });
    ov.setAttribute("aria-pressed", "false");
    onLang(render);
    render();
  }

  /* ---------- 03 · BM25 ---------- */
  function bm25() {
    const box = $("#bm"); if (!box) return;
    const F = [
      { es: "El plazo para interponer el recurso será de un mes.", en: "The time limit to lodge the appeal shall be one month." },
      { es: "El plazo de matrícula termina en julio y el plazo de pago en septiembre.", en: "The enrolment period ends in July and the payment period in September." },
      { es: "La devolución de las tasas se solicitará en secretaría.", en: "Fee refunds are requested at the admin office." }
    ];
    const QS = [["plazo", "recurso"], ["plazo"], ["tiempo", "recurrir"]];
    const norm = (w) => w.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "");
    const TOK = F.map((f) => f.es.split(/\s+/).map(norm));
    const LEN = TOK.map((t) => t.length), N = F.length, AVG = LEN.reduce((a, b) => a + b, 0) / N;
    const kIn = $("#bm-k"), bIn = $("#bm-b"), host = $("#bm-rows"), msg = $("#bm-msg");
    host.style.display = "flex"; host.style.flexDirection = "column";
    const rows = F.map((f, i) => {
      const r = document.createElement("div");
      r.className = "bm-r";
      r.innerHTML = '<span class="bm-rk">F' + (i + 1) + '</span><div class="bm-t"></div><div class="bm-bar"><i></i></div><b class="bm-s"></b><div class="bm-br"></div>';
      host.appendChild(r);
      return r;
    });
    let q = 0;
    const idf = (t) => { const n = TOK.filter((d) => d.indexOf(t) >= 0).length; return Math.log(1 + (N - n + 0.5) / (n + 0.5)); };
    function render() {
      const k1 = +kIn.value, b = +bIn.value, terms = QS[q];
      $("#bm-kv").textContent = fix(k1, 1); $("#bm-bv").textContent = fix(b, 2);
      const res = F.map((f, i) => {
        const parts = terms.map((t) => {
          const fq = TOK[i].filter((w) => w === t).length, w = idf(t);
          const tf = fq ? (fq * (k1 + 1)) / (fq + k1 * (1 - b + (b * LEN[i]) / AVG)) : 0;
          return { t: t, fq: fq, w: w, tf: tf, s: w * tf };
        });
        return { i: i, parts: parts, s: parts.reduce((a, p) => a + p.s, 0) };
      });
      const order = res.slice().sort((x, y) => y.s - x.s || x.i - y.i);
      const max = Math.max(1.6, ...res.map((r) => r.s));
      res.forEach((r) => {
        const el = rows[r.i], rk = order.indexOf(r);
        el.style.order = rk;
        el.classList.toggle("top", rk === 0 && r.s > 0);
        const words = F[r.i].es.split(" ").map((w) => (terms.indexOf(norm(w)) >= 0 ? "<mark>" + esc(w) + "</mark>" : esc(w))).join(" ");
        $(".bm-t", el).innerHTML = words + "<small>" + (EN() ? esc(F[r.i].en) + " · " : "") + LEN[r.i] + L(" palabras", " words") + "</small>";
        $(".bm-bar i", el).style.width = ((r.s / max) * 100).toFixed(1) + "%";
        $(".bm-s", el).textContent = fix(r.s, 2);
        $(".bm-br", el).textContent = r.parts.map((p) => p.fq ? p.t + ": IDF " + fix(p.w, 2) + " × " + fix(p.tf, 2) + " = " + fix(p.s, 2) : p.t + ": 0").join("  ·  ");
      });
      let m;
      if (q === 0) m = L("Gana F1: tiene las dos palabras, y «recurso» (solo en 1 fragmento) pesa el doble que «plazo» (en 2). F2 queda por encima de F3 aunque habla de matrícula: BM25 cuenta palabras, no entiende el tema.",
        "F1 wins: it has both words, and “recurso” (only in 1 chunk) weighs twice as much as “plazo” (in 2). F2 beats F3 even though it's about enrolment: BM25 counts words, it doesn't understand the topic.");
      else if (q === 1) m = L("F2 repite «plazo» dos veces y gana, pero no puntúa el doble que F1: la segunda aparición suma poco (saturación).",
        "F2 repeats “plazo” twice and wins, but it doesn't score double F1's: the second occurrence adds little (saturation).");
      else m = L("Paráfrasis: ningún fragmento contiene «tiempo» ni «recurrir», así que todos puntúan 0 aunque F1 responde a la pregunta. Sin lematizar, ni siquiera «recurrir» ≈ «recurso». Aquí hace falta búsqueda semántica.",
        "Paraphrase: no chunk contains “tiempo” or “recurrir”, so they all score 0 even though F1 answers the question. Without lemmatisation, not even “recurrir” ≈ “recurso”. This is where semantic search is needed.");
      if (q < 2) {
        if (k1 < 0.25) m += L(" Con k₁ ≈ 0, repetir no suma: solo cuenta si la palabra aparece.", " With k₁ ≈ 0, repeats add nothing: only whether the word appears counts.");
        else if (k1 >= 2.5) m += L(" Con k₁ alto, la repetición pesa más.", " With a high k₁, repetition counts for more.");
        if (b === 0) m += L(" Con b = 0, la longitud se ignora.", " With b = 0, length is ignored.");
      }
      msg.textContent = m;
    }
    seg($("#bm-q"), "data-q", (v) => { q = +v; render(); });
    kIn.addEventListener("input", render); bIn.addEventListener("input", render);
    onLang(render);
    render();
  }

  /* ---------- 03 · similitud coseno ---------- */
  function cosine() {
    const box = $("#cos"); if (!box) return;
    const O = [110, 140], S = 32, D = [[2, 3], [3, -1]], QL = Math.sqrt(5);
    const P = (v, k) => [O[0] + v[0] * S * (k || 1), O[1] - v[1] * S * (k || 1)];
    function line(el, v) { const p = P(v); el.setAttribute("x1", O[0]); el.setAttribute("y1", O[1]); el.setAttribute("x2", p[0].toFixed(1)); el.setAttribute("y2", p[1].toFixed(1)); }
    line($("#cos-d1"), D[0]); line($("#cos-d2"), D[1]);
    const l1 = $("#cos-l1"), l2 = $("#cos-l2");
    l1.setAttribute("x", 182); l1.setAttribute("y", 42);
    l2.setAttribute("x", 150); l2.setAttribute("y", 196);
    const ang = $("#cos-a"), val = $("#cos-v"), msg = $("#cos-msg"), lq = [$("#cos-lq"), $("#cos-lqe")];
    function render() {
      const t = (+ang.value * Math.PI) / 180, q = [Math.cos(t) * QL, Math.sin(t) * QL];
      line($("#cos-q"), q);
      const lp = P(q, 1.28);
      // Cerca del fragmento 1, la etiqueta va a la izquierda para no pisar la suya
      const near1 = Math.abs(t - Math.atan2(3, 2)) < 0.45;
      lq.forEach((el) => {
        el.setAttribute("x", Math.max(4, Math.min(296, lp[0] - (near1 ? 6 : 0))).toFixed(1));
        el.setAttribute("y", Math.max(14, Math.min(226, lp[1] + 4)).toFixed(1));
        el.setAttribute("text-anchor", near1 ? "end" : Math.cos(t) > 0.35 ? "start" : Math.cos(t) < -0.35 ? "end" : "middle");
      });
      l1.textContent = L("fragmento 1", "chunk 1"); l2.textContent = L("fragmento 2", "chunk 2");
      const c = D.map((d) => (q[0] * d[0] + q[1] * d[1]) / (QL * Math.hypot(d[0], d[1])));
      const w = c[0] >= c[1] ? 0 : 1;
      val.innerHTML = c.map((v, i) => '<div class="c' + (i + 1) + (i === w ? " win" : "") + '"><span>cos(q, d' + (i ? "₂" : "₁") + ")</span><b>" + fix(v, 2) + "</b></div>").join("");
      const deg = Math.round((Math.acos(Math.max(-1, Math.min(1, c[w]))) * 180) / Math.PI);
      if (Math.max(c[0], c[1]) < 0.3) msg.textContent = L("Ninguno apunta hacia donde la consulta: poca relación con ambos.", "Neither points where the query does: little relation to either.");
      else msg.textContent = L("Más relevante: fragmento " + (w + 1) + " (forman " + deg + "°). La longitud de los vectores no importa: solo la dirección.", "Most relevant: chunk " + (w + 1) + " (" + deg + "° apart). Vector length doesn't matter: only direction.");
    }
    ang.addEventListener("input", render);
    onLang(render);
    render();
  }

  /* ---------- 03 · RRF y reranking paso a paso ---------- */
  function rrf() {
    const box = $("#rrf"); if (!box) return;
    const T = {
      R: ["Notificación infructuosa", "Failed notification"], A: ["Derechos de las personas", "Rights of persons"],
      B: ["Concepto de interesado", "Interested party"], C: ["Contenido de la resolución", "Content of the decision"],
      D: ["Práctica de las notificaciones", "Making notifications"], E: ["Notificaciones electrónicas", "Electronic notifications"],
      F: ["Solicitudes de iniciación", "Applications to start"], G: ["Publicación de los actos", "Publication of acts"],
      X: ["Cómputo de plazos", "Counting time limits"]
    };
    const BM = ["A", "B", "C", "D", "F", "E", "G"], DN = ["D", "R", "E", "G", "A", "X", "B", "C", "F"];
    const RR = ["R", "D", "E", "A", "G", "B", "C", "F", "X"], RS = [0.97, 0.41, 0.33, 0.12, 0.09, 0.06, 0.05, 0.03, 0.02];
    const ids = DN.concat(BM.filter((x) => DN.indexOf(x) < 0));
    const fused = ids.map((id) => {
      const pb = BM.indexOf(id) + 1, pd = DN.indexOf(id) + 1;
      return { id: id, pb: pb, pd: pd, s: (pb ? 1 / (60 + pb) : 0) + (pd ? 1 / (60 + pd) : 0) };
    }).sort((a, b) => b.s - a.s);
    const g = $("#rrf-g"), msg = $("#rrf-msg");
    let step = 0;
    const nm = (id) => esc(L(T[id][0], T[id][1]));
    const li = (id, p, s, extra) => '<li class="' + (id === "R" ? "R" : "") + (extra || "") + '"><span class="p">' + p + "</span><span>" + nm(id) + (id === "R" ? " ✓" : "") + "</span>" + (s ? '<span class="s">' + s + "</span>" : "") + "</li>";
    const sep = () => '<li class="sep">' + L("↑ top-5 → llega al LLM", "↑ top 5 → reaches the LLM") + "</li>";
    function render() {
      let h = "";
      if (step === 0) {
        h = '<div class="rl"><h5>BM25 · ' + L("léxica", "lexical") + "</h5><ol>" + BM.map((id, i) => li(id, i + 1)).join("") + '</ol><p class="miss">' + L("«Notificación infructuosa» no aparece.", "“Failed notification” doesn't appear.") + "</p></div>" +
            '<div class="rl"><h5>' + L("Densa · semántica", "Dense · semantic") + "</h5><ol>" + DN.map((id, i) => li(id, i + 1)).join("") + "</ol></div>";
        msg.textContent = L("BM25 sube artículos que comparten palabras con la pregunta («persona», «decisión», «comunicar»…) pero no la responden; el correcto ni aparece. La densa lo pone 2.º.",
          "BM25 ranks articles that share words with the question (person, decision, notify…) but don't answer it; the right one doesn't even appear. Dense search puts it 2nd.");
      } else if (step === 1) {
        h = '<div class="rl"><h5>' + L("Fusión RRF · posición en BM25 + en densa → puntuación", "RRF fusion · position in BM25 + in dense → score") + "</h5><ol>" +
            fused.map((f, i) => (i === 5 ? sep() : "") + li(f.id, i + 1, (f.pb || "–") + " + " + (f.pd || "–") + " → " + fix(f.s, 4), f.id === "R" && i >= 5 ? " out" : "")).join("") + "</ol></div>";
        const pos = fused.findIndex((f) => f.id === "R") + 1;
        msg.textContent = L("RRF suma 1/(60 + posición) de cada lista. Los que salen en las dos suman dos aportes y adelantan al correcto, que solo suma uno: cae al " + pos + ".º, fuera del top-5, y no llega al LLM. Así se explica que en el caso la híbrida (48/52) quedara por debajo de la densa (50/52).",
          "RRF adds 1/(60 + position) from each list. Articles in both lists get two contributions and overtake the right one, which only gets one: it drops to " + ord(pos) + ", outside the top 5, so it never reaches the LLM. That explains why, in the case, hybrid (48/52) came in below dense (50/52).");
      } else {
        h = '<div class="rl"><h5>' + L("Reranking · el cross-encoder puntúa cada pareja", "Reranking · the cross-encoder scores each pair") + "</h5><ol>" +
            RR.map((id, i) => (i === 5 ? sep() : "") + li(id, i + 1, fix(RS[i], 2))).join("") + "</ol></div>";
        msg.textContent = L("El cross-encoder lee la pregunta junto a cada candidato y sube «Notificación infructuosa» al 1.º. Solo pudo porque estaba entre los M candidatos; y cuesta: en el caso, unos 28 s por consulta.",
          "The cross-encoder reads the question together with each candidate and lifts “Failed notification” to 1st. It could only do so because it was among the M candidates; and it's costly: in the case, about 28 s per query.");
      }
      g.innerHTML = h;
    }
    seg($("#rrf-s"), "data-s", (v) => { step = +v; render(); });
    onLang(render);
    render();
  }

  /* ---------- barras horizontales apiladas ---------- */
  function hbar(rows, opts) {
    return rows.map((r) => {
      const tot = r.d.reduce((a, b) => a + b, 0), w = opts.scale ? (tot / opts.scale) * 100 : 100;
      const segs = r.d.map((n, j) => {
        const share = (n / tot) * 100, vis = share * (w / 100);
        const lab = n === 0 ? "" : vis >= (opts.min || 7) ? (opts.pct ? pc(n, tot) : n) : "";
        return '<i class="' + opts.cls[j] + (n === 0 ? " z" : "") + '" style="width:' + share.toFixed(2) + '%" title="' + esc(L(opts.names[j][0], opts.names[j][1]) + ": " + n + (opts.pct ? " (" + pc(n, tot) + ")" : "")) + '">' + lab + "</i>";
      }).join("");
      return '<div class="hb"><div class="hb-l">' + esc(L(r.l[0], r.l[1])) + (r.sub ? "<small>" + esc(L(r.sub[0], r.sub[1])) + "</small>" : "") + '</div><div class="hb-b" style="width:' + w.toFixed(2) + '%">' + segs + '</div><b class="hb-v">' + r.v + "</b></div>";
    }).join("");
  }

  /* ---------- 03 · recuperación en el caso ---------- */
  function retrieval() {
    const box = $("#ret"); if (!box) return;
    const S = [
      { l: ["BM25", "BM25"], sub: ["léxica · < 1 ms", "lexical · < 1 ms"], v: [[38, 52], [28, 28], [10, 24]] },
      { l: ["Densa", "Dense"], sub: ["semántica · 173 ms", "semantic · 173 ms"], v: [[50, 52], [28, 28], [22, 24]] },
      { l: ["Híbrida (RRF)", "Hybrid (RRF)"], sub: ["170 ms", "170 ms"], v: [[48, 52], [28, 28], [20, 24]] },
      { l: ["Híbrida + reranking", "Hybrid + reranking"], sub: ["≈ 28 s", "≈ 28 s"], v: [[52, 52], [28, 28], [24, 24]] }
    ];
    let view = 0;
    function render() {
      const rows = S.map((s) => { const f = s.v[view][0], t = s.v[view][1]; return { l: s.l, sub: s.sub, d: [f, t - f], v: fix(f / t, 3) }; });
      $("#ret-rows").innerHTML = '<div class="hb hd"><span></span><span></span><small class="hb-v muted">Recall@5</small></div>' +
        hbar(rows, { cls: ["s-ok", "s-pa"], names: [["en el top-5", "in the top 5"], ["no está", "missing"]], min: 5 });
      $("#ret-msg").textContent = [
        L("Orden: reranking > densa > RRF > BM25. Pero reranking frente a densa son solo 2 preguntas, con intervalos de confianza solapados: no es concluyente. La latencia de cada uno, bajo su nombre.",
          "Order: reranking > dense > RRF > BM25. But reranking vs dense is just 2 questions, with overlapping confidence intervals: not conclusive. Each one's latency is under its name."),
        L("Si la pregunta usa las mismas palabras que el artículo, los cuatro aciertan todas. BM25 lo hace en menos de 1 ms.",
          "If the question uses the article's own words, all four get every one. BM25 does it in under 1 ms."),
        L("Aquí está toda la diferencia. Ej.: «Si no se sabe dónde vive la persona…, ¿cómo se le avisa?» busca «Notificación infructuosa» sin compartir sus palabras clave: BM25 falla, la densa acierta. No hubo ninguna pregunta que BM25 resolviera y la densa no.",
          "This is where all the difference lies. E.g. “If nobody knows where the person lives…, how are they notified?” is after “Failed notification” without sharing its keywords: BM25 misses, dense hits. No question was solved by BM25 but not by dense.")
      ][view];
    }
    seg($("#ret-s"), "data-v", (v) => { view = +v; render(); });
    onLang(render);
    render();
  }

  /* ---------- 04 · clasificar errores ---------- */
  function errors() {
    const box = $("#err"); if (!box) return;
    const P = [
      { es: "Contradice la fuente", en: "Contradicts the source" }, { es: "Añade lo que no dice", en: "Adds what it doesn't say" },
      { es: "Incompleta o fuera de tema", en: "Incomplete or off-topic" }, { es: "Viene de la búsqueda", en: "Comes from search" }
    ];
    const I = [
      { a: 0, es: "Recibe el art. 21 («tres meses») y responde «seis meses», cifra de otro apartado.", en: "It gets art. 21 (“three months”) and answers “six months”, a figure from another section.",
        wes: "Alucinación intrínseca: contradice la fuente que recibió.", wen: "Intrinsic hallucination: it contradicts the source it received." },
      { a: 1, es: "Responde «tres meses» y añade que se puede prorrogar una vez, algo que el artículo no dice.", en: "It answers “three months” and adds that it can be extended once, which the article doesn't say.",
        wes: "Alucinación extrínseca: añade información sin respaldo.", wen: "Extrinsic hallucination: it adds unsupported information." },
      { a: 2, es: "Se piden los siete casos de nulidad y nombra cuatro.", en: "Asked for the seven grounds of nullity, it names four.",
        wes: "Incompleta: sin errores, pero no útil del todo.", wen: "Incomplete: no errors, but not fully useful." },
      { a: 3, es: "El artículo correcto no estaba en el top-5 y responde con el plazo de otro artículo que sí recibió.", en: "The right article wasn't in the top 5 and it answers with the time limit from another article it did receive.",
        wes: "El fallo nace en la búsqueda: el modelo fue fiel a un fragmento equivocado.", wen: "The failure starts in search: the model was faithful to the wrong passage." },
      { a: 2, es: "Se pregunta el plazo para resolver un recurso y responde el plazo para interponerlo.", en: "Asked the time limit to decide an appeal, it gives the time limit to lodge it.",
        wes: "Fuera de tema: responde a una pregunta parecida, pero distinta.", wen: "Off-topic: it answers a similar but different question." },
      { a: 3, es: "Con BM25, una paráfrasis no trae su artículo y el modelo responde «No consta en los artículos proporcionados».", en: "With BM25, a paraphrase doesn't bring back its article and the model says “Not stated in the articles provided”.",
        wes: "Abstenerse es lo correcto aquí (rechazo negativo), pero la respuesta se pierde por la búsqueda.", wen: "Abstaining is right here (negative rejection), but the answer is lost because of search." }
    ];
    const ans = I.map(() => -1);
    function render() {
      const right = ans.filter((v, i) => v === I[i].a).length, done = ans.filter((v) => v >= 0).length;
      box.innerHTML = '<div class="cls-top"><span>' + L("Aciertos", "Correct") + ": <b>" + right + "/" + I.length + "</b></span>" +
        (done ? '<button class="btn sm" data-r="1">' + L("Reiniciar", "Reset") + "</button>" : "") + "</div>" +
        I.map((it, i) => {
          const a = ans[i], st = a < 0 ? "" : a === it.a ? " right" : " wrong";
          return '<div class="cls-i' + st + '"><p>' + esc(L(it.es, it.en)) + '</p><div class="cls-b">' +
            P.map((p, j) => '<button class="btn sm' + (a === j ? " on" : "") + (a >= 0 && j === it.a ? " ans" : "") + '" data-i="' + i + '" data-j="' + j + '"' + (a >= 0 ? " disabled" : "") + ">" + esc(L(p.es, p.en)) + "</button>").join("") +
            "</div>" + (a >= 0 ? '<p class="cls-why">' + (a === it.a ? "✓ " : "✗ ") + esc(L(it.wes, it.wen)) + "</p>" : "") + "</div>";
        }).join("");
    }
    box.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.r) ans.fill(-1); else ans[+b.dataset.i] = +b.dataset.j;
      render();
    });
    onLang(render);
    render();
  }

  /* ---------- 04 · resultados de las respuestas ---------- */
  function outcomes() {
    const box = $("#out"); if (!box) return;
    const NAMES = [["Correcta", "Correct"], ["Parcial", "Partial"], ["Incorrecta", "Wrong"], ["Abstención", "Abstention"]], CLS = ["s-ok", "s-pa", "s-no", "s-ab"];
    let view = 0;
    function render() {
      let rows, opts;
      if (view === 0) {
        rows = [{ l: ["Sin RAG", "Without RAG"], d: [2, 3, 23, 24] }, { l: ["RAG · BM25", "RAG · BM25"], d: [23, 8, 3, 18] }, { l: ["RAG · reranking", "RAG · reranking"], d: [31, 9, 1, 11] }];
        opts = { pct: true, min: 8 };
      } else {
        rows = [{ l: ["BM25 · el artículo llega", "BM25 · article arrives"], sub: ["38 preguntas", "38 questions"], d: [23, 8, 2, 5] },
                { l: ["BM25 · no llega", "BM25 · doesn't arrive"], sub: ["14 preguntas", "14 questions"], d: [0, 0, 1, 13] },
                { l: ["Reranking · llega", "Reranking · arrives"], sub: ["52 preguntas", "52 questions"], d: [31, 9, 1, 11] }];
        opts = { scale: 52, min: 4 };
      }
      rows.forEach((r) => { r.v = pc(r.d[0], r.d.reduce((a, b) => a + b, 0)); });
      opts.cls = CLS; opts.names = NAMES;
      $("#out-rows").innerHTML = '<div class="hb hd"><span></span><span></span><small class="hb-v muted">' + L("correctas", "correct") + "</small></div>" + hbar(rows, opts);
      $("#out-msg").textContent = view === 0
        ? L("Con RAG, correctas del 4 % al 60 % e incorrectas del 44 % al 2 %, y además cita el artículo. Sin RAG inventa cifras y artículos. La mejora del reranking está en las paráfrasis: correctas 21 % (BM25) frente a 54 %; en las léxicas, 64 % con ambos.",
            "With RAG, correct answers rise from 4% to 60% and wrong ones fall from 44% to 2%, and it cites the article. Without RAG it invents figures and articles. Reranking's gain is on paraphrases: 21% correct (BM25) vs 54%; on lexical ones, 64% with both.")
        : L("Si el artículo no llega, no hay acierto: 0 correctas en esas 14 (13 abstenciones y 1 error). Cuando llega, BM25 acierta el 61 % y el reranking el 60 %: la diferencia está en cuántas veces llega, no en cómo lo usa el modelo. Y aun llegando siempre, el reranking deja un 21 % de abstenciones (en 7 de 11 el artículo estaba 1.º).",
            "If the article doesn't arrive, there's no right answer: 0 correct out of those 14 (13 abstentions and 1 error). When it does, BM25 gets 61% and reranking 60%: the difference is how often it arrives, not how the model uses it. And even arriving every time, reranking leaves 21% abstentions (in 7 of 11 the article was ranked 1st).");
    }
    seg($("#out-s"), "data-v", (v) => { view = +v; render(); });
    onLang(render);
    render();
  }

  /* ---------- 05 · métricas de recuperación ---------- */
  function metrics() {
    const box = $("#met"); if (!box) return;
    const inp = $("#met-p");
    function render() {
      const p = +inp.value, none = p > 20;
      $("#met-pv").textContent = none ? L("no aparece", "not found") : ord(p);
      let h = "";
      for (let i = 1; i <= 20; i++) h += '<i class="' + (i <= 5 ? "k" : "") + (i === p ? " hit" : "") + '">' + i + "</i>";
      h += '<small class="k5">' + L("top-5 → LLM", "top 5 → LLM") + '</small><small class="k20">' + L("hasta 20: solo MRR@20", "to 20: MRR@20 only") + "</small>";
      $("#met-rank").innerHTML = h;
      const rec = p <= 5 ? 1 : 0, rr = none ? 0 : 1 / p, nd = p <= 5 ? 1 / Math.log2(p + 1) : 0;
      const card = (t, v, shown, m, s) => '<div class="met-c' + (v === 1 ? " full" : v === 0 ? " zero" : "") + '"><h5>' + t + '</h5><span class="v">' + shown + '</span><span class="m">' + m + "</span><small>" + s + "</small></div>";
      $("#met-g").innerHTML =
        card("Recall@5", rec, String(rec), p <= 5 ? L("está en el top-5", "it's in the top 5") : L("no está en el top-5", "not in the top 5"), L("¿Llega al generador? Sí o no.", "Does it reach the generator? Yes or no.")) +
        card(L("RR (para el MRR)", "RR (for MRR)"), rr, rr === 0 || rr === 1 ? String(rr) : fix(rr, 2), none ? "0" : "1 / " + p, L("Premia que el primer acierto salga arriba: 1, ½, ⅓…", "Rewards the first hit being near the top: 1, ½, ⅓…")) +
        card("nDCG@5", nd, nd === 0 || nd === 1 ? String(nd) : fix(nd, 2), p <= 5 ? "1 / log₂(" + (p + 1) + ")" : "0", L("Si aparece y dónde, con descuento logarítmico, frente al ranking ideal.", "Whether it appears and where, with a log discount, against the ideal ranking."));
      $("#met-msg").textContent = p === 1 ? L("Perfecto en las tres.", "Perfect on all three.")
        : p <= 5 ? L("Llega al LLM (Recall@5 = 1), pero MRR y nDCG penalizan que no esté arriba: el orden importa, porque el modelo aprovecha peor lo que queda en medio del contexto.", "It reaches the LLM (Recall@5 = 1), but MRR and nDCG penalise it not being at the top: order matters, because the model makes less use of what sits mid-context.")
        : !none ? L("Fuera del top-5: no llega al generador (Recall@5 = 0, nDCG@5 = 0), aunque MRR@20 aún le da algo.", "Outside the top 5: it doesn't reach the generator (Recall@5 = 0, nDCG@5 = 0), though MRR@20 still gives it something.")
        : L("No aparece: las tres valen 0. Y ni el reranking puede rescatarlo si no está entre los candidatos.", "Not found: all three are 0. And not even reranking can rescue it if it isn't among the candidates.");
    }
    inp.addEventListener("input", render);
    onLang(render);
    render();
  }

  /* ---------- 05 · fidelidad (RAGAS) ---------- */
  function faith() {
    const box = $("#faith"); if (!box) return;
    const C = [
      { es: "El plazo es de tres meses.", en: "The time limit is three months.", ok: true, wes: "lo dice el art. 21.3.", wen: "art. 21.3 says so." },
      { es: "Se cuenta desde que la solicitud entra en el registro.", en: "It runs from when the application enters the register.", ok: true, wes: "también está en el art. 21.3.", wen: "also in art. 21.3." },
      { es: "Si no se resuelve, la solicitud se entiende desestimada.", en: "If no decision is made, the application is deemed refused.", ok: false, wes: "el art. 24.1 dice lo contrario: estimada, como regla general.", wen: "art. 24.1 says the opposite: granted, as a general rule." }
    ];
    const mark = C.map(() => false);
    let checked = false;
    const cl = $("#fa-cl"), out = $("#fa-out");
    function render() {
      cl.innerHTML = C.map((c, i) => {
        let cls = "chk" + (mark[i] ? " on" : ""), note = "";
        if (checked) {
          cls += c.ok ? " v-ok" : " v-no";
          note = "<small>" + (c.ok ? L("✓ Respaldada: ", "✓ Supported: ") : L("✗ No respaldada: ", "✗ Not supported: ")) + esc(L(c.wes, c.wen)) + (mark[i] !== c.ok ? L(" (la marcaste mal)", " (you got this one wrong)") : "") + "</small>";
        }
        return '<button class="' + cls + '" data-i="' + i + '" aria-pressed="' + mark[i] + '"' + (checked ? " disabled" : "") + ">" + esc(L(c.es, c.en)) + note + "</button>";
      }).join("");
      const n = mark.filter(Boolean).length;
      out.innerHTML = checked
        ? '<span class="math">F = 2/3 ≈ ' + fix(2 / 3, 2) + "</span><span>" + (mark.every((m, i) => m === C[i].ok) ? L("✓ Lo has clavado.", "✓ Spot on.") : L("Tu F era " + n + "/3.", "Your F was " + n + "/3.")) + '</span><button class="btn sm" data-x="r">' + L("Reiniciar", "Reset") + "</button>"
        : '<span>' + L("Tu F", "Your F") + ' = <b class="math">' + n + "/3" + (n ? " ≈ " + fix(n / 3, 2) : "") + '</b></span><button class="btn sm" data-x="c">' + L("Comprobar", "Check") + "</button>";
    }
    cl.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b || checked) return; mark[+b.dataset.i] = !mark[+b.dataset.i]; render(); });
    out.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.x === "c") checked = true; else { checked = false; mark.fill(false); } render(); });
    onLang(render);
    render();
  }

  /* ---------- 05 · κ de Cohen ---------- */
  function kappa() {
    const box = $("#kap"); if (!box) return;
    const o = $("#kap-o"), e = $("#kap-e"), sc = $("#kap-sc");
    const BANDS = [["leve", "slight"], ["débil", "fair"], ["moderado", "moderate"], ["sustancial", "substantial"], ["casi perfecto", "almost perfect"]];
    sc.innerHTML = BANDS.map((b, i) => "<span><small>" + i * 0.2 + "</small>" + (i === 4 ? '<small class="e">1</small>' : "") + "</span>").join("") + '<i class="kap-mk"></i>';
    function render() {
      const po = +o.value, pe = +e.value, k = (po - pe) / (1 - pe);
      $("#kap-ov").textContent = fix(po, 2); $("#kap-ev").textContent = fix(pe, 2);
      // Bandas de Landis y Koch sobre el valor mostrado (2 decimales): ≤ 0,20 leve, 0,21–0,40 débil…
      const kr = Math.round(k * 100) / 100;
      const bi = kr < 0 ? -1 : kr <= 0.2 ? 0 : kr <= 0.4 ? 1 : kr <= 0.6 ? 2 : kr <= 0.8 ? 3 : 4;
      const band = bi < 0 ? L("peor que el azar", "worse than chance") : L(BANDS[bi][0], BANDS[bi][1]);
      $("#kap-calc").innerHTML = "κ = (" + fix(po, 2) + " − " + fix(pe, 2) + ") / (1 − " + fix(pe, 2) + ") = <b>" + fix(k, 2) + "</b> → " + esc(band);
      $$("span", sc).forEach((s, i) => { s.classList.toggle("on", i === bi); $("small", s).textContent = fix(i * 0.2, 1); });
      $(".kap-mk", sc).style.left = (Math.max(0, Math.min(1, k)) * 100).toFixed(1) + "%";
      let m = L("κ = 1: acuerdo perfecto; κ = 0: el mismo que daría el azar.", "κ = 1: perfect agreement; κ = 0: no better than chance.");
      if (pe >= 0.6) m = L("Con pₑ alto (casi todas las notas iguales), coincidir es fácil: mucho acuerdo bruto puede ser poco κ.", "With a high pₑ (almost every mark the same), agreeing is easy: lots of raw agreement can mean a low κ.");
      $("#kap-msg").textContent = m;
    }
    [o, e].forEach((x) => x.addEventListener("input", render));
    $$(".kap-btns .btn", box).forEach((b) => b.addEventListener("click", () => { o.value = b.dataset.o; e.value = b.dataset.e; render(); }));
    onLang(render);
    render();
  }

  /* ---------- 06 · calidad frente a latencia ---------- */
  function cost() {
    const box = $("#cost"); if (!box) return;
    const plot = $("#cost-plot");
    const X0 = Math.log10(0.3), X1 = 5, Y0 = 0.7, Y1 = 1.02;
    const xp = (ms) => ((Math.log10(ms) - X0) / (X1 - X0)) * 100, yp = (r) => ((r - Y0) / (Y1 - Y0)) * 100;
    const PTS = [
      { l: ["BM25", "BM25"], ms: 0.5, lat: "< 1 ms", r: 0.731, c: "lr" },
      { l: ["Densa", "Dense"], ms: 173, lat: "173 ms", r: 0.962, c: "ll" },
      { l: ["Híbrida (RRF)", "Hybrid (RRF)"], ms: 170, lat: "170 ms", r: 0.923, c: "lb" },
      { l: ["Híbrida + reranking", "Hybrid + reranking"], ms: 27754, lat: "≈ 28 s", r: 1, c: "ll" }
    ];
    const XT = [[1, "1 ms"], [10, "10 ms"], [100, "100 ms"], [1000, "1 s"], [10000, "10 s"], [100000, "100 s"]];
    const FOCUS = [-1, 0, 1, 3]; // escenario → punto destacado
    let sel = 0;
    function render() {
      let h = [0.7, 0.8, 0.9, 1].map((y) => '<div class="gy" style="bottom:' + yp(y).toFixed(2) + '%"><b>' + fix(y, 2) + "</b></div>").join("");
      h += XT.map((t) => '<div class="gx" style="left:' + xp(t[0]).toFixed(2) + '%"><b>' + t[1] + "</b></div>").join("");
      h += PTS.map((p, i) => '<div class="pt ' + p.c + (i === FOCUS[sel] ? " on" : "") + '" style="left:' + xp(p.ms).toFixed(2) + "%;bottom:" + yp(p.r).toFixed(2) + '%;margin-bottom:-7px;margin-top:0" title="' + esc(L(p.l[0], p.l[1]) + " · Recall@5 " + fix(p.r, 3) + " · " + p.lat) + '"><span>' + esc(L(p.l[0], p.l[1])) + "<small>" + p.lat + " · " + fix(p.r, 3) + "</small></span></div>").join("");
      plot.innerHTML = h;
      plot.classList.toggle("focus", sel > 0);
      $("#cost-msg").textContent = [
        L("Más complejo ≠ mejor: la híbrida RRF tarda lo mismo que la densa y recupera menos. El reranking gana en calidad, pero es unas 160 veces más lento que la densa.",
          "More complex ≠ better: hybrid RRF takes as long as dense and retrieves less. Reranking wins on quality, but it's about 160 times slower than dense."),
        L("BM25: si las consultas reutilizan los términos del documento (nº de artículo, plazos, cifras), acierta igual (28/28 en léxicas) en menos de 1 ms y sin entrenamiento.",
          "BM25: if queries reuse the document's terms (article numbers, time limits, figures), it does just as well (28/28 on lexical ones) in under 1 ms, with no training."),
        L("Densa: la opción más equilibrada. Entiende paráfrasis y trajo el artículo en 50 de 52 preguntas, en 173 ms.",
          "Dense: the most balanced option. It understands paraphrases and fetched the article for 50 of 52 questions, in 173 ms."),
        L("Reranking: la mejor recuperación (52/52), por solo 2 preguntas más que la densa y con intervalos solapados. Compensa si una respuesta equivocada tiene consecuencias, como en normativa; en un asistente de consulta rápida, probablemente no.",
          "Reranking: the best retrieval (52/52), for just 2 more questions than dense, with overlapping intervals. Worth it when a wrong answer has consequences, as with regulations; for a quick-lookup assistant, probably not.")
      ][sel];
    }
    seg($("#cost-s"), "data-v", (v) => { sel = +v; render(); });
    onLang(render);
    render();
  }

  /* ---------- 08 · test ---------- */
  const Q = [
    { tag: "P1", q: "¿Qué problema de los LLM aborda principalmente RAG?",
      o: ["No conocen documentos que no vieron al entrenarse y pueden inventar sobre ellos.",
          "Generan texto demasiado lento para usarse en tiempo real.",
          "Solo entienden palabras clave exactas, no preguntas en lenguaje natural.",
          "Necesitan reentrenarse con cada pregunta sobre un tema nuevo."],
      a: 0, why: "RAG combina la memoria del modelo con una colección consultable: antes de responder busca los fragmentos relacionados con la pregunta y se los entrega como contexto." },
    { tag: "P1", q: "En un sistema RAG, ¿qué cambia en el LLM?",
      o: ["Se reentrena con los documentos de la organización.",
          "Nada: solo cambia su entrada, que ahora incluye los fragmentos recuperados.",
          "Se ajustan sus pesos cada vez que acierta una pregunta, para ir aprendiendo de los usuarios.",
          "Se sustituye por un buscador que devuelve directamente el artículo encontrado."],
      a: 1, why: "El LLM no se modifica. Su prompt pasa a tener instrucciones + k fragmentos + pregunta. Por eso actualizar el conocimiento consiste en actualizar e indexar documentos." },
    { tag: "P2", q: "¿Por qué se fragmentan los documentos en vez de indexar cada documento largo entero?",
      o: ["Porque los modelos de embeddings solo aceptan frases de una o dos palabras como entrada.",
          "Para poder eliminar los metadatos, que confunden al modelo de lenguaje durante la búsqueda.",
          "Porque un solo vector o puntuación por documento largo diluye la información relevante.",
          "Porque BM25 no sabe calcular la longitud de los documentos de más de un párrafo."],
      a: 2, why: "Con un vector o una puntuación por documento largo, la parte que responde queda mezclada con todo lo demás. Fragmentar permite encontrar y entregar solo lo relevante." },
    { tag: "P2", q: "Para un texto normativo dividido en artículos, ¿qué criterio de corte suele ser más adecuado?",
      o: ["Por estructura (un fragmento por artículo): respeta el sentido, aunque los tamaños varíen.",
          "Longitud fija, porque da fragmentos iguales y así nunca corta una idea por la mitad.",
          "Por estructura, porque así todos los fragmentos tienen exactamente el mismo tamaño en el índice.",
          "Longitud fija con solapamiento, porque elimina por completo la duplicación de texto en el índice."],
      a: 0, why: "Cortar por estructura respeta las unidades de sentido a costa de tamaños desiguales (en el caso, de 16 a 777 palabras). La longitud fija es simple, pero puede partir una idea; el solapamiento lo evita duplicando texto." },
    { tag: "P2", q: "En un sistema que combina búsqueda léxica y semántica, ¿qué se guarda al indexar cada fragmento?",
      o: ["Solo su vector: el texto ya no hace falta.",
          "Su texto, sus metadatos, su entrada en el índice invertido y su vector.",
          "Solo el texto y su número de palabras, que es todo lo que necesita la búsqueda semántica.",
          "El documento completo sin dividir, junto con un resumen generado por el LLM para cada uno."],
      a: 1, why: "El índice invertido sirve a la búsqueda léxica (BM25) y el vector (embedding), a la semántica. El texto es lo que llega al LLM; los metadatos (número y título del artículo) permiten citar." },
    { tag: "P3", q: "En BM25, ¿qué recoge el IDF?",
      o: ["Que los fragmentos largos contienen una palabra por casualidad más a menudo y se penalizan.",
          "Cuánto suma que una palabra se repita en el fragmento.",
          "Que las palabras raras en la colección pesan más que las comunes.",
          "El ángulo entre la consulta y el fragmento, para comparar significados en lugar de palabras."],
      a: 2, why: "IDF = rareza: «desistimiento» aparece en pocos fragmentos y dice mucho; «el», en casi todos, y no aporta. La saturación por repetición la regula k₁, y la penalización por longitud, b." },
    { tag: "P3", q: "La pregunta dice «tiempo para recurrir» y el artículo habla del «término para interponer el recurso». ¿Qué es más probable?",
      o: ["BM25 lo encuentra sin problema, porque el IDF le permite reconocer los sinónimos.",
          "Ningún buscador puede encontrarlo: sin palabras en común no hay forma de medir la relación.",
          "La búsqueda semántica falla, porque los embeddings solo funcionan bien con términos exactos.",
          "BM25 seguramente falla; la semántica puede encontrarlo porque compara significados."],
      a: 3, why: "BM25 compara palabras (y sin lematizar, «recurrir» ≠ «recurso»). Los embeddings comparan significados y capturan paráfrasis. En el caso, BM25 trajo al top-5 el artículo de 10 de 24 paráfrasis; la densa, de 22." },
    { tag: "P3 · cálculo", q: "Con RRF (k = 60), el fragmento A es 1.º en la búsqueda densa y no aparece en BM25; el B es 2.º en BM25 y 1.º en la densa. ¿Cuál queda por encima?",
      o: ["El B: suma dos aportes (≈ 0,0325 frente a ≈ 0,0164).",
          "El A, porque ser 1.º en la densa pesa más que cualquier puesto en BM25.",
          "Empatan, porque RRF solo usa la mejor posición de cada uno.",
          "El A, porque RRF descarta lo que BM25 no coloca en 1.ª posición."],
      a: 0, why: "A: 1/61 ≈ 0,0164. B: 1/62 + 1/61 ≈ 0,0325. Aparecer en las dos listas casi duplica la puntuación; y como 1/61 y 1/70 se parecen mucho, ninguna lista domina." },
    { tag: "P3", q: "¿Por qué el cross-encoder solo reordena una lista corta de candidatos?",
      o: ["Porque solo entiende fragmentos cortos, así que los largos se descartan antes de indexar.",
          "Porque compara vectores precalculados y el índice completo no le cabe en memoria.",
          "Porque su precisión empeora cuantos más candidatos recibe, así que se limita a propósito.",
          "Porque no se puede precalcular: se ejecuta una vez por cada pareja consulta-fragmento."],
      a: 3, why: "Lee consulta y fragmento juntos: más preciso que el bi-encoder, pero caro (en el caso, de 173 ms con la densa a unos 28 s por consulta). Además, no puede rescatar lo que no esté entre los candidatos." },
    { tag: "Aclaración", q: "En el caso, la híbrida con RRF trajo el artículo al top-5 en 48 de 52 preguntas, y la densa sola en 50. ¿Qué se concluye?",
      o: ["Que RRF estaba mal implementado: la fusión siempre gana.",
          "Que combinar técnicas no garantiza mejorar: el ruido de BM25 pudo desplazar al correcto.",
          "Que BM25 no aporta nada y debería eliminarse de cualquier sistema RAG.",
          "Que la búsqueda densa sola supera también al reranking en cualquier tipo de pregunta."],
      a: 1, why: "Aclaración del profesor: usar técnicas más complejas no asegura mejores resultados. En las paráfrasis, BM25 sube artículos irrelevantes que, al sumar dos aportes en RRF, pueden adelantar al correcto." },
    { tag: "P4", q: "El modelo recibe el art. 21 (tres meses) y responde «tres meses, prorrogables una vez», algo que el artículo no dice. ¿Qué es?",
      o: ["Una alucinación intrínseca, porque contradice directamente el plazo del artículo recibido.",
          "Una respuesta fuera de tema, porque contesta a una pregunta distinta de la que se formuló.",
          "Una alucinación extrínseca: añade algo que la fuente recibida no dice.",
          "Un fallo de recuperación, porque el artículo correcto no llegó al generador."],
      a: 2, why: "Intrínseca = contradice la fuente («seis meses»). Extrínseca = añade lo que la fuente no dice. Aquí el dato clave es correcto, pero el añadido no tiene respaldo." },
    { tag: "P4", q: "¿Qué diferencia hay entre fidelidad y corrección?",
      o: ["Ninguna: si es fiel al contexto, es correcta.",
          "La fidelidad compara con la respuesta de referencia y la corrección, con los fragmentos recibidos.",
          "La fidelidad solo se mide sin RAG; la corrección solo tiene sentido cuando hay contexto recuperado.",
          "Fidelidad: ¿se apoya en el contexto? Corrección: ¿es cierta? Pueden no coincidir."],
      a: 3, why: "Si llega un artículo equivocado, una respuesta fiel a él es incorrecta; si el modelo acierta de memoria ignorando el contexto, es correcta pero no fiel." },
    { tag: "P4", q: "Con BM25, en las 14 preguntas cuyo artículo no llegó al top-5, ¿qué pasó con las respuestas?",
      o: ["Ninguna fue correcta ni parcial: hubo 13 abstenciones y 1 respuesta incorrecta.",
          "Acertó la mitad gracias a lo que recordaba de la ley.",
          "Respondió con el artículo más parecido de los recibidos y acertó en la mayoría de los casos.",
          "Fueron tan buenas como con reranking, porque el LLM compensa los fallos de la búsqueda."],
      a: 0, why: "Si el artículo no llega, no hay acierto. Cuando llega, BM25 acierta el 61 % y el reranking el 60 %: la diferencia entre buscadores está en cuántas veces llega el artículo, no en cómo lo usa el modelo." },
    { tag: "Aclaración", q: "Con reranking, el artículo correcto llegó al modelo en las 52 preguntas. ¿Qué pasó con las respuestas?",
      o: ["Las 52 fueron correctas, porque recuperar bien el artículo garantiza la respuesta.",
          "Aun así hubo un 21 % de abstenciones y un 17 % de respuestas parciales.",
          "Fueron peores que con BM25, porque pasar más contexto confunde siempre al modelo de lenguaje.",
          "No se pudieron evaluar, porque la fidelidad solo se calcula cuando hay errores de recuperación."],
      a: 1, why: "Aclaración del profesor: recuperar información relevante no garantiza respuestas correctas. En 7 de esas 11 abstenciones el artículo estaba incluso 1.º: la instrucción de abstención era demasiado estricta." },
    { tag: "P5 · cálculo", q: "En una pregunta, el artículo relevante aparece en 4.ª posición. ¿Cuánto valen Recall@5 y su rango recíproco (RR)?",
      o: ["Recall@5 = 0,8 y RR = 4, por las cuatro posiciones previas.",
          "Recall@5 = 0,25 y RR = 1, porque solo hay un relevante.",
          "Recall@5 = 0 y RR = 0,25, porque no es el primero.",
          "Recall@5 = 1 y RR = 1/4 = 0,25."],
      a: 3, why: "Recall@5: ¿está el relevante entre los 5 primeros? Sí → 1. RR = 1/posición = 0,25; MRR es la media de RR sobre todas las preguntas. nDCG@5 daría 1/log₂(5) ≈ 0,43: también premia la posición." },
    { tag: "P5 · cálculo", q: "Una respuesta tiene 3 afirmaciones y solo 2 se pueden deducir del contexto recibido. ¿Cuál es su fidelidad (RAGAS)?",
      o: ["F ≈ 0,33: se cuentan las no respaldadas.",
          "F ≈ 0,67: 2 de las 3 afirmaciones están respaldadas por el contexto.",
          "F = 1, porque la conclusión principal es correcta.",
          "No se puede calcular sin una respuesta de referencia."],
      a: 1, why: "F = afirmaciones respaldadas / totales = 2/3. RAGAS lo estima con un LLM y no necesita respuesta de referencia (a diferencia de la corrección)." },
    { tag: "P5", q: "Un sistema se abstiene en todas las preguntas. ¿Qué se puede decir?",
      o: ["Que es el sistema ideal, porque al no alucinar nunca sus respuestas son siempre fiables.",
          "Que su recuperación falla siempre, porque abstenerse solo ocurre cuando no llega el artículo.",
          "Nunca alucina, pero no sirve: hay que medir también las preguntas con respuesta.",
          "Que su fidelidad es 1, y con eso basta."],
      a: 2, why: "Hay que mirar las dos filas: en preguntas sin respuesta abstenerse es lo deseable; en las que sí la tienen, es un fallo. Por eso se incluyen preguntas sin respuesta en el conjunto de prueba." },
    { tag: "P5", q: "¿Para qué se usa la κ de Cohen al validar un LLM juez?",
      o: ["Mide el acuerdo con la revisión humana descontando el que se daría por azar.",
          "Mide cuántas respuestas aprueba el juez.",
          "Corrige el sesgo de verbosidad del juez.",
          "Sustituye a la revisión humana en cuanto el juez supera el 80 % de acuerdo."],
      a: 0, why: "κ = (p₀ − pₑ) / (1 − pₑ). En el caso, el juez solo tuvo κ = 0,34 (débil); con una regla para las abstenciones, 0,66 (sustancial). Sin esa validación, sus cifras no son fiables." },
    { tag: "P6", q: "En un asistente interno, los empleados buscan sobre todo por número de artículo, plazos y cifras. Según el caso, ¿qué buscador tiene más sentido?",
      o: ["Híbrida con reranking siempre, porque es la que mejores métricas obtuvo en el experimento.",
          "BM25: con términos exactos acierta igual y responde en menos de 1 ms.",
          "Ninguno: con términos exactos no hace falta RAG, porque el LLM ya conoce los números.",
          "Densa siempre: BM25 no encuentra números de artículo."],
      a: 1, why: "Con preguntas léxicas, los cuatro sistemas trajeron el artículo en las 28. No hay método óptimo universal: BM25 para términos exactos, densa como opción general, reranking cuando un error sale caro." },
    { tag: "P6", q: "¿Qué recomendación se deriva del seminario antes de desplegar RAG en una organización?",
      o: ["Desplegarlo si el benchmark público es bueno.",
          "Sustituir la revisión humana por un LLM juez para reducir los costes de supervisión.",
          "Evaluarlo con preguntas propias, incluidas algunas sin respuesta.",
          "Usar siempre la instrucción de abstención más estricta posible para evitar cualquier error."],
      a: 2, why: "Evaluar antes de desplegar (midiendo también la abstención), validar el juez con personas, cuidar el prompt, mantener fuentes fiables y citadas, y supervisión humana en ámbitos sensibles." }
  ];
  const QEN = [
    { tag: "P1", q: "Which LLM problem does RAG mainly address?",
      o: ["They don't know documents unseen in training and may invent things about them.",
          "They generate text too slowly to be used in real time.",
          "They only understand exact keywords, not natural-language questions.",
          "They need retraining for every question on a new topic."],
      why: "RAG combines the model's memory with a searchable collection: before answering, it looks up the passages related to the question and hands them over as context." },
    { tag: "P1", q: "In a RAG system, what changes in the LLM?",
      o: ["It's retrained on the organisation's documents.",
          "Nothing: only its input changes, which now includes the retrieved passages.",
          "Its weights are adjusted every time it gets a question right, so it learns from users.",
          "It's replaced by a search engine that returns the article it found directly."],
      why: "The LLM isn't modified. Its prompt now holds instructions + k passages + question. That's why updating knowledge means updating and indexing documents." },
    { tag: "P2", q: "Why are documents split into chunks instead of indexing each long document whole?",
      o: ["Because embedding models only accept phrases of one or two words as their input text.",
          "So the metadata can be removed, since it confuses the language model during search.",
          "Because a single vector or score per long document dilutes the relevant information.",
          "Because BM25 can't compute the length of documents longer than a paragraph."],
      why: "With one vector or score per long document, the part that answers gets blended with everything else. Chunking lets you find and pass on only what's relevant." },
    { tag: "P2", q: "For a legal text divided into articles, which way of cutting is usually most suitable?",
      o: ["By structure (one chunk per article): it respects meaning, even though sizes vary.",
          "Fixed length, because it gives equal chunks and so never cuts an idea in half.",
          "By structure, because then every chunk is exactly the same size in the index.",
          "Fixed length with overlap, because it completely removes duplicated text from the index."],
      why: "Cutting by structure respects units of meaning at the cost of uneven sizes (in the case, 16 to 777 words). Fixed length is simple but can split an idea; overlap avoids that by duplicating text." },
    { tag: "P2", q: "In a system that combines lexical and semantic search, what is stored when indexing each chunk?",
      o: ["Only its vector: the text is no longer needed.",
          "Its text, its metadata, its inverted-index entry and its vector.",
          "Only the text and its word count, which is all semantic search needs.",
          "The whole undivided document, along with an LLM-generated summary for each one."],
      why: "The inverted index serves lexical search (BM25) and the vector (embedding) serves semantic search. The text is what reaches the LLM; the metadata (article number and title) allows citing." },
    { tag: "P3", q: "In BM25, what does the IDF capture?",
      o: ["That long chunks contain a word by chance more often and are penalised for it.",
          "How much a word adds when it's repeated in the chunk.",
          "That words that are rare in the collection weigh more than common ones.",
          "The angle between the query and the chunk, to compare meanings instead of words."],
      why: "IDF = rarity: “desistimiento” appears in few chunks and says a lot; “el” appears in almost all and adds nothing. Saturation from repetition is controlled by k₁, and the length penalty by b." },
    { tag: "P3", q: "The question says “tiempo para recurrir” (time to appeal) and the article speaks of the “término para interponer el recurso” (period for lodging the appeal). What's most likely?",
      o: ["BM25 finds it easily, because the IDF lets it recognise synonyms.",
          "No retriever can find it: with no words in common there's no way to measure the relation.",
          "Semantic search fails, because embeddings only work well with exact terms.",
          "BM25 probably misses it; semantic search can find it because it compares meanings."],
      why: "BM25 compares words (and without lemmatisation, “recurrir” ≠ “recurso”). Embeddings compare meanings and capture paraphrases. In the case, BM25 got the article into the top 5 for 10 of 24 paraphrases; dense, for 22." },
    { tag: "P3 · calculation", q: "With RRF (k = 60), chunk A is 1st in dense search and absent from BM25; chunk B is 2nd in BM25 and 1st in dense. Which ranks higher?",
      o: ["B: it gets two contributions (≈ 0.0325 vs ≈ 0.0164).",
          "A, because being 1st in dense search outweighs any position in BM25.",
          "They tie, because RRF only uses each one's best position.",
          "A, because RRF drops any chunk that BM25 didn't rank 1st."],
      why: "A: 1/61 ≈ 0.0164. B: 1/62 + 1/61 ≈ 0.0325. Appearing in both lists nearly doubles the score; and since 1/61 and 1/70 are so close, no list dominates." },
    { tag: "P3", q: "Why does the cross-encoder only rerank a short list of candidates?",
      o: ["Because it only understands short chunks, so long ones are dropped before indexing.",
          "Because it compares precomputed vectors that don't fit in memory.",
          "Because its precision drops the more candidates it gets, so it's limited on purpose.",
          "Because nothing can be precomputed: it runs once for every query-chunk pair."],
      why: "It reads query and chunk together: more precise than the bi-encoder, but expensive (in the case, from 173 ms with dense to about 28 s per query). And it can't rescue anything that isn't among the candidates." },
    { tag: "Clarification", q: "In the case, hybrid RRF got the article into the top 5 for 48 of 52 questions, and dense alone for 50. What follows?",
      o: ["That RRF was badly implemented: fusion always wins.",
          "That combining doesn't guarantee gains: BM25's noise may have pushed the right one out.",
          "That BM25 adds nothing and should be removed from every RAG system.",
          "That dense search alone also beats reranking on every type of question."],
      why: "The professor's clarification: more complex techniques don't ensure better results. On paraphrases, BM25 lifts irrelevant articles which, by getting two contributions in RRF, can overtake the right one." },
    { tag: "P4", q: "The model gets art. 21 (three months) and answers “three months, extendable once”, which the article doesn't say. What is this?",
      o: ["An intrinsic hallucination, because it directly contradicts the time limit in the article received.",
          "An off-topic answer, because it responds to a different question from the one asked.",
          "An extrinsic hallucination: it adds something the source doesn't say.",
          "A retrieval failure, because the right article never reached the generator."],
      why: "Intrinsic = contradicts the source (“six months”). Extrinsic = adds what the source doesn't say. Here the key fact is right, but the addition has no support." },
    { tag: "P4", q: "What's the difference between faithfulness and correctness?",
      o: ["None: if it's faithful to the context, it's correct.",
          "Faithfulness compares against the reference answer and correctness against the passages received.",
          "Faithfulness is only measured without RAG; correctness only makes sense when there's retrieved context.",
          "Faithfulness: is it grounded in the context? Correctness: is it true? They can differ."],
      why: "If a wrong article arrives, an answer faithful to it is incorrect; if the model gets it right from memory while ignoring the context, it's correct but unfaithful." },
    { tag: "P4", q: "With BM25, in the 14 questions whose article didn't reach the top 5, what happened to the answers?",
      o: ["None were correct or partial: there were 13 abstentions and 1 wrong answer.",
          "It got half right from what it remembered about the law.",
          "It answered with the most similar article it received and was right most of the time.",
          "They were as good as with reranking, because the LLM makes up for search failures."],
      why: "If the article doesn't arrive, there's no right answer. When it does, BM25 gets 61% and reranking 60%: the difference between retrievers is how often the article arrives, not how the model uses it." },
    { tag: "Clarification", q: "With reranking, the right article reached the model for all 52 questions. What happened to the answers?",
      o: ["All 52 were correct, because retrieving the right article guarantees the answer.",
          "Even so, there were 21% abstentions and 17% partial answers.",
          "They were worse than with BM25, because passing more context always confuses the language model.",
          "They couldn't be evaluated, because faithfulness is only computed when retrieval fails."],
      why: "The professor's clarification: retrieving relevant information doesn't guarantee correct answers. In 7 of those 11 abstentions the article was even ranked 1st: the abstention instruction was too strict." },
    { tag: "P5 · calculation", q: "For one question, the relevant article appears in 4th position. What are Recall@5 and its reciprocal rank (RR)?",
      o: ["Recall@5 = 0.8 and RR = 4, from the four positions before it.",
          "Recall@5 = 0.25 and RR = 1, because there's only one relevant.",
          "Recall@5 = 0 and RR = 0.25, because it isn't first.",
          "Recall@5 = 1 and RR = 1/4 = 0.25."],
      why: "Recall@5: is the relevant one among the top 5? Yes → 1. RR = 1/position = 0.25; MRR is the mean RR over all questions. nDCG@5 would give 1/log₂(5) ≈ 0.43: it rewards position too." },
    { tag: "P5 · calculation", q: "An answer has 3 claims and only 2 can be inferred from the context received. What is its faithfulness (RAGAS)?",
      o: ["F ≈ 0.33: you count the unsupported claims.",
          "F ≈ 0.67: 2 of the 3 claims are supported by the context.",
          "F = 1, because the main conclusion is correct.",
          "It can't be computed without a reference answer."],
      why: "F = supported claims / total = 2/3. RAGAS estimates it with an LLM and needs no reference answer (unlike correctness)." },
    { tag: "P5", q: "A system abstains on every question. What can you say?",
      o: ["That it's the ideal system, because never hallucinating means its answers are always reliable.",
          "That its retrieval always fails, because abstaining only happens when the article doesn't arrive.",
          "It never hallucinates, but it's useless: answerable questions must be measured too.",
          "That its faithfulness is 1, which is enough."],
      why: "Look at both rows: on unanswerable questions abstaining is desirable; on answerable ones it's a failure. That's why unanswerable questions go into the test set." },
    { tag: "P5", q: "What is Cohen's κ used for when validating an LLM judge?",
      o: ["It measures agreement with human review, discounting what chance alone would give.",
          "It measures how many answers the judge passes.",
          "It corrects the judge's verbosity bias by penalising the longest answers.",
          "It replaces human review as soon as the judge exceeds 80% agreement."],
      why: "κ = (p₀ − pₑ) / (1 − pₑ). In the case, the judge alone had κ = 0.34 (fair); with a rule for abstentions, 0.66 (substantial). Without that validation, its figures can't be trusted." },
    { tag: "P6", q: "In an internal assistant, staff mostly search by article number, time limits and figures. Based on the case, which retriever makes most sense?",
      o: ["Hybrid with reranking, always, because it got the best metrics in the experiment.",
          "BM25: with exact terms it does just as well and answers in under 1 ms.",
          "None: with exact terms RAG isn't needed, because the LLM already knows the numbers.",
          "Dense, always: BM25 can't find article numbers."],
      why: "On lexical questions all four systems fetched the article for all 28. There's no universal best method: BM25 for exact terms, dense as the general option, reranking when a mistake is costly." },
    { tag: "P6", q: "Which recommendation follows from the seminar before deploying RAG in an organisation?",
      o: ["Deploy it if the public benchmark is good.",
          "Replace human review with an LLM judge to cut supervision costs.",
          "Evaluate it on your own questions, including some unanswerable ones.",
          "Always use the strictest possible abstention instruction to avoid any error."],
      why: "Evaluate before deploying (measuring abstention too), validate the judge with people, take care with the prompt, keep reliable, cited sources, and have human oversight in sensitive areas." }
  ];
  QEN.forEach((e, i) => { Q[i].en = e; });

  rag();
  chunker();
  bm25();
  cosine();
  rrf();
  retrieval();
  errors();
  outcomes();
  metrics();
  faith();
  kappa();
  cost();
  if (window.mountQuiz) window.mountQuiz($("#quiz-host"), Q, "pec2-s7-quiz-v1");
})();
