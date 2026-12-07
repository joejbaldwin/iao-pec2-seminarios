/* S6 · IA explicable y auditoría — widgets y test */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Idioma: ES (coma decimal, «76,4 %») o EN (punto decimal, "76.4%").
  const EN = () => document.documentElement.getAttribute("data-lang") === "en";
  const L = (es, en) => (EN() ? en : es);
  const onLang = (fn) => document.addEventListener("langchange", fn);
  const fmt = (v, d = 3) => { const s = v.toFixed(d); return EN() ? s : s.replace(".", ","); };
  const pct = (v, d = 1) => { const s = (v * 100).toFixed(d); return EN() ? s + "%" : s.replace(".", ",") + " %"; };
  const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const cssVar = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

  function onVisible(el, cb, th) {
    if (!el) return;
    if (!("IntersectionObserver" in window)) { cb(); return; }
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) { io.disconnect(); cb(); } });
    }, { threshold: th || 0.35 });
    io.observe(el);
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hex(c) {
    c = c.replace("#", "");
    if (c.length === 3) c = c.split("").map((x) => x + x).join("");
    const n = parseInt(c, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  // Mueve elementos con animación FLIP (posición inicial → final).
  function flipMove(els, mutate) {
    if (RM) { mutate(); return; }
    const first = els.map((e) => e.getBoundingClientRect());
    mutate();
    const moved = [];
    els.forEach((e, i) => {
      const b = e.getBoundingClientRect();
      const dx = first[i].left - b.left, dy = first[i].top - b.top;
      if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
        e.style.transition = "none";
        e.style.transform = `translate(${dx}px,${dy}px)`;
        moved.push(e);
      }
    });
    requestAnimationFrame(() => requestAnimationFrame(() => {
      moved.forEach((e, k) => {
        e.style.transition = `transform .75s cubic-bezier(.2,.8,.2,1) ${Math.min(k * 12, 300)}ms`;
        e.style.transform = "";
      });
    }));
  }
  function tween(el, to, show, dur = 650) {
    const from = parseFloat(el.dataset.v || to);
    el.dataset.v = to;
    if (RM || from === to) { el.textContent = show(to); return; }
    const t0 = performance.now();
    (function step(now) {
      const k = ease(clamp((now - t0) / dur));
      el.textContent = show(from + (to - from) * k);
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }

  /* ---------- 1. LIME: animación en canvas ---------- */
  function lime() {
    const box = $("#lime-box");
    if (!box) return;
    const cv = $("#lime-cv"), ctx = cv.getContext("2d"), steps = $$("#lime-steps li");
    const T = [0, 700, 2300, 3500, 4700, 6200];
    const B = (u) => 0.5 + 0.17 * Math.sin(2.1 * u + 0.5) + 0.07 * Math.sin(5.3 * u + 1.3);
    const f = (u, y) => 1 / (1 + Math.exp(-(y - B(u)) * 18));
    let W, H, U, bg, pts, line, X, start = 0, raf = 0, cur = 0;

    function solve3(A, b) {
      const M = A.map((r, i) => r.concat([b[i]]));
      for (let i = 0; i < 3; i++) {
        let p = i;
        for (let k = i + 1; k < 3; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k;
        [M[i], M[p]] = [M[p], M[i]];
        for (let k = i + 1; k < 3; k++) {
          const c = M[k][i] / M[i][i];
          for (let j = i; j < 4; j++) M[k][j] -= c * M[i][j];
        }
      }
      const x = [0, 0, 0];
      for (let i = 2; i >= 0; i--) {
        let s = M[i][3];
        for (let j = i + 1; j < 3; j++) s -= M[i][j] * x[j];
        x[i] = s / M[i][i];
      }
      return x;
    }

    function setup() {
      const r = cv.parentNode.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = r.width; H = r.height;
      if (W < 2 || H < 2) { W = 0; return; } // sin tamaño todavía (pestaña oculta): esperar al ResizeObserver
      U = W / H;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      X = { u: U * 0.5 }; X.y = B(X.u) - 0.05;
      const rnd = mulberry32(11);
      const g = () => { let u = 0; while (!u) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd()); };
      pts = [];
      let guard = 0;
      while (pts.length < 120 && guard++ < 3000) {
        const u = X.u + g() * 0.2, y = X.y + g() * 0.2;
        if (u < 0.02 || u > U - 0.02 || y < 0.03 || y > 0.97) continue;
        const d2 = (u - X.u) ** 2 + (y - X.y) ** 2;
        pts.push({ u, y, fx: f(u, y), w: Math.exp(-d2 / (2 * 0.08 * 0.08)), t: rnd() });
      }
      // mínimos cuadrados ponderados: g(u,y) = a + b·u + c·y
      const S = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], R = [0, 0, 0];
      pts.forEach((p) => {
        const v = [1, p.u, p.y];
        for (let i = 0; i < 3; i++) { R[i] += p.w * v[i] * p.fx; for (let j = 0; j < 3; j++) S[i][j] += p.w * v[i] * v[j]; }
      });
      line = solve3(S, R);
      // fondo: zonas del modelo f y su frontera real
      bg = document.createElement("canvas");
      bg.width = cv.width; bg.height = cv.height;
      const b = bg.getContext("2d");
      b.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cOk = hex(cssVar("--up-soft")), cNo = hex(cssVar("--down-soft")), st = 4;
      for (let x = 0; x < W; x += st) {
        for (let yy = 0; yy < H; yy += st) {
          const fv = f((x + st / 2) / H, 1 - (yy + st / 2) / H);
          b.fillStyle = `rgb(${cNo.map((c, k) => Math.round(c + (cOk[k] - c) * fv)).join(",")})`;
          b.fillRect(x, yy, st, st);
        }
      }
      b.beginPath();
      for (let x = 0; x <= W; x += 3) { const yb = (1 - B(x / H)) * H; x ? b.lineTo(x, yb) : b.moveTo(x, yb); }
      b.strokeStyle = cssVar("--muted"); b.lineWidth = 1.6; b.stroke();
      b.font = "600 12px system-ui,sans-serif"; b.fillStyle = cssVar("--muted");
      b.fillText(L("aprobar", "approve"), 10, 18);
      const dn = L("denegar", "deny");
      b.fillText(dn, W - b.measureText(dn).width - 10, H - 10);
    }

    function star(cx, cy, r) {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r;
        ctx.lineTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a));
      }
      ctx.closePath();
    }

    function draw(t) {
      cur = t;
      if (!W) return;
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(bg, 0, 0, W, H);
      const up = cssVar("--up"), down = cssVar("--down"), muted = cssVar("--muted"), surf = cssVar("--surface"), acc = cssVar("--accent");
      if (t >= T[1]) {
        const kw = ease(clamp((t - T[3]) / (T[4] - T[3])));
        pts.forEach((p) => {
          const a = clamp((t - (T[1] + p.t * (T[2] - T[1] - 300))) / 250);
          if (a <= 0) return;
          const kc = clamp((t - (T[2] + p.t * (T[3] - T[2] - 300))) / 250);
          const r = 3.2 + (2 + 9 * Math.sqrt(p.w) - 3.2) * kw;
          const al = a * (0.9 + (0.12 + 0.88 * p.w - 0.9) * kw);
          const px = p.u * H, py = (1 - p.y) * H;
          ctx.beginPath(); ctx.arc(px, py, r, 0, 2 * Math.PI);
          if (kc < 1) { ctx.globalAlpha = al * (1 - kc); ctx.fillStyle = muted; ctx.fill(); }
          if (kc > 0) { ctx.globalAlpha = al * kc; ctx.fillStyle = p.fx >= 0.5 ? up : down; ctx.fill(); }
          ctx.globalAlpha = al; ctx.strokeStyle = surf; ctx.lineWidth = 1; ctx.stroke();
        });
        ctx.globalAlpha = 1;
      }
      if (t >= T[4]) {
        const kl = ease(clamp((t - T[4]) / (T[5] - T[4] - 300)));
        const [a, b, c] = line;
        const yAt = (x) => (1 - (0.5 - a - b * (x / H)) / c) * H;
        ctx.save();
        ctx.beginPath(); ctx.rect(0, 0, W * kl, H); ctx.clip();
        ctx.setLineDash([8, 6]); ctx.lineWidth = 2.6; ctx.strokeStyle = acc;
        ctx.beginPath(); ctx.moveTo(0, yAt(0)); ctx.lineTo(W, yAt(W)); ctx.stroke();
        ctx.restore(); ctx.setLineDash([]);
        if (kl > 0.95) {
          const lx = Math.min(W - 24, X.u * H + W * 0.2), ly = Math.max(16, Math.min(H - 8, yAt(lx) - 8));
          ctx.font = "italic 700 17px Cambria,Georgia,serif"; ctx.fillStyle = acc; ctx.fillText("g", lx + 6, ly);
        }
      }
      const sx = X.u * H, sy = (1 - X.y) * H;
      const pulse = t < T[1] ? 1 + 0.18 * Math.sin(t / 80) : 1;
      star(sx, sy, 12 * pulse);
      ctx.fillStyle = acc; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = surf; ctx.stroke();
      ctx.font = "italic 700 17px Cambria,Georgia,serif"; ctx.fillStyle = cssVar("--text");
      ctx.fillText("x", sx + 13, sy - 9);
      const s = t < T[1] ? 0 : t < T[2] ? 1 : t < T[3] ? 2 : t < T[4] ? 3 : 4;
      const end = t >= T[5];
      steps.forEach((li, i) => {
        li.classList.toggle("on", i === s && !end);
        li.classList.toggle("done", i < s || end);
      });
    }

    function frame(now) {
      const t = now - start;
      draw(t);
      if (t < T[5] + 100) raf = requestAnimationFrame(frame);
    }
    function play() {
      cancelAnimationFrame(raf);
      if (RM) { draw(T[5] + 1); return; }
      start = performance.now();
      raf = requestAnimationFrame(frame);
    }
    setup(); draw(0);
    onVisible(box, play, 0.45);
    $("#lime-play").addEventListener("click", play);
    let pend = 0;
    const redo = () => { cancelAnimationFrame(pend); pend = requestAnimationFrame(() => { setup(); draw(cur); }); };
    if ("ResizeObserver" in window) new ResizeObserver(redo).observe(cv.parentNode);
    else addEventListener("resize", redo);
    document.addEventListener("themechange", () => setTimeout(redo, 30));
    onLang(redo);
  }

  /* ---------- 2. Fidelidad: g(x) cruza el umbral ---------- */
  function fidelity() {
    const el = $("#fid");
    onVisible(el, () => el.classList.add("go"), 0.6);
  }

  /* ---------- 3. Cascada SHAP ---------- */
  function waterfall() {
    const wf = $("#wf");
    if (!wf) return;
    const D = [
      ["Referencia φ₀", "Baseline φ₀", 0.7, "base"],
      ["Cuenta corriente (saldo negativo)", "Current account (overdrawn)", -0.144],
      ["Duración (36 meses)", "Duration (36 months)", -0.079],
      ["Importe", "Amount", 0.033],
      ["Finalidad", "Purpose", 0.033],
      ["Resto (13 variables)", "Other (13 variables)", -0.099],
      ["Puntuación f(x)", "Score f(x)", null, "end"]
    ];
    const AX = [0.4, 0.5, 0.6, 0.7];
    const lo = 0.38, hi = 0.74, DL = 0.6;
    const P = (v) => (((v - lo) / (hi - lo)) * 100).toFixed(2) + "%";
    let cum = 0.7, html = "";
    const run = [0.7], vals = [];
    D.forEach((r, i) => {
      const d = (i * DL).toFixed(2) + "s";
      let tr = `<div class="wf-t"><i class="wf-thr" style="left:${P(0.5)}"></i>`;
      let vcls = "";
      if (r[3] === "base") { tr += `<i class="wf-mark" style="left:${P(0.7)}"></i>`; vals.push(() => fmt(0.7)); vcls = " base"; }
      else if (r[3] === "end") { const c = cum; tr += `<i class="wf-link" style="left:${P(c)}"></i><i class="wf-mark end" style="left:${P(c)};--d:${d}"></i>`; vals.push(() => fmt(c)); vcls = " neg"; }
      else {
        const from = cum, to = cum + r[2], dv = r[2];
        tr += `<i class="wf-link" style="left:${P(from)}"></i><i class="wf-bar ${dv > 0 ? "up" : "down"}" style="left:${P(Math.min(from, to))};width:${((Math.abs(dv) / (hi - lo)) * 100).toFixed(2)}%;--d:${d}"></i>`;
        vals.push(() => (dv > 0 ? "+" : "−") + fmt(Math.abs(dv)));
        vcls = dv > 0 ? " pos" : " neg";
        cum = to; run.push(cum);
      }
      tr += "</div>";
      html += `<div class="wf-l${r[3] ? " strong" : ""}"></div>${tr}<div class="wf-v${vcls}" style="--d:${d}"></div>`;
    });
    html += `<div class="wf-axl"></div><div class="wf-axis">${AX.map((v) => `<span style="left:${P(v)}"${v === 0.5 ? ' class="thr"' : ""}></span>`).join("")}</div><div></div>`;
    wf.innerHTML = html;

    const runEl = $("#wf-run"), res = $("#wf-res");
    // Textos y números según el idioma (sin reiniciar la animación).
    function labels() {
      $$(".wf-l", wf).forEach((el, i) => { el.textContent = L(D[i][0], D[i][1]); });
      $$(".wf-v", wf).forEach((el, i) => { el.textContent = vals[i](); });
      $$(".wf-axis span", wf).forEach((el, i) => { el.textContent = fmt(AX[i], 2); });
      $(".wf-axl", wf).textContent = L("┆ umbral", "┆ threshold");
      runEl.textContent = fmt(parseFloat(runEl.dataset.v || 0.7));
    }
    labels();
    onLang(labels);
    let timers = [];
    function play() {
      timers.forEach(clearTimeout); timers = [];
      wf.classList.remove("in"); res.classList.remove("in");
      runEl.textContent = fmt(0.7); runEl.dataset.v = 0.7; runEl.className = "num";
      void wf.offsetWidth;
      wf.classList.add("in");
      if (RM) { runEl.dataset.v = cum; runEl.textContent = fmt(cum); res.classList.add("in"); runEl.classList.add("down"); return; }
      for (let i = 1; i < run.length; i++) {
        timers.push(setTimeout(() => {
          tween(runEl, run[i], (v) => fmt(v), 450);
          runEl.classList.toggle("down", run[i] < 0.5);
        }, i * DL * 1000 + 150));
      }
      timers.push(setTimeout(() => res.classList.add("in"), run.length * DL * 1000 + 300));
    }
    onVisible($("#wf-card"), play, 0.45);
    $("#wf-play").addEventListener("click", play);
  }

  /* ---------- 4. Media con signo vs media de |φ| ---------- */
  function absdemo() {
    const box = $("#absdemo");
    if (!box) return;
    const btns = $$(".seg .btn", box), res = $(".ad-res", box), v1 = $(".ad-v1", box), v2 = $(".ad-v2", box), msg = $("#ad-msg");
    let touched = false, mode = "signed";
    function set(m) {
      mode = m;
      const t = fmt(0.1, 2);
      btns.forEach((b) => b.classList.toggle("on", b.dataset.m === m));
      box.classList.toggle("abs", m === "abs");
      res.textContent = m === "abs" ? t : "0";
      v1.textContent = m === "abs" ? `|−${t}|` : `−${t}`;
      v2.textContent = `+${t}`;
      msg.innerHTML = m === "abs"
        ? L(`Con valores absolutos no se cancelan: <b>${t}</b> → la variable mueve la puntuación ${t} de media.`,
            `With absolute values nothing cancels: <b>${t}</b> → the variable moves the score by ${t} on average.`)
        : L("Los signos se cancelan: <b>0</b>. Parece que la variable no importa… pero movió las dos puntuaciones.",
            "The signs cancel out: <b>0</b>. The variable looks irrelevant… yet it moved both scores.");
    }
    set("signed");
    onLang(() => set(mode));
    btns.forEach((b) => b.addEventListener("click", () => { touched = true; set(b.dataset.m); }));
    onVisible(box, () => { if (!RM) setTimeout(() => { if (!touched) set("abs"); }, 2200); }, 0.6);
  }

  /* ---------- 5. Matriz de confusión con 250 puntos ---------- */
  function confusion() {
    const card = $("#cm-card");
    if (!card) return;
    const cells = { tp: $("#cm-tp"), fn: $("#cm-fn"), fp: $("#cm-fp"), tn: $("#cm-tn") };
    const all = [], fnD = [], tnD = [];
    const mk = (cls) => { const d = document.createElement("i"); d.className = "dot " + cls; all.push(d); return d; };
    for (let i = 0; i < 164; i++) cells.tp.appendChild(mk("fav"));
    for (let i = 0; i < 11; i++) { const d = mk("fav"); fnD.push(d); cells.fn.appendChild(d); }
    for (let i = 0; i < 48; i++) cells.fp.appendChild(mk("unf"));
    for (let i = 0; i < 27; i++) { const d = mk("unf"); tnD.push(d); cells.tn.appendChild(d); }
    const C = { model: { tp: 164, fn: 11, fp: 48, tn: 27 }, all: { tp: 175, fn: 0, fp: 75, tn: 0 } };
    let mode = "model";

    function size() {
      const inner = cells.tp.clientWidth - 16;
      const per = Math.max(1, Math.floor((inner + 3) / 10));
      const h0 = 38 + Math.ceil(175 / per) * 10, h1 = 38 + Math.ceil(75 / per) * 10;
      cells.tp.style.minHeight = cells.fn.style.minHeight = h0 + "px";
      cells.fp.style.minHeight = cells.tn.style.minHeight = h1 + "px";
    }
    function render() {
      const c = C[mode];
      Object.keys(c).forEach((k) => tween($(`[data-c="${k}"]`, card), c[k], (v) => Math.round(v)));
      const r1 = c.tp / 175, r0 = c.tn / 75;
      const M = { acc: (c.tp + c.tn) / 250, r1, r0, bal: (r1 + r0) / 2, cost: 5 * c.fp + c.fn };
      Object.keys(M).forEach((k) => tween($(`[data-m="${k}"]`, card), M[k], k === "cost" ? (v) => Math.round(v) : (v) => pct(v)));
    }
    function set(m) {
      if (m === mode) return;
      mode = m;
      $$(".seg .btn", card).forEach((b) => b.classList.toggle("on", b.dataset.mode === m));
      flipMove(all, () => {
        if (m === "all") { fnD.forEach((d) => cells.tp.appendChild(d)); tnD.forEach((d) => cells.fp.appendChild(d)); }
        else { fnD.forEach((d) => cells.fn.appendChild(d)); tnD.forEach((d) => cells.tn.appendChild(d)); }
      });
      render();
    }
    $$(".seg .btn", card).forEach((b) => b.addEventListener("click", () => set(b.dataset.mode)));
    size(); render();
    addEventListener("resize", size);
    onLang(render);
  }

  /* ---------- 6. Proxy, pirámide, red P6 ---------- */
  function simpleIn() {
    ["#proxy", "#aiact"].forEach((s) => { const el = $(s); onVisible(el, () => el.classList.add("in"), 0.4); });
  }

  /* ---------- 7. Laboratorio de equidad ---------- */
  function fairness() {
    const box = $("#lab");
    if (!box) return;
    const Z = { aap: $("#za-ap"), ade: $("#za-de"), bap: $("#zb-ap"), bde: $("#zb-de") };
    const svg = '<svg viewBox="0 0 20 24" aria-hidden="true"><circle cx="10" cy="6" r="4.6" fill="currentColor"/><path d="M1.8 23.5c0-5.2 3.7-9 8.2-9s8.2 3.8 8.2 9z" fill="currentColor"/></svg>';
    const mk = (y) => {
      const e = document.createElement("span");
      e.className = "person " + y; e.innerHTML = svg; e.dataset.y = y;
      return e;
    };
    const group = (nS, nI) => Array.from({ length: nS }, () => mk("s")).concat(Array.from({ length: nI }, () => mk("i")));
    const A = group(7, 3), B = group(4, 6), all = A.concat(B);
    const titles = () => all.forEach((e) => { e.title = e.dataset.y === "s" ? L("Paga (Y=1)", "Repays (Y=1)") : L("Impago (Y=0)", "Defaults (Y=0)"); });
    const SC = [
      { a: [7, 0], b: [4, 0],
        es: "Ni un solo error (TPR = 100 % y FPR = 0 % en los dos grupos) y aun así <b>DI = 0,57</b>: en B paga menos gente, así que se aprueba a menos. Cuando la solvencia real difiere, <b>paridad demográfica y exactitud chocan</b>.",
        en: "Not a single error (TPR = 100% and FPR = 0% in both groups), yet <b>DI = 0.57</b>: fewer people in B repay, so fewer are approved. When real creditworthiness differs, <b>demographic parity and accuracy clash</b>." },
      { a: [5, 0], b: [4, 1],
        es: "Paridad perfecta (50 % y 50 %, DI = 1), pero los errores se reparten distinto: en A se deniega a 2 que pagarían; en B se aprueba a 1 que no pagará. <b>Equalized Odds falla.</b>",
        en: "Perfect parity (50% and 50%, DI = 1), but the errors fall differently: in A, 2 people who would repay are denied; in B, 1 person who won't repay is approved. <b>Equalized Odds fails.</b>" },
      { a: [7, 1], b: [4, 0],
        es: "Todos los que pagan son aprobados en los dos grupos → <b>Equal Opportunity se cumple</b>. Pero en A también se aprueba a un impago (FPR 33 % vs 0 %) → <b>Equalized Odds no</b>. Y DI = 0,50.",
        en: "Everyone who repays is approved in both groups → <b>Equal Opportunity holds</b>. But in A one defaulter is also approved (FPR 33% vs 0%) → <b>Equalized Odds doesn't</b>. And DI = 0.50." }
    ];
    let cur = -1;
    function place(sc) {
      const put = (list, ap, de, nS, nI) => {
        list.filter((p) => p.dataset.y === "s").forEach((p, k) => (k < nS ? ap : de).appendChild(p));
        list.filter((p) => p.dataset.y === "i").forEach((p, k) => (k < nI ? ap : de).appendChild(p));
      };
      put(A, Z.aap, Z.ade, sc.a[0], sc.a[1]);
      put(B, Z.bap, Z.bde, sc.b[0], sc.b[1]);
    }
    const p0 = (v) => Math.round(v * 100) + L(" %", "%");
    const eq = (x, y) => Math.abs(x - y) < 1e-9;
    function set(i, animate, force) {
      if (i === cur && !force) return;
      cur = i;
      const sc = SC[i];
      $$(".lab-sc .btn", box).forEach((b) => b.classList.toggle("on", +b.dataset.s === i));
      if (animate) flipMove(all, () => place(sc)); else place(sc);
      const ra = (sc.a[0] + sc.a[1]) / 10, rb = (sc.b[0] + sc.b[1]) / 10;
      const ta = sc.a[0] / 7, tb = sc.b[0] / 4, fa = sc.a[1] / 3, fb = sc.b[1] / 6, di = rb / ra;
      $("#l-ra").textContent = p0(ra); $("#l-rb").textContent = p0(rb);
      $("#l-ta").textContent = p0(ta); $("#l-tb").textContent = p0(tb);
      $("#l-fa").textContent = p0(fa); $("#l-fb").textContent = p0(fb);
      const V = [
        [L("Paridad demográfica", "Demographic parity"), eq(ra, rb)],
        ["DI = " + fmt(di, 2), di >= 0.8],
        ["Equal Opportunity", eq(ta, tb)],
        ["Equalized Odds", eq(ta, tb) && eq(fa, fb)]
      ];
      $("#l-ver").innerHTML = V.map((v) => `<span class="vd ${v[1] ? "ok" : "no"}${animate ? " pop" : ""}">${v[1] ? "✓" : "✗"} ${v[0]}</span>`).join("");
      $("#l-msg").innerHTML = L(sc.es, sc.en);
    }
    $$(".lab-sc .btn", box).forEach((b) => b.addEventListener("click", () => set(+b.dataset.s, true)));
    titles(); set(0, false);
    onLang(() => { titles(); set(cur, false, true); });
  }

  /* ---------- 8. Red P6 ---------- */
  function network() {
    const card = $("#net");
    if (!card) return;
    const nodes = $$(".nd", card), spokes = $$(".edges path:not(.ring)", card), cap = $("#net-cap");
    const INFO = [
      ["<b>Explicabilidad · ¿por qué esta salida?</b>LIME, SHAP, contrafácticos. Da motivos concretos a quien supervisa y ayuda a buscar proxies. Sola no prueba causas ni equidad.",
       "<b>Explainability · why this output?</b>LIME, SHAP, counterfactuals. Gives concrete reasons to whoever oversees the system and helps hunt for proxies. On its own it proves neither causes nor fairness."],
      ["<b>Transparencia · ¿quién puede saber qué?</b>Información adaptada a cada audiencia (afectado, equipo interno, auditor). Se apoya en explicaciones y documentación.",
       "<b>Transparency · who gets to know what?</b>Information tailored to each audience (affected person, internal team, auditor). It relies on explanations and documentation."],
      ["<b>Documentación · ¿qué datos, qué modelo, qué límites?</b>Datasheets y Model Cards: trazabilidad y la evidencia que necesita el auditor.",
       "<b>Documentation · what data, what model, what limits?</b>Datasheets and Model Cards: traceability and the evidence the auditor needs."],
      ["<b>Supervisión humana · ¿quién decide y puede revocar?</b>Una persona cualificada usa explicaciones, métricas y documentación para avalar o revocar la decisión automática.",
       "<b>Human oversight · who decides and can override?</b>A qualified person uses explanations, metrics and documentation to confirm or override the automated decision."],
      ["<b>Equidad · ¿trata distinto a los grupos?</b>Se mide con métricas por grupo, no con explicaciones. Ningún indicador aislado basta; hace falta contexto.",
       "<b>Fairness · does it treat groups differently?</b>Measured with per-group metrics, not with explanations. No single indicator is enough; context is needed."]
    ];
    let auto = null, curK = 0;
    const set = (k) => {
      curK = k;
      nodes.forEach((n, i) => n.classList.toggle("on", i === k));
      spokes.forEach((p, i) => p.classList.toggle("hot", i === k));
      cap.innerHTML = L(INFO[k][0], INFO[k][1]);
    };
    onLang(() => set(curK));
    const stop = () => { if (auto) { clearInterval(auto); auto = null; } };
    nodes.forEach((n, i) => {
      n.addEventListener("click", () => { stop(); set(i); });
      n.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); stop(); set(i); } });
    });
    set(0);
    onVisible(card, () => {
      card.classList.add("in");
      if (RM) return;
      let k = 0, n = 0;
      auto = setInterval(() => { k = (k + 1) % 5; set(k); if (++n >= 5) stop(); }, 2600);
    }, 0.4);
  }

  /* ---------- 9. Test ---------- */
  const Q = [
    { tag: "P1", q: "¿Qué diferencia a un modelo interpretable de una explicación post hoc?",
      o: ["El interpretable se entiende por su propia estructura; la post hoc explica después la salida de un modelo complejo.",
          "El interpretable siempre rinde peor que un modelo complejo, por eso en banca siempre hay que añadirle explicaciones post hoc antes de desplegarlo.",
          "La explicación post hoc se calcula antes de entrenar el modelo.",
          "Ninguna: LIME convierte cualquier modelo en interpretable."],
      a: 0, why: "Una regresión logística pequeña o un árbol poco profundo se leen directamente (coeficientes, reglas). Un Random Forest necesita técnicas post hoc como LIME o SHAP. Más complejidad no garantiza más rendimiento." },
    { tag: "P1", q: "¿Por qué es importante la explicabilidad en un sistema de scoring crediticio?",
      o: ["Porque aumenta la exactitud del modelo.",
          "Para poder justificar y revisar decisiones de alto impacto y detectar sesgos aprendidos.",
          "Porque, una vez explicado, el modelo ya es equitativo y legal, de modo que se puede prescindir de auditorías y de supervisión humana.",
          "Porque permite eliminar el umbral de decisión."],
      a: 1, why: "Sin explicación no se puede justificar una denegación ni revisar si el modelo aprendió sesgos históricos. Pero explicar no garantiza ni equidad ni conformidad." },
    { tag: "P2", q: "Quieres saber por qué se denegó la solicitud de una persona concreta. ¿Qué tipo de explicación necesitas?",
      o: ["Local", "Global", "Una media de |SHAP| sobre todo el conjunto de prueba", "Una métrica de equidad entre grupos"],
      a: 0, why: "Local = un registro y una salida. Global = patrones del modelo en una población (p. ej. la media de |SHAP|)." },
    { tag: "P2", q: "¿Cómo genera LIME su explicación?",
      o: ["Reparte de forma exacta la salida del modelo entre las variables usando valores de Shapley sobre todas las coaliciones posibles.",
          "Perturba el caso, pondera las muestras por cercanía y ajusta un modelo lineal sencillo que imita al original.",
          "Reentrena el bosque quitando una variable cada vez.",
          "Lee las reglas internas de todos los árboles."],
      a: 1, why: "LIME crea un sustituto local g. Sus pesos son de g, no del bosque, y solo valen cerca del caso." },
    { tag: "P2", q: "El bosque da 0,444 a una solicitud (umbral 0,50) y el sustituto LIME da 0,510, con R² ponderado 0,422. ¿Qué haces?",
      o: ["Apruebo: LIME es más interpretable, así que su puntuación prevalece.",
          "Nada: un R² de 0,422 indica un ajuste perfecto.",
          "Mantengo la salida del bosque y uso el desacuerdo para desconfiar de la explicación.",
          "Sustituyo el bosque por el modelo de LIME como clasificador definitivo para todas las solicitudes futuras."],
      a: 2, why: "La decisión es la del modelo real, f(x). Que el sustituto cruce el umbral indica que es poco fiel cerca de este caso: sus barras se leen con cautela." },
    { tag: "P2", q: "¿Qué mide el R² ponderado de LIME?",
      o: ["Cuánto se parece el sustituto al modelo en las perturbaciones",
          "La exactitud del Random Forest",
          "La probabilidad de impago del cliente",
          "La equidad entre grupos"],
      a: 0, why: "Es una medida de fidelidad: 1 = imita perfecto; 0 = no mejora predecir la media; negativo = peor." },
    { tag: "P2 · cálculo", q: "Con φ₀ = 0,70 y contribuciones SHAP −0,15, −0,08, +0,05 y −0,04, ¿cuál es la puntuación y la decisión (umbral 0,50)?",
      o: ["0,92 → aprobada", "0,48 → denegada", "0,52 → aprobada", "0,70 → aprobada: la referencia no cambia"],
      a: 1, why: "Propiedad aditiva: f(x) = φ₀ + Σφᵢ = 0,70 − 0,15 − 0,08 + 0,05 − 0,04 = 0,48 < 0,50." },
    { tag: "P2", q: "¿Qué significa un valor SHAP de −0,144 para «cuenta corriente» en un registro?",
      o: ["Que si el cliente cambia de cuenta corriente, su puntuación subirá exactamente 0,144 y obtendrá el crédito.",
          "Que, en ese registro, baja la puntuación favorable 0,144 respecto a la referencia.",
          "Que el 14,4 % de los clientes se deniega por su cuenta corriente.",
          "Que la variable es poco importante porque es negativa."],
      a: 1, why: "Es una atribución dentro de la descomposición de ese registro. No es causal: no predice el efecto de cambiar la variable." },
    { tag: "P2 · cálculo", q: "Una variable tiene SHAP −0,10 en una solicitud y +0,10 en otra. ¿Cuál es su importancia global (media de |SHAP|)?",
      o: ["0: la variable no influye en el modelo", "0,20", "0,10", "−0,10"],
      a: 2, why: "(|−0,10| + |+0,10|) / 2 = 0,10. La media con signo daría 0 y ocultaría que la variable mueve las puntuaciones. La importancia global mide magnitud, no dirección." },
    { tag: "P2", q: "¿Qué afirmación sobre LIME y TreeSHAP es correcta?",
      o: ["LIME es exacto y TreeSHAP solo aproxima.",
          "Usados juntos y con varias semillas, demuestran qué variables causan el impago y garantizan una decisión equitativa.",
          "TreeSHAP reconstruye exactamente la salida del bosque; LIME solo la aproxima.",
          "Ninguno necesita una puntuación de referencia."],
      a: 2, why: "Con TreeSHAP se cumple f(x) = φ₀ + Σφᵢ. LIME es un sustituto cuya fidelidad hay que medir. Ninguno prueba causalidad ni equidad." },
    { tag: "Aclaración", q: "Según la aclaración del profesorado, ¿qué NO garantizan LIME y SHAP?",
      o: ["Información sobre qué variables pesan en una predicción concreta y en el comportamiento global del modelo.",
          "Relaciones causales ni decisiones equitativas.",
          "Una forma de orientar la revisión de un caso.",
          "Una aproximación o descomposición de la salida."],
      a: 1, why: "Ayudan a comprender el comportamiento del modelo, pero no demuestran causalidad ni garantizan equidad." },
    { tag: "P2", q: "¿Qué es una explicación contrafáctica?",
      o: ["El cambio mínimo y factible que cambiaría la decisión del modelo.",
          "La media de |SHAP| de cada variable.",
          "Un mapa de calor sobre una imagen (Grad-CAM).",
          "Un modelo lineal local entrenado sobre perturbaciones."],
      a: 0, why: "Ej.: «con otro importe y plazo coherentes, te aprobarían». Debe ser plausible y accionable. Grad-CAM es para imágenes; el modelo lineal local es LIME." },
    { tag: "P3", q: "Un banco elimina «sexo» y «edad» del modelo. ¿Por qué puede seguir habiendo sesgo?",
      o: ["Por variables proxy correlacionadas que los reconstruyen.",
          "Porque el Random Forest vuelve a añadir automáticamente las columnas eliminadas durante el entrenamiento.",
          "Porque eliminar columnas sube la exactitud.",
          "No puede haberlo: sin atributo sensible no hay discriminación."],
      a: 0, why: "Vivienda, historial laboral o código postal pueden correlacionar con el atributo protegido y reintroducir el sesgo de forma indirecta." },
    { tag: "P3", q: "¿Qué diferencia a Reweighing de la optimización de umbrales (ThresholdOptimizer)?",
      o: ["Los dos modifican los valores originales de los datos.",
          "Reweighing ajusta umbrales por grupo; ThresholdOptimizer reentrena el modelo.",
          "Reweighing actúa antes de entrenar (pesos de los ejemplos); la optimización de umbrales actúa después, sin tocar el modelo.",
          "Los dos eliminan el atributo sensible del conjunto de datos."],
      a: 2, why: "Pre-procesamiento: reponderar ejemplos. Post-procesamiento: umbrales por grupo bajo una restricción de equidad (p. ej. Equalized Odds)." },
    { tag: "P4 · cálculo", q: "Tasa de aprobación: 45 % en mujeres y 75 % en hombres. ¿Cómo se interpreta el Disparate Impact?",
      o: ["1,67 → el modelo favorece a las mujeres frente a los hombres", "0,60 → por debajo de 0,8: señal para investigar", "0,60 → prueba de discriminación ilegal", "0,30 → diferencia aceptable"],
      a: 1, why: "DI = 0,45 / 0,75 = 0,60. Por debajo de 0,8 es una señal orientativa que pide más análisis; no demuestra por sí sola discriminación." },
    { tag: "P4", q: "¿Qué diferencia a la paridad demográfica de Equalized Odds?",
      o: ["La paridad compara tasas de aprobación; Equalized Odds compara TPR y FPR teniendo en cuenta la realidad Y.",
          "Son la misma métrica con distinto nombre.",
          "La paridad exige igual TPR y Equalized Odds igual tasa de aprobación.",
          "Equalized Odds solo se puede calcular en modelos interpretables, mientras que la paridad demográfica sirve para cualquier modelo."],
      a: 0, why: "Paridad: P(Ŷ=1 | A) igual entre grupos, sin mirar Y. Equalized Odds: iguales tasas de verdaderos y falsos positivos. Solo TPR = Equal Opportunity." },
    { tag: "P4", q: "Un clasificador no comete ningún error. ¿Cumple siempre la paridad demográfica?",
      o: ["Sí: si no hay errores, cada grupo recibe exactamente la misma tasa de aprobación y el DI vale 1.",
          "No: si la solvencia real difiere entre grupos, sus tasas de aprobación también.",
          "Sí, siempre que el DI sea 0,8.",
          "No, porque también incumple Equalized Odds."],
      a: 1, why: "Un clasificador perfecto tiene TPR = 100 % y FPR = 0 % en todos los grupos (cumple Equalized Odds), pero aprueba a cada grupo según su solvencia real. Por eso las métricas pueden chocar." },
    { tag: "P4 · cálculo", q: "Un modelo tiene 76,4 % de exactitud pero solo detecta el 36 % de los clientes de riesgo. ¿Por qué merece revisión?",
      o: ["No la merece: supera el 70 % de aprobar a todos.",
          "Porque la exactitud balanceada siempre es mayor que la exactitud.",
          "La exactitud global oculta que falla con la clase de riesgo, cuyo error es el más caro.",
          "Porque exactitud y ROC-AUC deberían coincidir siempre en un modelo bien calibrado y aquí no lo hacen."],
      a: 2, why: "Exactitud balanceada = (93,7 + 36,0) / 2 ≈ 64,9 %. Aprobar a todos ya daría 70 % de exactitud (50 % balanceada). Y aprobar a quien no paga cuesta mucho más." },
    { tag: "P4", q: "En scoring crediticio (positivo = aprobar), ¿por qué suele pesar más un falso positivo que un falso negativo?",
      o: ["Porque un falso positivo significa denegar el crédito a un cliente solvente que sí lo habría devuelto.",
          "Porque es siempre el error más frecuente.",
          "Es aprobar a quien no devuelve: se pierde el capital, no solo los intereses.",
          "Porque la normativa prohíbe los falsos negativos."],
      a: 2, why: "FP = impago real (pérdida de capital). FN = cliente solvente perdido (coste de oportunidad)." },
    { tag: "P5", q: "¿Qué fases tiene una auditoría algorítmica completa?",
      o: ["Calcular la exactitud y el ROC-AUC en el conjunto de prueba.",
          "Datos, modelo/código y gobernanza e impacto.",
          "Entrenamiento, validación y despliegue, revisados por el mismo equipo que desarrolló el modelo.",
          "Generar explicaciones LIME y SHAP para todas las solicitudes."],
      a: 1, why: "Datos (procedencia, representatividad, proxies), modelo (rendimiento por grupo, equidad, robustez) y gobernanza (supervisión humana, documentación, cumplimiento). Debe ser independiente." },
    { tag: "P5", q: "Un auditor externo solo puede enviar solicitudes a la API y ver las respuestas. ¿Qué puede hacer?",
      o: ["Revisar la representatividad del dataset de entrenamiento.",
          "Inspeccionar el código fuente y los pesos del modelo.",
          "Medir diferencias entre grupos en las salidas, sin ver datos ni pipeline.",
          "Certificar la conformidad legal del sistema."],
      a: 2, why: "Es una auditoría de caja negra. La de caja blanca da acceso a código, datos y pesos (en entornos seguros), pero tampoco garantiza sola la conformidad." },
    { tag: "P5", q: "¿Qué documento describe el origen, la composición, la recogida y las limitaciones de un conjunto de datos?",
      o: ["Model Card", "Datasheet for Datasets", "Matriz de confusión", "Gráfico de fuerza (force plot) de SHAP"],
      a: 1, why: "Datasheet = ficha del dataset. Model Card = ficha del modelo: uso previsto, rendimiento desagregado por grupos, consideraciones éticas y advertencias." },
    { tag: "P6", q: "¿Qué relación hay entre explicabilidad, transparencia, equidad, documentación y supervisión humana?",
      o: ["La explicabilidad sustituye a las demás: si cada decisión lleva su explicación SHAP, ya queda revisada, documentada y libre de discriminación.",
          "Se complementan: cada una cubre algo que las otras no, y la auditoría las necesita todas.",
          "Equidad y documentación solo importan si el modelo es interpretable.",
          "Ninguna es necesaria si el modelo tiene alta exactitud."],
      a: 1, why: "Explicable ≠ justo ≠ conforme. Una atribución útil va acompañada de documentación, métricas de evaluación y una vía de revisión humana." },
    { tag: "P6", q: "En la transparencia escalonada, ¿qué recibe el cliente afectado?",
      o: ["Acceso completo al código y a los datos de entrenamiento.",
          "Los motivos principales de la decisión y qué cambios podrían revertirla.",
          "Los paneles SHAP internos en tiempo real.",
          "Nada, porque el secreto comercial lo impide."],
      a: 1, why: "Público: motivos + contrafácticos + Model Card simplificada, sin código ni pesos. Interno: paneles SHAP y métricas. Auditores/regulador: acceso completo bajo confidencialidad." },
    { tag: "P6", q: "¿Por qué Fairlearn o AIF360 no sustituyen la supervisión humana?",
      o: ["Porque no saben calcular el Disparate Impact.",
          "Miden diferencias numéricas en datos pasados, pero no valoran el contexto ni los casos nuevos.",
          "Porque solo funcionan con modelos de caja blanca y casi ningún banco da acceso al código fuente.",
          "Porque el Reglamento europeo de IA prohíbe usarlos en banca."],
      a: 1, why: "Las herramientas miden paridades; no deciden si una diferencia está justificada ni prevén situaciones fuera de distribución." }
  ];

  // Traducción al inglés: mismo orden de preguntas y de opciones (la respuesta correcta «a» es la misma).
  const QEN = [
    { q: "What distinguishes an interpretable model from a post hoc explanation?",
      o: ["The interpretable model is understood through its own structure; the post hoc one explains a complex model's output afterwards.",
          "The interpretable model always performs worse than a complex one, which is why in banking you must always add post hoc explanations before deploying it.",
          "The post hoc explanation is calculated before the model is trained.",
          "None: LIME turns any model into an interpretable one."],
      why: "A small logistic regression or a shallow tree can be read directly (coefficients, rules). A Random Forest needs post hoc techniques such as LIME or SHAP. More complexity doesn't guarantee better performance." },
    { q: "Why is explainability important in a credit-scoring system?",
      o: ["Because it increases the model's accuracy.",
          "To be able to justify and review high-impact decisions and detect learnt biases.",
          "Because once explained, the model is already fair and lawful, so audits and human oversight can be dropped.",
          "Because it lets you remove the decision threshold."],
      why: "Without an explanation you can't justify a denial or check whether the model learnt historical biases. But explaining guarantees neither fairness nor compliance." },
    { q: "You want to know why one specific person's application was denied. What kind of explanation do you need?",
      o: ["Local", "Global", "A mean of |SHAP| over the whole test set", "A fairness metric between groups"],
      why: "Local = one record and one output. Global = the model's patterns across a population (e.g. the mean of |SHAP|)." },
    { q: "How does LIME produce its explanation?",
      o: ["It splits the model's output exactly among the variables using Shapley values over every possible coalition.",
          "It perturbs the case, weights the samples by proximity and fits a simple linear model that imitates the original.",
          "It retrains the forest, removing one variable at a time.",
          "It reads the internal rules of every tree."],
      why: "LIME builds a local surrogate g. Its weights belong to g, not to the forest, and only hold near the case." },
    { q: "The forest gives an application 0.444 (threshold 0.50) and the LIME surrogate gives 0.510, with a weighted R² of 0.422. What do you do?",
      o: ["Approve: LIME is more interpretable, so its score takes precedence.",
          "Nothing: an R² of 0.422 means a perfect fit.",
          "Keep the forest's output and treat the disagreement as a reason to distrust the explanation.",
          "Replace the forest with LIME's model as the final classifier for all future applications."],
      why: "The decision is the real model's, f(x). The surrogate crossing the threshold shows it is unfaithful near this case: read its bars with caution." },
    { q: "What does LIME's weighted R² measure?",
      o: ["How closely the surrogate matches the model on the perturbations",
          "The Random Forest's accuracy",
          "The customer's probability of default",
          "Fairness between groups"],
      why: "It's a fidelity measure: 1 = perfect imitation; 0 = no better than predicting the mean; negative = worse." },
    { tag: "P2 · calculation", q: "With φ₀ = 0.70 and SHAP contributions −0.15, −0.08, +0.05 and −0.04, what is the score and the decision (threshold 0.50)?",
      o: ["0.92 → approved", "0.48 → denied", "0.52 → approved", "0.70 → approved: the baseline doesn't change"],
      why: "Additivity: f(x) = φ₀ + Σφᵢ = 0.70 − 0.15 − 0.08 + 0.05 − 0.04 = 0.48 < 0.50." },
    { q: "What does a SHAP value of −0.144 for “current account” mean in one record?",
      o: ["That if the customer changes current account, their score will rise by exactly 0.144 and they'll get the loan.",
          "That, in that record, it lowers the favourable score by 0.144 relative to the baseline.",
          "That 14.4% of customers are denied because of their current account.",
          "That the variable is unimportant because it is negative."],
      why: "It's an attribution within that record's breakdown. It isn't causal: it doesn't predict the effect of changing the variable." },
    { tag: "P2 · calculation", q: "A variable has SHAP −0.10 in one application and +0.10 in another. What is its global importance (mean of |SHAP|)?",
      o: ["0: the variable has no influence on the model", "0.20", "0.10", "−0.10"],
      why: "(|−0.10| + |+0.10|) / 2 = 0.10. The signed mean would be 0 and would hide that the variable moves the scores. Global importance measures magnitude, not direction." },
    { q: "Which statement about LIME and TreeSHAP is correct?",
      o: ["LIME is exact and TreeSHAP only approximates.",
          "Used together and with several seeds, they prove which variables cause default and guarantee a fair decision.",
          "TreeSHAP exactly rebuilds the forest's output; LIME only approximates it.",
          "Neither needs a baseline score."],
      why: "With TreeSHAP, f(x) = φ₀ + Σφᵢ holds. LIME is a surrogate whose fidelity has to be measured. Neither proves causality or fairness." },
    { tag: "Clarification", q: "According to the teaching staff's clarification, what do LIME and SHAP NOT guarantee?",
      o: ["Information about which variables matter in a specific prediction and in the model's global behaviour.",
          "Causal relationships or fair decisions.",
          "A way to guide the review of a case.",
          "An approximation or breakdown of the output."],
      why: "They help you understand how the model behaves, but they don't prove causality or guarantee fairness." },
    { q: "What is a counterfactual explanation?",
      o: ["The smallest feasible change that would flip the model's decision.",
          "The mean of |SHAP| for each variable.",
          "A heat map over an image (Grad-CAM).",
          "A local linear model trained on perturbations."],
      why: "E.g. “with a different, consistent amount and term, you'd be approved”. It must be plausible and actionable. Grad-CAM is for images; the local linear model is LIME." },
    { q: "A bank removes “sex” and “age” from the model. Why can there still be bias?",
      o: ["Because of correlated proxy variables that rebuild them.",
          "Because the Random Forest automatically adds the removed columns back in during training.",
          "Because removing columns raises accuracy.",
          "There can't be: without the sensitive attribute there is no discrimination."],
      why: "Housing, employment history or postcode can correlate with the protected attribute and bring the bias back indirectly." },
    { q: "What distinguishes Reweighing from threshold optimisation (ThresholdOptimizer)?",
      o: ["Both modify the original data values.",
          "Reweighing adjusts per-group thresholds; ThresholdOptimizer retrains the model.",
          "Reweighing acts before training (example weights); threshold optimisation acts afterwards, without touching the model.",
          "Both remove the sensitive attribute from the dataset."],
      why: "Pre-processing: reweight the examples. Post-processing: per-group thresholds under a fairness constraint (e.g. Equalized Odds)." },
    { tag: "P4 · calculation", q: "Approval rate: 45% for women and 75% for men. How do you interpret the Disparate Impact?",
      o: ["1.67 → the model favours women over men", "0.60 → below 0.8: a sign to investigate", "0.60 → proof of unlawful discrimination", "0.30 → an acceptable difference"],
      why: "DI = 0.45 / 0.75 = 0.60. Below 0.8 is a warning sign that calls for more analysis; on its own it doesn't prove discrimination." },
    { q: "What distinguishes demographic parity from Equalized Odds?",
      o: ["Parity compares approval rates; Equalized Odds compares TPR and FPR, taking reality Y into account.",
          "They're the same metric under different names.",
          "Parity requires equal TPR and Equalized Odds an equal approval rate.",
          "Equalized Odds can only be calculated for interpretable models, whereas demographic parity works for any model."],
      why: "Parity: equal P(Ŷ=1 | A) across groups, ignoring Y. Equalized Odds: equal true and false positive rates. TPR only = Equal Opportunity." },
    { q: "A classifier makes no errors at all. Does it always satisfy demographic parity?",
      o: ["Yes: with no errors, every group gets exactly the same approval rate and the DI is 1.",
          "No: if real creditworthiness differs between groups, so do their approval rates.",
          "Yes, as long as the DI is 0.8.",
          "No, because it also fails Equalized Odds."],
      why: "A perfect classifier has TPR = 100% and FPR = 0% in every group (it satisfies Equalized Odds), but approves each group according to its real creditworthiness. That's why the metrics can clash." },
    { tag: "P4 · calculation", q: "A model has 76.4% accuracy but only catches 36% of the risky customers. Why does it deserve a review?",
      o: ["It doesn't: it beats the 70% you get by approving everyone.",
          "Because balanced accuracy is always higher than accuracy.",
          "Overall accuracy hides that it fails on the risky class, whose errors are the most expensive.",
          "Because accuracy and ROC-AUC should always match in a well-calibrated model, and here they don't."],
      why: "Balanced accuracy = (93.7 + 36.0) / 2 ≈ 64.9%. Approving everyone would already give 70% accuracy (50% balanced). And approving someone who won't repay costs far more." },
    { q: "In credit scoring (positive = approve), why does a false positive usually weigh more than a false negative?",
      o: ["Because a false positive means denying credit to a creditworthy customer who would have repaid it.",
          "Because it's always the most frequent error.",
          "It means approving someone who won't repay: the capital is lost, not just the interest.",
          "Because regulations prohibit false negatives."],
      why: "FP = an actual default (loss of capital). FN = a creditworthy customer lost (opportunity cost)." },
    { q: "What phases does a complete algorithmic audit have?",
      o: ["Calculating accuracy and ROC-AUC on the test set.",
          "Data, model/code, and governance and impact.",
          "Training, validation and deployment, reviewed by the same team that built the model.",
          "Generating LIME and SHAP explanations for every application."],
      why: "Data (provenance, representativeness, proxies), model (performance by group, fairness, robustness) and governance (human oversight, documentation, compliance). It must be independent." },
    { q: "An external auditor can only send requests to the API and see the responses. What can they do?",
      o: ["Review how representative the training dataset is.",
          "Inspect the model's source code and weights.",
          "Measure differences between groups in the outputs, without seeing data or pipeline.",
          "Certify the system's legal compliance."],
      why: "This is a black-box audit. A white-box audit gives access to code, data and weights (in secure environments), but doesn't guarantee compliance on its own either." },
    { q: "Which document describes a dataset's origin, composition, collection and limitations?",
      o: ["Model Card", "Datasheet for Datasets", "Confusion matrix", "SHAP force plot"],
      why: "Datasheet = the dataset's fact sheet. Model Card = the model's fact sheet: intended use, performance broken down by group, ethical considerations and caveats." },
    { q: "How do explainability, transparency, fairness, documentation and human oversight relate?",
      o: ["Explainability replaces the others: if every decision comes with its SHAP explanation, it's already reviewed, documented and free of discrimination.",
          "They complement each other: each covers something the others don't, and an audit needs them all.",
          "Fairness and documentation only matter if the model is interpretable.",
          "None of them is needed if the model has high accuracy."],
      why: "Explainable ≠ fair ≠ compliant. A useful attribution comes with documentation, evaluation metrics and a route for human review." },
    { q: "In tiered transparency, what does the affected customer receive?",
      o: ["Full access to the code and training data.",
          "The main reasons for the decision and which changes could reverse it.",
          "The internal SHAP dashboards in real time.",
          "Nothing, because trade secrets prevent it."],
      why: "Public: reasons + counterfactuals + a simplified Model Card, with no code or weights. Internal: SHAP dashboards and metrics. Auditors/regulator: full access under confidentiality." },
    { q: "Why don't Fairlearn or AIF360 replace human oversight?",
      o: ["Because they can't calculate Disparate Impact.",
          "They measure numerical differences in past data, but don't weigh up context or new cases.",
          "Because they only work with white-box models and almost no bank gives access to its source code.",
          "Because the EU AI Act bans their use in banking."],
      why: "The tools measure parities; they don't decide whether a difference is justified or anticipate out-of-distribution situations." }
  ];
  QEN.forEach((e, i) => { Q[i].en = e; });

  lime();
  fidelity();
  waterfall();
  absdemo();
  confusion();
  simpleIn();
  fairness();
  network();
  if (window.mountQuiz) window.mountQuiz($("#quiz-host"), Q, "pec2-s6-quiz-v1");
})();
