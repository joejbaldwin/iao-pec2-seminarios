/* S5 · Modelos generativos y multimodales — widgets y test */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const EN = () => document.documentElement.getAttribute("data-lang") === "en";
  const L = (es, en) => (EN() ? en : es);
  const T = (a) => (EN() ? a[1] : a[0]);
  const onLang = (fn) => document.addEventListener("langchange", fn);
  // Decimales: coma en ES, punto en EN. Porcentaje: «19 %» en ES, «19%» en EN. Miles: 2.048 / 2,048.
  const fix = (v, d) => { const s = v.toFixed(d); return EN() ? s : s.replace(".", ","); };
  const pc = (v) => Math.round(v * 100) + (EN() ? "%" : " %");
  const nf = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, EN() ? "," : ".");
  const pill = (cls, txt) => '<span class="pill ' + cls + '">' + txt + "</span>";
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  function seg(root, attr, fn) {
    const btns = $$(".btn", root).filter((b) => b.hasAttribute(attr));
    btns.forEach((b) => b.addEventListener("click", () => {
      btns.forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      fn(b.getAttribute(attr), b);
    }));
    btns.forEach((x) => x.setAttribute("aria-pressed", x.classList.contains("on") ? "true" : "false"));
  }
  function setSeg(root, attr, val) {
    $$(".btn", root).forEach((x) => { const on = x.getAttribute(attr) === String(val); x.classList.toggle("on", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
  }
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function gauss(r) { let u = 0, v = 0; while (u === 0) u = r(); while (v === 0) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function softmax(z) { const m = Math.max.apply(null, z), e = z.map((x) => Math.exp(x - m)), s = e.reduce((a, b) => a + b, 0); return e.map((x) => x / s); }
  function alts() {
    $$("img[data-alt-en]").forEach((im) => {
      if (im.dataset.altEs == null) im.dataset.altEs = im.alt;
      im.alt = EN() ? im.dataset.altEn : im.dataset.altEs;
    });
  }
  alts(); onLang(alts);

  // Iconos de documentos (CLIP, LLaVA).
  function icon(kind) {
    const pg = '<rect x="6" y="3" width="44" height="58" rx="4" class="ic-pg"/>';
    if (kind === "router") return '<svg viewBox="0 0 56 64" class="ic" aria-hidden="true"><line x1="17" y1="34" x2="12" y2="10" class="ic-ln"/><line x1="39" y1="34" x2="44" y2="10" class="ic-ln"/><rect x="5" y="32" width="46" height="18" rx="5" class="ic-bx"/><circle cx="14" cy="41" r="2.2" class="ic-ac"/><circle cx="21" cy="41" r="2.2" class="ic-ac"/><circle cx="28" cy="41" r="2.2" class="ic-mu"/><path d="M20 22a11 11 0 0 1 16 0M23.5 26a6 6 0 0 1 9 0" class="ic-ln" fill="none"/></svg>';
    if (kind === "report") return '<svg viewBox="0 0 56 64" class="ic" aria-hidden="true">' + pg + '<rect x="12" y="10" width="26" height="4" rx="2" class="ic-dk"/><rect x="12" y="18" width="32" height="2.5" rx="1.2" class="ic-mu"/><rect x="14" y="40" width="6" height="14" class="ic-ac"/><rect x="23" y="32" width="6" height="22" class="ic-ac"/><rect x="32" y="36" width="6" height="18" class="ic-ac"/><line x1="11" y1="55" x2="45" y2="55" class="ic-ln"/></svg>';
    if (kind === "note") return '<svg viewBox="0 0 56 64" class="ic" aria-hidden="true">' + pg + '<rect x="12" y="10" width="22" height="4" rx="2" class="ic-dk"/>' + [22, 30, 38].map((y) => '<path d="M12 ' + y + 'l2.5 2.5 4.5-5" class="ic-ok" fill="none"/><rect x="22" y="' + (y - 2) + '" width="22" height="2.5" rx="1.2" class="ic-mu"/>').join("") + '<path d="M14 52c4-5 6 3 10-1s5 2 9-1" class="ic-ln" fill="none"/></svg>';
    // factura
    return '<svg viewBox="0 0 56 64" class="ic" aria-hidden="true">' + pg + '<rect x="12" y="9" width="20" height="4" rx="2" class="ic-dk"/>' + [0, 1].map((k) => { const x = 11 + k * 18; return '<rect x="' + x + '" y="18" width="16" height="3" class="ic-ac"/>' + [24, 29, 34].map((y) => '<rect x="' + x + '" y="' + y + '" width="16" height="2.2" rx="1" class="ic-mu"/>').join(""); }).join("") + '<rect x="11" y="44" width="16" height="4" class="ic-ac"/><rect x="11" y="51" width="27" height="4" class="ic-ac"/></svg>';
  }

  /* =========================================================
     01 · El recorrido de una pregunta en LLaVA
     ========================================================= */
  (function llava() {
    const box = $("#llava"); if (!box) return;
    const det = $("#llava-det");
    const Q = ["¿Cuánto me han cobrado por datos adicionales en mi segunda línea móvil?", "How much was I charged for extra data on my second mobile line?"];
    const TOK = [["¿", "Cu", "ánto", " me", " han", " cobr", "ado", " por", " datos", " adicion", "ales", " en", " mi", " segunda", " línea", " móvil", "?"],
                 ["How", " much", " was", " I", " charged", " for", " extra", " data", " on", " my", " second", " mobile", " line", "?"]];
    const ANS = [["En", " la", " segunda", " línea", ",", " los", " datos", " adicionales", " cost", "aron", " 8", ",", "00", " €", "."],
                 ["On", " the", " second", " line", ",", " extra", " data", " cost", " 8", ",", "00", " €", "."]];
    const vec = (n, cls, seed) => { const r = rng(seed); let h = '<span class="ll-vec ' + (cls || "") + '">'; for (let i = 0; i < n; i++) h += '<i style="opacity:' + (0.25 + r() * 0.75).toFixed(2) + '"></i>'; return h + "</span>"; };
    const chips = (arr, cls) => arr.map((t) => '<span class="ll-tok ' + (cls || "") + '">' + t.replace(/ /g, "·") + "</span>").join("");
    const V = {
      img: () => '<div class="ll-viz">' + icon("bill") + "</div>",
      vit: () => { let g = '<svg viewBox="0 0 66 46" class="ll-pt" aria-hidden="true">'; for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) g += '<rect x="' + (2 + c * 21) + '" y="' + (2 + r * 21) + '" width="20" height="20" rx="2" class="ll-pc"/><text x="' + (12 + c * 21) + '" y="' + (15 + r * 21) + '" class="ll-pt-t">P' + (r * 3 + c + 1) + "</text>"; g += "</svg>"; let v = ""; for (let i = 0; i < 6; i++) v += vec(6, "", 11 + i); return '<div class="ll-viz">' + g + '<span class="ll-arr">→</span><span class="ll-vecs">' + v + "</span></div>"; },
      proj: () => { let a = "", b = ""; for (let i = 0; i < 6; i++) { a += vec(6, "", 11 + i); b += vec(9, "ll-acc", 31 + i); } return '<div class="ll-viz"><span class="ll-vecs">' + a + '</span><span class="ll-arr">W ·</span><span class="ll-vecs">' + b + "</span></div>"; },
      q: () => '<div class="ll-viz"><p class="ll-q">«' + T(Q).replace(/^«|»$/g, "") + "»</p></div>",
      tok: () => '<div class="ll-viz ll-toks">' + chips(T(TOK)) + "</div>",
      emb: () => '<div class="ll-viz ll-toks">' + T(TOK).map((t, i) => '<span class="ll-te"><span class="ll-tok">' + t.replace(/ /g, "·") + "</span>" + vec(9, "ll-acc", 50 + i) + "</span>").join("") + "</div>",
      llm: () => '<div class="ll-viz ll-seq"><span class="ll-blk v">' + L("576 vectores visuales", "576 visual vectors") + '</span><span class="ll-blk t">' + T(TOK).length + L(" vectores de la pregunta", " question vectors") + '</span><span class="ll-arr">→</span><span class="ll-blk m">Vicuna</span></div>',
      ans: () => '<div class="ll-viz ll-gen"><button class="btn sm" id="ll-go">' + L("▶ Generar la respuesta", "▶ Generate the answer") + '</button><p class="ll-out" id="ll-out" aria-live="polite"></p><p class="ll-ctx small muted" id="ll-ctx"></p></div>'
    };
    const D = {
      img: [["La factura", "The invoice"], ["La imagen contiene la evidencia: las dos tablas de cargos, el total y el gráfico de consumo. El modelo no la lee como texto, sino que la recibe como píxeles.", "The image holds the evidence: the two tables of charges, the total and the usage chart. The model doesn't read it as text; it receives it as pixels."]],
      vit: [["Codificador visual (ViT)", "Visual encoder (ViT)"], ["Divide la página en parches, convierte cada uno en un vector, una lista de números que describe esa zona, y con la autoatención mezcla en cada vector información de otras zonas. LLaVA usa el codificador visual de CLIP, que ya sabe relacionar imágenes con textos.", "It splits the page into patches and turns each one into a vector, a list of numbers describing that area, and through self-attention it blends information from other areas into each vector. LLaVA uses CLIP's visual encoder, which already knows how to relate images to text."]],
      proj: [["Proyector intermodal", "Cross-modal projector"], ["Los vectores visuales no tienen la dimensión ni el formato que espera el modelo de lenguaje. En LLaVA, una proyección lineal aplica la misma transformación W a cada vector, así que sale una representación por parche, ya en el «idioma» del LLM.", "The visual vectors don't have the dimension or format the language model expects. In LLaVA, a linear projection applies the same transformation W to every vector, so one representation per patch comes out, now in the LLM's “language”."]],
      q: [["La pregunta", "The question"], ["Indica qué se quiere averiguar, pero no contiene la respuesta, que está en la imagen.", "It says what the person wants to find out, but it doesn't contain the answer, which is in the image."]],
      tok: [["Tokens", "Tokens"], ["El texto se divide en unidades pequeñas llamadas tokens, que pueden ser una palabra, parte de ella o un signo de puntuación. Esta división es orientativa, porque la real depende del tokenizador.", "The text is split into small units called tokens, which can be a word, part of one or a punctuation mark. This split is only indicative, because the real one depends on the tokenizer."]],
      emb: [["Un vector por token", "One vector per token"], ["Cada token se representa también con un vector, así que para el modelo la imagen y la pregunta acaban siendo lo mismo: una secuencia de vectores.", "Each token is also represented by a vector, so to the model the image and the question end up as the same thing: a sequence of vectors."]],
      llm: [["Modelo de lenguaje (Vicuna)", "Language model (Vicuna)"], ["Recibe la secuencia completa, los vectores visuales seguidos de los de la pregunta, y a partir de los dos construye la respuesta. Con 336 × 336 píxeles y parches de 14 son 576 vectores visuales, muchos más que los de la pregunta.", "It receives the whole sequence, the visual vectors followed by the question's, and builds the answer from both. At 336 × 336 pixels with 14-pixel patches that's 576 visual vectors, far more than the question has."]],
      ans: [["Respuesta, fragmento a fragmento", "The answer, piece by piece"], ["El modelo escribe un token cada vez, y al elegir cada nuevo fragmento tiene en cuenta la imagen, la pregunta y todo lo que ya ha escrito.", "The model writes one token at a time, and when choosing each new piece it takes into account the image, the question and everything it has already written."]]
    };
    let cur = "img", timer = null;
    function show(s) {
      cur = s; clearInterval(timer);
      $$(".ll-st", box).forEach((b) => { const on = b.dataset.s === s; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
      det.innerHTML = "<h5>" + T(D[s][0]) + "</h5>" + V[s]() + "<p>" + T(D[s][1]) + "</p>";
      if (s === "ans") { $("#ll-go").addEventListener("click", gen); gen(); }
    }
    function gen() {
      clearInterval(timer);
      const out = $("#ll-out"), ctx = $("#ll-ctx"), A = T(ANS), nq = T(TOK).length;
      let k = 0;
      const step = () => {
        out.innerHTML = A.slice(0, k).map((t, i) => '<span class="' + (i === k - 1 ? "new" : "") + '">' + t + "</span>").join("") + (k < A.length ? '<i class="ll-caret"></i>' : "");
        ctx.textContent = k < A.length
          ? L("Contexto para el siguiente token: 576 vectores visuales + " + nq + " de la pregunta + " + k + " ya escritos", "Context for the next token: 576 visual vectors + " + nq + " from the question + " + k + " already written")
          : L("Respuesta completa: " + A.length + " tokens, cada uno elegido con todo lo anterior a la vista.", "Answer complete: " + A.length + " tokens, each chosen with everything before it in view.");
        if (k++ >= A.length) clearInterval(timer);
      };
      step(); timer = setInterval(step, 260);
    }
    $$(".ll-st", box).forEach((b) => b.addEventListener("click", () => show(b.dataset.s)));
    show("img"); onLang(() => show(cur));
  })();

  /* =========================================================
     01 · La autoatención relaciona zonas alejadas
     ========================================================= */
  (function attention() {
    const svg = $("#att-svg"); if (!svg) return;
    const side = $("#att-side"), seq = $("#att-seq");
    const X0 = 15, Y0 = 14, CW = 100, CH = 60;
    // Logits ilustrativos (fila = consulta, columna = clave).
    const Z = [
      [2.0, 2.2, 0.6, 0.8, 0.7, 1.4],
      [2.2, 2.0, 0.8, 0.6, 0.7, 1.2],
      [0.7, 0.6, 2.0, 0.5, 0.6, 2.2],
      [0.8, 0.6, 0.5, 2.0, 2.4, 1.5],
      [0.7, 0.6, 0.6, 2.4, 2.0, 1.6],
      [1.6, 1.3, 1.5, 1.8, 1.6, 0.8]];
    const W = Z.map(softmax);
    const CONT = ["«Segunda lí…»", "«…nea móvil»", "«Importe»", "«Datos adi…»", "«…cionales»", "«8,00 €»"];
    const M = [
      ["P1 solo tiene media cabecera. Atiende sobre todo a P2 para completar «Segunda línea móvil», y algo a P6, la cifra que esa cabecera identifica.", "P1 only holds half a header. It attends mostly to P2 to complete “Segunda línea móvil”, and somewhat to P6, the figure that header identifies."],
      ["P2 completa la cabecera con P1, porque la cuadrícula ha partido «línea» entre los dos parches.", "P2 completes the header with P1, because the grid has split “línea” between the two patches."],
      ["P3 es la cabecera de la columna «Importe» y atiende sobre todo a P6, la cifra que tiene debajo.", "P3 is the header of the “Importe” (amount) column and attends mostly to P6, the figure below it."],
      ["P4 tiene media palabra: la cuadrícula ha partido «Datos adicionales» entre P4 y P5, así que P4 atiende a P5 para recomponer el concepto.", "P4 holds half a word: the grid has split “Datos adicionales” between P4 and P5, so P4 attends to P5 to put the concept back together."],
      ["P5 recompone «Datos adicionales» con P4 y mira también a P6, el importe de esa fila.", "P5 rebuilds “Datos adicionales” with P4 and also looks at P6, that row's amount."],
      ["P6 solo contiene «8,00 €», que por sí sola no dice a qué servicio corresponde. Su consulta encaja con «Datos adicionales» (P4 y P5), con la cabecera «Segunda línea móvil» (P1 y P2) y con la columna «Importe» (P3), así que su nuevo vector ya no es solo una cifra, sino «el importe de datos adicionales de la segunda línea».", "P6 only holds “8,00 €”, which on its own doesn't say which service it belongs to. Its query matches “Datos adicionales” (P4 and P5), the header “Segunda línea móvil” (P1 and P2) and the “Importe” column (P3), so its new vector is no longer just a figure but “the extra-data charge for the second line”."]];
    let q = 5;
    function draw() {
      const w = W[q];
      let h = '<rect x="' + (X0 - 4) + '" y="' + (Y0 - 4) + '" width="' + (CW * 3 + 8) + '" height="' + (CH * 2 + 8) + '" rx="8" class="att-pg"/>';
      for (let i = 0; i < 6; i++) {
        const c = i % 3, r = Math.floor(i / 3), x = X0 + c * CW, y = Y0 + r * CH;
        const op = i === q ? 0 : Math.min(0.85, w[i] * 2.6);
        h += '<rect x="' + x + '" y="' + y + '" width="' + CW + '" height="' + CH + '" class="att-heat" style="fill-opacity:' + op.toFixed(2) + '"/>';
      }
      h += '<text x="30" y="' + (Y0 + 38) + '" class="att-doc">Segunda línea móvil</text>';
      h += '<text x="' + (X0 + 2 * CW + 50) + '" y="' + (Y0 + 38) + '" class="att-doc b" text-anchor="middle">Importe</text>';
      h += '<text x="30" y="' + (Y0 + CH + 38) + '" class="att-doc">Datos adicionales</text>';
      h += '<text x="' + (X0 + 2 * CW + 50) + '" y="' + (Y0 + CH + 38) + '" class="att-doc b" text-anchor="middle">8,00 €</text>';
      for (let i = 0; i < 6; i++) {
        const c = i % 3, r = Math.floor(i / 3), x = X0 + c * CW, y = Y0 + r * CH;
        h += '<rect x="' + x + '" y="' + y + '" width="' + CW + '" height="' + CH + '" class="att-cell' + (i === q ? " cur" : "") + '" data-i="' + i + '" tabindex="0" role="button" aria-label="P' + (i + 1) + '"/>';
        h += '<text x="' + (x + 5) + '" y="' + (y + 12) + '" class="att-id' + (i === q ? " cur" : "") + '">P' + (i + 1) + "</text>";
        if (i !== q) h += '<text x="' + (x + CW - 5) + '" y="' + (y + CH - 6) + '" class="att-w" text-anchor="end">' + pc(w[i]) + "</text>";
      }
      svg.innerHTML = h;
      const order = w.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]);
      let bars = "";
      order.forEach(([v, i]) => { bars += '<div class="att-b' + (i === q ? " self" : "") + '"><span>P' + (i + 1) + " <small>" + CONT[i] + '</small></span><span class="att-t"><i style="width:' + (v * 100 / order[0][0]).toFixed(1) + '%"></i></span><b class="num">' + pc(v) + "</b></div>"; });
      side.innerHTML = '<h5>' + L("Consulta de P", "Query from P") + (q + 1) + " · " + CONT[q] + "</h5>" + bars + '<p class="small">' + T(M[q]) + "</p>";
      seq.innerHTML = '<span class="lbl">' + L("Secuencia de tokens visuales", "Sequence of visual tokens") + "</span>" + [0, 1, 2, 3, 4, 5].map((i) => '<span class="att-tk' + (i === q ? " cur" : "") + '">P' + (i + 1) + "</span>").join("");
    }
    svg.addEventListener("click", (e) => { const c = e.target.closest(".att-cell"); if (c) { q = +c.dataset.i; draw(); } });
    svg.addEventListener("keydown", (e) => { const c = e.target.closest(".att-cell"); if (c && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); q = +c.dataset.i; draw(); const n = svg.querySelector('.att-cell[data-i="' + q + '"]'); if (n) n.focus(); } });
    draw(); onLang(draw);
  })();

  /* =========================================================
     01 · CLIP: matriz contrastiva y zero-shot
     ========================================================= */
  (function clip() {
    const mx = $("#clip-mx"); if (!mx) return;
    const zs = $("#clip-zs"), sl = $("#clip-p"), pv = $("#clip-pv"), msg = $("#clip-msg");
    const IM = ["bill", "router", "report"];
    const CAP = [["Una factura de telefonía", "A phone bill"], ["Un rúter wifi", "A Wi-Fi router"], ["Un informe con gráficos", "A report with charts"]];
    const S0 = [[0.12, 0.08, 0.15], [0.10, 0.14, 0.06], [0.13, 0.09, 0.11]];
    const S1 = [[0.86, 0.05, 0.34], [0.03, 0.83, 0.04], [0.31, 0.06, 0.80]];
    const ZC = [["Una factura", "An invoice"], ["Un albarán", "A delivery note"], ["Un informe", "A report"]];
    const Z0 = [0.14, 0.11, 0.16], Z1 = [0.47, 0.81, 0.36];
    function draw() {
      const p = +sl.value / 100;
      pv.textContent = pc(p);
      let h = '<span></span>' + CAP.map((c) => '<span class="clip-ch">' + T(c) + "</span>").join("");
      let dSum = 0, oSum = 0;
      for (let i = 0; i < 3; i++) {
        h += '<span class="clip-rh">' + icon(IM[i]) + "</span>";
        for (let j = 0; j < 3; j++) {
          const v = lerp(S0[i][j], S1[i][j], p);
          if (i === j) dSum += v; else oSum += v;
          h += '<span class="clip-c' + (i === j ? " pos" : "") + '"><i style="opacity:' + clamp(v, 0, 1).toFixed(2) + '"></i><b class="num">' + fix(v, 2) + "</b></span>";
        }
      }
      mx.innerHTML = h;
      const z = Z0.map((v, i) => lerp(v, Z1[i], p)), best = z.indexOf(Math.max.apply(null, z));
      zs.innerHTML = '<h5>' + L("Zero-shot: una imagen nueva", "Zero-shot: a new image") + '</h5><div class="clip-new">' + icon("note") + '<div class="clip-zb">' +
        z.map((v, i) => '<div class="clip-zr' + (i === best ? " top" : "") + '"><span>' + T(ZC[i]) + '</span><span class="clip-zt"><i style="width:' + (v * 100).toFixed(1) + '%"></i></span><b class="num">' + fix(v, 2) + "</b></div>").join("") +
        '</div></div><p class="small" style="margin:6px 0 0">' + L("CLIP elige: ", "CLIP picks: ") + "<b>" + T(ZC[best]) + "</b> " + (best === 1 ? pill("ok", "✓") : pill("no", "✗ " + L("es un albarán", "it's a delivery note"))) + "</p>";
      const dm = dSum / 3, om = oSum / 6;
      msg.innerHTML = p < 0.25
        ? L("Sin entrenar, las similitudes son casi aleatorias: la diagonal, donde están las parejas originales, no destaca (media " + fix(dm, 2) + " frente a " + fix(om, 2) + ") y la imagen nueva se clasifica mal.", "Untrained, the similarities are almost random: the diagonal, where the original pairs are, doesn't stand out (average " + fix(dm, 2) + " against " + fix(om, 2) + ") and the new image is misclassified.")
        : p < 0.8
          ? L("El entrenamiento contrastivo sube la diagonal (parejas positivas, media " + fix(dm, 2) + ") y baja el resto (negativas, media " + fix(om, 2) + ").", "Contrastive training raises the diagonal (positive pairs, average " + fix(dm, 2) + ") and lowers the rest (negatives, average " + fix(om, 2) + ").")
          : L("Ya entrenado, cada imagen se parece mucho más a su descripción que a las demás; la factura y el informe siguen algo cerca porque los dos son documentos. Comparando la imagen nueva con tres descripciones, CLIP la clasifica bien sin ejemplos etiquetados de albaranes.", "Once trained, each image is far closer to its own description than to the others; the bill and the report stay somewhat close because both are documents. By comparing the new image with three descriptions, CLIP classifies it correctly without labelled examples of delivery notes.");
    }
    sl.addEventListener("input", draw); draw(); onLang(draw);
  })();

  /* =========================================================
     01 · Resolución, parches y tokens
     ========================================================= */
  (function vit() {
    const svg = $("#vit-svg"); if (!svg) return;
    const side = $("#vit-side");
    let R = 336, P = 14;
    const BOX = [186, 87, 214, 94]; // zona de «8,00 €» en el dibujo
    function page() {
      let h = '<rect x="6" y="6" width="228" height="228" rx="6" class="vp-pg"/>';
      h += '<rect x="18" y="16" width="70" height="8" rx="2" class="vp-dk"/><text x="222" y="23" class="vp-t" text-anchor="end">N.º DEMO-01</text>';
      [[18, "Primera línea móvil", "3,00 €", "18,00 €"], [124, "Segunda línea móvil", "8,00 €", "23,00 €"]].forEach(([x, cap, a, s]) => {
        h += '<text x="' + x + '" y="44" class="vp-t b">' + cap + "</text>";
        h += '<rect x="' + x + '" y="50" width="96" height="9" class="vp-th"/><text x="' + (x + 3) + '" y="57" class="vp-t">Concepto</text><text x="' + (x + 93) + '" y="57" class="vp-t" text-anchor="end">Importe</text>';
        h += '<text x="' + (x + 3) + '" y="72" class="vp-t">Cuota mensual</text><text x="' + (x + 93) + '" y="72" class="vp-t" text-anchor="end">15,00 €</text>';
        h += '<text x="' + (x + 3) + '" y="93" class="vp-t">Datos adicionales</text><text x="' + (x + 93) + '" y="93" class="vp-t" text-anchor="end">' + a + "</text>";
        h += '<line x1="' + x + '" y1="100" x2="' + (x + 96) + '" y2="100" class="vp-ln"/><text x="' + (x + 3) + '" y="110" class="vp-t b">Subtotal</text><text x="' + (x + 93) + '" y="110" class="vp-t b" text-anchor="end">' + s + "</text>";
      });
      h += '<text x="18" y="134" class="vp-t b">Total</text><text x="220" y="134" class="vp-t b" text-anchor="end">41,00 €</text>';
      h += '<text x="18" y="160" class="vp-t b">Consumo de datos por línea</text>';
      h += '<rect x="58" y="170" width="74" height="12" class="vp-bar"/><text x="18" y="179" class="vp-t">Primera</text><text x="136" y="179" class="vp-t">12 GB</text>';
      h += '<rect x="58" y="190" width="118" height="12" class="vp-bar"/><text x="18" y="199" class="vp-t">Segunda</text><text x="180" y="199" class="vp-t">19 GB</text>';
      return h;
    }
    const PAGE = page();
    function draw() {
      const n = R / P, cs = 240 / n, N = n * n;
      let hit = 0, g = "";
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
        const x0 = c * cs, y0 = r * cs;
        if (x0 < BOX[2] && x0 + cs > BOX[0] && y0 < BOX[3] && y0 + cs > BOX[1]) { hit++; g += '<rect x="' + x0.toFixed(2) + '" y="' + y0.toFixed(2) + '" width="' + cs.toFixed(2) + '" height="' + cs.toFixed(2) + '" class="vp-hit"/>'; }
      }
      let lines = "";
      for (let i = 1; i < n; i++) { const v = (i * cs).toFixed(2); lines += "M" + v + " 0V240M0 " + v + "H240"; }
      svg.innerHTML = PAGE + g + '<path d="' + lines + '" class="vp-grid' + (n > 30 ? " fine" : "") + '"/>';
      const pairs = N * N, maxN = 2304;
      side.innerHTML =
        '<div class="vit-st"><span>' + L("Parches por fila", "Patches per row") + "</span><b class=\"num\">" + R + " / " + P + " = " + n + "</b></div>" +
        '<div class="vit-st big"><span>' + L("Tokens visuales", "Visual tokens") + "</span><b class=\"num\">" + n + " × " + n + " = " + nf(N) + "</b></div>" +
        '<div class="vit-st"><span>' + L("Comparaciones por capa (N²)", "Comparisons per layer (N²)") + "</span><b class=\"num\">" + nf(pairs) + "</b></div>" +
        '<div class="vit-st"><span>' + L("Parches que tocan «8,00 €»", "Patches touching “8,00 €”") + "</span><b class=\"num\">" + hit + "</b></div>" +
        '<h5>' + L("Tokens visuales que recibe el LLM", "Visual tokens the LLM receives") + "</h5>" +
        '<div class="vit-b"><span>LLaVA</span><span class="vit-t"><i style="width:' + (N / maxN * 100).toFixed(1) + '%"></i></span><b class="num">' + nf(N) + "</b></div>" +
        '<div class="vit-b qw"><span>Qwen-VL</span><span class="vit-t"><i style="width:' + (256 / maxN * 100).toFixed(1) + '%"></i></span><b class="num">256</b></div>' +
        '<p class="small" style="margin:8px 0 0">' + (N > 256
          ? L("LLaVA pasa al modelo de lenguaje un vector por parche, " + fix(N / 256, 1) + " veces más que Qwen-VL, que siempre comprime a 256: conserva más detalle a cambio de mucho más cálculo.", "LLaVA passes the language model one vector per patch, " + fix(N / 256, 1) + " times as many as Qwen-VL, which always compresses to 256: it keeps more detail in exchange for much more computation.")
          : N === 256 ? L("Aquí los dos entregan 256 vectores, pero LLaVA los obtiene uno por parche y Qwen-VL resumiendo con atención cruzada.", "Here both deliver 256 vectors, but LLaVA gets them one per patch and Qwen-VL by summarising with cross-attention.")
          : L("Con tan pocos parches, cada uno mezcla la cifra con lo que la rodea y detalles como la coma decimal se difuminan; LLaVA pasa " + N + " vectores al LLM.", "With so few patches, each one mixes the figure with its surroundings and details such as the decimal comma blur; LLaVA passes " + N + " vectors to the LLM.")) + "</p>";
    }
    seg($("#vit-r"), "data-v", (v) => { R = +v; draw(); });
    seg($("#vit-p"), "data-v", (v) => { P = +v; draw(); });
    draw(); onLang(draw);
  })();

  /* =========================================================
     02 · Tres maneras de responder (factura)
     ========================================================= */
  (function invoice() {
    const doc = $("#inv-doc"); if (!doc) return;
    const side = $("#inv-side"), qseg = $("#inv-q");
    let m = "ref", q = "1";
    const K = (k) => doc.querySelector('[data-k="' + k + '"]');
    const XY = { w1: "(107, 444)", a1: "(743, 616)", w2: "(985, 445)", a2: "(1620, 616)" };
    const OCR = "Primera linea movil    Segunda linea movil\nConcepto --> Datos adicionales\nImporte --> 3€\nConcepto --> Datos adicionales\nImporte --> 8€";
    function mark(map) {
      $$("[data-k]", doc).forEach((e) => e.classList.remove("hl", "bad", "ok"));
      $$(".inv-xy, .inv-err", doc).forEach((e) => e.remove());
      Object.keys(map).forEach((k) => { const e = K(k); if (e) e.classList.add(map[k]); });
    }
    function res(ok, txt) { return '<div class="inv-res ' + (ok ? "ok" : "no") + '"><span>' + L("Respuesta", "Answer") + "</span><b>" + txt + "</b>" + pill(ok ? "ok" : "no", ok ? L("correcta", "correct") : L("línea equivocada", "wrong line")) + "</div>"; }
    function draw() {
      qseg.hidden = m !== "vlm";
      let h = "";
      if (m === "ref") {
        mark({ h2: "hl", c2: "hl", r2: "hl", a2: "ok" });
        h = "<h5>" + L("Lectura manual (referencia)", "Manual reading (reference)") + '</h5><ol class="inv-steps"><li>' + L("Busca la tabla con el encabezado «Segunda línea móvil».", "Find the table headed “Segunda línea móvil” (second mobile line).") + "</li><li>" + L("Sigue la fila «Datos adicionales».", "Follow the “Datos adicionales” (extra data) row.") + "</li><li>" + L("Llega a la columna «Importe».", "Go across to the “Importe” (amount) column.") + "</li></ol>" + res(true, "8,00 €");
      } else if (m === "ocr1") {
        mark({ r1: "bad", a1: "bad", no: "bad" });
        const e = document.createElement("span"); e.className = "inv-err"; e.textContent = "OCR: N.2 DEMO-01"; K("no").after(e);
        h = "<h5>" + L("OCR + primera coincidencia", "OCR + first match") + '</h5><pre class="inv-pre">' + OCR.replace("Importe --> 3€", '<mark>Importe --> 3€</mark>') + "</pre>" +
          '<p class="small">' + L("Al transcribir las dos tablas en paralelo, Tesseract juntó los cargos de las dos líneas, y la regla que se queda con la primera coincidencia de «Datos adicionales» seguida de un importe devolvió el de la primera línea. Los dos importes estaban bien leídos: el fallo es de <b>asociación</b>. En el número de factura sí hubo un error de <b>lectura</b>.", "Transcribing the two side-by-side tables, Tesseract merged the charges of both lines, and the rule that keeps the first match of “Datos adicionales” followed by an amount returned the first line's. Both amounts were read correctly: the failure is one of <b>association</b>. The invoice number did suffer a <b>reading</b> error.") + "</p>" + res(false, "3,00 €");
      } else if (m === "ocr2") {
        mark({ w1: "hl", a1: "hl", w2: "ok", a2: "ok" });
        Object.keys(XY).forEach((k) => { const s = document.createElement("span"); s.className = "inv-xy"; s.textContent = XY[k]; K(k).appendChild(s); });
        h = "<h5>" + L("OCR + coordenadas", "OCR + coordinates") + '</h5><div class="t-wrap"><table class="t inv-ct"><thead><tr><th>' + L("Tabla", "Table") + "</th><th>" + L("Encabezado (x, y)", "Header (x, y)") + "</th><th>" + L("Cifra (x, y)", "Figure (x, y)") + "</th></tr></thead><tbody>" +
          "<tr><td>" + L("Primera", "First") + "</td><td>(107, 444)</td><td>(743, 616) → 3,00 €</td></tr><tr class=\"on\"><td>" + L("Segunda", "Second") + "</td><td>(985, 445)</td><td>(1620, 616) → 8,00 €</td></tr></tbody></table></div>" +
          '<p class="small">' + L("Los dos importes están a la misma altura (y = 616), pero el de x = 1620 queda a la derecha del encabezado «Segunda» (x = 985), así que pertenece a la segunda línea. La posición del texto devuelve la geometría que el texto plano había perdido.", "Both amounts are at the same height (y = 616), but the one at x = 1620 lies to the right of the “Segunda” header (x = 985), so it belongs to the second line. The text's position restores the geometry that plain text had lost.") + "</p>" + res(true, "8,00 €");
      } else if (q === "1") {
        mark({ h2: "hl", r2: "hl", c2: "hl", a2: "ok" });
        h = "<h5>" + L("VLM (ChatGPT con imagen)", "VLM (ChatGPT with image)") + '</h5><div class="inv-chat"><p class="u">' + L("¿Cuánto se cobró por datos adicionales en la segunda línea móvil? Indica dónde lo has visto.", "How much was charged for extra data on the second mobile line? Say where you saw it.") + '</p><p class="a">' + L("8,00 €. Está en la fila «Datos adicionales», columna «Importe», de la tabla «Segunda línea móvil».", "8,00 €. It's in the “Datos adicionales” row, “Importe” column, of the “Segunda línea móvil” table.") + "</p></div>" + res(true, "8,00 €") +
          '<p class="small muted" style="margin:8px 0 0">' + L("La evidencia que señala ayuda a localizar el dato, pero no garantiza que sea correcto.", "The evidence it points to helps locate the figure, but doesn't guarantee it's correct.") + "</p>";
      } else {
        mark({ ch: "hl", b1: "hl", b2: "ok", r2: "hl", a2: "ok" });
        h = "<h5>" + L("VLM (ChatGPT con imagen)", "VLM (ChatGPT with image)") + '</h5><div class="inv-chat"><p class="u">' + L("¿Qué línea consumió más datos y cuánto se le cobró por datos adicionales?", "Which line used more data and how much was it charged for extra data?") + '</p><p class="a">' + L("La segunda línea consumió 19 GB, frente a los 12 GB de la primera, y se le cobraron 8,00 €. Lo muestran el gráfico «Consumo de datos por línea» y la tabla de la segunda línea.", "The second line used 19 GB, against the first line's 12 GB, and was charged 8,00 €. The “Consumo de datos por línea” chart and the second line's table show it.") + "</p></div>" + res(true, "19 GB · 8,00 €") +
          '<p class="small muted" style="margin:8px 0 0">' + L("Esta pregunta cruza un gráfico y una tabla. El OCR también recuperó «12 GB» y «19 GB», pero habría que relacionar cada cifra con su línea a mano.", "This question crosses a chart and a table. The OCR also recovered “12 GB” and “19 GB”, but each figure would have to be linked to its line by hand.") + "</p>";
      }
      side.innerHTML = h;
    }
    seg($("#inv-m"), "data-m", (v) => { m = v; draw(); });
    seg(qseg, "data-q", (v) => { q = v; draw(); });
    draw(); onLang(draw);
  })();

  /* =========================================================
     02 · ¿Qué comprobación detecta el error?
     ========================================================= */
  (function check() {
    const rows = $("#chk-rows"); if (!rows) return;
    const msg = $("#chk-msg");
    let x = 8;
    function draw() {
      const s = 15 + x, okA = s === 23;
      rows.innerHTML =
        '<div class="chk-r ' + (okA ? "ok" : "no") + '"><span class="chk-n">A</span><div><b>' + L("Dentro de su tabla: cuota + cargo = subtotal", "Within its table: fee + charge = subtotal") + '</b><p class="num">15,00 € + ' + x + ",00 € = " + s + ",00 € " + (okA ? "= 23,00 € ✓" : "≠ 23,00 € ✗") + "</p></div>" + pill(okA ? "ok" : "no", okA ? L("cuadra", "adds up") : L("detecta el error", "catches the error")) + "</div>" +
        '<div class="chk-r ' + (x === 8 ? "ok" : "wa") + '"><span class="chk-n">B</span><div><b>' + L("Solo los totales: subtotales impresos = total", "Totals only: printed subtotals = total") + '</b><p class="num">18,00 € + 23,00 € = 41,00 € ✓</p></div>' + pill(x === 8 ? "ok" : "wa", x === 8 ? L("cuadra", "adds up") : L("no lo detecta", "misses it")) + "</div>";
      msg.innerHTML = x === 8
        ? L("Las dos comprobaciones cuadran y el importe está localizado en su tabla, así que el agente ya puede comunicárselo al cliente.", "Both checks add up and the amount is located in its table, so the agent can now give it to the customer.")
        : L("Solo la comprobación A detecta el error, porque es la única que usa el importe propuesto: con los 3,00 € de la primera línea la suma da 18,00 €, no 23,00 €. La B pasa igual, porque los subtotales impresos siempre suman 41,00 €.", "Only check A catches the error, because it's the only one that uses the proposed amount: with the first line's 3,00 € the sum comes to 18,00 €, not 23,00 €. Check B passes regardless, because the printed subtotals always add up to 41,00 €.");
    }
    seg($("#chk-seg"), "data-v", (v) => { x = +v; draw(); });
    draw(); onLang(draw);
  })();

  /* ---------- clasificador genérico (situación → opción) ---------- */
  function sorter(host, items, opts) {
    if (!host) return;
    const ans = {};
    const lab = (v) => T(opts.find((o) => o.v === v).l);
    const okv = (it, v) => (Array.isArray(it.a) ? it.a.indexOf(v) >= 0 : it.a === v);
    function draw() {
      let h = "", good = 0, n = 0;
      items.forEach((it, i) => {
        const a = ans[i], done = a != null, right = done && okv(it, a);
        if (done) { n++; if (right) good++; }
        h += '<div class="so' + (done ? (right ? " right" : " wrong") : "") + '"><p class="so-c">' + T(it.s) + '</p><div class="so-b">';
        opts.forEach((o) => {
          const pick = a === o.v, corr = done && !pick && okv(it, o.v);
          h += '<button class="btn sm' + (pick ? " pick" : "") + (corr ? " corr" : "") + '" data-i="' + i + '" data-v="' + o.v + '"' + (done ? " disabled" : "") + ">" + T(o.l) + "</button>";
        });
        h += "</div>";
        if (done) h += '<p class="so-w">' + (right ? "✓ " : "✗ " + L("Mejor: ", "Better: ") + "<b>" + lab(Array.isArray(it.a) ? it.a[0] : it.a) + "</b>. ") + T(it.w) + "</p>";
        h += "</div>";
      });
      h += '<p class="sort-sc">' + (n ? L("Aciertos: ", "Correct: ") + good + L(" de ", " of ") + n : "") + (n === items.length ? ' <button class="btn sm" data-reset="1">' + L("↻ Repetir", "↻ Try again") + "</button>" : "") + "</p>";
      host.innerHTML = h;
    }
    host.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.reset) { Object.keys(ans).forEach((k) => delete ans[k]); draw(); return; }
      const i = +b.dataset.i; if (ans[i] != null) return; ans[i] = b.dataset.v; draw();
    });
    draw(); onLang(draw);
  }

  sorter($("#pick"), [
    { s: ["Una operadora procesa cada mes miles de facturas propias que tienen el mismo formato desde hace años.", "An operator processes thousands of its own invoices every month, all in the same format for years."], a: "ocr",
      w: ["Con un formato fijo y estable, un OCR con reglas que asocien cada importe a su fila y su columna es más económico y predecible.", "With a fixed, stable format, OCR with rules that link each amount to its row and column is cheaper and more predictable."] },
    { s: ["Un proveedor nuevo envía albaranes escaneados con una distribución distinta cada vez.", "A new supplier sends scanned delivery notes with a different layout every time."], a: "vlm",
      w: ["Cuando la distribución cambia, las reglas de extracción fallan, y un VLM puede interpretar la estructura visual sin reglas predefinidas, aunque sus respuestas haya que verificarlas.", "When the layout changes, extraction rules break, and a VLM can interpret the visual structure without predefined rules, although its answers still need checking."] },
    { s: ["Un cliente pregunta qué línea consumió más datos y cuánto pagó por ellos, lo que exige cruzar el gráfico con la tabla.", "A customer asks which line used more data and how much it paid for it, which means crossing the chart with the table."], a: ["vlm", "both"],
      w: ["Es una consulta que combina una tabla y un gráfico, justo donde el VLM aporta más; el OCR recupera las cifras, pero habría que relacionarlas a mano. Conviene igualmente confirmar el importe.", "It's a query combining a table and a chart, exactly where a VLM adds most; OCR recovers the figures, but they'd have to be linked by hand. The amount should still be confirmed."] },
    { s: ["El VLM ha propuesto un importe y hay que confirmarlo antes de responder al cliente.", "The VLM has proposed an amount and it has to be confirmed before answering the customer."], a: "both",
      w: ["Es el uso complementario: el VLM propone y señala la evidencia, y las coordenadas del OCR o la propia factura confirman que la cifra está en la tabla correcta.", "That's the complementary use: the VLM proposes and points to the evidence, and the OCR's coordinates or the invoice itself confirm that the figure is in the right table."] },
    { s: ["La cifra es ilegible en el escaneo y el subtotal de la tabla no cuadra.", "The figure is illegible in the scan and the table's subtotal doesn't add up."], a: "human",
      w: ["Ningún método debería responder así: la consulta queda pendiente de revisión por una persona antes de contestar.", "No method should answer in that state: the query is held for review by a person before replying."] },
    { s: ["Un técnico de mantenimiento quiere saber qué componente de un diagrama corresponde a cada etiqueta.", "A maintenance technician wants to know which component of a diagram matches each label."], a: "vlm",
      w: ["Interpretar diagramas técnicos y relacionar los componentes con sus etiquetas y anotaciones es uno de los usos de los VLM que recoge la wiki.", "Interpreting technical diagrams and linking components to their labels and notes is one of the VLM uses the wiki lists."] }
  ], [{ v: "ocr", l: ["OCR + reglas", "OCR + rules"] }, { v: "vlm", l: ["VLM", "VLM"] }, { v: "both", l: ["Los dos juntos", "Both together"] }, { v: "human", l: ["Revisión humana", "Human review"] }]);

  /* =========================================================
     03 · Escena de la lámpara (SVG compartido)
     ========================================================= */
  function sceneSVG(ns) {
    const id = (s) => ns + "-" + s;
    return '<defs>' +
      '<linearGradient id="' + id("wall") + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9e5de"/><stop offset="1" stop-color="#cbc4b8"/></linearGradient>' +
      '<radialGradient id="' + id("glow") + '" cx="0.92" cy="0.06" r="0.55"><stop offset="0" stop-color="#fffdf6" stop-opacity="1"/><stop offset="1" stop-color="#fffdf6" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="' + id("oak") + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8ae78"/><stop offset="1" stop-color="#b4834e"/></linearGradient>' +
      '<linearGradient id="' + id("cone") + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd98a" stop-opacity="0.75"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0.05"/></linearGradient>' +
      '<linearGradient id="' + id("met") + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#34508a"/><stop offset="1" stop-color="#162343"/></linearGradient>' +
      "</defs>" +
      '<rect width="160" height="120" fill="url(#' + id("wall") + ')"/><rect width="160" height="120" fill="url(#' + id("glow") + ')"/>' +
      '<rect y="118" width="160" height="42" fill="url(#' + id("oak") + ')"/>' +
      '<path d="M0 128h160M0 139h160M0 151h160" stroke="#9e7040" stroke-opacity=".35" stroke-width=".8"/>' +
      '<polygon points="106,80 128,71 158,119 90,119" fill="url(#' + id("cone") + ')"/>' +
      '<ellipse cx="124" cy="122" rx="30" ry="4" fill="#ffe1a0" fill-opacity=".55"/>' +
      '<ellipse cx="43" cy="119.5" rx="24" ry="3" fill="#000" fill-opacity=".2"/>' +
      '<line x1="42" y1="107" x2="58" y2="60" stroke="#22345f" stroke-width="4.5" stroke-linecap="round"/>' +
      '<line x1="58" y1="60" x2="96" y2="47" stroke="#22345f" stroke-width="4" stroke-linecap="round"/>' +
      '<circle cx="58" cy="60" r="3.6" fill="#34508a"/>' +
      '<rect x="22" y="106" width="40" height="12" rx="3" fill="url(#' + id("met") + ')"/><ellipse cx="42" cy="106.5" rx="20" ry="3" fill="#3a5794"/>' +
      '<polygon points="91,41 104,36 130,69 106,80" fill="url(#' + id("met") + ')"/>' +
      '<ellipse cx="118" cy="74.5" rx="13" ry="3.6" transform="rotate(-23 118 74.5)" fill="#ffe7ad"/>';
  }

  /* =========================================================
     03 · Añadir y quitar ruido, en píxeles o en el latente
     ========================================================= */
  (function noise() {
    const cv = $("#noise-cv"); if (!cv) return;
    const ctx = cv.getContext("2d"), S = 128, B = 8, LS = S / B;
    const sl = $("#noise-t"), tv = $("#noise-tv"), mix = $("#noise-mix"), cnt = $("#noise-cnt");
    let mode = "px", x0 = null, xl = null, timer = null;
    const r = rng(2024), EPS = new Float32Array(S * S * 3), EPSL = new Float32Array(LS * LS * 3);
    for (let i = 0; i < EPS.length; i++) EPS[i] = gauss(r);
    for (let i = 0; i < EPSL.length; i++) EPSL[i] = gauss(r);
    const f = (t) => { const s = 0.008; return Math.pow(Math.cos(((t / 1000 + s) / (1 + s)) * Math.PI / 2), 2); };
    const abar = (t) => clamp(f(t) / f(0), 0, 1);
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, S, S);
      const d = ctx.getImageData(0, 0, S, S).data;
      x0 = new Float32Array(S * S * 3);
      for (let i = 0, j = 0; i < d.length; i += 4, j += 3) { x0[j] = d[i] / 127.5 - 1; x0[j + 1] = d[i + 1] / 127.5 - 1; x0[j + 2] = d[i + 2] / 127.5 - 1; }
      xl = new Float32Array(LS * LS * 3);
      for (let by = 0; by < LS; by++) for (let bx = 0; bx < LS; bx++) for (let c = 0; c < 3; c++) {
        let s = 0;
        for (let y = 0; y < B; y++) for (let x = 0; x < B; x++) s += x0[((by * B + y) * S + bx * B + x) * 3 + c];
        xl[(by * LS + bx) * 3 + c] = s / (B * B);
      }
      draw();
    };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" width="160" height="160">' + sceneSVG("nz") + "</svg>");
    function draw() {
      const t = +sl.value, a = abar(t), sa = Math.sqrt(a), sn = Math.sqrt(1 - a);
      tv.textContent = t + " / 1000";
      mix.innerHTML = '<div class="nm"><span>' + L("Señal", "Signal") + ' <small>√ᾱ</small></span><span class="nm-t"><i class="s" style="width:' + (sa * 100).toFixed(1) + '%"></i></span><b class="num">' + fix(sa, 2) + '</b></div><div class="nm"><span>' + L("Ruido", "Noise") + ' <small>√(1−ᾱ)</small></span><span class="nm-t"><i class="n" style="width:' + (sn * 100).toFixed(1) + '%"></i></span><b class="num">' + fix(sn, 2) + "</b></div>";
      cnt.innerHTML = '<div class="nc' + (mode === "px" ? " on" : "") + '"><span>' + L("En píxeles (1024 × 1024 × 3)", "In pixels (1024 × 1024 × 3)") + '</span><b class="num">' + nf(3145728) + '</b></div><div class="nc' + (mode === "lat" ? " on" : "") + '"><span>' + L("En el latente de Stable Diffusion (128 × 128 × 4)", "In Stable Diffusion's latent (128 × 128 × 4)") + '</span><b class="num">' + nf(65536) + '</b></div><p class="small muted" style="margin:4px 0 0">' + L("Valores que procesa la red en cada paso: 48 veces menos en el latente (dimensiones de Stable Diffusion, no de la wiki).", "Values the network processes at each step: 48 times fewer in the latent (Stable Diffusion's dimensions, not the wiki's).") + "</p>";
      if (!x0) return;
      const out = ctx.createImageData(S, S), o = out.data;
      const to255 = (v) => clamp((v + 1) * 127.5, 0, 255);
      if (mode === "px") {
        for (let p = 0, j = 0; p < o.length; p += 4, j += 3) { o[p] = to255(sa * x0[j] + sn * EPS[j]); o[p + 1] = to255(sa * x0[j + 1] + sn * EPS[j + 1]); o[p + 2] = to255(sa * x0[j + 2] + sn * EPS[j + 2]); o[p + 3] = 255; }
      } else {
        for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
          const k = ((y >> 3) * LS + (x >> 3)) * 3, p = (y * S + x) * 4;
          o[p] = to255(sa * xl[k] + sn * EPSL[k]); o[p + 1] = to255(sa * xl[k + 1] + sn * EPSL[k + 1]); o[p + 2] = to255(sa * xl[k + 2] + sn * EPSL[k + 2]); o[p + 3] = 255;
        }
      }
      ctx.putImageData(out, 0, 0);
    }
    function run(to) {
      clearInterval(timer);
      let t = +sl.value;
      if (to === 0 && t === 0) t = 1000;
      if (to === 1000 && t === 1000) t = 0;
      const stepv = to > t ? 25 : -25;
      timer = setInterval(() => { t += stepv; if ((stepv > 0 && t >= to) || (stepv < 0 && t <= to)) { t = to; clearInterval(timer); } sl.value = t; draw(); }, 40);
    }
    sl.addEventListener("input", () => { clearInterval(timer); draw(); });
    $("#noise-fw").addEventListener("click", () => run(1000));
    $("#noise-bw").addEventListener("click", () => run(0));
    seg($("#noise-sp"), "data-v", (v) => { mode = v; draw(); });
    draw(); onLang(draw);
  })();

  /* =========================================================
     03 · Atención cruzada: zonas ↔ palabras
     ========================================================= */
  (function xattn() {
    const svg = $("#xatt-svg"); if (!svg) return;
    const wordsEl = $("#xatt-w"), side = $("#xatt-side");
    const WD = [["lámpara", "lamp"], ["aluminio", "aluminium"], ["azul marino", "navy blue"], ["LED cálido", "warm LED"], ["base", "base"], ["roble", "oak"], ["iluminación", "lighting"], ["estudio", "studio"]];
    const CL = {
      corner: [0, 0, 0, 0, 0, 0, 0.85, 0.15],
      wall: [0.02, 0, 0, 0, 0, 0.03, 0.25, 0.70],
      wlit: [0, 0, 0, 0.06, 0, 0, 0.58, 0.36],
      arm: [0.26, 0.36, 0.30, 0, 0.04, 0, 0.02, 0.02],
      shade: [0.30, 0.10, 0.12, 0.40, 0, 0, 0.06, 0.02],
      base: [0.18, 0.20, 0.24, 0, 0.33, 0.02, 0, 0.03],
      armb: [0.25, 0.25, 0.22, 0, 0.22, 0.02, 0.01, 0.03],
      cone: [0.04, 0, 0, 0.44, 0, 0.06, 0.40, 0.06],
      table: [0, 0, 0, 0, 0.02, 0.84, 0.04, 0.10],
      tlit: [0, 0, 0, 0.16, 0, 0.60, 0.20, 0.04]
    };
    const GRID = [["wall", "wall", "wall", "corner"], ["wall", "arm", "shade", "wlit"], ["base", "armb", "cone", "wlit"], ["table", "table", "tlit", "table"]];
    const ZT = {
      corner: ["Es el ejemplo de la wiki: la esquina superior derecha encaja muchísimo con «iluminación» y «estudio», pero nada con «aluminio», y el softmax lo convierte en un 85 %, un 15 % y un 0 %.", "This is the wiki's example: the top-right corner matches “lighting” and “studio” very strongly but “aluminium” not at all, and the softmax turns that into 85%, 15% and 0%."],
      wall: ["Una zona de fondo: atiende sobre todo a «estudio» y algo a «iluminación», y con eso limpia su ruido hacia una pared lisa de estudio.", "A background area: it attends mostly to “studio” and a little to “lighting”, and with that it cleans its noise towards a plain studio wall."],
      wlit: ["Fondo cerca de la luz: pesa más «iluminación», así que esta zona se limpia hacia una pared iluminada.", "Background near the light: “lighting” weighs more, so this area is cleaned towards a lit wall."],
      arm: ["Aquí está el brazo: «aluminio», «azul marino» y «lámpara» se reparten la atención, y la zona se limpia hacia un tubo metálico azul.", "This is the arm: “aluminium”, “navy blue” and “lamp” share the attention, and the area is cleaned towards a blue metal tube."],
      shade: ["Aquí está el difusor: domina «LED cálido», seguido de «lámpara», así que la zona se limpia hacia una pantalla con una luz cálida.", "This is the diffuser: “warm LED” dominates, followed by “lamp”, so the area is cleaned towards a shade with a warm light."],
      base: ["La base atiende a «base», «azul marino» y «aluminio», y por eso sale cilíndrica y del mismo metal que el brazo.", "The base attends to “base”, “navy blue” and “aluminium”, which is why it comes out cylindrical and in the same metal as the arm."],
      armb: ["Arranque del brazo junto a la base: mezcla el metal azul de la lámpara con la propia «base».", "Where the arm meets the base: it mixes the lamp's blue metal with the “base” itself."],
      cone: ["El haz de luz: «LED cálido» e «iluminación» casi a partes iguales.", "The light beam: “warm LED” and “lighting” almost equally."],
      table: ["La mesa atiende casi solo a «roble», y por eso se limpia hacia una madera clara.", "The table attends almost only to “oak”, which is why it's cleaned towards a light wood."],
      tlit: ["Mesa iluminada: «roble» sigue mandando, pero entra el «LED cálido» que cae sobre ella.", "Lit table: “oak” still leads, but the “warm LED” falling on it comes in."]
    };
    let sel = { z: [0, 3] };
    function draw() {
      wordsEl.innerHTML = '<span class="lbl">' + L("Palabras del prompt (claves y valores)", "Prompt words (keys and values)") + "</span>" + WD.map((w, i) => '<button class="xw' + (sel.w === i ? " on" : "") + '" data-w="' + i + '">' + T(w) + "</button>").join("");
      let h = sceneSVG("xa");
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
        const cl = GRID[r][c], on = sel.z && sel.z[0] === r && sel.z[1] === c;
        let fill = "";
        if (sel.w != null) { const v = CL[cl][sel.w]; fill = ' style="fill-opacity:' + Math.min(0.8, v * 0.95).toFixed(2) + '"'; }
        h += '<rect x="' + c * 40 + '" y="' + r * 40 + '" width="40" height="40" class="xz' + (sel.w != null ? " heat" : "") + (on ? " on" : "") + '" data-r="' + r + '" data-c="' + c + '"' + fill + ' tabindex="0" role="button" aria-label="' + L("Zona", "Area") + " " + (r + 1) + "," + (c + 1) + '"/>';
        if (sel.w != null) h += '<text x="' + (c * 40 + 36) + '" y="' + (r * 40 + 36) + '" class="xz-v" text-anchor="end">' + pc(CL[cl][sel.w]) + "</text>";
      }
      svg.innerHTML = h;
      if (sel.z) {
        const cl = GRID[sel.z[0]][sel.z[1]], w = CL[cl], mx = Math.max.apply(null, w);
        side.innerHTML = "<h5>" + L("Consulta de la zona (fila ", "Query from the area (row ") + (sel.z[0] + 1) + L(", columna ", ", column ") + (sel.z[1] + 1) + ")</h5>" +
          WD.map((d, i) => '<div class="xb' + (w[i] === mx ? " top" : "") + '"><span>' + T(d) + '</span><span class="xb-t"><i style="width:' + (w[i] / mx * 100).toFixed(1) + '%"></i></span><b class="num">' + pc(w[i]) + "</b></div>").join("") +
          '<p class="small">' + T(ZT[cl]) + "</p>";
      } else {
        const vals = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) vals.push(CL[GRID[r][c]][sel.w]);
        const where = { 0: ["en el brazo, la base y el difusor", "on the arm, the base and the diffuser"], 1: ["en el brazo y la base metálicos", "on the metal arm and base"], 2: ["en las piezas metálicas de la lámpara", "on the lamp's metal parts"], 3: ["en el difusor y en el haz de luz", "on the diffuser and the light beam"], 4: ["en la base", "on the base"], 5: ["en la mesa", "on the table"], 6: ["en el fondo iluminado y el haz de luz", "on the lit background and the light beam"], 7: ["en el fondo", "on the background"] };
        side.innerHTML = "<h5>" + L("Mapa de atención de «", "Attention map for “") + T(WD[sel.w]) + L("»", "”") + "</h5><p class=\"small\">" + L("Cada zona indica qué parte de su atención dedica a esta palabra. La atención a «", "Each area shows what share of its attention it gives this word. Attention to “") + T(WD[sel.w]) + L("» se concentra ", "” is concentrated ") + T(where[sel.w]) + L(", que es donde esa palabra ayuda a decidir cómo quitar el ruido.", ", which is where that word helps decide how to remove the noise.") + "</p><p class=\"small muted\">" + L("Toca una zona para volver a verla desde el lado de la imagen.", "Tap an area to see it from the image's side again.") + "</p>";
      }
    }
    svg.addEventListener("click", (e) => { const z = e.target.closest(".xz"); if (z) { sel = { z: [+z.dataset.r, +z.dataset.c] }; draw(); } });
    svg.addEventListener("keydown", (e) => { const z = e.target.closest(".xz"); if (z && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); sel = { z: [+z.dataset.r, +z.dataset.c] }; draw(); } });
    wordsEl.addEventListener("click", (e) => { const b = e.target.closest(".xw"); if (b) { sel = { w: +b.dataset.w }; draw(); } });
    draw(); onLang(draw);
  })();

  /* ---------- lámpara paramétrica (CFG) ---------- */
  function hsl(h, s, l) { return "hsl(" + ((h % 360) + 360) % 360 + "," + (clamp(s, 0, 1) * 100).toFixed(0) + "%," + (clamp(l, 0, 1) * 100).toFixed(0) + "%)"; }
  function lampThumb(p, sid) {
    const rad = Math.PI / 180, bx = 34, by = 82;
    const E = [bx + 32 * Math.cos(p.a1 * rad), by - 32 * Math.sin(p.a1 * rad)];
    const H = [E[0] + 26 * Math.cos(p.a2 * rad), E[1] - 26 * Math.sin(p.a2 * rad)];
    const sz = 20 * p.sh, d1 = (-60 + 24) * rad, d2 = (-60 - 24) * rad;
    const P1 = [H[0] + sz * Math.cos(d1), H[1] - sz * Math.sin(d1)], P2 = [H[0] + sz * Math.cos(d2), H[1] - sz * Math.sin(d2)];
    const col = hsl(p.h, p.s, p.l), dk = hsl(p.h, p.s, p.l * 0.7), bg = hsl(40 + p.bg * 180, 0.12 + p.bg * 0.1, 0.86);
    const rr = 2 + 7 * p.br;
    const out = p.art > 0 ? ' stroke="#111" stroke-width="' + (p.art * 2.2).toFixed(2) + '"' : "";
    let s = '<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="' + bg + '"/><rect y="88" width="100" height="12" fill="#c9a06c"/>';
    if (p.gl > 0.05) s += '<polygon points="' + P1.join(",") + " " + P2.join(",") + " " + (P2[0] + 18) + ",88 " + (P1[0] - 6) + ',88" fill="#ffd98a" fill-opacity="' + (0.5 * p.gl).toFixed(2) + '"/>';
    s += '<line x1="' + bx + '" y1="' + by + '" x2="' + E[0].toFixed(1) + '" y2="' + E[1].toFixed(1) + '" stroke="' + col + '" stroke-width="3.6" stroke-linecap="round"' + "/>";
    s += '<line x1="' + E[0].toFixed(1) + '" y1="' + E[1].toFixed(1) + '" x2="' + H[0].toFixed(1) + '" y2="' + H[1].toFixed(1) + '" stroke="' + col + '" stroke-width="3.2" stroke-linecap="round"/>';
    s += '<rect x="' + (bx - 13) + '" y="' + (by - 1) + '" width="26" height="7" rx="' + rr.toFixed(1) + '" fill="' + dk + '"' + out + "/>";
    s += '<polygon points="' + H.map((v) => v.toFixed(1)).join(",") + " " + P1.map((v) => v.toFixed(1)).join(",") + " " + P2.map((v) => v.toFixed(1)).join(",") + '" fill="' + col + '"' + out + "/>";
    if (p.gl > 0.05) s += '<line x1="' + P1[0].toFixed(1) + '" y1="' + P1[1].toFixed(1) + '" x2="' + P2[0].toFixed(1) + '" y2="' + P2[1].toFixed(1) + '" stroke="#ffe7ad" stroke-opacity="' + p.gl.toFixed(2) + '" stroke-width="3" stroke-linecap="round"/>';
    if (p.art > 0.3) s += '<path d="M' + (H[0] - 6).toFixed(1) + " " + (H[1] + 14).toFixed(1) + "l4 -3 3 4 4 -5" + '" stroke="#ff2bd6" stroke-width="1.4" fill="none" opacity="' + clamp(p.art, 0, 1).toFixed(2) + '"/>';
    return s + "</svg>";
  }

  /* =========================================================
     03 · La escala de guía (CFG)
     ========================================================= */
  (function cfg() {
    const grid = $("#cfg-grid"); if (!grid) return;
    const sl = $("#cfg-w"), wv = $("#cfg-wv"), vec = $("#cfg-vec"), met = $("#cfg-met"), msg = $("#cfg-msg");
    const TG = { h: 222, s: 0.55, l: 0.3, gl: 1, a1: 72, a2: 14, sh: 1, br: 1, bg: 0.35 };
    const RS = [];
    for (let i = 0; i < 6; i++) {
      const r = rng(700 + i * 13);
      RS.push({ h: r() * 360, s: 0.25 + r() * 0.55, l: 0.32 + r() * 0.3, gl: r() < 0.5 ? 0 : r(), a1: 48 + r() * 60, a2: -18 + r() * 66, sh: 0.7 + r() * 0.6, br: r(), bg: r(), k: 0.8 + r() * 0.2 });
    }
    function huelerp(a, b, t) { let d = ((b - a + 540) % 360) - 180; return a + d * t; }
    function params(w) {
      const ad = 1 - 0.65 * Math.exp(-(w - 1) / 2.2);
      const art = w > 10 ? (w - 10) / 5 : 0;
      return RS.map((R) => {
        const t = clamp(ad * R.k + (ad > 0.9 ? (ad - 0.9) * 1.2 : 0), 0, 1);
        return { h: huelerp(R.h, TG.h, t), s: lerp(R.s, TG.s, t) + art * 0.45, l: lerp(R.l, TG.l, t), gl: lerp(R.gl, TG.gl, t), a1: lerp(R.a1, TG.a1, t), a2: lerp(R.a2, TG.a2, t), sh: lerp(R.sh, TG.sh, t), br: lerp(R.br, TG.br, t), bg: lerp(R.bg, TG.bg, t), art: art };
      });
    }
    const hd = (a, b) => Math.abs(((a - b + 540) % 360) - 180) / 180;
    function fidelity(ps) { return ps.reduce((s, p) => s + (1 - hd(p.h, TG.h)) * 0.4 + p.gl * 0.3 + p.br * 0.15 + (1 - Math.abs(p.l - TG.l) * 2) * 0.15, 0) / ps.length; }
    function diversity(ps) {
      let s = 0, n = 0;
      for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
        const a = ps[i], b = ps[j];
        s += hd(a.h, b.h) + Math.abs(a.a1 - b.a1) / 60 + Math.abs(a.a2 - b.a2) / 66 + Math.abs(a.sh - b.sh) / 0.6 + Math.abs(a.bg - b.bg) + Math.abs(a.gl - b.gl); n++;
      }
      return s / n;
    }
    const D0 = diversity(params(1));
    function draw() {
      const w = +sl.value, ps = params(w);
      wv.textContent = fix(w, 1).replace(/[.,]0$/, "");
      grid.innerHTML = ps.map((p, i) => '<div class="cfg-th">' + lampThumb(p, i) + "</div>").join("");
      const U = [24, 124], d = [12.2, -6.6], G = [U[0] + w * d[0], U[1] + w * d[1]], C = [U[0] + d[0], U[1] + d[1]];
      vec.innerHTML = '<defs><marker id="cfg-ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="cfg-ah"/></marker></defs>' +
        '<line x1="' + U[0] + '" y1="' + U[1] + '" x2="' + (U[0] + 15.6 * d[0]) + '" y2="' + (U[1] + 15.6 * d[1]) + '" class="cfg-dir"/>' +
        '<line x1="' + U[0] + '" y1="' + U[1] + '" x2="' + G[0].toFixed(1) + '" y2="' + G[1].toFixed(1) + '" class="cfg-g" marker-end="url(#cfg-ar)"/>' +
        '<circle cx="' + U[0] + '" cy="' + U[1] + '" r="4.5" class="cfg-u"/><text x="' + (U[0] - 6) + '" y="' + (U[1] + 19) + '" class="cfg-t">ε ' + L("sin prompt", "no prompt") + "</text>" +
        '<circle cx="' + C[0] + '" cy="' + C[1] + '" r="4.5" class="cfg-c"/><text x="' + (C[0] + 9) + '" y="' + (C[1] + 4) + '" class="cfg-t">ε ' + L("con prompt", "with prompt") + "</text>" +
        '<circle cx="' + G[0].toFixed(1) + '" cy="' + G[1].toFixed(1) + '" r="5" class="cfg-gp"/><text x="' + Math.min(G[0] - 6, 222).toFixed(1) + '" y="' + (G[1] - 9).toFixed(1) + '" class="cfg-t b" text-anchor="' + (G[0] > 150 ? "end" : "middle") + '">ε̂ (w = ' + fix(w, 1).replace(/[.,]0$/, "") + ")</text>";
      const fi = clamp(fidelity(ps), 0, 1), dv = clamp(diversity(ps) / D0, 0, 1);
      met.innerHTML = '<div class="cm"><span>' + L("Se ajusta al prompt", "Follows the prompt") + '</span><span class="cm-t"><i style="width:' + (fi * 100).toFixed(1) + '%"></i></span><b class="num">' + pc(fi) + '</b></div><div class="cm"><span>' + L("Diversidad", "Diversity") + ' <small>' + L("(frente a w = 1)", "(vs w = 1)") + '</small></span><span class="cm-t"><i style="width:' + (dv * 100).toFixed(1) + '%"></i></span><b class="num">' + pc(dv) + "</b></div>";
      msg.innerHTML = w <= 2
        ? L("Con un CFG bajo el modelo tiene mucha libertad creativa: las variantes son muy distintas, pero varias ignoran detalles del prompt, como el azul marino o el LED cálido.", "With a low CFG the model has a lot of creative freedom: the variants are very different, but several ignore details of the prompt, such as the navy blue or the warm LED.")
        : w <= 9
          ? L("En la zona intermedia las variantes siguen bien el prompt y todavía se distinguen entre sí.", "In the middle range the variants follow the prompt well and can still be told apart.")
          : L("Con un CFG alto el modelo obedece las palabras al pie de la letra, pero las seis variantes se parecen cada vez más entre sí, y con valores muy altos los colores se saturan y pueden aparecer artefactos.", "With a high CFG the model obeys the words to the letter, but the six variants look more and more alike, and at very high values the colours oversaturate and artefacts can appear.");
    }
    sl.addEventListener("input", draw); draw(); onLang(draw);
  })();

  /* =========================================================
     04 · Solo prompt frente a prompt + ControlNet
     ========================================================= */
  (function controlnet() {
    const host = $("#cn-vars"); if (!host) return;
    const sl = $("#cn-s"), sv = $("#cn-sv"), msg = $("#cn-msg"), skEl = $("#cn-sketch");
    const SK = { bx: 32, bw: 28, a1: 74, l1: 38, a2: 18, l2: 30, sa: -62, ss: 24 };
    const RG = { bx: [22, 48], bw: [16, 36], a1: [45, 110], l1: [26, 44], a2: [-25, 55], l2: [18, 36], sa: [-120, -25], ss: [14, 30] };
    const KEYS = Object.keys(SK);
    const MAT = [
      { arm: "#24365f", shade: "#22345f", base: "#1d2c52", edge: "#0f1a33", glow: 1 },
      { arm: "#9fb3c2", shade: "rgba(228,238,246,.92)", base: "#b8c8d3", edge: "#8aa1b2", glow: 1 },
      { arm: "#d7c4aa", shade: "#ece0cd", base: "#cdb595", edge: "#b39c7d", glow: 1 }];
    let mat = 0, seed = 1;
    const rad = Math.PI / 180;
    function geo(g) {
      const P0 = [g.bx, 82], E = [P0[0] + g.l1 * Math.cos(g.a1 * rad), P0[1] - g.l1 * Math.sin(g.a1 * rad)], H = [E[0] + g.l2 * Math.cos(g.a2 * rad), E[1] - g.l2 * Math.sin(g.a2 * rad)];
      const d = (a) => [H[0] + g.ss * Math.cos(a * rad), H[1] - g.ss * Math.sin(a * rad)];
      return { P0: P0, E: E, H: H, S1: d(g.sa + 26), S2: d(g.sa - 26) };
    }
    const pts = (a) => a.map((p) => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ");
    function lampSVG(g, m, sketch) {
      const q = geo(g), M = MAT[m];
      let s = "";
      if (!sketch) {
        s += '<rect width="100" height="100" class="cn-bg"/><rect y="88" width="100" height="12" fill="#c9a06c"/>';
        s += '<polygon points="' + pts([q.S1, q.S2, [q.S2[0] + 16, 88], [q.S1[0] - 8, 88]]) + '" fill="#ffd98a" fill-opacity=".35"/>';
        s += '<line x1="' + q.P0[0] + '" y1="' + q.P0[1] + '" x2="' + q.E[0].toFixed(1) + '" y2="' + q.E[1].toFixed(1) + '" stroke="' + M.arm + '" stroke-width="3.4" stroke-linecap="round"/>';
        s += '<line x1="' + q.E[0].toFixed(1) + '" y1="' + q.E[1].toFixed(1) + '" x2="' + q.H[0].toFixed(1) + '" y2="' + q.H[1].toFixed(1) + '" stroke="' + M.arm + '" stroke-width="3" stroke-linecap="round"/>';
        s += '<circle cx="' + q.E[0].toFixed(1) + '" cy="' + q.E[1].toFixed(1) + '" r="2.4" fill="' + M.base + '"/>';
        s += '<rect x="' + (g.bx - g.bw / 2).toFixed(1) + '" y="82" width="' + g.bw.toFixed(1) + '" height="6" rx="3" fill="' + M.base + '" stroke="' + M.edge + '" stroke-width=".6"/>';
        s += '<polygon points="' + pts([q.H, q.S1, q.S2]) + '" fill="' + M.shade + '" stroke="' + M.edge + '" stroke-width=".8"/>';
        s += '<line x1="' + q.S1[0].toFixed(1) + '" y1="' + q.S1[1].toFixed(1) + '" x2="' + q.S2[0].toFixed(1) + '" y2="' + q.S2[1].toFixed(1) + '" stroke="#ffe7ad" stroke-width="2.6" stroke-linecap="round"/>';
      }
      const cls = sketch ? "cn-skl" : "cn-ov";
      s += '<g class="' + cls + '"><rect x="' + (SK.bx - SK.bw / 2) + '" y="82" width="' + SK.bw + '" height="6" rx="3"/>';
      const k = geo(SK);
      s += '<polyline points="' + pts([k.P0, k.E, k.H]) + '"/><polygon points="' + pts([k.H, k.S1, k.S2]) + '"/></g>';
      return s;
    }
    // Siluetas rasterizadas para el IoU.
    const RS = 100, off = document.createElement("canvas"); off.width = off.height = RS;
    const oc = off.getContext("2d", { willReadFrequently: true });
    function mask(g) {
      const q = geo(g);
      oc.clearRect(0, 0, RS, RS); oc.fillStyle = oc.strokeStyle = "#000"; oc.lineCap = "round"; oc.lineJoin = "round";
      oc.fillRect(g.bx - g.bw / 2, 82, g.bw, 6);
      oc.lineWidth = 7; oc.beginPath(); oc.moveTo(q.P0[0], q.P0[1]); oc.lineTo(q.E[0], q.E[1]); oc.lineTo(q.H[0], q.H[1]); oc.stroke();
      oc.lineWidth = 3; oc.beginPath(); oc.moveTo(q.H[0], q.H[1]); oc.lineTo(q.S1[0], q.S1[1]); oc.lineTo(q.S2[0], q.S2[1]); oc.closePath(); oc.fill(); oc.stroke();
      const d = oc.getImageData(0, 0, RS, RS).data, m = new Uint8Array(RS * RS);
      for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 100 ? 1 : 0;
      return m;
    }
    const MS = mask(SK);
    function iou(m) { let a = 0, u = 0; for (let i = 0; i < m.length; i++) { if (m[i] && MS[i]) a++; if (m[i] || MS[i]) u++; } return u ? a / u : 0; }
    skEl.innerHTML = '<rect width="100" height="100" class="cn-skbg"/>' + lampSVG(SK, 0, true);
    function variants(s) {
      const out = [];
      s = 1 - Math.pow(1 - s, 2); // la guía se nota pronto y se satura cerca de 1
      for (let i = 0; i < 4; i++) {
        const r = rng(seed * 97 + i * 31), g = {};
        KEYS.forEach((k) => {
          const lo = RG[k][0], hi = RG[k][1], rv = lo + r() * (hi - lo), jit = (r() - 0.5) * 2 * (hi - lo) * 0.07;
          g[k] = lerp(rv, SK[k], s) + jit * (s > 0 ? 1 : 0);
        });
        out.push(g);
      }
      return out;
    }
    function draw() {
      const s = +sl.value;
      sv.textContent = fix(s, 2);
      const vs = variants(s); let sum = 0;
      host.innerHTML = vs.map((g) => {
        const v = iou(mask(g)); sum += v;
        const cls = v >= 0.8 ? "ok" : v >= 0.5 ? "wa" : "no";
        return '<figure class="cn-v"><svg viewBox="0 0 100 100" aria-hidden="true">' + lampSVG(g, mat, false) + '</svg><figcaption><span>' + L("ajuste", "fit") + "</span>" + pill(cls, fix(v, 2)) + "</figcaption></figure>";
      }).join("");
      const avg = sum / 4;
      msg.innerHTML = s < 0.15
        ? L("Solo con el prompt, las cuatro lámparas responden a la descripción, pero cada una inventa su silueta: el ajuste medio al boceto es " + fix(avg, 2) + ". El texto no basta para fijar ángulos ni proporciones.", "With the prompt alone, all four lamps match the description, but each invents its own silhouette: the average fit to the sketch is " + fix(avg, 2) + ". Text isn't enough to pin down angles or proportions.")
        : s < 0.8
          ? L("Con fuerza intermedia el boceto guía la forma sin imponerla del todo (ajuste medio " + fix(avg, 2) + "), lo que deja algo de libertad al modelo.", "At medium strength the sketch guides the shape without fully imposing it (average fit " + fix(avg, 2) + "), which leaves the model some freedom.")
          : L("Con fuerza alta las cuatro siguen el boceto (ajuste medio " + fix(avg, 2) + ") y se pueden comparar entre sí, que es lo que permite probar materiales sobre la misma geometría. Aun así ninguna llega a 1: la generación condicionada mejora el control, pero no garantiza el cumplimiento exacto.", "At high strength all four follow the sketch (average fit " + fix(avg, 2) + ") and can be compared with each other, which is what makes it possible to try materials on the same geometry. Even so, none reaches 1: conditioned generation improves control, but doesn't guarantee an exact match.");
    }
    sl.addEventListener("input", () => { setSeg($("#cn-pre"), "data-v", "x"); draw(); });
    seg($("#cn-pre"), "data-v", (v) => { sl.value = v; draw(); });
    $$("#cn-mat .btn").forEach((b) => b.addEventListener("click", () => {
      if (b.dataset.v === "re") { seed++; draw(); return; }
      mat = +b.dataset.v; $$("#cn-mat .btn").forEach((x) => { const on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on ? "true" : "false"); }); draw();
    }));
    $$("#cn-mat .btn").forEach((x) => { if (x.dataset.v !== "re") x.setAttribute("aria-pressed", x.classList.contains("on") ? "true" : "false"); });
    draw(); onLang(draw);
  })();

  /* =========================================================
     04 · Convoluciones cero
     ========================================================= */
  (function zeroconv() {
    const svg = $("#zc-svg"); if (!svg) return;
    const sl = $("#zc-p"), pv = $("#zc-pv"), msg = $("#zc-msg");
    function draw() {
      const p = +sl.value, w = 0.92 * (1 - Math.exp(-p / 28)), ws = fix(w, 2);
      pv.textContent = p + (EN() ? "%" : " %");
      const op = (0.15 + 0.85 * Math.min(1, w / 0.92)).toFixed(2), sw = (1.2 + 3 * w).toFixed(2);
      svg.innerHTML = '<defs><marker id="zc-ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="zc-ah"/></marker><marker id="zc-ar2" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="zc-ah2"/></marker></defs>' +
        '<text x="6" y="54" class="zc-t b">x</text><line x1="18" y1="50" x2="100" y2="50" class="zc-ln" marker-end="url(#zc-ar)"/>' +
        '<rect x="100" y="26" width="130" height="48" rx="9" class="zc-fz"/><text x="165" y="46" class="zc-t b" text-anchor="middle">🔒 ' + L("U-Net original", "Original U-Net") + '</text><text x="165" y="62" class="zc-t s" text-anchor="middle">' + L("pesos congelados", "frozen weights") + "</text>" +
        '<line x1="230" y1="50" x2="290" y2="50" class="zc-ln" marker-end="url(#zc-ar)"/><circle cx="300" cy="50" r="10" class="zc-pl"/><text x="300" y="55" class="zc-t b" text-anchor="middle">+</text>' +
        '<line x1="310" y1="50" x2="342" y2="50" class="zc-ln" marker-end="url(#zc-ar)"/><text x="347" y="54" class="zc-t b">y</text>' +
        '<line x1="72" y1="50" x2="72" y2="139" class="zc-ln" marker-end="url(#zc-ar)"/>' +
        '<circle cx="72" cy="150" r="9" class="zc-pl"/><text x="72" y="155" class="zc-t b" text-anchor="middle">+</text>' +
        '<rect x="8" y="139" width="46" height="22" rx="6" class="zc-zc"/><text x="31" y="154" class="zc-t s" text-anchor="middle">w = ' + ws + "</text>" +
        '<line x1="54" y1="150" x2="61" y2="150" class="zc-ln" marker-end="url(#zc-ar)"/>' +
        '<line x1="31" y1="180" x2="31" y2="163" class="zc-ln" marker-end="url(#zc-ar)"/><text x="31" y="193" class="zc-t" text-anchor="middle">c · ' + L("boceto", "sketch") + "</text>" +
        '<line x1="81" y1="150" x2="122" y2="150" class="zc-ln" marker-end="url(#zc-ar)"/>' +
        '<rect x="124" y="128" width="104" height="44" rx="9" class="zc-tr"/><text x="176" y="147" class="zc-t b" text-anchor="middle">' + L("Copia entrenable", "Trainable copy") + '</text><text x="176" y="162" class="zc-t s" text-anchor="middle">' + L("del codificador", "of the encoder") + "</text>" +
        '<line x1="228" y1="150" x2="248" y2="150" class="zc-ln" marker-end="url(#zc-ar)"/>' +
        '<rect x="248" y="139" width="44" height="22" rx="6" class="zc-zc"/><text x="270" y="154" class="zc-t s" text-anchor="middle">w = ' + ws + "</text>" +
        '<polyline points="292,150 300,150 300,64" class="zc-ctl" style="opacity:' + op + ";stroke-width:" + sw + '" marker-end="url(#zc-ar2)"/>' +
        '<text x="306" y="108" class="zc-t s">' + L("aporta", "adds") + "</text><text x=\"306\" y=\"121\" class=\"zc-t b\">" + (p === 0 ? "0" : "≈ " + ws) + "</text>";
      msg.innerHTML = p === 0
        ? L("Antes de entrenar, las dos convoluciones cero valen exactamente 0, así que la rama de control suma 0 y la salida es idéntica a la del modelo original: añadir ControlNet no estropea nada de lo aprendido.", "Before training, both zero convolutions are exactly 0, so the control branch adds 0 and the output is identical to the original model's: adding ControlNet spoils nothing that was learned.")
        : p < 80
          ? L("Los gradientes van ajustando las convoluciones cero y la guía del boceto entra en la red poco a poco, sin desestabilizarla. La U-Net original sigue congelada.", "The gradients gradually adjust the zero convolutions and the sketch's guidance enters the network little by little, without destabilising it. The original U-Net stays frozen.")
          : L("Tras entrenar, la rama de control inyecta la estructura del boceto en cada paso, mientras la U-Net original conserva intacto todo su conocimiento visual.", "After training, the control branch injects the sketch's structure at every step, while the original U-Net keeps all its visual knowledge intact.");
    }
    sl.addEventListener("input", draw); draw(); onLang(draw);
  })();

  sorter($("#tech"), [
    { s: ["Convertir capturas del modelo 3D de un edificio (wireframes) en renders realistas que mantengan su geometría.", "Turning captures of a building's 3D model (wireframes) into realistic renders that keep its geometry."], a: "cn",
      w: ["Hay que imponer una estructura exacta, que es lo que hace ControlNet con mapas de bordes o de profundidad.", "An exact structure has to be imposed, which is what ControlNet does with edge or depth maps."] },
    { s: ["Aplicar a imágenes nuevas la paleta de colores y la iluminación de la foto de una campaña, sin entrenar nada.", "Applying a campaign photo's colour palette and lighting to new images, without training anything."], a: "ip",
      w: ["IP-Adapter usa la imagen de referencia como prompt visual y transfiere su estilo, su paleta y su iluminación sin entrenar un modelo nuevo.", "IP-Adapter uses the reference image as a visual prompt and transfers its style, palette and lighting without training a new model."] },
    { s: ["Que el modelo aprenda cómo es la silla estrella del catálogo para poder generarla en cualquier escena.", "Having the model learn what the catalogue's flagship chair looks like so it can generate it in any scene."], a: "lora",
      w: ["Es un concepto que el modelo no conoce, así que hay que enseñárselo con un ajuste fino ligero como LoRA, entrenado con imágenes de la silla.", "It's a concept the model doesn't know, so it has to be taught with light fine-tuning such as LoRA, trained on images of the chair."] },
    { s: ["Mantener la composición exacta de un anuncio mientras se prueban varios estilos visuales.", "Keeping an ad's exact composition while trying out several visual styles."], a: "combo",
      w: ["La wiki lo pone como ejemplo de diseño UI/UX: ControlNet fija la composición e IP-Adapter itera los estilos.", "The wiki gives it as a UI/UX design example: ControlNet fixes the composition and IP-Adapter iterates the styles."] },
    { s: ["Generar fotos de catálogo de moda con una pose humana concreta.", "Generating fashion catalogue photos with a specific human pose."], a: "cn",
      w: ["Las poses humanas son una de las condiciones espaciales que admite ControlNet.", "Human poses are one of the spatial conditions ControlNet accepts."] },
    { s: ["Que todas las piezas de una campaña reflejen el lenguaje visual de la marca.", "Making every piece of a campaign reflect the brand's visual language."], a: "lora",
      w: ["El lenguaje visual de una marca es el ejemplo de concepto nuevo que la wiki asocia a LoRA.", "A brand's visual language is the example of a new concept that the wiki links to LoRA."] }
  ], [{ v: "cn", l: ["ControlNet", "ControlNet"] }, { v: "ip", l: ["IP-Adapter", "IP-Adapter"] }, { v: "lora", l: ["LoRA", "LoRA"] }, { v: "combo", l: ["Combinar dos", "Combine two"] }]);

  /* =========================================================
     05 · La puntuación ANLS
     ========================================================= */
  (function anls() {
    const inp = $("#anls-a"); if (!inp) return;
    const out = $("#anls-out"), r2 = $("#anls-ref2");
    let two = false;
    const norm = (s) => s.trim().toLowerCase();
    function lev(a, b) {
      const n = a.length, m = b.length, D = [];
      for (let i = 0; i <= n; i++) { D.push(new Array(m + 1).fill(0)); D[i][0] = i; }
      for (let j = 0; j <= m; j++) D[0][j] = j;
      for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      // Recorrido inverso para alinear.
      const ops = []; let i = n, j = m;
      while (i > 0 || j > 0) {
        if (i > 0 && j > 0 && D[i][j] === D[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) { ops.unshift([a[i - 1] === b[j - 1] ? "eq" : "sub", a[i - 1], b[j - 1]]); i--; j--; }
        else if (i > 0 && D[i][j] === D[i - 1][j] + 1) { ops.unshift(["del", a[i - 1], ""]); i--; }
        else { ops.unshift(["ins", "", b[j - 1]]); j--; }
      }
      return { d: D[n][m], ops: ops };
    }
    const NOTE = {
      "8,00": ["Correcta: cero ediciones.", "Correct: zero edits."],
      "3,00": ["Es el importe de la primera línea, pero solo cambia un carácter, así que puntúa 0,75: la similitud de texto no sabe que una cifra distinta cambia el significado.", "It's the first line's amount, but only one character changes, so it scores 0.75: textual similarity doesn't know that a different digit changes the meaning."],
      "8.00": ["El mismo importe con otro formato también puntúa 0,75; aquí la puntuación parcial sí tiene sentido.", "The same amount in another format also scores 0.75; here partial credit does make sense."],
      "18,00": ["Es el subtotal de la primera línea y aun así puntúa 0,80, más que «8.00», que era el importe correcto.", "It's the first line's subtotal and still scores 0.80, more than “8.00”, which was the right amount."],
      "8,00 €": ["Correcta, pero con «8,00» como única referencia pierde puntos por el símbolo; con una segunda referencia «8,00 €» sube a 1.", "Correct, but with “8,00” as the only reference it loses points for the symbol; with a second reference “8,00 €” it rises to 1."],
      "ocho euros": ["Correcta en significado, pero se parece tan poco como texto que ANLS le da 0.", "Correct in meaning, but it looks so different as text that ANLS gives it 0."]
    };
    function draw() {
      const a = norm(inp.value), refs = two ? ["8,00", "8,00 €"] : ["8,00"];
      let best = null;
      refs.forEach((ref) => {
        const R = lev(a, ref), mx = Math.max(a.length, ref.length) || 1, nl = R.d / mx, sc = nl < 0.5 ? 1 - nl : 0;
        if (!best || sc > best.sc) best = { ref: ref, R: R, mx: mx, nl: nl, sc: sc };
      });
      const em = refs.indexOf(a) >= 0 ? 1 : 0;
      const cell = (c) => (c === " " ? "␣" : c || "·");
      let top = "", bot = "", mid = "";
      best.R.ops.forEach((o) => {
        top += '<span class="al ' + o[0] + '">' + cell(o[1]) + "</span>";
        mid += '<span class="al m ' + o[0] + '">' + (o[0] === "eq" ? "" : o[0] === "sub" ? "≠" : o[0] === "ins" ? "+" : "−") + "</span>";
        bot += '<span class="al ' + o[0] + '">' + cell(o[2]) + "</span>";
      });
      const ex = best.nl < 0.5
        ? "1 − " + fix(best.nl, 2) + " = <b>" + fix(best.sc, 2) + "</b>"
        : fix(best.nl, 2) + " ≥ 0,5 → <b>0</b>";
      out.innerHTML = '<div class="al-wrap"><div class="al-row"><span class="al-l">' + L("Respuesta", "Answer") + "</span>" + top + '</div><div class="al-row">' + '<span class="al-l"></span>' + mid + '</div><div class="al-row"><span class="al-l">' + L("Referencia", "Reference") + "</span>" + bot + "</div></div>" +
        '<div class="anls-calc"><div><span>' + L("Ediciones", "Edits") + '</span><b class="num">' + best.R.d + "</b></div><div><span>" + L("Longitud mayor", "Longer length") + '</span><b class="num">' + best.mx + "</b></div><div><span>" + L("Distancia normalizada", "Normalised distance") + '</span><b class="num">' + best.R.d + " / " + best.mx + " = " + fix(best.nl, 2) + '</b></div><div class="big"><span>ANLS</span><b class="num">' + ex.replace("0,5", EN() ? "0.5" : "0,5") + '</b></div><div><span>' + L("Coincidencia exacta", "Exact match") + '</span><b class="num">' + em + "</b></div></div>" +
        '<p class="small" style="margin:8px 0 0">' + (NOTE[a] ? T(NOTE[a]) : best.sc > 0 && best.sc < 1 ? L("Puntuación parcial: ANLS premia el parecido del texto, no que el importe sea el correcto.", "Partial credit: ANLS rewards textual similarity, not whether the amount is right.") : best.sc === 1 ? L("Coincide con una referencia.", "It matches a reference.") : L("Demasiado distinta de la referencia: 0 puntos, aunque podría ser correcta en significado.", "Too different from the reference: 0 points, even though it could be correct in meaning.")) + (two && refs.length > 1 ? " " + L("Se usa la mejor de las dos referencias («" + best.ref + "»).", "The better of the two references is used (“" + best.ref + "”).") : "") + "</p>";
      $$("#anls-pre .btn").forEach((b) => { const on = norm(b.dataset.v) === a; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
    }
    inp.addEventListener("input", draw);
    $$("#anls-pre .btn").forEach((b) => b.addEventListener("click", () => { inp.value = b.dataset.v; draw(); }));
    r2.addEventListener("click", () => { two = !two; r2.classList.toggle("on", two); r2.setAttribute("aria-pressed", two ? "true" : "false"); draw(); });
    draw(); onLang(draw);
  })();

  /* =========================================================
     05 · Cómo razona FID (2D)
     ========================================================= */
  (function fid() {
    const svg = $("#fid-svg"); if (!svg) return;
    const sa = $("#fid-a"), sv = $("#fid-v"), av = $("#fid-av"), vv = $("#fid-vv"), terms = $("#fid-terms"), msg = $("#fid-msg");
    const N = 80, r1 = rng(31), r2 = rng(77), ZR = [], ZG = [];
    for (let i = 0; i < N; i++) { ZR.push([gauss(r1), gauss(r1)]); ZG.push([gauss(r2), gauss(r2)]); }
    const Lc = [[1, 0], [0.45, 0.77]]; // Cholesky de [[1,.45],[.45,.8]]
    const tf = (z, s, m) => [m[0] + s * (Lc[0][0] * z[0]), m[1] + s * (Lc[1][0] * z[0] + Lc[1][1] * z[1])];
    function stats(P) {
      const n = P.length, mu = [0, 0];
      P.forEach((p) => { mu[0] += p[0] / n; mu[1] += p[1] / n; });
      let a = 0, b = 0, c = 0;
      P.forEach((p) => { const dx = p[0] - mu[0], dy = p[1] - mu[1]; a += dx * dx; b += dx * dy; c += dy * dy; });
      return { mu: mu, S: [[a / (n - 1), b / (n - 1)], [b / (n - 1), c / (n - 1)]] };
    }
    function trSqrtProd(A, B) {
      const M = [[A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]], [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]]];
      const tr = M[0][0] + M[1][1], det = M[0][0] * M[1][1] - M[0][1] * M[1][0];
      return Math.sqrt(Math.max(0, tr + 2 * Math.sqrt(Math.max(0, det))));
    }
    const X = (x) => 150 + x * 30, Y = (y) => 120 - y * 30;
    function ell(st, cls) {
      const S = st.S, tr = S[0][0] + S[1][1], det = S[0][0] * S[1][1] - S[0][1] * S[0][1], disc = Math.sqrt(Math.max(0, tr * tr / 4 - det));
      const l1 = tr / 2 + disc, l2 = Math.max(1e-6, tr / 2 - disc), ang = Math.atan2(l1 - S[0][0], S[0][1] || 1e-9) * 180 / Math.PI;
      return '<ellipse cx="' + X(st.mu[0]).toFixed(1) + '" cy="' + Y(st.mu[1]).toFixed(1) + '" rx="' + (2 * Math.sqrt(l1) * 30).toFixed(1) + '" ry="' + (2 * Math.sqrt(l2) * 30).toFixed(1) + '" transform="rotate(' + (-ang).toFixed(1) + " " + X(st.mu[0]).toFixed(1) + " " + Y(st.mu[1]).toFixed(1) + ')" class="' + cls + '"/>';
    }
    function draw() {
      const a = +sa.value, v = +sv.value;
      av.textContent = fix(a, 2); vv.textContent = fix(v, 2);
      const R = ZR.map((z) => tf(z, 1, [0, 0])), G = ZG.map((z) => tf(z, v, [a * 1.15, a * 0.55]));
      const sr = stats(R), sg = stats(G);
      const dm = Math.pow(sr.mu[0] - sg.mu[0], 2) + Math.pow(sr.mu[1] - sg.mu[1], 2);
      const dc = Math.max(0, sr.S[0][0] + sr.S[1][1] + sg.S[0][0] + sg.S[1][1] - 2 * trSqrtProd(sr.S, sg.S));
      let h = '<rect x="0" y="0" width="300" height="240" class="fid-bg"/><line x1="0" y1="120" x2="300" y2="120" class="fid-ax"/><line x1="150" y1="0" x2="150" y2="240" class="fid-ax"/>';
      h += '<text x="296" y="114" class="fid-axt" text-anchor="end">' + L("característica 1", "feature 1") + '</text><text x="154" y="12" class="fid-axt">' + L("característica 2", "feature 2") + "</text>";
      h += ell(sr, "fid-e r") + ell(sg, "fid-e g");
      R.forEach((p) => { h += '<circle cx="' + X(p[0]).toFixed(1) + '" cy="' + Y(p[1]).toFixed(1) + '" r="2.6" class="fid-r"/>'; });
      G.forEach((p) => { h += '<rect x="' + (X(p[0]) - 2.3).toFixed(1) + '" y="' + (Y(p[1]) - 2.3).toFixed(1) + '" width="4.6" height="4.6" class="fid-g"/>'; });
      h += '<circle cx="' + X(sr.mu[0]).toFixed(1) + '" cy="' + Y(sr.mu[1]).toFixed(1) + '" r="6" class="fid-m r"/><circle cx="' + X(sg.mu[0]).toFixed(1) + '" cy="' + Y(sg.mu[1]).toFixed(1) + '" r="6" class="fid-m g"/>';
      svg.innerHTML = h;
      const tot = dm + dc, mx = Math.max(4, tot);
      terms.innerHTML = '<div class="ft"><span>' + L("Término de medias", "Mean term") + " <small>" + L("(realismo)", "(realism)") + '</small></span><span class="ft-t"><i style="width:' + (dm / mx * 100).toFixed(1) + '%"></i></span><b class="num">' + fix(dm, 2) + '</b></div><div class="ft"><span>' + L("Término de covarianzas", "Covariance term") + " <small>" + L("(variedad)", "(variety)") + '</small></span><span class="ft-t"><i class="c" style="width:' + (dc / mx * 100).toFixed(1) + '%"></i></span><b class="num">' + fix(dc, 2) + '</b></div><div class="ft tot"><span>FID (2D)</span><b class="num">' + fix(tot, 2) + "</b></div>";
      msg.innerHTML = tot < 0.25
        ? L("Las dos nubes casi coinciden en centro y en forma: FID bajo. Aun así, FID no dice nada de si cada imagen respeta su prompt o su boceto.", "The two clouds almost match in centre and shape: a low FID. Even so, FID says nothing about whether each image respects its prompt or sketch.")
        : v < 0.5 && dm < 0.5
          ? L("Colapso de modo: el centro casi coincide, pero la nube generada es mucho más estrecha que la real, y es el término de covarianzas el que dispara FID. Cada imagen podría parecer buena por separado.", "Mode collapse: the centre almost matches, but the generated cloud is far narrower than the real one, and it's the covariance term that drives FID up. Each image could look fine on its own.")
          : dm >= dc
            ? L("Las imágenes generadas se han desplazado respecto a las reales, como pasa con artefactos o colores raros, y el término de medias domina el FID.", "The generated images have shifted away from the real ones, as happens with artefacts or odd colours, and the mean term dominates FID.")
            : L("La variedad de lo generado no coincide con la de las imágenes reales, y el término de covarianzas pesa más que el de medias.", "The variety of the generated set doesn't match the real images', and the covariance term outweighs the mean term.");
    }
    sa.addEventListener("input", () => { setSeg($("#fid-pre"), "data-a", "x"); draw(); });
    sv.addEventListener("input", () => { setSeg($("#fid-pre"), "data-a", "x"); draw(); });
    $$("#fid-pre .btn").forEach((b) => b.addEventListener("click", () => {
      $$("#fid-pre .btn").forEach((x) => { const on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
      sa.value = b.dataset.a; sv.value = b.dataset.v; draw();
    }));
    $$("#fid-pre .btn").forEach((x) => x.setAttribute("aria-pressed", x.classList.contains("on") ? "true" : "false"));
    draw(); onLang(draw);
  })();

  /* =========================================================
     05 · ¿Qué fallo detecta cada método?
     ========================================================= */
  (function matrix() {
    const grid = $("#mx-grid"); if (!grid) return;
    const out = $("#mx-out");
    const COLS = [["FID", "FID"], ["CLIPScore", "CLIPScore"], ["Estructural", "Structural"], ["Humana", "Human"]];
    const ROWS = [
      { n: ["Imágenes borrosas o con artefactos", "Blurry images or artefacts"], v: ["y", "p", "p", "y"],
        r: [["Lo detecta: el conjunto se aleja de las imágenes reales, como en la figura del artículo original de FID", "Catches it: the set drifts away from the real images, as in the original FID paper's figure."], ["A veces: si el concepto se reconoce, la similitud con el texto puede seguir alta.", "Sometimes: if the concept is still recognisable, similarity to the text can stay high."], ["Solo si el defecto deforma la silueta.", "Only if the defect distorts the silhouette."], ["Lo ve enseguida.", "Spots it immediately."]] },
      { n: ["Todas casi iguales (colapso de modo)", "All nearly identical (mode collapse)"], v: ["y", "n", "n", "p"],
        r: [["Lo detecta: el término de covarianzas castiga la falta de variedad.", "Catches it: the covariance term penalises the lack of variety."], ["No: cada imagen por separado sigue encajando con el prompt.", "No: each image on its own still matches the prompt."], ["No: cada imagen puede respetar el boceto.", "No: each image can respect the sketch."], ["Solo si alguien revisa el conjunto y no imagen a imagen.", "Only if someone reviews the set rather than image by image."]] },
      { n: ["No respeta la silueta del boceto", "Ignores the sketch's silhouette"], v: ["n", "n", "y", "y"],
        r: [["No: no compara cada imagen con su boceto.", "No: it doesn't compare each image with its sketch."], ["No: sigue siendo «una lámpara».", "No: it's still “a lamp”."], ["Lo detecta: es justo lo que mide, comparando bordes o profundidad con la condición.", "Catches it: it's exactly what it measures, comparing edges or depth with the condition."], ["Lo detecta al comparar con el boceto.", "Catches it when comparing with the sketch."]] },
      { n: ["Falta un concepto del prompt", "A concept from the prompt is missing"], v: ["n", "y", "n", "y"],
        r: [["No: no comprueba si una imagen concreta respeta el prompt.", "No: it doesn't check whether a given image respects the prompt."], ["Lo detecta: capta la presencia de conceptos generales, como «azul marino».", "Catches it: it captures the presence of general concepts, such as “navy blue”."], ["No: la silueta puede ser perfecta.", "No: the silhouette can be perfect."], ["Lo detecta.", "Catches it."]] },
      { n: ["Relación espacial o texto deformado", "Wrong spatial relation or garbled text"], v: ["n", "n", "p", "y"],
        r: [["No.", "No."], ["No: es poco sensible a relaciones espaciales concretas, errores anatómicos y texto deformado.", "No: it's barely sensitive to specific spatial relations, anatomical errors and garbled text."], ["Solo si el error cambia la silueta.", "Only if the error changes the silhouette."], ["Lo detecta.", "Catches it."]] },
      { n: ["Logotipo corporativo alterado", "Altered corporate logo"], v: ["n", "n", "n", "y"],
        r: [["No: la wiki lo pone como ejemplo de fallo que un FID excelente deja pasar.", "No: the wiki gives it as an example of a failure an excellent FID lets through."], ["No.", "No."], ["No: confirma la silueta, no la marca.", "No: it confirms the silhouette, not the brand."], ["Lo detecta con rúbricas de marca.", "Catches it with brand rubrics."]] },
      { n: ["Materiales incoherentes o poco atractivo", "Incoherent materials or unappealing result"], v: ["n", "n", "n", "y"],
        r: [["No a nivel de imagen.", "Not at image level."], ["No.", "No."], ["No: no garantiza el atractivo estético ni la coherencia física de los materiales.", "No: it doesn't guarantee aesthetic appeal or the physical coherence of materials."], ["Es el criterio definitivo, aunque costoso, lento y subjetivo.", "It's the final criterion, although expensive, slow and subjective."]] }];
    const SYM = { y: "✓", p: "~", n: "✗" };
    let sel = 2;
    function draw() {
      let h = '<span class="mx-h"></span>' + COLS.map((c) => '<span class="mx-h">' + T(c) + "</span>").join("");
      ROWS.forEach((r, i) => {
        h += '<button class="mx-rl' + (i === sel ? " on" : "") + '" data-i="' + i + '">' + T(r.n) + "</button>";
        r.v.forEach((v) => { h += '<span class="mx-c' + (i === sel ? " on" : "") + '"><b class="mx-s ' + v + '">' + SYM[v] + "</b></span>"; });
      });
      grid.innerHTML = h;
      const r = ROWS[sel];
      out.innerHTML = "<h5>" + T(r.n) + "</h5>" + COLS.map((c, j) => '<p class="mx-r"><b class="mx-s ' + r.v[j] + '">' + SYM[r.v[j]] + "</b> <b>" + T(c) + "</b>: " + T(r.r[j]) + "</p>").join("");
    }
    grid.addEventListener("click", (e) => { const b = e.target.closest(".mx-rl"); if (b) { sel = +b.dataset.i; draw(); } });
    draw(); onLang(draw);
  })();

  /* =========================================================
     06 · ¿API externa o infraestructura propia?
     ========================================================= */
  (function deploy() {
    const box = $("#dep"); if (!box) return;
    const cost = $("#dep-cost"), bal = $("#dep-bal"), vs = $("#dep-v"), vv = $("#dep-vv");
    const st = { data: "conf", cust: "own", team: "yes", capex: "yes", lat: "peak" };
    const FIX = 9000, MARG = 0.12, CROSS = FIX / (1 - MARG);
    const R = {
      data: { pub: [-1, ["Datos públicos o anonimizados: enviarlos a un proveedor no compromete la confidencialidad.", "Public or anonymised data: sending it to a provider doesn't compromise confidentiality."]],
              conf: [2, ["Con prototipos confidenciales, en local los bocetos y diseños nunca salen del perímetro de la empresa; mandarlos a servidores externos es un riesgo alto.", "With confidential prototypes, locally the sketches and designs never leave the company's perimeter; sending them to external servers is a high risk."]],
              mix: [0, ["Datos de los dos tipos: lo confidencial en local y lo público o anonimizado por API.", "Both kinds of data: confidential material locally and public or anonymised material through an API."]] },
      cust: { std: [-1, ["Lo que expone la API basta para el trabajo.", "What the API exposes is enough for the job."]],
              own: [2, ["Las API rara vez admiten flujos complejos (varios ControlNet con un LoRA propio); en local se pueden entrenar LoRAs con el catálogo y encadenarlos, por ejemplo en ComfyUI.", "APIs rarely support complex workflows (several ControlNets with an in-house LoRA); locally you can train LoRAs on the catalogue and chain them, for example in ComfyUI."]] },
      team: { no: [-2, ["Sin perfil técnico, optimizar la VRAM, actualizar pesos y gestionar colas no es viable, y con una API el proveedor se ocupa del hardware.", "Without technical staff, optimising VRAM, updating weights and managing queues isn't viable, and with an API the provider handles the hardware."]],
              yes: [1, ["Hay personal técnico para mantener la infraestructura.", "There are technical staff to maintain the infrastructure."]] },
      capex: { no: [-1, ["Sin inversión inicial: la API se paga por uso.", "No upfront investment: the API is pay-per-use."]],
               yes: [0, ["La inversión inicial en GPU no es un obstáculo.", "The upfront GPU investment isn't an obstacle."]] },
      lat: { flex: [0, ["Los plazos aceptan las colas y los límites de peticiones del proveedor.", "The deadlines can absorb the provider's queues and rate limits."]],
             peak: [1, ["Con picos de entrega, la latencia local es predecible y no depende de la red, las colas ni los límites de peticiones (rate limits) del proveedor.", "With delivery peaks, local latency is predictable and doesn't depend on the network, queues or the provider's rate limits."]] }
    };
    function volR(v) {
      if (v < CROSS * 0.8) return [-1, ["Con " + nf(v) + " imágenes al mes, pagar por uso sale más barato que comprar y mantener GPU.", "At " + nf(v) + " images a month, paying per use is cheaper than buying and running GPUs."]];
      if (v > CROSS * 1.2) return [1, ["Con " + nf(v) + " imágenes al mes, la API escala mucho y la infraestructura propia resulta más rentable.", "At " + nf(v) + " images a month, the API cost climbs steeply and in-house infrastructure becomes more cost-effective."]];
      return [0, ["Con " + nf(v) + " imágenes al mes, los dos costes andan parejos.", "At " + nf(v) + " images a month, the two costs are roughly level."]];
    }
    function chart(v) {
      const W = 300, H = 150, x0 = 34, x1 = 290, y0 = 124, y1 = 14, VX = 30000, CY = 30000;
      const X = (q) => x0 + (q / VX) * (x1 - x0), Yc = (c) => y0 - (c / CY) * (y0 - y1);
      let h = '<line x1="' + x0 + '" y1="' + y0 + '" x2="' + x1 + '" y2="' + y0 + '" class="dc-ax"/><line x1="' + x0 + '" y1="' + y0 + '" x2="' + x0 + '" y2="' + y1 + '" class="dc-ax"/>';
      [0, 10000, 20000, 30000].forEach((q, i) => { h += '<text x="' + X(q) + '" y="' + (y0 + 13) + '" class="dc-t" text-anchor="' + (i === 0 ? "start" : i === 3 ? "end" : "middle") + '">' + (q / 1000) + "k</text>"; });
      h += '<text x="' + (x0 - 6) + '" y="' + (y1 + 4) + '" class="dc-t" text-anchor="end">' + L("coste", "cost") + "</text>";
      h += '<line x1="' + X(0) + '" y1="' + Yc(0) + '" x2="' + X(VX) + '" y2="' + Yc(VX) + '" class="dc-api"/>';
      h += '<line x1="' + X(0) + '" y1="' + Yc(FIX) + '" x2="' + X(VX) + '" y2="' + Yc(FIX + MARG * VX) + '" class="dc-loc"/>';
      h += '<text x="' + (X(21000) - 5).toFixed(1) + '" y="' + (Yc(21000) - 6).toFixed(1) + '" class="dc-lb api" text-anchor="end">API</text><text x="' + (X(VX) - 2) + '" y="' + (Yc(FIX + MARG * VX) - 6) + '" class="dc-lb loc" text-anchor="end">' + L("Propia", "In-house") + "</text>";
      h += '<circle cx="' + X(CROSS).toFixed(1) + '" cy="' + Yc(CROSS).toFixed(1) + '" r="3.5" class="dc-x"/>';
      h += '<line x1="' + X(v).toFixed(1) + '" y1="' + y0 + '" x2="' + X(v).toFixed(1) + '" y2="' + y1 + '" class="dc-v"/><text x="' + Math.min(X(v) + 4, 250).toFixed(1) + '" y="' + (y1 + 8) + '" class="dc-t b">' + nf(v) + "/" + L("mes", "mo") + "</text>";
      return h;
    }
    function draw() {
      const v = +vs.value;
      vv.textContent = nf(v);
      cost.innerHTML = chart(v);
      const items = [R.data[st.data], volR(v), R.cust[st.cust], R.team[st.team], R.capex[st.capex], R.lat[st.lat]];
      const score = items.reduce((s, it) => s + it[0], 0), pos = clamp(score / 7, -1, 1) * 0.9;
      let verdict, cls;
      if (st.data === "mix") { verdict = L("Enfoque híbrido", "Hybrid approach"); cls = "mid"; }
      else if (score >= 2) { verdict = L("Infraestructura propia", "In-house infrastructure"); cls = "loc"; }
      else if (score <= -2) { verdict = L("API externa", "External API"); cls = "api"; }
      else { verdict = L("Está reñido: conviene probar las dos", "It's close: worth testing both"); cls = "mid"; }
      const hLo = v * 3 / 3600, hHi = v * 15 / 3600;
      let caveat = "";
      if (st.team === "no" && st.data === "conf") caveat = L("Hay una tensión: los datos piden no sacarlos de la empresa, pero sin equipo técnico mantener GPU propias no es viable. Antes de decidir, habría que revisar si el proveedor reutiliza los datos para entrenar o separar lo más sensible.", "There's a tension: the data shouldn't leave the company, but without a technical team running in-house GPUs isn't viable. Before deciding, check whether the provider reuses data for training, or separate out the most sensitive material.");
      bal.innerHTML = '<div class="db-track"><span class="db-end">API</span><span class="db-bar"><i class="db-mk ' + cls + '" style="left:' + ((pos + 1) * 50).toFixed(1) + '%"></i></span><span class="db-end">' + L("Propia", "In-house") + '</span></div><p class="db-v ' + cls + '">' + verdict + "</p>" +
        '<ul class="db-list">' + items.map((it) => '<li class="' + (it[0] > 0 ? "r" : it[0] < 0 ? "l" : "z") + '"><b>' + (it[0] > 0 ? "▶".repeat(it[0]) : it[0] < 0 ? "◀".repeat(-it[0]) : "•") + "</b> " + T(it[1]) + "</li>").join("") + "</ul>" +
        (caveat ? '<p class="db-cav small">' + caveat + "</p>" : "") +
        '<p class="small muted" style="margin:6px 0 0">' + L("Horas de GPU al mes con 3–15 s por imagen: ", "GPU hours a month at 3–15 s per image: ") + "<b>" + fix(hLo, 1) + "–" + fix(hHi, 1) + " h</b>.</p>";
    }
    $$(".seg[data-k]", box).forEach((sg) => seg(sg, "data-v", (v) => { st[sg.dataset.k] = v; draw(); }));
    vs.addEventListener("input", draw);
    draw(); onLang(draw);
  })();

  /* =========================================================
     08 · Test
     ========================================================= */
  const Q = [
    { tag: "P1", q: "En la versión original de LLaVA, ¿qué hace el proyector intermodal?",
      o: ["Aplica una proyección lineal a cada vector visual para que el LLM pueda leerlo junto a la pregunta.",
          "Divide la imagen en parches de igual tamaño, convierte cada uno en un vector y le añade su posición en la página.",
          "Compara la imagen con varias descripciones de texto y se queda con la que tiene mayor similitud coseno.",
          "Resume todos los parches en una secuencia fija de 256 representaciones mediante atención cruzada con consultas aprendidas."], a: 0,
      why: "En LLaVA el proyector aplica la misma transformación lineal a cada vector visual, de modo que el LLM recibe una representación por parche. Comprimir a 256 con atención cruzada es lo que hace Qwen-VL; dividir en parches es tarea del ViT y comparar con descripciones, de CLIP.",
      en: { q: "In the original version of LLaVA, what does the cross-modal projector do?",
        o: ["It applies a linear projection to each visual vector so the LLM can read it alongside the question.",
            "It splits the image into equal patches, turns each one into a vector and adds its position on the page.",
            "It compares the image with several text descriptions and keeps the one with the highest cosine similarity.",
            "It summarises all the patches into a fixed sequence of 256 representations using cross-attention with learned queries."],
        why: "In LLaVA the projector applies the same linear transformation to every visual vector, so the LLM receives one representation per patch. Compressing to 256 with cross-attention is what Qwen-VL does; splitting into patches is the ViT's job and comparing with descriptions is CLIP's." } },
    { tag: "P1", q: "Una imagen de 336 × 336 píxeles se divide en parches de 14 × 14. ¿Cuántos tokens visuales produce el ViT?",
      o: ["576", "24", "1.152", "4.704"], a: 0,
      why: "N = (H/P)·(W/P) = (336/14)·(336/14) = 24 × 24 = 576. Si sube la resolución con el mismo tamaño de parche, también suben los tokens que debe procesar el modelo.",
      en: { q: "A 336 × 336 pixel image is split into 14 × 14 patches. How many visual tokens does the ViT produce?",
        o: ["576", "24", "1,152", "4,704"],
        why: "N = (H/P)·(W/P) = (336/14)·(336/14) = 24 × 24 = 576. If the resolution rises with the same patch size, so do the tokens the model must process." } },
    { tag: "P1", q: "En la autoatención del ViT, ¿qué papel tienen la consulta (Q), la clave (K) y el valor (V)?",
      o: ["Q expresa qué busca el token, K sirve para medir su encaje con las consultas de los demás y V es lo que aporta.",
          "Q es la pregunta que escribe el usuario, K es el texto que el OCR extrae de la factura y V es la respuesta final que devuelve el modelo.",
          "Son tres copias idénticas del mismo parche que se suman al final de cada capa para reducir el ruido de la imagen.",
          "Q procede del prompt de texto y K y V proceden de la imagen, exactamente igual que en la atención cruzada de la U-Net."], a: 0,
      why: "Los tres vectores salen de cada token visual mediante transformaciones aprendidas. Así el parche con «8,00 €» puede incorporar información de «Datos adicionales» y de «Segunda línea móvil». En la atención cruzada de la U-Net es al revés: Q viene de la imagen y K y V del texto.",
      en: { q: "In the ViT's self-attention, what roles do the query (Q), key (K) and value (V) play?",
        o: ["Q says what the token is looking for, K measures how well it matches the others' queries and V is what it contributes.",
            "Q is the question the user types, K is the text the OCR extracts from the invoice and V is the final answer the model returns.",
            "They're three identical copies of the same patch, added together at the end of each layer to reduce the image's noise.",
            "Q comes from the text prompt and K and V come from the image, exactly as in the U-Net's cross-attention."],
        why: "All three vectors come from each visual token through learned transformations. That's how the patch with “8,00 €” can take in information from “Datos adicionales” and “Segunda línea móvil”. In the U-Net's cross-attention it's the other way round: Q comes from the image and K and V from the text." } },
    { tag: "P1", q: "¿Por qué LLaVA no usa CLIP por sí solo para responder preguntas sobre documentos?",
      o: ["Porque CLIP compara imágenes y textos en un espacio compartido, pero no genera respuestas abiertas.",
          "Porque CLIP no tiene codificador visual propio y necesita que otro modelo le entregue los parches ya procesados.",
          "Porque CLIP necesita ejemplos etiquetados de cada tarea concreta antes de poder clasificar una imagen nueva.",
          "Porque la similitud coseno de CLIP solo puede tomar valores positivos y no distingue las parejas negativas."], a: 0,
      why: "CLIP sirve para clasificar, incluso en zero-shot, comparando con varias descripciones. Para escribir respuestas, LLaVA reutiliza su codificador visual y lo conecta a un modelo de lenguaje mediante el proyector.",
      en: { q: "Why doesn't LLaVA use CLIP on its own to answer questions about documents?",
        o: ["Because CLIP compares images and texts in a shared space, but doesn't generate open-ended answers.",
            "Because CLIP has no visual encoder of its own and needs another model to hand it the already processed patches.",
            "Because CLIP needs labelled examples of each specific task before it can classify a new image.",
            "Because CLIP's cosine similarity can only be positive, so it can't tell the negative pairs apart."],
        why: "CLIP is used to classify, even zero-shot, by comparing with several descriptions. To write answers, LLaVA reuses its visual encoder and connects it to a language model through the projector." } },
    { tag: "P2", q: "En la prueba de la wiki, ¿por qué el OCR con la regla de la primera coincidencia devolvió 3,00 €?",
      o: ["Leyó bien los dos importes, pero al juntar las tablas la regla se quedó con el de la primera línea.",
          "Tesseract leyó mal el 8 de la segunda tabla y lo transcribió como un 3, igual que leyó «N.2» en lugar de «N.º».",
          "El gráfico de consumo de datos confundió al OCR, que tomó la barra de la primera línea como si fuera un importe.",
          "El OCR no reconoce el símbolo del euro y por eso descartó todas las cifras de la segunda tabla de cargos."], a: 0,
      why: "Fue un error de asociación, no de lectura: las coordenadas mostraron que los dos importes estaban a la misma altura y el de la derecha, bajo «Segunda línea móvil», era el de 8,00 €.",
      en: { q: "In the wiki's test, why did the OCR with the first-match rule return 3,00 €?",
        o: ["It read both amounts correctly, but once the tables were merged the rule kept the first line's.",
            "Tesseract misread the 8 in the second table and transcribed it as a 3, just as it read “N.2” instead of “N.º”.",
            "The data usage chart confused the OCR, which took the first line's bar as if it were an amount.",
            "The OCR doesn't recognise the euro sign, so it discarded every figure in the second table of charges."],
        why: "It was an association error, not a reading one: the coordinates showed both amounts at the same height, and the one on the right, under “Segunda línea móvil”, was the 8,00 €." } },
    { tag: "P2", q: "Una operadora procesa miles de facturas al mes con un formato fijo y estable. ¿Qué enfoque tiene más sentido?",
      o: ["OCR con reglas de fila y columna, más barato y predecible, y un VLM solo para los formatos que cambian.",
          "Un VLM para todas las facturas, porque al interpretar la estructura visual siempre es más preciso que el OCR.",
          "Revisión manual de cada factura por una persona, porque ningún sistema automático es fiable con datos de clientes.",
          "Un modelo de difusión condicionado que reconstruya cada factura a partir de su imagen antes de extraer los datos."], a: 0,
      why: "Con un formato fijo, el OCR con coordenadas sigue siendo más económico y predecible. El VLM aporta más cuando la distribución cambia o hay que combinar fuentes, y los dos pueden complementarse.",
      en: { q: "An operator processes thousands of invoices a month in a fixed, stable format. Which approach makes most sense?",
        o: ["OCR with row-and-column rules, cheaper and more predictable, and a VLM only for formats that change.",
            "A VLM for every invoice, because by interpreting the visual structure it's always more accurate than OCR.",
            "Manual review of every invoice by a person, because no automatic system is reliable with customer data.",
            "A conditioned diffusion model that rebuilds each invoice from its image before extracting the data."],
        why: "With a fixed format, OCR with coordinates is still cheaper and more predictable. A VLM adds more when the layout changes or sources need combining, and the two can complement each other." } },
    { tag: "P2", q: "Un VLM responde 8,00 € y señala la tabla y la fila donde lo ha leído. ¿Qué debe hacer el agente antes de responder al cliente?",
      o: ["Comprobar el cargo en la factura original, por ejemplo con el subtotal de su tabla.",
          "Responder directamente al cliente, porque si el modelo señala la tabla y la fila de donde lo ha sacado, el dato es correcto.",
          "Comprobar solo que los subtotales impresos de las dos líneas suman el total de la factura.",
          "Repetir la misma pregunta al VLM varias veces y aceptar el importe cuando salga dos veces seguidas."], a: 0,
      why: "15,00 € + 8,00 € = 23,00 €, el subtotal de la segunda línea. Comprobar solo que los subtotales suman 41,00 € dejaría pasar un 3,00 € equivocado, porque esa suma no usa el importe propuesto.",
      en: { q: "A VLM answers 8,00 € and points to the table and row where it read it. What should the agent do before answering the customer?",
        o: ["Check the charge on the original invoice, for example against its table's subtotal.",
            "Answer the customer straight away, because if the model points to the table and row it used, the figure is right.",
            "Only check that the two lines' printed subtotals add up to the invoice total.",
            "Ask the VLM the same question several times and accept the amount once it comes up twice in a row."],
        why: "15,00 € + 8,00 € = 23,00 €, the second line's subtotal. Only checking that the subtotals add up to 41,00 € would let a wrong 3,00 € through, because that sum doesn't use the proposed amount." } },
    { tag: "P3", q: "¿Qué aprende la red de un modelo de difusión durante el entrenamiento?",
      o: ["A predecir el ruido añadido a una imagen para poder quitarlo paso a paso.",
          "A comprimir cada imagen en un espacio latente más pequeño que conserve su estructura.",
          "A comparar imágenes y descripciones en un espacio compartido mediante la similitud coseno.",
          "A memorizar las imágenes de entrenamiento para copiarlas píxel a píxel."], a: 0,
      why: "Se añade ruido a imágenes reales hasta dejar estática, y una U-Net o un Diffusion Transformer aprende a predecirlo. Al generar, se parte de ruido puro y se limpia paso a paso. Comprimir al latente es tarea del VAE.",
      en: { q: "What does a diffusion model's network learn during training?",
        o: ["To predict the noise added to an image so it can remove it step by step.",
            "To compress each image into a smaller latent space that keeps its structure.",
            "To compare images and descriptions in a shared space using cosine similarity.",
            "To memorise the training images so it can copy them pixel by pixel."],
        why: "Noise is added to real images until only static remains, and a U-Net or Diffusion Transformer learns to predict it. To generate, you start from pure noise and clean it step by step. Compressing into the latent space is the VAE's job." } },
    { tag: "P3", q: "¿Cuál es la aportación clave de los modelos de difusión latente (LDM)?",
      o: ["Hacer la difusión en el espacio latente de un VAE, mucho más pequeño que los píxeles.",
          "Eliminar la necesidad de añadir ruido durante el entrenamiento, porque el VAE ya genera imágenes a partir de texto.",
          "Sustituir el prompt de texto por un boceto, de modo que la imagen siga siempre una guía espacial.",
          "Trabajar directamente con los píxeles a 1024 × 1024 para no perder calidad en ningún paso."], a: 0,
      why: "Difundir directamente sobre píxeles de alta resolución es muy caro. El VAE conserva la estructura y descarta detalles imperceptibles, y su decodificador devuelve la imagen a píxeles al final.",
      en: { q: "What is the key contribution of latent diffusion models (LDMs)?",
        o: ["Running diffusion in a VAE's latent space, which is much smaller than the pixels.",
            "Removing the need to add noise during training, because the VAE already generates images from text.",
            "Replacing the text prompt with a sketch, so the image always follows a spatial guide.",
            "Working directly with the pixels at 1024 × 1024 so that no step loses quality."],
        why: "Diffusing directly on high-resolution pixels is very expensive. The VAE keeps the structure and discards imperceptible detail, and its decoder returns the image to pixels at the end." } },
    { tag: "P3", q: "En la atención cruzada de la U-Net, ¿de dónde salen Q, K y V?",
      o: ["Q sale de la imagen latente, y K y V, de los vectores del prompt.",
          "Q sale de los vectores del prompt, y K y V, de los mapas de características de la imagen latente.",
          "Las tres salen de la imagen latente, igual que en la autoatención del ViT.",
          "Las tres salen del decodificador del VAE, que es el que conoce el contenido de la imagen."], a: 0,
      why: "Cada región de la imagen pregunta qué debería ser (Q), cada palabra ofrece su etiqueta (K) y la región absorbe la información de las palabras que le importan (V) para saber cómo limpiar su ruido.",
      en: { q: "In the U-Net's cross-attention, where do Q, K and V come from?",
        o: ["Q comes from the latent image, and K and V from the prompt's vectors.",
            "Q comes from the prompt's vectors, and K and V from the latent image's feature maps.",
            "All three come from the latent image, just as in the ViT's self-attention.",
            "All three come from the VAE's decoder, which is what knows the image's content."],
        why: "Each region of the image asks what it should be (Q), each word offers its label (K) and the region absorbs the information from the words that matter to it (V) so it knows how to clean its noise." } },
    { tag: "P3", q: "¿Qué ocurre al subir mucho la escala de Classifier-Free Guidance (CFG)?",
      o: ["Obedece más el prompt, pero las imágenes se parecen más entre sí.",
          "Las imágenes ganan diversidad y creatividad, porque el modelo se aleja más de lo que pide el prompt.",
          "El modelo deja de leer el prompt y genera a partir del ruido sin ninguna guía.",
          "Se reducen los pasos de eliminación de ruido y la generación es más rápida."], a: 0,
      why: "CFG combina la predicción con prompt y sin él. Con un CFG bajo hay libertad y diversidad, pero se pueden ignorar detalles; con uno alto se obedece al pie de la letra y se pierde variedad.",
      en: { q: "What happens when the classifier-free guidance (CFG) scale is raised a lot?",
        o: ["It obeys the prompt more, but the images look more alike.",
            "The images gain diversity and creativity, because the model moves further away from what the prompt asks.",
            "The model stops reading the prompt and generates from the noise without any guidance.",
            "There are fewer denoising steps, so generation is faster."],
        why: "CFG combines the prediction with and without the prompt. A low CFG gives freedom and diversity but may ignore details; a high one obeys to the letter and loses variety." } },
    { tag: "P4", q: "Un equipo quiere renders realistas que respeten exactamente la silueta del boceto de un producto. ¿Qué técnica encaja mejor?",
      o: ["ControlNet, porque impone la estructura geométrica a partir de un boceto o un mapa de bordes.",
          "IP-Adapter, porque usa la imagen de referencia como prompt visual y transfiere su silueta exacta.",
          "LoRA, porque aprende la forma del boceto sin necesidad de entrenar nada.",
          "Subir mucho la escala de CFG, porque así el modelo obedece al pie de la letra la forma descrita en el prompt."], a: 0,
      why: "El lenguaje natural es ambiguo para fijar proporciones y siluetas. ControlNet impone la geometría; IP-Adapter transfiere estilo y LoRA, que sí entrena, enseña conceptos nuevos.",
      en: { q: "A team wants realistic renders that exactly respect the silhouette of a product sketch. Which technique fits best?",
        o: ["ControlNet, because it imposes the geometric structure from a sketch or an edge map.",
            "IP-Adapter, because it uses the reference image as a visual prompt and transfers its exact silhouette.",
            "LoRA, because it learns the sketch's shape without any training.",
            "Raising the CFG scale a lot, because then the model obeys the shape described in the prompt to the letter."],
        why: "Natural language is ambiguous for pinning down proportions and silhouettes. ControlNet imposes the geometry; IP-Adapter transfers style and LoRA, which does train, teaches new concepts." } },
    { tag: "P4", q: "¿Qué diferencia a IP-Adapter de LoRA?",
      o: ["IP-Adapter transfiere el estilo de una imagen sin entrenar; LoRA entrena al modelo en un concepto nuevo.",
          "IP-Adapter impone la geometría píxel a píxel a partir de un boceto, y LoRA transfiere la paleta de colores de una foto.",
          "Los dos son ajustes finos del modelo base, pero LoRA necesita menos imágenes y es más rápido.",
          "LoRA usa una única imagen de referencia como prompt visual, e IP-Adapter aprende de un conjunto de bocetos."], a: 0,
      why: "IP-Adapter sirve para trasladar estilo, paleta o iluminación de una referencia; LoRA, para que el modelo aprenda algo que no conoce, como el lenguaje visual de una marca o un producto corporativo.",
      en: { q: "What distinguishes IP-Adapter from LoRA?",
        o: ["IP-Adapter transfers an image's style without training; LoRA trains the model on a new concept.",
            "IP-Adapter imposes geometry pixel by pixel from a sketch, and LoRA transfers a photo's colour palette.",
            "Both are fine-tuning of the base model, but LoRA needs fewer images and is faster.",
            "LoRA uses a single reference image as a visual prompt, and IP-Adapter learns from a set of sketches."],
        why: "IP-Adapter is for carrying over a reference's style, palette or lighting; LoRA is for the model to learn something it doesn't know, such as a brand's visual language or a corporate product." } },
    { tag: "P4", q: "¿Por qué ControlNet conecta sus dos ramas con convoluciones cero?",
      o: ["Porque al empezar no añaden nada, y la red original conserva lo aprendido mientras entra la guía del boceto.",
          "Porque reducen a la mitad la memoria de vídeo que necesita el modelo, al eliminar la mitad de los pesos de la copia.",
          "Porque impiden que la copia entrenable reciba gradientes, de modo que solo se entrena la U-Net original.",
          "Porque eliminan el ruido gaussiano de la imagen de condición antes de que llegue a la copia entrenable del codificador."], a: 0,
      why: "Reentrenar el modelo grande con pocos bocetos provocaría un olvido catastrófico. ControlNet congela la U-Net, entrena una copia del codificador y la une con capas 1×1 inicializadas a cero que los gradientes van ajustando.",
      en: { q: "Why does ControlNet join its two branches with zero convolutions?",
        o: ["Because they start by adding nothing, so the original network keeps its knowledge as the sketch's guidance comes in.",
            "Because they halve the video memory the model needs, by removing half of the weights from the trainable copy of the encoder.",
            "Because they stop the trainable copy receiving gradients, so that only the original U-Net is trained.",
            "Because they remove the Gaussian noise from the condition image before it reaches the encoder's trainable copy."],
        why: "Retraining the large model on a few sketches would cause catastrophic forgetting. ControlNet freezes the U-Net, trains a copy of the encoder and joins it with 1×1 layers initialised to zero, which the gradients gradually adjust." } },
    { tag: "P4", q: "Con ControlNet a fuerza máxima, ¿está garantizado que la imagen cumpla el boceto?",
      o: ["No: mejora el control, pero no garantiza el cumplimiento exacto, así que hay que comprobarlo.",
          "Sí, porque con la fuerza al máximo la condición se impone píxel a píxel y la silueta coincide siempre con el boceto.",
          "Sí, siempre que la escala de CFG también esté al máximo y el prompt describa la misma forma.",
          "No, porque ControlNet solo controla el estilo y los colores de la imagen, nunca su forma."], a: 0,
      why: "Es una de las aclaraciones del profesorado. La silueta puede desviarse un poco, un material puede ser incoherente o un logotipo puede salir alterado.",
      en: { q: "With ControlNet at maximum strength, is the image guaranteed to match the sketch?",
        o: ["No: it improves control but doesn't guarantee an exact match, so the result has to be checked.",
            "Yes, because at maximum strength the condition is imposed pixel by pixel and the silhouette always matches the sketch.",
            "Yes, as long as the CFG scale is also at maximum and the prompt describes the same shape.",
            "No, because ControlNet only controls the image's style and colours, never its shape."],
        why: "It's one of the teaching staff's clarifications. The silhouette can drift a little, a material can be incoherent or a logo can come out altered." } },
    { tag: "P5", q: "Con «8,00» como respuesta de referencia, ¿qué puntuación ANLS obtiene la respuesta «3,00»?",
      o: ["0,75, porque solo cambia un carácter de cuatro, aunque sea el importe de otra línea.",
          "0, porque el importe es incorrecto y ANLS solo da puntos cuando la respuesta tiene el mismo significado que la referencia.",
          "0,25, porque la distancia normalizada es 1 entre 4.",
          "1, porque tiene el mismo formato que la referencia."], a: 0,
      why: "Distancia de Levenshtein 1, dividida por la longitud mayor (4) = 0,25; como es menor que 0,5, la puntuación es 1 − 0,25 = 0,75. Es la limitación que señala la wiki: la similitud textual puede premiar respuestas con un significado incorrecto.",
      en: { q: "With “8,00” as the reference answer, what ANLS score does the answer “3,00” get?",
        o: ["0.75, because only one character out of four changes, even though it's another line's amount.",
            "0, because the amount is wrong and ANLS only gives points when the answer means the same as the reference.",
            "0.25, because the normalised distance is 1 divided by 4.",
            "1, because it has the same format as the reference."],
        why: "Levenshtein distance 1, divided by the longer length (4) = 0.25; since that's below 0.5, the score is 1 − 0.25 = 0.75. That's the limitation the wiki points out: textual similarity can reward answers whose meaning is wrong." } },
    { tag: "P5", q: "¿Qué mide FID?",
      o: ["La distancia entre las características de un conjunto de imágenes reales y otro de generadas.",
          "La similitud coseno entre cada imagen generada y su prompt, calculada en el espacio compartido de CLIP.",
          "Si cada imagen generada respeta la silueta de su boceto, comparando sus bordes con la condición.",
          "El porcentaje de imágenes que aprueba un diseñador en una comparación por pares."], a: 0,
      why: "FID compara colecciones, no imágenes sueltas: el término de medias capta el realismo y el de covarianzas la diversidad, por ejemplo el colapso de modo. Menor es mejor. La similitud con el prompt es CLIPScore.",
      en: { q: "What does FID measure?",
        o: ["The distance between the features of a set of real images and a set of generated ones.",
            "The cosine similarity between each generated image and its prompt, computed in CLIP's shared space.",
            "Whether each generated image respects its sketch's silhouette, by comparing its edges with the condition.",
            "The percentage of images a designer approves in a pairwise comparison."],
        why: "FID compares collections, not individual images: the mean term captures realism and the covariance term diversity, for example mode collapse. Lower is better. Similarity to the prompt is CLIPScore." } },
    { tag: "P5", q: "Un modelo generativo tiene un FID excelente y un CLIPScore alto. ¿Qué falta antes de aprobar sus imágenes en una empresa?",
      o: ["Comprobar la geometría frente al boceto y una revisión humana con rúbricas de marca.",
          "Nada más: si las dos métricas automáticas son buenas, las imágenes ya cumplen el boceto, la marca y las licencias.",
          "Calcular también la puntuación ANLS sobre las imágenes generadas, que es la métrica que mide la fidelidad a la marca.",
          "Repetir el cálculo de FID con muchas más imágenes, porque con pocas el resultado no es fiable."], a: 0,
      why: "Las métricas automáticas no sustituyen la verificación. FID mide calidad global, CLIPScore la semántica y las comprobaciones estructurales la geometría, y la evaluación humana es el criterio definitivo para la aprobación comercial.",
      en: { q: "A generative model has an excellent FID and a high CLIPScore. What's still missing before its images are approved in a company?",
        o: ["Checking the geometry against the sketch, and human review with brand rubrics.",
            "Nothing else: if both automatic metrics are good, the images already meet the sketch, the brand and the licences.",
            "Also computing the ANLS score on the generated images, since that's the metric that measures brand fidelity.",
            "Recomputing FID with many more images, because with few images the result isn't reliable."],
        why: "Automatic metrics don't replace verification. FID measures overall quality, CLIPScore semantics and structural checks geometry, and human evaluation is the final criterion for commercial approval." } },
    { tag: "P6", q: "Una empresa de mobiliario genera unas 15.000 imágenes al mes de prototipos confidenciales y quiere entrenar un LoRA con su catálogo. ¿Qué despliegue encaja mejor según la wiki?",
      o: ["Infraestructura propia, siempre que haya personal técnico para mantenerla.",
          "API externa, porque el mantenimiento es nulo y el proveedor garantiza la confidencialidad de cualquier boceto que se suba.",
          "API externa, porque los modelos de pesos abiertos nunca permiten uso comercial ni entrenar un LoRA propio.",
          "Da igual, porque con ese volumen el coste, el control y la latencia son los mismos en los dos casos."], a: 0,
      why: "Confidencialidad, volumen y personalización empujan hacia lo local, pero exige inversión en GPU y un perfil técnico. Las ventajas dependen de las condiciones de cada organización.",
      en: { q: "A furniture company generates around 15,000 images a month of confidential prototypes and wants to train a LoRA on its catalogue. Which deployment fits best according to the wiki?",
        o: ["In-house infrastructure, provided there are technical staff to maintain it.",
            "An external API, because there's no maintenance and the provider guarantees the confidentiality of any uploaded sketch.",
            "An external API, because open-weight models never allow commercial use or training an in-house LoRA.",
            "It makes no difference, because at that volume cost, control and latency are the same either way."],
        why: "Confidentiality, volume and customisation push towards local, but it requires GPU investment and technical staff. The advantages depend on each organisation's circumstances." } },
    { tag: "P6", q: "¿Por qué hay que auditar la licencia de cada componente del flujo (modelo base, ControlNet, IP-Adapter y LoRA)?",
      o: ["Porque no todos los pesos abiertos permiten uso comercial sin restricciones.",
          "Porque el Reglamento europeo de IA prohíbe usar más de un componente a la vez.",
          "Porque los componentes con licencia abierta no se pueden ejecutar en local.",
          "Porque la licencia determina la VRAM que necesita cada componente."], a: 0,
      why: "Es uno de los riesgos legales de la wiki, junto con la propiedad intelectual, la privacidad y el secreto industrial, y la trazabilidad del contenido sintético.",
      en: { q: "Why does the licence of every component in the workflow (base model, ControlNet, IP-Adapter and LoRA) need auditing?",
        o: ["Because not all open weights allow unrestricted commercial use.",
            "Because the EU AI Act bans using more than one component at a time.",
            "Because openly licensed components can't run locally.",
            "Because the licence determines how much VRAM each component needs."],
        why: "It's one of the wiki's legal risks, alongside intellectual property, privacy and trade secrets, and the traceability of synthetic content." } },
    { tag: "P6", q: "¿Qué enfoque híbrido propone la wiki para el despliegue?",
      o: ["Modelos locales para los documentos con datos personales y API para los públicos o anonimizados.",
          "API propietaria para los documentos confidenciales, porque su seguridad es mayor, y modelos locales para los públicos.",
          "Alternar cada mes entre la API y los modelos locales para comparar costes y quedarse con el más barato.",
          "OCR en local para leer documentos y difusión por API para generar imágenes, sin necesidad de supervisión humana."], a: 0,
      why: "Si la privacidad es lo primero se prioriza lo local, pero hay que pesar la inversión en GPU, el mantenimiento, la latencia y la libertad para adaptar el modelo. En los dos casos se mantiene la supervisión humana.",
      en: { q: "What hybrid approach to deployment does the wiki propose?",
        o: ["Local models for documents with personal data, and APIs for public or anonymised ones.",
            "A proprietary API for confidential documents, because its security is higher, and local models for public ones.",
            "Switching between the API and local models every month to compare costs and keep the cheaper one.",
            "OCR run locally to read documents and diffusion through an API to generate images, with no need for human oversight."],
        why: "If privacy comes first, local is prioritised, but GPU investment, maintenance, latency and freedom to adapt the model all have to be weighed. In both cases human oversight stays in place." } }
  ];
  if (window.mountQuiz) window.mountQuiz($("#quiz-host"), Q, "pec2-s5-quiz-v1");
})();
