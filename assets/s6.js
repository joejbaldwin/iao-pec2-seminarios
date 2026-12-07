/* S6 · IA explicable y auditoría — widgets y test */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fmt = (v, d = 3) => v.toFixed(d).replace(".", ",");
  const pct = (v, d = 1) => (v * 100).toFixed(d).replace(".", ",") + " %";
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
      W = r.width; H = r.height; U = W / H;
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
      b.fillText("aprobar", 10, 18);
      b.fillText("denegar", W - 62, H - 10);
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
      ["Referencia φ₀", 0.7, "base"],
      ["Cuenta corriente (saldo negativo)", -0.144],
      ["Duración (36 meses)", -0.079],
      ["Importe", 0.033],
      ["Finalidad", 0.033],
      ["Resto (13 variables)", -0.099],
      ["Puntuación f(x)", null, "end"]
    ];
    const lo = 0.38, hi = 0.74, DL = 0.6;
    const P = (v) => (((v - lo) / (hi - lo)) * 100).toFixed(2) + "%";
    let cum = 0.7, html = "";
    const run = [0.7];
    D.forEach((r, i) => {
      const d = (i * DL).toFixed(2) + "s";
      let tr = `<div class="wf-t"><i class="wf-thr" style="left:${P(0.5)}"></i>`;
      let val, vcls = "";
      if (r[2] === "base") { tr += `<i class="wf-mark" style="left:${P(0.7)}"></i>`; val = fmt(0.7); vcls = " base"; }
      else if (r[2] === "end") { tr += `<i class="wf-link" style="left:${P(cum)}"></i><i class="wf-mark end" style="left:${P(cum)};--d:${d}"></i>`; val = fmt(cum); vcls = " neg"; }
      else {
        const from = cum, to = cum + r[1];
        tr += `<i class="wf-link" style="left:${P(from)}"></i><i class="wf-bar ${r[1] > 0 ? "up" : "down"}" style="left:${P(Math.min(from, to))};width:${((Math.abs(r[1]) / (hi - lo)) * 100).toFixed(2)}%;--d:${d}"></i>`;
        val = (r[1] > 0 ? "+" : "−") + fmt(Math.abs(r[1]));
        vcls = r[1] > 0 ? " pos" : " neg";
        cum = to; run.push(cum);
      }
      tr += "</div>";
      html += `<div class="wf-l${r[2] ? " strong" : ""}">${r[0]}</div>${tr}<div class="wf-v${vcls}" style="--d:${d}">${val}</div>`;
    });
    html += `<div class="wf-axl">┆ umbral</div><div class="wf-axis">${[0.4, 0.5, 0.6, 0.7].map((v) => `<span style="left:${P(v)}"${v === 0.5 ? ' class="thr"' : ""}>${fmt(v, 2)}</span>`).join("")}</div><div></div>`;
    wf.innerHTML = html;

    const runEl = $("#wf-run"), res = $("#wf-res");
    let timers = [];
    function play() {
      timers.forEach(clearTimeout); timers = [];
      wf.classList.remove("in"); res.classList.remove("in");
      runEl.textContent = fmt(0.7); runEl.dataset.v = 0.7; runEl.className = "num";
      void wf.offsetWidth;
      wf.classList.add("in");
      if (RM) { runEl.textContent = fmt(cum); res.classList.add("in"); runEl.classList.add("down"); return; }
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
    const btns = $$(".seg .btn", box), res = $(".ad-res", box), v1 = $(".ad-v1", box), msg = $("#ad-msg");
    let touched = false;
    function set(m) {
      btns.forEach((b) => b.classList.toggle("on", b.dataset.m === m));
      box.classList.toggle("abs", m === "abs");
      res.textContent = m === "abs" ? "0,10" : "0";
      v1.textContent = m === "abs" ? "|−0,10|" : "−0,10";
      msg.innerHTML = m === "abs"
        ? "Con valores absolutos no se cancelan: <b>0,10</b> → la variable mueve la puntuación 0,10 de media."
        : "Los signos se cancelan: <b>0</b>. Parece que la variable no importa… pero movió las dos puntuaciones.";
    }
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
      e.title = y === "s" ? "Paga (Y=1)" : "Impago (Y=0)";
      return e;
    };
    const group = (nS, nI) => Array.from({ length: nS }, () => mk("s")).concat(Array.from({ length: nI }, () => mk("i")));
    const A = group(7, 3), B = group(4, 6), all = A.concat(B);
    const SC = [
      { a: [7, 0], b: [4, 0], msg: "Ni un solo error (TPR = 100 % y FPR = 0 % en los dos grupos) y aun así <b>DI = 0,57</b>: en B paga menos gente, así que se aprueba a menos. Cuando la solvencia real difiere, <b>paridad demográfica y exactitud chocan</b>." },
      { a: [5, 0], b: [4, 1], msg: "Paridad perfecta (50 % y 50 %, DI = 1), pero los errores se reparten distinto: en A se deniega a 2 que pagarían; en B se aprueba a 1 que no pagará. <b>Equalized Odds falla.</b>" },
      { a: [7, 1], b: [4, 0], msg: "Todos los que pagan son aprobados en los dos grupos → <b>Equal Opportunity se cumple</b>. Pero en A también se aprueba a un impago (FPR 33 % vs 0 %) → <b>Equalized Odds no</b>. Y DI = 0,50." }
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
    const p0 = (v) => Math.round(v * 100) + " %";
    const eq = (x, y) => Math.abs(x - y) < 1e-9;
    function set(i, animate) {
      if (i === cur) return;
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
        ["Paridad demográfica", eq(ra, rb)],
        ["DI = " + fmt(di, 2), di >= 0.8],
        ["Equal Opportunity", eq(ta, tb)],
        ["Equalized Odds", eq(ta, tb) && eq(fa, fb)]
      ];
      $("#l-ver").innerHTML = V.map((v) => `<span class="vd ${v[1] ? "ok" : "no"}${animate ? " pop" : ""}">${v[1] ? "✓" : "✗"} ${v[0]}</span>`).join("");
      $("#l-msg").innerHTML = sc.msg;
    }
    $$(".lab-sc .btn", box).forEach((b) => b.addEventListener("click", () => set(+b.dataset.s, true)));
    set(0, false);
  }

  /* ---------- 8. Red P6 ---------- */
  function network() {
    const card = $("#net");
    if (!card) return;
    const nodes = $$(".nd", card), spokes = $$(".edges path:not(.ring)", card), cap = $("#net-cap");
    const INFO = [
      "<b>Explicabilidad · ¿por qué esta salida?</b>LIME, SHAP, contrafácticos. Da motivos concretos a quien supervisa y ayuda a buscar proxies. Sola no prueba causas ni equidad.",
      "<b>Transparencia · ¿quién puede saber qué?</b>Información adaptada a cada audiencia (afectado, equipo interno, auditor). Se apoya en explicaciones y documentación.",
      "<b>Documentación · ¿qué datos, qué modelo, qué límites?</b>Datasheets y Model Cards: trazabilidad y la evidencia que necesita el auditor.",
      "<b>Supervisión humana · ¿quién decide y puede revocar?</b>Una persona cualificada usa explicaciones, métricas y documentación para avalar o revocar la decisión automática.",
      "<b>Equidad · ¿trata distinto a los grupos?</b>Se mide con métricas por grupo, no con explicaciones. Ningún indicador aislado basta; hace falta contexto."
    ];
    let auto = null;
    const set = (k) => {
      nodes.forEach((n, i) => n.classList.toggle("on", i === k));
      spokes.forEach((p, i) => p.classList.toggle("hot", i === k));
      cap.innerHTML = INFO[k];
    };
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
