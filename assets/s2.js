/* S2 · Robótica de enjambre y SMA deliberativos — widgets y test */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const EN = () => document.documentElement.getAttribute("data-lang") === "en";
  const L = (es, en) => (EN() ? en : es);
  const onLang = (fn) => document.addEventListener("langchange", fn);
  // Decimales: coma en ES, punto en EN. Porcentaje: «85 %» en ES, «85%» en EN.
  const fix = (v, d) => { const s = v.toFixed(d); return EN() ? s : s.replace(".", ","); };
  const pct = (v) => Math.round(v) + (EN() ? "%" : " %");
  const pill = (cls, txt) => '<span class="pill ' + cls + '">' + txt + "</span>";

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
  // Puntas de flecha por color (tamaño fijo, no escala con el grosor de la línea).
  function defs(pre) {
    return "<defs>" + ["a", "m", "k0", "k1", "k2", "k3", "up", "dn"].map((c) =>
      '<marker id="' + pre + "-" + c + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="mk-' + c + '"/></marker>').join("") + "</defs>";
  }

  // Estado inicial de la wiki: distancia a la estación (m), batería (%), espera hasta quedar libre (s).
  const ROB = [
    { id: "R1", d: 4, b: 85, w: 0, k: "k0" },
    { id: "R2", d: 40, b: 95, w: 0, k: "k1" },
    { id: "R3", d: 5, b: 90, w: 45, k: "k2" },
    { id: "R4", d: 4, b: 12, w: 0, k: "k3" }
  ];
  const MINB = 15;
  const cost = (r, wd, wb, wt, b) => wd * r.d + wb * (100 - (b == null ? r.b : b)) + wt * r.w;

  /* =========================================================
     01 · El mismo almacén con dos filosofías
     ========================================================= */
  (function warehouse() {
    const box = $("#wh"); if (!box) return;
    const svg = $("#wh-svg"), side = $("#wh-side");
    let mode = "sw";
    const S = { x: 80, y: 118 }, E = { x: 318, y: 118 }, C = { x: 24, y: 212 };
    const P = [{ x: 124, y: 82 }, { x: 262, y: 34 }, { x: 132, y: 150 }, { x: 46, y: 174 }];
    // posición de las etiquetas de cada robot [x, y, anclaje]
    const LB = [[138, 78, "start"], [248, 30, "end"], [146, 154, "start"], [60, 178, "start"]];
    function info(i) {
      return [L("4 m · 85 %", "4 m · 85%"), L("40 m · 95 %", "40 m · 95%"), L("5 m · ocupado 45 s", "5 m · busy 45 s"), L("12 % de batería", "12% battery")][i];
    }
    function second(i) {
      if (mode === "sw") return [L("reserva el paquete", "reserves the parcel"), L("no percibe la baliza", "can't sense the beacon"), L("ocupado: no acepta", "busy: won't accept"), L("va a cargar", "goes to charge")][i];
      return [L("oferta " + fix(6.5, 1) + " · gana", "bids " + fix(6.5, 1) + " · wins"), L("oferta " + fix(21.5, 1), "bids " + fix(21.5, 1)), L("oferta " + fix(14.5, 1), "bids " + fix(14.5, 1)), "Refuse"][i];
    }
    function draw() {
      let h = defs("wh");
      h += '<rect x="4" y="4" width="352" height="228" rx="12" class="wh-floor"/>';
      h += '<rect x="170" y="56" width="120" height="10" rx="3" class="wh-shelf"/><rect x="170" y="172" width="120" height="10" rx="3" class="wh-shelf"/>';
      if (mode === "sw") {
        h += '<circle cx="' + S.x + '" cy="' + S.y + '" r="86" class="wh-rng"/>';
        h += '<text x="' + S.x + '" y="26" class="wh-t mu" text-anchor="middle">' + L("alcance de la baliza (20 m)", "beacon range (20 m)") + "</text>";
      } else {
        P.forEach((p, i) => { h += '<line x1="' + S.x + '" y1="' + S.y + '" x2="' + p.x + '" y2="' + p.y + '" class="wh-msg' + (i === 0 ? " win" : "") + (i === 3 ? " ref" : "") + '"/>'; });
      }
      // ruta de R1: 4 m hasta la estación y 40 m hasta la entrega
      h += '<path d="M' + (S.x + 16) + " " + S.y + "H" + (E.x - 16) + '" class="wh-route" marker-end="url(#wh-k0)"/>';
      h += '<text x="200" y="111" class="wh-t k0" text-anchor="middle">' + L("ruta de R1: 4 + 40 = 44 m", "R1's route: 4 + 40 = 44 m") + "</text>";
      // estación, entrega y cargador
      h += '<rect x="' + (S.x - 14) + '" y="' + (S.y - 14) + '" width="28" height="28" rx="6" class="wh-st"/><path d="M' + (S.x - 6) + " " + (S.y - 2) + "h12v9h-12z M" + (S.x - 6) + " " + (S.y - 2) + "l6-5 6 5" + '" class="wh-ico"/>';
      h += '<text x="' + S.x + '" y="' + (S.y - 20) + '" class="wh-t b" text-anchor="middle">' + (mode === "sw" ? L("Estación", "Station") : L("Gestor", "Manager")) + "</text>";
      if (mode === "sw") h += '<rect x="' + (S.x - 19) + '" y="' + (S.y + 19) + '" width="38" height="16" rx="8" class="wh-badge"/><text x="' + S.x + '" y="' + (S.y + 31) + '" class="wh-t badge" text-anchor="middle">s = 1</text>';
      h += '<rect x="' + (E.x - 14) + '" y="' + (E.y - 14) + '" width="28" height="28" rx="6" class="wh-st"/><path d="M' + (E.x - 6) + " " + E.y + "l4 4 8-8" + '" class="wh-ico"/>';
      h += '<text x="' + E.x + '" y="' + (E.y - 20) + '" class="wh-t b" text-anchor="middle">' + L("Entrega", "Delivery") + "</text>";
      h += '<rect x="' + (C.x - 9) + '" y="' + (C.y - 7) + '" width="18" height="14" rx="3" class="wh-ch"/><path d="M' + (C.x + 1) + " " + (C.y - 5) + "l-4 6h4l-2 5 5-7h-4z" + '" class="wh-bolt"/>';
      h += '<text x="' + (C.x + 14) + '" y="' + (C.y + 4) + '" class="wh-t mu">' + L("cargador", "charger") + "</text>";
      if (mode === "sw") h += '<path d="M40 184 L30 200" class="wh-go" marker-end="url(#wh-k3)"/>';
      // robots
      ROB.forEach((r, i) => {
        const p = P[i], lb = LB[i];
        const dim = (mode === "sw" && i === 1) || (i === 3) ? " dim" : "";
        h += '<g class="wh-r' + dim + '"><circle cx="' + p.x + '" cy="' + p.y + '" r="10" class="rb ' + r.k + '"/><text x="' + p.x + '" y="' + (p.y + 3.2) + '" class="wh-id" text-anchor="middle">' + r.id + "</text></g>";
        h += '<text x="' + lb[0] + '" y="' + lb[1] + '" class="wh-t" text-anchor="' + lb[2] + '">' + info(i) + "</text>";
        const cls = i === 0 ? " up" : (mode === "cn" && i === 3) || (mode === "sw" && i === 1) ? " dn" : " mu";
        h += '<text x="' + lb[0] + '" y="' + (lb[1] + 13) + '" class="wh-t' + cls + '" text-anchor="' + lb[2] + '">' + second(i) + "</text>";
      });
      svg.innerHTML = h;
      const rows = mode === "sw"
        ? [[L("Quién se entera", "Who finds out"), L("Solo los robots a 20 m o menos de la baliza. R2, a 40 m, no percibe la tarea.", "Only robots within 20 m of the beacon. R2, 40 m away, doesn't sense the task.")],
           [L("Quién decide", "Who decides"), L("Cada robot libre, por su cuenta: R1 acepta con una probabilidad de 0,34 por segundo y reserva el paquete en la baliza.", "Each free robot, on its own: R1 accepts with a probability of 0.34 per second and reserves the parcel on the beacon.")]]
        : [[L("Quién se entera", "Who finds out"), L("Toda la flota a la que llega la convocatoria, también R2 a 40 m.", "The whole fleet the call reaches, including R2 40 m away.")],
           [L("Quién decide", "Who decides"), L("Un gestor temporal, el agente de la estación, que compara las ofertas y adjudica la tarea a R1.", "A temporary manager, the station's agent, which compares the bids and awards the task to R1.")]];
      side.innerHTML = rows.map((r) => '<div class="wh-row"><span class="lbl">' + r[0] + "</span><p>" + r[1] + "</p></div>").join("") +
        '<div class="wh-row"><span class="lbl">' + L("Mensajes entre robots", "Messages between robots") + '</span><p class="wh-n"><b class="num">' + (mode === "sw" ? "0" : "12") + "</b> " +
        (mode === "sw" ? L("la información está en el entorno", "the information is in the environment") : L("(9 con difusión) viajan por la red", "(9 with broadcast) travel over the network")) + "</p></div>";
    }
    seg($("#wh-mode"), "data-m", (v) => { mode = v; draw(); });
    draw(); onLang(draw);
  })();

  /* =========================================================
     02 · El umbral de respuesta
     ========================================================= */
  (function threshold() {
    const box = $("#thr"); if (!box) return;
    const svg = $("#thr-svg"), sIn = $("#thr-s"), dIn = $("#thr-d"), out = $("#thr-out");
    const X0 = 36, X1 = 288, Y0 = 150, Y1 = 14, SM = 6;
    const xs = (s) => X0 + (s / SM) * (X1 - X0), ys = (p) => Y0 - p * (Y0 - Y1);
    const prob = (s, th) => (s * s) / (s * s + th * th);
    const curve = (th) => { let d = ""; for (let i = 0; i <= 60; i++) { const s = (i / 60) * SM; d += (i ? "L" : "M") + xs(s).toFixed(1) + " " + ys(prob(s, th)).toFixed(1); } return d; };
    function draw() {
      const s = +sIn.value, d = +dIn.value, inR = d <= 20, th = 1 + d / 10, p = inR && s > 0 ? prob(s, th) : 0;
      $("#thr-sv").textContent = s; $("#thr-dv").textContent = d + " m";
      let h = "";
      [0, 0.5, 1].forEach((v) => { h += '<line x1="' + X0 + '" x2="' + X1 + '" y1="' + ys(v) + '" y2="' + ys(v) + '" class="thr-g' + (v === 0.5 ? " half" : "") + '"/><text x="' + (X0 - 6) + '" y="' + (ys(v) + 3.5) + '" class="thr-ax" text-anchor="end">' + fix(v, v === 0.5 ? 1 : 0) + "</text>"; });
      for (let i = 0; i <= SM; i++) h += '<text x="' + xs(i) + '" y="' + (Y0 + 14) + '" class="thr-ax" text-anchor="middle">' + i + "</text>";
      h += '<text x="' + ((X0 + X1) / 2) + '" y="' + (Y0 + 28) + '" class="thr-ax" text-anchor="middle">' + L("paquetes sin reservar (s)", "unreserved parcels (s)") + "</text>";
      h += '<text x="10" y="' + ((Y0 + Y1) / 2) + '" class="thr-ax" text-anchor="middle" transform="rotate(-90 10 ' + ((Y0 + Y1) / 2) + ')">' + L("probabilidad por segundo", "probability per second") + "</text>";
      // curvas de referencia: robot cercano (4 m) y en el borde del alcance (20 m)
      [[4, L("a 4 m", "4 m away")], [20, L("a 20 m", "20 m away")]].forEach((r) => {
        const t = 1 + r[0] / 10, yl = ys(prob(SM, t));
        h += '<path d="' + curve(t) + '" class="thr-ref"/><text x="' + (X1 + 2) + '" y="' + (yl + (r[0] === 4 ? -3 : 9)) + '" class="thr-ax" text-anchor="end">' + r[1] + "</text>";
      });
      if (inR) {
        h += '<path d="' + curve(th) + '" class="thr-cur"/>';
        if (th <= SM) h += '<line x1="' + xs(th) + '" x2="' + xs(th) + '" y1="' + ys(0.5) + '" y2="' + Y0 + '" class="thr-th"/><text x="' + (xs(th) + 4) + '" y="' + (Y0 - 5) + '" class="thr-ax acc">s = θ</text>';
      }
      h += '<circle cx="' + xs(s) + '" cy="' + ys(p) + '" r="6" class="thr-dot' + (inR ? "" : " off") + '"/>';
      svg.innerHTML = h;
      let msg;
      if (!inR) msg = L("A " + d + " m el robot no percibe la baliza, así que no se entera de la tarea aunque se acumulen paquetes: es lo que le pasa a R2 en el pico de demanda.", "At " + d + " m the robot can't sense the beacon, so it doesn't learn about the task however many parcels pile up: that's what happens to R2 in the demand peak.");
      else if (s === 0) msg = L("Sin paquetes no hay estímulo y ningún robot acude.", "With no parcels there's no stimulus and no robot comes.");
      else if (p >= 0.5) msg = L("La demanda ya alcanza el umbral, así que el robot acepta casi enseguida.", "Demand has reached the threshold, so the robot accepts almost at once.");
      else msg = L("La demanda todavía no alcanza el umbral, así que el robot tarda unos segundos en decidirse, y si hay otro libre más cerca, probablemente se le adelante.", "Demand hasn't reached the threshold yet, so the robot takes a few seconds to decide, and if another free robot is closer, it will probably get there first.");
      out.innerHTML =
        '<div class="thr-k"><span>' + L("Umbral θ", "Threshold θ") + "</span><b class=\"num\">" + (inR ? fix(th, 1) : "—") + "</b></div>" +
        '<div class="thr-k"><span>' + L("Probabilidad por segundo", "Probability per second") + "</span><b class=\"num\">" + fix(p, 2) + "</b></div>" +
        '<div class="thr-k"><span>' + L("Tiempo medio hasta aceptar", "Average time to accept") + "</span><b class=\"num\">" + (p > 0 ? "≈ " + Math.max(1, Math.round(1 / p)) + " s" : "—") + "</b></div>" +
        '<p class="msg">' + msg + "</p>";
    }
    seg($("#thr-pre"), "data-s", (v, b) => { sIn.value = v; dIn.value = b.getAttribute("data-d"); draw(); });
    const clear = () => $$("#thr-pre .btn").forEach((x) => { x.classList.remove("on"); x.setAttribute("aria-pressed", "false"); });
    [sIn, dIn].forEach((el) => el.addEventListener("input", () => { clear(); draw(); }));
    draw(); onLang(draw);
  })();

  /* =========================================================
     03 · El razonamiento BDI de cada robot
     ========================================================= */
  (function bdi() {
    const box = $("#bdi-w"); if (!box) return;
    const bIn = $("#bdi-b"), cols = $("#bdi-cols"), rep = $("#bdi-rep");
    let ri = 0;
    const item = (txt, cls) => '<li class="' + (cls || "") + '">' + txt + "</li>";
    function draw() {
      const r = ROB[ri], b = +bIn.value, low = b < MINB, busy = r.w > 0;
      $("#bdi-bv").textContent = pct(b);
      const B = [
        L("Estoy a " + r.d + " m de la estación.", "I'm " + r.d + " m from the station."),
        L("Mi batería está al " + pct(b) + (low ? ", por debajo del mínimo del 15 %." : "."), "My battery is at " + pct(b) + (low ? ", below the 15% minimum." : ".")),
        busy ? L("Estoy ocupado 45 s más.", "I'm busy for another 45 s.") : L("Estoy libre.", "I'm free."),
        L("Hay un paquete esperando en la estación.", "There's a parcel waiting at the station.")
      ];
      const D = [];
      D.push(item(L("Transportar el paquete", "Transport the parcel"), low ? "drop" : "keep"));
      if (busy) D.push(item(L("Terminar mi tarea actual", "Finish my current task"), "keep"));
      D.push(item(L("Recargar la batería", "Recharge the battery"), low ? "keep" : "drop"));
      const I = low ? L("Ir al cargador ahora y no aceptar tareas.", "Go to the charger now and accept no tasks.")
        : busy ? L("Terminar la tarea actual y después recoger el paquete, si se lo adjudican.", "Finish the current task and then collect the parcel, if it's awarded to me.")
          : L("Recoger el paquete y llevarlo a la entrega, si se lo adjudican.", "Collect the parcel and take it to delivery, if it's awarded to me.");
      cols.innerHTML =
        '<div class="bdi-c"><h5>' + L("Creencias", "Beliefs") + " <small>" + L("lo que sabe", "what it knows") + "</small></h5><ul>" + B.map((x, i) => item(x, i === 1 && low ? "warnb" : "")).join("") + "</ul></div>" +
        '<div class="bdi-ar" aria-hidden="true">›</div>' +
        '<div class="bdi-c"><h5>' + L("Deseos", "Desires") + " <small>" + L("metas posibles", "possible goals") + "</small></h5><ul>" + D.join("") + "</ul></div>" +
        '<div class="bdi-ar" aria-hidden="true">›</div>' +
        '<div class="bdi-c bdi-i"><h5>' + L("Intención", "Intention") + " <small>" + L("a lo que se compromete", "what it commits to") + "</small></h5><p>" + I + "</p></div>";
      if (low) {
        rep.innerHTML = L("Responde al gestor: ", "Replies to the manager: ") + pill("no", "Refuse") + " " + L("batería crítica, así que no oferta.", "critical battery, so it doesn't bid.");
      } else {
        const c = cost(r, 0.5, 0.3, 0.2, b);
        rep.innerHTML = L("Responde al gestor: ", "Replies to the manager: ") + pill("ok", "Propose · " + fix(c, 1)) + ' <span class="bdi-f">= 0,5 · ' + r.d + " + 0,3 · " + (100 - b) + " + 0,2 · " + r.w + "</span>";
        if (EN()) rep.querySelector(".bdi-f").textContent = "= 0.5 · " + r.d + " + 0.3 · " + (100 - b) + " + 0.2 · " + r.w;
      }
    }
    seg($("#bdi-r"), "data-r", (v) => { ri = +v; bIn.value = ROB[ri].b; draw(); });
    bIn.addEventListener("input", draw);
    draw(); onLang(draw);
  })();

  /* =========================================================
     04a · La licitación en cuatro fases (diagrama de secuencia)
     ========================================================= */
  (function sequence() {
    const box = $("#seq"); if (!box) return;
    const svg = $("#seq-svg"), msg = $("#seq-msg");
    let ph = 1, net = "uni";
    const X = { G: 36, R1: 120, R2: 178, R3: 236, R4: 294 };
    const K = { R1: "k0", R2: "k1", R3: "k2", R4: "k3" };
    function list() {
      const m = [];
      if (net === "bc") m.push({ p: 1, f: "G", t: "R4", l: L("CFP por difusión", "CFP by broadcast"), bc: true });
      else ["R1", "R2", "R3", "R4"].forEach((r) => m.push({ p: 1, f: "G", t: r, l: "CFP" }));
      m.push({ p: 2, f: "R1", t: "G", l: "Propose " + fix(6.5, 1) });
      m.push({ p: 2, f: "R2", t: "G", l: "Propose " + fix(21.5, 1) });
      m.push({ p: 2, f: "R3", t: "G", l: "Propose " + fix(14.5, 1) });
      m.push({ p: 2, f: "R4", t: "G", l: "Refuse", c: "dn" });
      m.push({ p: 3, f: "G", t: "R1", l: "Accept-Proposal", c: "up" });
      m.push({ p: 3, f: "G", t: "R2", l: "Reject-Proposal" });
      m.push({ p: 3, f: "G", t: "R3", l: "Reject-Proposal" });
      m.push({ p: 4, f: "R1", t: "G", l: "Inform-Done", c: "up" });
      return m;
    }
    function draw() {
      const m = list();
      let h = defs("sq"), y = 50, last = 0;
      // cabeceras y líneas de vida
      Object.keys(X).forEach((k) => {
        const w = k === "G" ? 56 : 34, cls = k === "G" ? "g" : K[k];
        h += '<rect x="' + (X[k] - w / 2) + '" y="8" width="' + w + '" height="20" rx="6" class="sq-h ' + cls + '"/><text x="' + X[k] + '" y="22" class="sq-ht' + (k === "G" ? " g" : "") + '" text-anchor="middle">' + (k === "G" ? L("Gestor", "Manager") : k) + "</text>";
        h += '<line x1="' + X[k] + '" x2="' + X[k] + '" y1="28" y2="242" class="sq-life"/>';
      });
      let band = "";
      m.forEach((s, i) => {
        if (s.p !== last) { if (last) y += 6; last = s.p; }
        s.y = y; y += 15;
      });
      // bandas de fase
      [1, 2, 3, 4].forEach((p) => {
        const r = m.filter((s) => s.p === p); if (!r.length) return;
        const y0 = r[0].y - 9, y1 = r[r.length - 1].y + 5;
        band += '<rect x="2" y="' + y0 + '" width="336" height="' + (y1 - y0) + '" rx="5" class="sq-band' + (p === ph ? " on" : "") + (p > ph ? " fut" : "") + '"/><text x="9" y="' + ((y0 + y1) / 2 + 3.5) + '" class="sq-pn" text-anchor="middle">' + p + "</text>";
      });
      h = h.replace("<line", band + "<line");
      m.forEach((s) => {
        if (s.p > ph) return;
        const x1 = X[s.f], x2 = X[s.t], dir = x2 > x1 ? 1 : -1, st = s.p < ph ? " old" : " cur";
        const col = s.c || "m";
        h += '<line x1="' + (x1 + dir * 2) + '" x2="' + (x2 - dir * 3) + '" y1="' + s.y + '" y2="' + s.y + '" class="sq-m ' + col + st + '" marker-end="url(#sq-' + col + ')"/>';
        if (s.bc) ["R1", "R2", "R3"].forEach((r) => { h += '<circle cx="' + X[r] + '" cy="' + s.y + '" r="2.6" class="sq-dot' + st + '"/>'; });
        const mx = s.bc ? (X.R1 + X.R2) / 2 : (x1 + x2) / 2, tw = s.l.length * 4.6 + 8;
        h += '<rect x="' + (mx - tw / 2) + '" y="' + (s.y - 11) + '" width="' + tw + '" height="10" rx="3" class="sq-lb' + st + '"/><text x="' + mx + '" y="' + (s.y - 3) + '" class="sq-t ' + col + st + '" text-anchor="middle">' + s.l + "</text>";
      });
      svg.innerHTML = h;
      const n = m.filter((s) => s.p <= ph).length, tot = m.length;
      const T = [
        L("<b>Fase 1 · Convocatoria.</b> El gestor de la estación anuncia la tarea (CFP): recoger el paquete y llevarlo a la entrega. ", "<b>Phase 1 · Call for proposals.</b> The station's manager announces the task (CFP): collect the parcel and take it to delivery. ") +
          (net === "bc" ? L("Con difusión basta un solo envío para toda la flota.", "With broadcast a single send reaches the whole fleet.") : L("Punto a punto hace falta un mensaje por robot.", "Point to point it takes one message per robot.")),
        L("<b>Fase 2 · Ofertas.</b> Cada robot calcula su coste con sus creencias y responde: R1 oferta 6,5, R3 14,5 porque le penalizan los 45 s de espera, R2 21,5 porque está a 40 m, y R4 rechaza porque su batería está por debajo del 15 %.", "<b>Phase 2 · Bids.</b> Each robot works out its cost from its beliefs and replies: R1 bids 6.5, R3 14.5 because the 45 s wait counts against it, R2 21.5 because it's 40 m away, and R4 refuses because its battery is below 15%."),
        L("<b>Fase 3 · Adjudicación.</b> El gestor elige el menor coste y envía Accept-Proposal a R1 y Reject-Proposal a R2 y R3. R4 ya había rechazado, así que no recibe respuesta.", "<b>Phase 3 · Award.</b> The manager picks the lowest cost and sends Accept-Proposal to R1 and Reject-Proposal to R2 and R3. R4 had already refused, so it gets no reply."),
        L("<b>Fase 4 · Fin.</b> R1 entrega el paquete y lo confirma con Inform-Done. Con N robots y P ofertas son 2N + P + 1 mensajes, así que el tráfico crece con el tamaño de la flota y, con cientos de robots negociando a la vez, la red se convierte en el cuello de botella.", "<b>Phase 4 · Done.</b> R1 delivers the parcel and confirms it with Inform-Done. With N robots and P bids it's 2N + P + 1 messages, so traffic grows with fleet size and, with hundreds of robots negotiating at once, the network becomes the bottleneck.")
      ];
      msg.innerHTML = T[ph - 1] + ' <span class="sq-n">' + L("Mensajes", "Messages") + ": <b class=\"num\">" + n + "</b> " + L("de", "of") + " " + tot + "</span>";
    }
    seg($("#seq-ph"), "data-p", (v) => { ph = +v; draw(); });
    seg($("#seq-net"), "data-n", (v) => { net = v; draw(); });
    draw(); onLang(draw);
  })();

  /* =========================================================
     04b · Los criterios deciden quién gana
     ========================================================= */
  (function criteria() {
    const box = $("#cost"); if (!box) return;
    const dIn = $("#cost-d"), bIn = $("#cost-b"), tIn = $("#cost-t"), bars = $("#cost-bars"), msg = $("#cost-msg");
    function draw() {
      const wd = +dIn.value, wb = +bIn.value, wt = +tIn.value;
      $("#cost-dv").textContent = fix(wd, 1); $("#cost-bv").textContent = fix(wb, 1); $("#cost-tv").textContent = fix(wt, 1);
      const bid = ROB.slice(0, 3).map((r) => ({ r: r, p: [wd * r.d, wb * (100 - r.b), wt * r.w] }));
      bid.forEach((x) => { x.c = x.p[0] + x.p[1] + x.p[2]; });
      const max = Math.max(1, ...bid.map((x) => x.c)), min = Math.min(...bid.map((x) => x.c));
      const zero = wd + wb + wt === 0, wins = bid.filter((x) => Math.abs(x.c - min) < 1e-9);
      let h = bid.map((x) => {
        const win = !zero && wins.length === 1 && wins[0] === x;
        return '<div class="cb' + (win ? " win" : "") + '"><span class="cb-n"><i class="rb-d ' + x.r.k + '"></i>' + x.r.id + (win ? ' <span class="pill ok">' + L("gana", "wins") + "</span>" : "") + ' <small>' + x.r.d + " m · " + pct(x.r.b) + (x.r.w ? " · " + L("espera 45 s", "waits 45 s") : "") + "</small></span>" +
          '<span class="cb-t">' + x.p.map((v, j) => '<i class="cb-s s' + j + '" style="width:' + (v / max * 100).toFixed(2) + '%"></i>').join("") + "</span>" +
          '<b class="num">' + fix(x.c, 1) + "</b></div>";
      }).join("");
      h += '<div class="cb off"><span class="cb-n"><i class="rb-d k3"></i>R4 <small>4 m · 12 %</small></span><span class="cb-t cb-ref">Refuse · ' + L("batería por debajo del 15 %", "battery below 15%") + "</span><b></b></div>";
      bars.innerHTML = h;
      let t;
      if (zero) t = L("Con todos los pesos a cero todas las ofertas valen lo mismo y el gestor no tiene con qué decidir: los criterios son los que dan sentido a la licitación.", "With every weight at zero all bids are worth the same and the manager has nothing to decide with: the criteria are what give the tender its meaning.");
      else if (wins.length > 1) t = L("Empate: con estos pesos dos ofertas cuestan lo mismo y el gestor necesita una regla de desempate.", "A tie: with these weights two bids cost the same and the manager needs a tie-break rule.");
      else if (wins[0].r.id === "R1") t = L("Gana R1, que está cerca, libre y con batería de sobra.", "R1 wins, being close, free and with plenty of battery.");
      else if (wins[0].r.id === "R3") t = L("Gana R3, que está a 5 m pero no quedará libre hasta dentro de 45 s: si la espera apenas pesa, el paquete se queda esperando aunque R1 esté libre al lado.", "R3 wins, which is 5 m away but won't be free for another 45 s: if waiting barely counts, the parcel sits there even though R1 is free right next to it.");
      else t = L("Gana R2, a 40 m: si la distancia apenas pesa, decide su batería, y el paquete tarda mucho más en recogerse.", "R2 wins, 40 m away: if distance barely counts, its battery decides, and the parcel takes much longer to collect.");
      msg.textContent = t;
    }
    [dIn, bIn, tIn].forEach((el) => el.addEventListener("input", draw));
    $("#cost-reset").addEventListener("click", () => { dIn.value = 0.5; bIn.value = 0.3; tIn.value = 0.2; draw(); });
    draw(); onLang(draw);
  })();

  /* =========================================================
     04c · Reparto voraz frente a reparto global
     ========================================================= */
  (function greedy() {
    const box = $("#gr"); if (!box) return;
    const svg = $("#gr-svg"), side = $("#gr-side");
    let mode = "g";
    const px = (x) => 26 + (x - 4) * 7.6, py = (y) => 14 + (44 - y) * 6;
    const R1 = { x: 12, y: 22 }, R2 = { x: 30, y: 40 }, A = { x: 21, y: 30 }, B = { x: 6, y: 26 };
    const man = (p, q) => Math.abs(p.x - q.x) + Math.abs(p.y - q.y);
    // A: horizontal y después vertical; B: vertical y después horizontal (evita cruzar etiquetas)
    function path(r, t, k, hFirst) {
      const x1 = px(r.x), y1 = py(r.y), x2 = px(t.x), y2 = py(t.y), d = man(r, t);
      const dd = hFirst ? "M" + x1 + " " + y1 + "H" + x2 + "V" + (y2 + (y1 > y2 ? 8 : -8)) : "M" + x1 + " " + y1 + "V" + y2 + "H" + (x2 + (x1 > x2 ? 8 : -8));
      const lx = hFirst ? (x1 + x2) / 2 : x1 + 5, ly = hFirst ? y1 - 5 : (y1 + y2) / 2 + 3;
      return '<path d="' + dd + '" class="gr-p ' + k + '" marker-end="url(#gr-' + k + ')"/><text x="' + lx + '" y="' + ly + '" class="gr-t ' + k + '" text-anchor="' + (hFirst ? "middle" : "start") + '">' + d + " m</text>";
    }
    function draw() {
      let h = defs("gr");
      for (let x = 4; x <= 38; x += 4) h += '<line x1="' + px(x) + '" x2="' + px(x) + '" y1="' + py(44) + '" y2="' + py(18) + '" class="gr-g"/>';
      for (let y = 18; y <= 44; y += 4) h += '<line x1="' + px(4) + '" x2="' + px(38) + '" y1="' + py(y) + '" y2="' + py(y) + '" class="gr-g"/>';
      if (mode === "g") h += path(R1, A, "k0", true) + path(R2, B, "k1", false);
      else h += path(R2, A, "k1", true) + path(R1, B, "k0", false);
      [[A, "A", L("A · primera", "A · first"), "end", -11, 4], [B, "B", L("B · segunda", "B · second"), "start", -15, -13]].forEach((t) => {
        h += '<rect x="' + (px(t[0].x) - 8) + '" y="' + (py(t[0].y) - 8) + '" width="16" height="16" rx="4" class="gr-task"/><text x="' + px(t[0].x) + '" y="' + (py(t[0].y) + 4) + '" class="gr-id" text-anchor="middle">' + t[1] + "</text>";
        h += '<text x="' + (px(t[0].x) + t[4]) + '" y="' + (py(t[0].y) + t[5]) + '" class="gr-t b" text-anchor="' + t[3] + '">' + t[2] + "</text>";
      });
      [[R1, "R1", "k0"], [R2, "R2", "k1"]].forEach((r) => { h += '<circle cx="' + px(r[0].x) + '" cy="' + py(r[0].y) + '" r="9" class="rb ' + r[2] + '"/><text x="' + px(r[0].x) + '" y="' + (py(r[0].y) + 3.2) + '" class="wh-id" text-anchor="middle">' + r[1] + "</text>"; });
      svg.innerHTML = h;
      const g = man(R1, A) + man(R2, B), o = man(R2, A) + man(R1, B);
      const steps = mode === "g"
        ? [L("Llega A. R1 oferta 17 m y R2 19 m, así que gana R1, la mejor oferta para esa tarea.", "A arrives. R1 bids 17 m and R2 19 m, so R1 wins, the best bid for that task."),
           L("Llega B, a solo 10 m de R1, pero R1 ya está comprometido y solo queda R2, a 38 m.", "B arrives, just 10 m from R1, but R1 is already committed and only R2 is left, 38 m away.")]
        : [L("Mirando las dos a la vez, R2 hace A (19 m) aunque para A sola no era la mejor oferta.", "Looking at both at once, R2 does A (19 m) even though it wasn't the best bid for A alone."),
           L("Así R1 queda libre para B, a solo 10 m.", "That leaves R1 free for B, just 10 m away.")];
      const bar = (lab, v, on) => '<div class="gr-b' + (on ? " on" : "") + '"><span>' + lab + '</span><span class="trk"><i style="width:' + (v / g * 100).toFixed(1) + '%"></i></span><b class="num">' + v + " m</b></div>";
      side.innerHTML = "<ol class=\"gr-steps\">" + steps.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
        '<span class="lbl">' + L("Distancia total recorrida", "Total distance travelled") + "</span>" +
        bar(L("Tarea a tarea", "Task by task"), g, mode === "g") + bar(L("Las dos a la vez", "Both at once"), o, mode === "o") +
        '<p class="msg">' + (mode === "g" ? L("Cada decisión fue la mejor en su momento, y aun así el almacén recorre casi el doble de lo necesario.", "Each decision was the best at the time, and yet the warehouse travels almost twice as far as it needs to.")
          : L("El reparto global ahorra 26 m porque acepta una oferta peor en A para no perjudicar a B.", "The global allocation saves 26 m because it accepts a worse bid on A so as not to penalise B.")) + "</p>";
    }
    seg($("#gr-mode"), "data-m", (v) => { mode = v; draw(); });
    draw(); onLang(draw);
  })();

  /* =========================================================
     05 · Ante los imprevistos
     ========================================================= */
  (function stress() {
    const box = $("#st"); if (!box) return;
    const cols = $("#st-cols"), msg = $("#st-msg");
    let si = 0;
    // [enjambre: texto, mensajes, tono, etiqueta], [Contract Net: ...], lectura
    const D = () => [
      [[L("La baliza marca un paquete. Solo R1 está libre y dentro del alcance, así que acepta en unos 3 s y entrega tras recorrer 44 m, mientras R2, a 40 m, ni se entera.", "The beacon shows one parcel. Only R1 is free and within range, so it accepts in about 3 s and delivers after covering 44 m, while R2, 40 m away, never finds out."), "0", "ok", L("sin mensajes", "no messages")],
       [L("R1 gana la licitación con un coste de 6,5 y recorre los mismos 44 m, después del tiempo que dure la negociación.", "R1 wins the tender with a cost of 6.5 and covers the same 44 m, after however long the negotiation takes."), "12", "wa", L("9 con difusión", "9 with broadcast")],
       L("Mismo robot y mismo recorrido: lo que cambia es cuánta comunicación hace falta para decidirlo.", "Same robot and same route: what changes is how much communication it takes to decide.")],
      [[L("Nadie la anuncia: la baliza de la nueva estación marca un paquete y R2, que pasa a 15 m, la acepta en unos 7 s.", "Nobody announces it: the new station's beacon shows one parcel and R2, passing 15 m away, accepts it in about 7 s."), "0", "ok", L("se adapta solo", "adapts by itself")],
       [L("Se abre otra licitación, que llega a todos los robots o solo a los de esa zona, y se adjudica al menor coste.", "Another tender opens, reaching every robot or only those in that zone, and is awarded to the lowest cost."), "10–12", "wa", L("una negociación por tarea", "one negotiation per task")],
       L("El enjambre se adapta sin anunciar nada pero tarda, y Contract Net responde enseguida a cambio de negociar cada tarea.", "The swarm adapts without announcing anything but takes its time, and Contract Net responds at once at the cost of negotiating every task.")],
      [[L("R3, ya libre, pasa de una probabilidad de 0,31 a 0,80 y acepta casi al instante, pero los otros dos paquetes esperan unos 20 s hasta que R1 y R2 se acercan patrullando, porque a 40 m no perciben la baliza.", "R3, now free, goes from a probability of 0.31 to 0.80 and accepts almost instantly, but the other two parcels wait about 20 s until R1 and R2 come closer on patrol, because 40 m away they can't sense the beacon."), "0", "wa", L("solo dentro del alcance", "only within range")],
       [L("La convocatoria llega también a R1 y R2 aunque estén a 40 m, sin que tengan que acercarse, con una negociación por paquete o una subasta de varias tareas a la vez.", "The call also reaches R1 and R2 even though they're 40 m away, without them having to come closer, with one negotiation per parcel or an auction of several tasks at once."), "30–36", "ok", L("llega a toda la flota", "reaches the whole fleet")],
       L("La retroalimentación positiva recluta robots, pero solo dentro del alcance de la baliza; la comunicación explícita llega a toda la flota.", "Positive feedback recruits robots, but only within the beacon's range; explicit communication reaches the whole fleet.")],
      [[L("Nadie lo detecta. La reserva caduca a los 30 s y otro robot recoge el paquete, pero si R1 ya lo llevaba, el paquete se pierde sin que el sistema lo sepa.", "Nobody detects it. The reservation expires after 30 s and another robot collects the parcel, but if R1 was already carrying it, the parcel is lost without the system knowing."), "0", "wa", L("retraso de 30 s o más", "a delay of 30 s or more")],
       [L("R1 envía Failure, o el gestor lo detecta cuando vence su heartbeat, cancela el contrato y vuelve a licitar entre R2 y R3. Gana R3, ya libre, con un coste de 5,5, y si R1 ya llevaba el paquete el sistema al menos sabe que la tarea no se completó.", "R1 sends Failure, or the manager detects it when its heartbeat times out, cancels the contract and re-tenders between R2 and R3. R3, now free, wins with a cost of 5.5, and if R1 was already carrying the parcel the system at least knows the task wasn't completed."), "19", "ok", L("18 si el fallo es silencioso", "18 if the failure is silent")],
       L("Los dos recuperan la tarea gracias a un temporizador, y Contract Net lo hace además con trazabilidad, a cambio de mensajes.", "Both recover the task thanks to a timer, and Contract Net also does it with traceability, at the cost of messages.")],
      [[L("Sin efecto, porque ninguna regla usa la red: los robots siguen leyendo y reservando en las balizas.", "No effect, because no rule uses the network: the robots keep reading and reserving on the beacons."), "0", "ok", L("sigue funcionando", "keeps working")],
       [L("No se pueden asignar tareas nuevas, aunque las ya adjudicadas continúan. Además, un robot desconectado no se distingue de uno averiado hasta que vence el temporizador.", "No new tasks can be assigned, although those already awarded carry on. Also, a disconnected robot can't be told apart from a broken one until the timer runs out."), "—", "no", L("no asigna", "can't assign")],
       L("Aquí el enjambre es claramente más robusto, porque su información no viaja por la red.", "Here the swarm is clearly more robust, because its information doesn't travel over the network.")],
      [[L("Falla la baliza: la zona se vuelve invisible para los robots y puede haber trabajo duplicado.", "The beacon fails: the zone becomes invisible to the robots and work may be duplicated."), "0", "no", L("pierde la zona", "loses the zone")],
       [L("Falla el gestor de la estación: esa entrada deja de convocar tareas, aunque las ya adjudicadas continúan.", "The station's manager fails: that entry point stops calling for bids, although tasks already awarded carry on."), "—", "no", L("pierde la zona", "loses the zone")],
       L("Es el punto crítico común, porque tanto la baliza como el gestor viven en el dispositivo de la estación.", "It's the shared critical point, because both the beacon and the manager live on the station's device.")]
    ];
    function draw() {
      const d = D()[si];
      const card = (name, x) => '<div class="st-c"><h5>' + name + " " + pill(x[2], x[3]) + "</h5><p>" + x[0] + '</p><div class="st-n"><b class="num">' + x[1] + "</b> " + L("mensajes", "messages") + "</div></div>";
      cols.innerHTML = card(L("Enjambre", "Swarm"), d[0]) + card("Contract Net", d[1]);
      msg.textContent = d[2];
    }
    seg($("#st-sit"), "data-i", (v) => { si = +v; draw(); });
    draw(); onLang(draw);
  })();

  /* =========================================================
     06 · La arquitectura híbrida en tres niveles
     ========================================================= */
  (function hybrid() {
    const box = $("#hy"); if (!box) return;
    const stack = $("#hy-stack"), msg = $("#hy-msg");
    let si = 0;
    const LV = () => [
      [L("Nivel 1 · Asignación explícita", "Level 1 · Explicit allocation"), L("Contract Net por zonas · necesita la red", "Contract Net by zones · needs the network")],
      [L("Nivel 2 · Coordinación local", "Level 2 · Local coordination"), L("balizas, umbrales y feromonas repulsivas · sin red general", "beacons, thresholds and repulsive pheromones · no general network")],
      [L("Nivel 3 · Seguridad determinista", "Level 3 · Deterministic safety"), L("detección de personas, velocidad y frenado · a bordo", "people detection, speed and braking · on board")]
    ];
    const ST = () => ({ act: L("actúa", "acts"), wait: L("en espera", "standing by"), off: L("detenido", "stopped"), lost: L("pierde la zona", "loses the zone") });
    const watch = () => L("Vigila el trayecto y puede frenar o parar el robot.", "Watches the route and can brake or stop the robot.");
    const D = () => [
      [["act", L("El gestor de la estación adjudica la tarea a R1 y la reserva en la baliza.", "The station's manager awards the task to R1 and reserves it on the beacon.")],
       ["wait", L("Ve la reserva y no ofrece el paquete a nadie más.", "Sees the reservation and doesn't offer the parcel to anyone else.")],
       ["act", watch()], L("Igual que Contract Net: R1, 44 m y 12 mensajes.", "The same as Contract Net: R1, 44 m and 12 messages.")],
      [["act", L("El gestor de la nueva estación convoca solo a los robots de su zona y adjudica al menor coste.", "The new station's manager calls only the robots in its zone and awards to the lowest cost.")],
       ["wait", L("En espera, por si el nivel 1 no responde.", "Standing by in case level 1 doesn't respond.")],
       ["act", watch()], L("Igual que Contract Net, con menos mensajes si la zona tiene menos robots.", "The same as Contract Net, with fewer messages if the zone has fewer robots.")],
      [["act", L("Si nadie de la zona oferta antes del plazo, la convocatoria se amplía a toda la flota y llega a R1 y R2 aunque estén a 40 m.", "If nobody in the zone bids before the deadline, the call widens to the whole fleet and reaches R1 and R2 even though they're 40 m away.")],
       ["wait", L("En espera, por si el nivel 1 no responde.", "Standing by in case level 1 doesn't respond.")],
       ["act", watch()], L("Corrige la debilidad del enjambre: los paquetes no esperan a que alguien pase patrullando.", "It fixes the swarm's weakness: parcels don't wait for someone to pass by on patrol.")],
      [["act", L("Detecta el fallo con Failure o con el heartbeat y vuelve a licitar la tarea.", "Detects the failure through Failure or the heartbeat and re-tenders the task.")],
       ["wait", L("Si además ha caído la red, la reserva caduca a los 30 s y los robots cercanos recuperan el paquete.", "If the network is also down, the reservation expires after 30 s and nearby robots recover the parcel.")],
       ["act", watch()], L("Recupera como Contract Net cuando hay red y como el enjambre cuando no la hay, y con red el sistema sabe si R1 llevaba el paquete.", "It recovers like Contract Net when there's a network and like the swarm when there isn't, and with a network the system knows whether R1 was carrying the parcel.")],
      [["off", L("Sin red no hay licitaciones, así que se detiene.", "Without a network there are no tenders, so it stops.")],
       ["act", L("Sigue asignando con las balizas y los umbrales de respuesta.", "Keeps allocating with the beacons and the response thresholds.")],
       ["act", L("No se ve afectado, porque no depende de la red.", "Unaffected, because it doesn't depend on the network.")], L("El almacén sigue funcionando, con la calidad de asignación del enjambre.", "The warehouse keeps running, with the swarm's allocation quality.")],
      [["lost", L("El gestor estaba en el dispositivo de la estación, así que esa zona deja de convocar tareas.", "The manager was on the station's device, so that zone stops calling for bids.")],
       ["lost", L("La baliza estaba en el mismo dispositivo: solo un robot que pase cerca ve los paquetes con sus sensores.", "The beacon was on the same device: only a robot passing nearby sees the parcels with its sensors.")],
       ["act", L("Sigue protegiendo a las personas.", "Keeps protecting people.")], L("Sigue siendo el punto débil, que se mitiga duplicando el dispositivo o delegando en el gestor de una zona vecina.", "It's still the weak point, mitigated by duplicating the device or handing over to a neighbouring zone's manager.")]
    ];
    function draw() {
      const d = D()[si], lv = LV(), st = ST();
      stack.innerHTML = [0, 1, 2].map((i) => '<div class="hy-l l' + (i + 1) + " " + d[i][0] + '"><div class="hy-h"><b>' + lv[i][0] + "</b><small>" + lv[i][1] + '</small></div><span class="hy-s">' + st[d[i][0]] + "</span><p>" + d[i][1] + "</p></div>").join("");
      msg.textContent = d[3];
    }
    seg($("#hy-sit"), "data-i", (v) => { si = +v; draw(); });
    draw(); onLang(draw);
  })();

  /* =========================================================
     08 · Test
     ========================================================= */
  const Q = [
    { tag: "P1", q: "¿Qué relación hay entre la robótica de enjambre y los sistemas multiagente?",
      o: ["El enjambre es un subconjunto de los SMA en el que cambia el mecanismo de coordinación.",
          "Son categorías excluyentes, porque un enjambre no tiene agentes, solo robots que reaccionan a estímulos.",
          "Los SMA son un tipo de enjambre en el que los robots, además de reaccionar a estímulos, negocian por mensajes.",
          "Solo se diferencian en el tamaño: a partir de unos cientos de robots, un SMA pasa a considerarse un enjambre."], a: 0,
      why: "En un enjambre cada robot es un agente autónomo situado en el entorno. Lo que cambia es cómo se coordinan: reglas locales y estigmergia frente a agentes BDI que negocian.",
      en: { q: "How are swarm robotics and multi-agent systems related?",
        o: ["The swarm is a subset of MAS in which the coordination mechanism changes.",
            "They're mutually exclusive, because a swarm has no agents, only robots that react to stimuli.",
            "MAS are a kind of swarm in which the robots, besides reacting to stimuli, negotiate through messages.",
            "They only differ in size: beyond a few hundred robots, a MAS comes to be considered a swarm."],
        why: "In a swarm each robot is an autonomous agent situated in the environment. What changes is how they coordinate: local rules and stigmergy versus BDI agents that negotiate." } },
    { tag: "P1", q: "¿Qué caracteriza a un sistema multiagente?",
      o: ["Varios agentes autónomos que actúan en un entorno compartido y deben coordinarse.",
          "Un controlador central que reparte las tareas entre varios robots que solo ejecutan sus órdenes.",
          "Varios robots idénticos que siguen las mismas reglas sin intercambiar ningún tipo de información.",
          "Un único agente muy capaz que se divide en varios para repartir su propio cálculo entre ellos."], a: 0,
      why: "Cada agente tiene sus propios sensores, su estado y su capacidad de decidir, y el reto es coordinarlos para realizar tareas comunes, sea con reglas locales o con negociación.",
      en: { q: "What characterises a multi-agent system?",
        o: ["Several autonomous agents that act in a shared environment and must coordinate.",
            "A central controller that shares tasks out among several robots that only carry out its orders.",
            "Several identical robots that follow the same rules without exchanging any kind of information.",
            "A single very capable agent that splits into several to share its own computation among them."],
        why: "Each agent has its own sensors, state and ability to decide, and the challenge is to coordinate them to carry out common tasks, whether with local rules or with negotiation." } },
    { tag: "P1", q: "En la tarea inicial del almacén, ¿en qué se diferencian el enjambre y Contract Net?",
      o: ["En dónde vive la información: en el entorno o en mensajes hacia un gestor.",
          "En el robot elegido, porque el enjambre elige a R3, que está más cerca, y Contract Net elige a R1.",
          "En la distancia recorrida, porque Contract Net calcula una ruta bastante más corta que el enjambre.",
          "En que el enjambre necesita un servidor central y Contract Net reparte la decisión entre los robots."], a: 0,
      why: "Los dos eligen a R1 y recorren los mismos 44 m. En el enjambre la información está en la baliza (cero mensajes, solo llega a los cercanos) y en Contract Net viaja por la red hasta un gestor (12 mensajes, llega a toda la flota).",
      en: { q: "For the warehouse's initial task, how do the swarm and Contract Net differ?",
        o: ["In where the information lives: in the environment or in messages to a manager.",
            "In the robot chosen, because the swarm picks R3, which is closer, and Contract Net picks R1.",
            "In the distance covered, because Contract Net works out a considerably shorter route than the swarm.",
            "In that the swarm needs a central server while Contract Net spreads the decision across the robots."],
        why: "Both pick R1 and cover the same 44 m. In the swarm the information is on the beacon (zero messages, it only reaches nearby robots) and in Contract Net it travels over the network to a manager (12 messages, it reaches the whole fleet)." } },
    { tag: "P2", q: "¿Qué es la estigmergia?",
      o: ["Coordinarse de forma indirecta modificando el entorno, al que reaccionan los demás.",
          "Un protocolo de radio con el que los robots se avisan entre ellos antes de cruzar una intersección.",
          "Una subasta en varias etapas que decide qué robot tiene derecho de paso en cada pasillo del almacén.",
          "La supervisión de un servidor en la nube que envía instrucciones a toda la flota varias veces por segundo."], a: 0,
      why: "Los robots dejan marcas en el entorno (feromonas digitales o reservas en la baliza) y los demás reaccionan a ellas, sin mensajes directos entre robots.",
      en: { q: "What is stigmergy?",
        o: ["Coordinating indirectly by modifying the environment, which the others react to.",
            "A radio protocol the robots use to warn each other before crossing an intersection.",
            "A multi-stage auction that decides which robot has right of way in each aisle of the warehouse.",
            "Supervision by a cloud server that sends instructions to the whole fleet several times per second."],
        why: "Robots leave marks in the environment (digital pheromones or reservations on the beacon) and the others react to them, with no direct messages between robots." } },
    { tag: "P2", q: "¿Para qué sirve que la reserva en la baliza caduque a los 30 s (la evaporación de la feromona)?",
      o: ["Para que la información antigua desaparezca sola, por ejemplo si un robot falla.",
          "Para ahorrar batería, porque los robots dejan de leer la baliza cuando la señal se ha debilitado.",
          "Para que el gestor sepa qué robot ha fallado y pueda volver a licitar su tarea entre los demás robots.",
          "Para que los robots lejanos perciban antes la tarea, ya que la señal se extiende al evaporarse."], a: 0,
      why: "Si el robot que reservó el paquete no lo recoge, la marca caduca y el paquete vuelve a ofrecerse, así que otro robot lo atiende aunque nadie haya detectado el fallo.",
      en: { q: "What's the point of the beacon reservation expiring after 30 s (the pheromone evaporating)?",
        o: ["So that old information disappears by itself, for example if a robot fails.",
            "To save battery, because the robots stop reading the beacon once the signal has weakened.",
            "So that the manager knows which robot has failed and can re-tender its task among the other robots.",
            "So that distant robots sense the task sooner, since the signal spreads as it evaporates."],
        why: "If the robot that reserved the parcel doesn't collect it, the mark expires and the parcel is offered again, so another robot handles it even though nobody detected the failure." } },
    { tag: "P2", q: "Con la regla del umbral de respuesta, ¿qué ocurre cuando en una estación pasan a esperar 3 paquetes en vez de 1?",
      o: ["Sube la probabilidad de aceptar de los robots en alcance, la de R3 de 0,31 a 0,80.",
          "La baliza envía un aviso a todos los robots del almacén, también a los que están a 40 m.",
          "El umbral de cada robot baja a cero y todos los robots cercanos aceptan la tarea a la vez.",
          "No cambia nada, porque cada robot solo tiene en cuenta su distancia a la estación y su batería."], a: 0,
      why: "Es la retroalimentación positiva: más estímulo, más probabilidad de aceptar. Pero solo afecta a los robots dentro del alcance de la baliza; R1 y R2, a 40 m, no se enteran.",
      en: { q: "Under the response-threshold rule, what happens when 3 parcels are waiting at a station instead of 1?",
        o: ["The in-range robots' probability of accepting rises, R3's from 0.31 to 0.80.",
            "The beacon sends an alert to every robot in the warehouse, including those 40 m away.",
            "Each robot's threshold drops to zero and all the nearby robots accept the task at once.",
            "Nothing changes, because each robot only takes into account its distance to the station and its battery."],
        why: "It's positive feedback: more stimulus, higher probability of accepting. But it only affects robots within the beacon's range; R1 and R2, 40 m away, don't find out." } },
    { tag: "P2", q: "¿Qué es la brecha micro–macro?",
      o: ["Que no hay un método general para saber qué reglas individuales darán el comportamiento colectivo deseado.",
          "La diferencia de velocidad entre los robots pequeños y los grandes cuando comparten los mismos pasillos del almacén.",
          "El retraso entre que un robot deja una marca en la baliza y el momento en que los demás robots pueden leerla.",
          "La distancia máxima a la que un robot percibe la baliza, a partir de la cual deja de recibir el estímulo de la tarea."], a: 0,
      why: "El diseñador programa un robot (nivel micro) y espera un reparto del trabajo (nivel macro), pero no puede deducir uno del otro, así que los enjambres se ajustan por prueba y simulación.",
      en: { q: "What is the micro–macro gap?",
        o: ["That there's no general method for knowing which individual rules will give the desired collective behaviour.",
            "The difference in speed between the small and the large robots when they share the same aisles in the warehouse.",
            "The delay between a robot leaving a mark on the beacon and the moment the other robots are able to read it.",
            "The maximum distance at which a robot senses the beacon, beyond which it stops receiving the task's stimulus."],
        why: "The designer programs one robot (micro level) and hopes for a division of work (macro level), but can't derive one from the other, so swarms are tuned by trial and simulation." } },
    { tag: "P3", q: "En la arquitectura BDI, ¿qué son las intenciones?",
      o: ["Las metas que el agente elige y a las que se compromete con un plan.",
          "Todo lo que el agente sabe del mundo y de sí mismo, como el mapa, su posición o su batería.",
          "Todas las metas que el agente podría perseguir, aunque todavía no haya decidido cuál seguir.",
          "Los mensajes que el agente envía al gestor para comunicarle qué tareas está dispuesto a aceptar."], a: 0,
      why: "Las creencias son lo que sabe, los deseos las metas posibles y las intenciones las metas seleccionadas a las que se compromete con planes de acción concretos.",
      en: { q: "In the BDI architecture, what are intentions?",
        o: ["The goals the agent chooses and commits to with a plan.",
            "Everything the agent knows about the world and itself, such as the map, its position or its battery.",
            "All the goals the agent could pursue, even if it hasn't yet decided which one to follow.",
            "The messages the agent sends the manager to tell it which tasks it's willing to accept."],
        why: "Beliefs are what it knows, desires the possible goals and intentions the selected goals it commits to with concrete action plans." } },
    { tag: "P3", q: "R4 tiene un 12 % de batería cuando llega la convocatoria. ¿Qué hace según la wiki?",
      o: ["Responde Refuse y va a recargar, porque sus creencias indican batería crítica.",
          "Oferta un coste muy alto para que el gestor elija a otro robot, y se queda esperando la adjudicación.",
          "Acepta la tarea porque es uno de los más cercanos, y recarga al terminar la entrega en la zona de destino.",
          "No responde a la convocatoria, y el gestor descubre por el heartbeat que no está disponible para la tarea."], a: 0,
      why: "Su deliberación BDI descarta la tarea porque la batería está por debajo del mínimo del 15 %: envía Refuse y se compromete a recargar.",
      en: { q: "R4 has 12% battery when the call arrives. What does it do according to the wiki?",
        o: ["It replies Refuse and goes to recharge, because its beliefs indicate a critical battery.",
            "It bids a very high cost so that the manager picks another robot, and then waits for the award.",
            "It accepts the task because it's one of the closest, and recharges after finishing the delivery at the destination.",
            "It doesn't reply to the call, and the manager finds out through the heartbeat that it isn't available."],
        why: "Its BDI deliberation rules the task out because the battery is below the 15% minimum: it sends Refuse and commits to recharging." } },
    { tag: "P3", q: "¿Qué resuelve la arquitectura BDI y qué deja para Contract Net?",
      o: ["BDI decide qué puede hacer cada agente; Contract Net, quién hace cada tarea.",
          "BDI reparte las tareas entre los agentes y Contract Net planifica la ruta de cada uno hasta la estación.",
          "BDI fija los pesos de la función de coste y Contract Net calcula la batería que le falta a cada robot.",
          "BDI es la versión para enjambres de Contract Net, sin mensajes y con reglas locales más sencillas."], a: 0,
      why: "BDI asegura una deliberación rigurosa dentro de cada agente, pero la decisión colectiva entre agentes necesita un protocolo explícito como Contract Net.",
      en: { q: "What does the BDI architecture handle and what does it leave to Contract Net?",
        o: ["BDI decides what each agent can do; Contract Net, who does each task.",
            "BDI shares the tasks out among the agents and Contract Net plans each one's route to the station.",
            "BDI sets the cost function's weights and Contract Net works out the battery each robot is missing.",
            "BDI is the swarm version of Contract Net, with no messages and simpler local rules."],
        why: "BDI ensures rigorous deliberation within each agent, but the collective decision between agents needs an explicit protocol such as Contract Net." } },
    { tag: "P4", q: "¿Qué caracteriza al gestor en Contract Net?",
      o: ["Es un papel temporal que cualquier robot o estación ejerce para una tarea.",
          "Es un servidor central permanente que conoce el estado de toda la flota y asigna todas las tareas.",
          "Es siempre el robot con más batería, que coordina a los demás hasta que se le agota la carga.",
          "Es el robot que gana cada licitación, que pasa a coordinar la siguiente tarea que llegue al almacén."], a: 0,
      why: "El rol de gestor es dinámico y flotante: dura lo que dura la licitación, así que su caída solo afecta a sus contratos activos y no hay un punto único de fallo global.",
      en: { q: "What characterises the manager in Contract Net?",
        o: ["It's a temporary role that any robot or station takes on for one task.",
            "It's a permanent central server that knows the state of the whole fleet and assigns every task.",
            "It's always the robot with the most battery, which coordinates the others until its charge runs out.",
            "It's the robot that wins each tender, which then coordinates the next task that arrives in the warehouse."],
        why: "The manager role is dynamic and floating: it lasts as long as the tender, so its failure only affects its active contracts and there's no global single point of failure." } },
    { tag: "P4", q: "Con los pesos de la wiki (0,5 distancia, 0,3 batería que falta, 0,2 espera), ¿por qué no gana R3, que está a solo 5 m?",
      o: ["Porque los 45 s que tarda en quedar libre suben su coste a 14,5.",
          "Porque su batería es la más baja de los tres robots que ofertan, y el gestor la penaliza.",
          "Porque está más lejos que R2 si la distancia se mide en línea recta en lugar de por los pasillos.",
          "Porque rechaza la tarea al estar ocupado y no llega a enviar ninguna oferta al gestor."], a: 0,
      why: "0,5 · 5 + 0,3 · 10 + 0,2 · 45 = 14,5, frente a 6,5 de R1. Si la espera no pesara, R3 ganaría con 5,5 aunque el paquete tuviera que esperarle 45 s.",
      en: { q: "With the wiki's weights (0.5 distance, 0.3 missing battery, 0.2 waiting), why doesn't R3, only 5 m away, win?",
        o: ["Because the 45 s it takes to become free push its cost up to 14.5.",
            "Because its battery is the lowest of the three bidding robots, and the manager penalises it.",
            "Because it's further than R2 if distance is measured in a straight line instead of along the aisles.",
            "Because it turns the task down while busy and never sends the manager a bid."],
        why: "0.5 · 5 + 0.3 · 10 + 0.2 · 45 = 14.5, against R1's 6.5. If waiting didn't count, R3 would win with 5.5 even though the parcel would have to wait 45 s for it." } },
    { tag: "P4", q: "¿Por qué adjudicar cada tarea al agente con menor coste individual no garantiza el óptimo global?",
      o: ["Porque decide tarea a tarea sin reconsiderar las ya adjudicadas.",
          "Porque los robots exageran su coste a propósito para evitar las tareas más largas del almacén.",
          "Porque el gestor elige al azar entre las ofertas cuando dos de ellas tienen costes parecidos.",
          "Porque la función de coste solo tiene en cuenta la batería y no la distancia hasta la estación."], a: 0,
      why: "Es una asignación voraz: la mejor oferta para una tarea puede dejar sin buen candidato a la siguiente. Además, el resultado depende de calibrar bien los pesos.",
      en: { q: "Why doesn't awarding each task to the agent with the lowest individual cost guarantee the global optimum?",
        o: ["Because it decides task by task without reconsidering those already awarded.",
            "Because the robots deliberately inflate their cost to avoid the longest tasks in the warehouse.",
            "Because the manager picks at random between bids when two of them have similar costs.",
            "Because the cost function only takes battery into account and not the distance to the station."],
        why: "It's a greedy allocation: the best bid for one task can leave the next one without a good candidate. On top of that, the result depends on calibrating the weights well." } },
    { tag: "P4", q: "¿Qué criterios usa la función de coste de la wiki para calcular cada oferta?",
      o: ["La distancia por pasillos, la batería que falta y la espera hasta quedar libre.",
          "Solo la distancia en línea recta hasta la estación, porque es lo único que conoce el gestor.",
          "El peso del paquete, la velocidad máxima del robot y el número de tareas que ya ha completado.",
          "El número de robots del almacén, el tamaño de la zona y la prioridad que tenga cada paquete."], a: 0,
      why: "C = 0,5 · D + 0,3 · (100 − B) + 0,2 · T. Los pesos expresan qué le importa a la organización, y la función admite robots heterogéneos.",
      en: { q: "Which criteria does the wiki's cost function use to work out each bid?",
        o: ["Distance along the aisles, missing battery and the wait until free.",
            "Only the straight-line distance to the station, because it's all the manager knows.",
            "The parcel's weight, the robot's top speed and the number of tasks it has already completed.",
            "The number of robots in the warehouse, the size of the zone and each parcel's priority."],
        why: "C = 0.5 · D + 0.3 · (100 − B) + 0.2 · T. The weights express what matters to the organisation, and the function handles heterogeneous robots." } },
    { tag: "P5", q: "R1 se avería camino de la estación. ¿Qué ocurre en el enjambre?",
      o: ["Nadie lo detecta; la reserva caduca a los 30 s y otro robot recoge el paquete.",
          "R1 envía un mensaje de fallo y la baliza avisa a los robots cercanos para que lo sustituyan enseguida.",
          "Los demás robots detectan que R1 se ha parado y se reparten su tarea mediante una votación.",
          "La flota entera se detiene hasta que se repara R1, porque su reserva bloquea la estación."], a: 0,
      why: "La recuperación es lenta (al menos 30 s) y sin trazabilidad: si R1 ya llevaba el paquete, se pierde sin que el sistema lo sepa.",
      en: { q: "R1 breaks down on its way to the station. What happens in the swarm?",
        o: ["Nobody detects it; the reservation expires after 30 s and another robot collects the parcel.",
            "R1 sends a failure message and the beacon alerts the nearby robots so they replace it straight away.",
            "The other robots detect that R1 has stopped and share out its task by voting.",
            "The whole fleet stops until R1 is repaired, because its reservation blocks the station."],
        why: "Recovery is slow (at least 30 s) and untraceable: if R1 was already carrying the parcel, it's lost without the system knowing." } },
    { tag: "P5", q: "¿Qué ocurre con Contract Net si cae la red general del almacén?",
      o: ["No se asignan tareas nuevas, aunque las ya adjudicadas continúan.",
          "Nada, porque cada robot guarda una copia de las ofertas y sigue licitando con las últimas recibidas.",
          "Los robots pasan por sí solos a usar umbrales de respuesta, sin necesidad de ninguna regla adicional.",
          "Se cancelan todas las tareas en curso y los robots vuelven a la estación a esperar instrucciones."], a: 0,
      why: "Contract Net depende de los mensajes. Además, sin red un robot desconectado no se distingue de uno averiado hasta que vence el temporizador. El enjambre, en cambio, no usa la red general.",
      en: { q: "What happens to Contract Net if the warehouse's general network goes down?",
        o: ["No new tasks are assigned, although those already awarded carry on.",
            "Nothing, because each robot keeps a copy of the bids and goes on tendering with the latest ones received.",
            "The robots switch by themselves to response thresholds, without needing any additional rule.",
            "Every task in progress is cancelled and the robots return to the station to wait for instructions."],
        why: "Contract Net depends on messages. Also, without a network a disconnected robot can't be told apart from a broken one until the timer runs out. The swarm, by contrast, doesn't use the general network." } },
    { tag: "P5", q: "Ante el fallo de R1, ¿qué aporta Contract Net que el enjambre no tiene?",
      o: ["Trazabilidad: detecta el fallo y sabe si la tarea se completó.",
          "La recuperación física del paquete que R1 llevaba cargado, gracias a la nueva licitación.",
          "Una recuperación sin coste de comunicación, porque el fallo se resuelve dentro de cada robot.",
          "Una recuperación sin temporizadores, porque el gestor conoce el estado de los robots en todo momento."], a: 0,
      why: "Detecta el fallo (Failure o heartbeat), cancela el contrato y vuelve a licitar, con 19 mensajes en total. Si R1 llevaba el paquete tampoco lo recupera, pero sabe que la tarea no se completó.",
      en: { q: "When R1 fails, what does Contract Net provide that the swarm doesn't?",
        o: ["Traceability: it detects the failure and knows whether the task was completed.",
            "Physical recovery of the parcel R1 was carrying, thanks to the new tender.",
            "Recovery with no communication cost, because the failure is resolved within each robot.",
            "Recovery without timers, because the manager knows the state of the robots at every moment."],
        why: "It detects the failure (Failure or heartbeat), cancels the contract and re-tenders, with 19 messages in total. If R1 was carrying the parcel it doesn't recover it either, but it knows the task wasn't completed." } },
    { tag: "P6", q: "¿Qué limita la escalabilidad de cada enfoque según la wiki?",
      o: ["En el enjambre, la congestión física; en Contract Net, los mensajes, que crecen con la flota.",
          "En el enjambre, las balizas que puede gestionar el servidor central; en Contract Net, la batería de los robots.",
          "En el enjambre, que las reglas deben reescribirse para cada robot nuevo; en Contract Net, que el gestor solo admite cuatro.",
          "Ninguno tiene límites, porque los dos funcionan igual con cuatro robots que con cientos de robots a la vez."], a: 0,
      why: "Las reglas del enjambre no dependen del tamaño de la flota, pero más densidad significa más interferencia en los pasillos. En Contract Net, con muchas subastas simultáneas se saturan la red y los participantes.",
      en: { q: "What limits each approach's scalability according to the wiki?",
        o: ["In the swarm, physical congestion; in Contract Net, the messages, which grow with the fleet.",
            "In the swarm, the beacons the central server can manage; in Contract Net, the robots' battery.",
            "In the swarm, that the rules must be rewritten for each new robot; in Contract Net, that the manager only accepts four.",
            "Neither has limits, because both work the same with four robots as with hundreds of robots at once."],
        why: "The swarm's rules don't depend on fleet size, but more density means more interference in the aisles. In Contract Net, many simultaneous auctions saturate the network and the participants." } },
    { tag: "P6", q: "¿Qué papel tiene cada nivel en la arquitectura híbrida de la wiki?",
      o: ["Contract Net asigna, el nivel local actúa si este no llega y la seguridad manda.",
          "El enjambre asigna todas las tareas, Contract Net solo actúa si cae la red y la seguridad depende de los dos.",
          "Un servidor central asigna, los robots negocian sus rutas y la seguridad se decide por mayoría entre ellos.",
          "Contract Net y el enjambre se turnan cada hora, y la seguridad la decide el gestor de cada estación."], a: 0,
      why: "Nivel 1: Contract Net por zonas. Nivel 2: balizas y umbrales cuando el nivel 1 no responde (red caída o convocatoria sin ofertas). Nivel 3: seguridad determinista a bordo, con prioridad absoluta.",
      en: { q: "What role does each level play in the wiki's hybrid architecture?",
        o: ["Contract Net allocates, the local level acts if it can't and safety overrides both.",
            "The swarm allocates every task, Contract Net only acts if the network goes down and safety depends on both.",
            "A central server allocates, the robots negotiate their routes and safety is decided by majority among them.",
            "Contract Net and the swarm take turns every hour, and each station's manager decides on safety."],
        why: "Level 1: Contract Net by zones. Level 2: beacons and thresholds when level 1 doesn't respond (network down or a call with no bids). Level 3: deterministic on-board safety, with absolute priority." } },
    { tag: "P6", q: "¿Por qué la seguridad va en un nivel aparte y determinista?",
      o: ["Porque no puede depender de una decisión probabilística ni de que llegue un mensaje.",
          "Porque la normativa prohíbe usar algoritmos distribuidos de asignación en almacenes con personas.",
          "Porque así se eliminan los mensajes de negociación de Contract Net y la red deja de ser necesaria.",
          "Porque solo los robots con poca batería necesitan funciones de frenado y de detección de personas."], a: 0,
      why: "La detección de personas, el control de velocidad y el frenado deben ser certificables, así que van a bordo de cada robot y hacen falta tanto con el enjambre como con Contract Net.",
      en: { q: "Why does safety sit in a separate, deterministic level?",
        o: ["Because it can't depend on a probabilistic decision or on a message arriving.",
            "Because the regulations ban distributed allocation algorithms in warehouses where people work.",
            "Because that removes Contract Net's negotiation messages, so the network is no longer needed.",
            "Because only robots with a low battery need braking and people-detection functions."],
        why: "People detection, speed control and braking must be certifiable, so they sit on board each robot and are needed with both the swarm and Contract Net." } },
    { tag: "P6", q: "Según la wiki, ¿cuándo bastaría con Contract Net (o incluso un planificador central), sin el nivel local?",
      o: ["Con pocos robots y una red fiable.",
          "Cuando la red falla a menudo y la demanda cambia muy deprisa.",
          "Cuando la flota crece hasta cientos de robots que negocian a la vez.",
          "Cuando los robots no comparten pasillos con personas y sobra la capa de seguridad."], a: 0,
      why: "Las propiedades de cada mecanismo dependen del diseño y del entorno. El nivel local compensa cuando la red falla, la demanda cambia deprisa o la flota crece, y la seguridad es obligatoria siempre.",
      en: { q: "According to the wiki, when would Contract Net alone (or even a central planner), without the local level, be enough?",
        o: ["With few robots and a reliable network.",
            "When the network fails often and demand changes very quickly.",
            "When the fleet grows to hundreds of robots negotiating at once.",
            "When the robots don't share aisles with people and the safety layer can go."],
        why: "Each mechanism's properties depend on the design and the environment. The local level pays off when the network fails, demand changes quickly or the fleet grows, and safety is always mandatory." } }
  ];
  if (window.mountQuiz) window.mountQuiz($("#quiz-host"), Q, "pec2-s2-quiz-v1");
})();
