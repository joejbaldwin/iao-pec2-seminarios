/* S4 · Actividades, emociones y comportamiento — widgets y test */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const EN = () => document.documentElement.getAttribute("data-lang") === "en";
  const L = (es, en) => (EN() ? en : es);
  const T = (a) => (EN() ? a[1] : a[0]);
  const onLang = (fn) => document.addEventListener("langchange", fn);
  // Decimales: coma en ES, punto en EN. Porcentaje: «19 %» en ES, «19%» en EN.
  const fix = (v, d) => { const s = v.toFixed(d); return EN() ? s : s.replace(".", ","); };
  const pc = (v) => Math.round(v * 100) + (EN() ? "%" : " %");
  const pill = (cls, txt) => '<span class="pill ' + cls + '">' + txt + "</span>";
  const sr = (txt) => '<span class="sr">' + txt + "</span>";

  // Segmentado simple: marca el botón pulsado y llama a fn(valor).
  function seg(root, attr, fn) {
    const btns = $$(".btn", root);
    btns.forEach((b) => b.addEventListener("click", () => {
      btns.forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      fn(b.getAttribute(attr), b);
    }));
    btns.forEach((x) => x.setAttribute("aria-pressed", x.classList.contains("on") ? "true" : "false"));
  }
  // Generador pseudoaleatorio con semilla (demos reproducibles).
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------- 01 · ¿cuántos saltos hay desde la señal? ---------- */
  (function ladder() {
    const row = $("#lad-row"); if (!row) return;
    const msg = $("#lad-msg");
    const SYM = { ok: "✓", mid: "~", bad: "?", act: "→" };
    const LT = { ok: ["se puede comprobar", "can be checked"], mid: ["salto con matices", "leap with caveats"], bad: ["inferencia discutida", "disputed inference"], act: ["acción", "action"] };
    const K = { sig: ["Señal", "Signal"], obs: ["Lo observable", "Observable"], st: ["Estado inferido", "Inferred state"], con: ["Conclusión", "Conclusion"], act: ["Acción", "Action"] };
    const C = {
      fall: {
        n: [["sig", "Aceleración y giro en la muñeca", "Acceleration and rotation at the wrist"],
            ["obs", "Un impacto fuerte y después inmovilidad", "A hard impact followed by stillness"],
            ["con", "Se ha caído", "They have fallen"],
            ["act", "Cuenta atrás de 30 s y llamada a emergencias", "30-second countdown and emergency call"]],
        l: ["ok", "ok", "act"],
        law: ["ok", "No prohibido: uso particular", "Not banned: personal use"],
        m: ["Todos los pasos se pueden comprobar, porque la caída ocurrió o no ocurrió. Aquí el problema no es la validez de la etiqueta sino los errores, ya que Apple advierte de que no detecta todas las caídas y de que puede confundir una actividad de alto impacto con una caída.",
            "Every step can be checked, because the fall either happened or it didn't. Here the problem isn't the label's validity but the errors, since Apple warns that it doesn't detect every fall and can mistake a high-impact activity for one."]
      },
      drowsy: {
        n: [["sig", "Vídeo de la cara del conductor", "Video of the driver's face"],
            ["obs", "Ojos cerrados, parpadeos largos, bostezos, posición de la cabeza", "Closed eyes, long blinks, yawns, head position"],
            ["st", "No está atento o tiene sueño", "Not paying attention, or drowsy"],
            ["act", "Aviso al conductor", "Alert to the driver"]],
        l: ["ok", "mid", "act"],
        law: ["ok", "Estado físico: no es reconocimiento de emociones", "Physical state: not emotion recognition"],
        m: ["La somnolencia y la distracción son estados físicos observables, no emociones, así que la etiqueta es bastante comprobable. Aun así hay un salto entre lo que se ve en la cara y concluir que el conductor no está atento, y como Tesla no publica métricas, su validez solo se puede juzgar con pruebas externas.",
            "Drowsiness and distraction are observable physical states, not emotions, so the label is fairly checkable. There's still a leap between what's visible on the face and concluding that the driver isn't paying attention, and since Tesla doesn't publish metrics, its validity can only be judged through external tests."]
      },
      cust: {
        n: [["sig", "La voz del cliente durante la llamada", "The customer's voice during the call"],
            ["obs", "Tono, volumen, ritmo y otras señales de voz", "Pitch, volume, rhythm and other voice signals"],
            ["st", "El cliente está frustrado", "The customer is frustrated"],
            ["act", "Aviso al agente en tiempo real", "Real-time alert to the agent"]],
        l: ["ok", "bad", "act"],
        law: ["wa", "Emociones del cliente: no prohibido, alto riesgo", "Customer emotions: not banned, high risk"],
        m: ["Medir el tono o el volumen de la voz es comprobable, pero pasar de ahí a «el cliente está frustrado» es inferir una emoción. El sistema solo avisa al agente, que sigue decidiendo, y analiza al cliente y no al empleado, por eso la ley no lo prohíbe.",
            "Measuring the pitch or volume of a voice is checkable, but going from there to “the customer is frustrated” means inferring an emotion. The system only alerts the agent, who still decides, and it analyses the customer rather than the employee, which is why the law doesn't ban it."]
      },
      hire: {
        n: [["sig", "Vídeo y voz de la entrevista", "Interview video and voice"],
            ["obs", "Gestos de la cara (unidades de acción FACS)", "Facial movements (FACS action units)"],
            ["st", "Una emoción o un rasgo de la persona", "An emotion or a personal trait"],
            ["con", "Es adecuado para el puesto", "They suit the job"]],
        l: ["ok", "bad", "bad"],
        law: ["no", "Prohibido en la UE en selección de personal", "Banned in the EU for recruitment"],
        m: ["Aquí hay dos saltos discutidos seguidos: del gesto a lo que la persona siente, que es la inferencia inversa que cuestionan Barrett et al., y de ahí a si es adecuada para un puesto, que es aún más difícil de justificar. Además, la etiqueta de «buen empleado» sale de opiniones o de rendimientos pasados que pueden arrastrar prejuicios.",
            "Here there are two disputed leaps in a row: from the gesture to what the person feels, which is the reverse inference Barrett et al. question, and from there to whether they suit a job, which is even harder to justify. On top of that, the “good employee” label comes from opinions or past performance that may carry prejudice."]
      }
    };
    let cur = "fall";
    function draw() {
      const c = C[cur];
      let h = "";
      c.n.forEach((n, i) => {
        h += '<li class="lad-n' + (i === 3 ? " end" : "") + '" style="animation-delay:' + i * 90 + 'ms"><small>' + T(K[n[0]]) + "</small><span>" + L(n[1], n[2]) + "</span></li>";
        if (i < 3) {
          const k = c.l[i];
          h += '<li class="lad-l ' + k + '" style="animation-delay:' + (i * 90 + 45) + 'ms"><b aria-hidden="true">' + SYM[k] + "</b>" + sr(T(LT[k])) + "</li>";
        }
      });
      row.innerHTML = h;
      msg.innerHTML = L(c.m[0], c.m[1]) + '<div class="lad-law">' + pill(c.law[0], L(c.law[1], c.law[2])) + "</div>";
    }
    seg($("#lad-seg"), "data-c", (v) => { cur = v; draw(); });
    onLang(draw); draw();
  })();

  /* ---------- 01 · ¿quién pone la etiqueta? ---------- */
  (function labels() {
    const out = $("#lab-out"); if (!out) return;
    const DS = [
      { g: "e", id: "RAVDESS", d: ["24 actores en audio y vídeo, con emociones actuadas.", "24 actors on audio and video, with acted emotions."],
        who: ["Lo que se pidió al actor", "What the actor was asked to perform"], learn: ["La emoción que se pidió interpretar", "The emotion they were asked to act"],
        lim: ["Más estereotipadas que las emociones espontáneas", "More stereotyped than spontaneous emotions"], v: 0 },
      { g: "e", id: "AffectNet", d: ["Más de un millón de caras en entornos reales, la mitad anotada a mano.", "Over a million faces in real-world settings, half of them annotated by hand."],
        who: ["Un anotador que mira la imagen", "An annotator looking at the image"], learn: ["Lo que un anotador cree ver en la cara", "What an annotator thinks they see in the face"],
        lim: ["Es una opinión externa", "It's an outside opinion"], v: 0 },
      { g: "e", id: "DEAP", d: ["32 participantes con EEG y otras señales, a los que se induce una emoción.", "32 participants with EEG and other signals, in whom an emotion is induced."],
        who: ["La propia persona", "The person themselves"], learn: ["Lo que la persona declara haber sentido", "What the person reports having felt"],
        lim: ["Situación artificial y muestra pequeña", "An artificial situation and a small sample"], v: 0 },
      { g: "a", id: "UCI-HAR", d: ["30 voluntarios con un smartphone en la cintura a 50 Hz y 6 actividades cotidianas.", "30 volunteers with a smartphone at the waist at 50 Hz and 6 everyday activities."],
        who: ["Anotadores, a partir del vídeo de la sesión", "Annotators, from the session video"], learn: ["La actividad que se ve en el vídeo", "The activity visible in the video"],
        lim: ["Actividades sencillas en un entorno controlado", "Simple activities in a controlled setting"], v: 1 },
      { g: "a", id: "PAMAP2", d: ["3 IMUs a 100 Hz y ritmo cardíaco, para monitorización física.", "3 IMUs at 100 Hz plus heart rate, for physical monitoring."],
        who: ["El protocolo que sigue el participante", "The protocol the participant follows"], learn: ["La actividad que marcaba el protocolo", "The activity the protocol prescribed"],
        lim: ["Muestra pequeña y actividades guiadas", "A small sample and guided activities"], v: 1 },
      { g: "a", id: "OPPORTUNITY", d: ["72 sensores corporales y ambientales en tareas domésticas e industriales.", "72 body-worn and ambient sensors on domestic and industrial tasks."],
        who: ["Anotadores, a partir de las grabaciones", "Annotators, from the recordings"], learn: ["La tarea que se ve en las grabaciones", "The task visible in the recordings"],
        lim: ["Una instrumentación tan densa es poco realista en una organización", "Such dense instrumentation is unrealistic in an organisation"], v: 1 },
      { g: "a", id: "NTU RGB+D 120", d: ["120 clases de acciones actuadas, con pose 3D, mapas de profundidad e infrarrojos.", "120 classes of acted actions, with 3D pose, depth maps and infrared."],
        who: ["Lo que se pidió a los voluntarios", "What the volunteers were asked to do"], learn: ["La acción que se pidió representar", "The action they were asked to act out"],
        lim: ["Más estereotipadas que lo espontáneo", "More stereotyped than spontaneous behaviour"], v: 1 },
      { g: "a", id: "Toyota Smarthome", d: ["Vídeo y pose de personas mayores en su vida diaria.", "Video and pose of older people in their daily lives."],
        who: ["Anotadores, a partir del vídeo", "Annotators, from the video"], learn: ["La actividad que se ve en el vídeo", "The activity visible in the video"],
        lim: ["Oclusiones y ángulos no controlados", "Occlusions and uncontrolled angles"], v: 1 },
      { g: "a", id: "Kinetics-400", d: ["Clips de internet sin restricciones, para modelos espacio-temporales.", "Unconstrained internet clips, for spatio-temporal models."],
        who: ["Anotadores humanos", "Human annotators"], learn: ["La acción del clip… o el fondo que suele acompañarla", "The clip's action… or the background that usually comes with it"],
        lim: ["El modelo puede aprender el fondo en lugar del movimiento", "The model may learn the background instead of the movement"], v: 1 }
    ];
    let cur = 1;
    const chips = [];
    $$(".lab-chips", $("#lab")).forEach((box) => {
      DS.forEach((d, i) => {
        if (d.g !== box.dataset.g) return;
        const b = document.createElement("button");
        b.type = "button"; b.className = "lab-chip"; b.textContent = d.id;
        b.addEventListener("click", () => { cur = i; draw(); });
        box.appendChild(b); chips[i] = b;
      });
    });
    function draw() {
      const d = DS[cur];
      chips.forEach((b, i) => { if (!b) return; b.classList.toggle("on", i === cur); b.setAttribute("aria-pressed", i === cur ? "true" : "false"); });
      const badge = d.v ? pill("ok", L("Se puede contrastar con el vídeo o el protocolo", "Can be checked against the video or protocol"))
                        : pill("wa", L("Lo que sentía la persona no se puede comprobar", "What the person felt can't be checked"));
      out.innerHTML = "<h5>" + d.id + " " + badge + '</h5><p class="lab-desc">' + T(d.d) + '</p><dl class="lab-dl">' +
        "<dt>" + L("Quién pone la etiqueta", "Who provides the label") + "</dt><dd>" + T(d.who) + "</dd>" +
        "<dt>" + L("El modelo aprende a predecir", "The model learns to predict") + '</dt><dd class="learn">' + T(d.learn) + "</dd>" +
        "<dt>" + L("Limitación", "Limitation") + "</dt><dd>" + T(d.lim) + "</dd></dl>";
    }
    onLang(draw); draw();
  })();

  /* ---------- 01 · plano valencia–activación ---------- */
  (function circumplex() {
    const svg = $("#circ-svg"); if (!svg) return;
    const out = $("#circ-out");
    const CX = 150, CY = 150, RAD = 118;
    const EM = [
      { t: ["ira", "anger"], x: -0.72, y: 0.55 }, { t: ["miedo", "fear"], x: -0.32, y: 0.8 },
      { t: ["asco", "disgust"], x: -0.62, y: 0.24 }, { t: ["tristeza", "sadness"], x: -0.58, y: -0.55 },
      { t: ["alegría", "joy"], x: 0.74, y: 0.4 }, { t: ["sorpresa", "surprise"], x: 0.22, y: 0.86 }
    ];
    let p = { x: 0.62, y: -0.52 };
    svg.setAttribute("tabindex", "0");
    const px = (x) => CX + x * RAD, py = (y) => CY - y * RAD;
    function nearest() {
      let b = 0, bd = 9;
      EM.forEach((e, i) => { const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < bd) { bd = d; b = i; } });
      return [b, bd];
    }
    function word(v, pos, neg, mid) { return v > 0.25 ? pos : v < -0.25 ? neg : mid; }
    function draw() {
      const [ni, nd] = nearest();
      let h = '<circle class="ring" cx="150" cy="150" r="' + RAD + '"/>' +
        '<line class="ax" x1="' + (CX - RAD - 10) + '" y1="150" x2="' + (CX + RAD + 10) + '" y2="150"/>' +
        '<line class="ax" x1="150" y1="' + (CY - RAD - 10) + '" x2="150" y2="' + (CY + RAD + 10) + '"/>' +
        '<text class="axt" x="296" y="166" text-anchor="end">' + L("agradable", "pleasant") + "</text>" +
        '<text class="axt" x="4" y="166">' + L("desagradable", "unpleasant") + "</text>" +
        '<text class="axt" x="156" y="12">' + L("excitado", "excited") + "</text>" +
        '<text class="axt" x="156" y="294">' + L("calmado", "calm") + "</text>";
      EM.forEach((e, i) => {
        const right = e.x < 0.5;
        h += '<g class="em' + (i === ni ? " near" : "") + '"><circle cx="' + px(e.x) + '" cy="' + py(e.y) + '" r="5"/>' +
          '<text x="' + (px(e.x) + (right ? 9 : -9)) + '" y="' + (py(e.y) + 4) + '" text-anchor="' + (right ? "start" : "end") + '">' + T(e.t) + "</text></g>";
      });
      const e = EM[ni];
      h += '<g class="ptr"><line x1="' + px(p.x) + '" y1="' + py(p.y) + '" x2="' + px(e.x) + '" y2="' + py(e.y) + '"/><circle cx="' + px(p.x) + '" cy="' + py(p.y) + '" r="8"/></g>';
      svg.innerHTML = h;
      const sgn = (v) => (v >= 0 ? "+" : "−") + fix(Math.abs(v), 2);
      const desc = L("un estado ", "a ") + word(p.x, L("agradable", "pleasant"), L("desagradable", "unpleasant"), L("neutro", "neutral")) +
        L(" y ", " and ") + word(p.y, L("excitado", "excited"), L("calmado", "calm"), L("de activación media", "moderately aroused")) + L("", " state");
      const far = nd > 0.55;
      out.innerHTML = '<div class="circ-row"><small>' + L("Dimensional (Russell)", "Dimensional (Russell)") + "</small>" +
        L("Valencia ", "Valence ") + "<b>" + sgn(p.x) + "</b> · " + L("activación ", "arousal ") + "<b>" + sgn(p.y) + "</b>: " + desc + ".</div>" +
        '<div class="circ-row"><small>' + L("Categórico (Ekman)", "Categorical (Ekman)") + "</small>" +
        (far ? L("La caja más cercana es «" + e.t[0] + "», pero queda lejos: ninguna de las seis describe bien este estado, y aun así la clasificación obliga a elegir una.",
                 "The nearest box is “" + e.t[1] + "”, but it's far away: none of the six describes this state well, and yet classification forces you to pick one.")
             : L("Encaja razonablemente con «" + e.t[0] + "», aunque se pierde el matiz de cuánto y con qué intensidad.",
                 "It fits “" + e.t[1] + "” reasonably well, although you lose the nuance of how much and how intensely.")) + "</div>";
    }
    function setFrom(ev) {
      const m = svg.getScreenCTM(); if (!m) return;
      const pt = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m.inverse());
      let x = (pt.x - CX) / RAD, y = (CY - pt.y) / RAD;
      const r = Math.hypot(x, y); if (r > 1) { x /= r; y /= r; }
      p = { x, y }; draw();
    }
    let drag = false;
    svg.addEventListener("pointerdown", (e) => { drag = true; svg.setPointerCapture(e.pointerId); setFrom(e); });
    svg.addEventListener("pointermove", (e) => { if (drag) setFrom(e); });
    svg.addEventListener("pointerup", () => { drag = false; });
    svg.addEventListener("keydown", (e) => {
      const d = { ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key];
      if (!d) return; e.preventDefault();
      let x = p.x + d[0], y = p.y + d[1]; const r = Math.hypot(x, y); if (r > 1) { x /= r; y /= r; }
      p = { x, y }; draw();
    });
    onLang(draw); draw();
  })();

  /* ---------- 02 · la misma escena vista por tres sensores ---------- */
  (function sensors() {
    const svg = $("#sens-svg"); if (!svg) return;
    const info = $("#sens-info"), posSeg = $("#sens-pos");
    let mode = "imu", pos = "waist";
    // Esqueleto de lado levantando una caja (coordenadas de la escena principal).
    const J = { head: [196, 74], neck: [186, 94], sh: [184, 98], el: [204, 124], wr: [220, 148], hip: [160, 142], kn: [190, 168], an: [172, 204], kn2: [182, 172], an2: [156, 204] };
    const BONES = [["neck", "hip"], ["sh", "el"], ["el", "wr"], ["hip", "kn"], ["kn", "an"], ["hip", "kn2"], ["kn2", "an2"], ["neck", "head"]];
    const ln = (a, b, cls, w) => '<line class="' + cls + '" x1="' + J[a][0] + '" y1="' + J[a][1] + '" x2="' + J[b][0] + '" y2="' + J[b][1] + '"' + (w ? ' stroke-width="' + w + '" stroke-linecap="round"' : "") + "/>";
    function scene() {
      return '<rect class="sv-bg" x="0" y="0" width="360" height="230"/>' +
        '<rect class="sv-sh" x="16" y="30" width="70" height="8"/><rect class="sv-sh" x="16" y="80" width="70" height="8"/><rect class="sv-sh" x="16" y="130" width="70" height="8"/>' +
        '<rect class="sv-sh" x="14" y="24" width="6" height="182"/><rect class="sv-sh" x="82" y="24" width="6" height="182"/>' +
        '<rect x="24" y="50" width="22" height="30" fill="#7aa6c9"/><rect x="50" y="56" width="26" height="24" fill="#c9a26b"/><rect x="28" y="104" width="40" height="26" fill="#9bb88a"/>' +
        '<rect x="276" y="40" width="66" height="50" rx="4" fill="#cfe3f3" stroke="#9db8cf"/><line x1="309" y1="40" x2="309" y2="90" stroke="#9db8cf"/>' +
        '<line class="sv-grid" x1="0" y1="206" x2="360" y2="206"/>';
    }
    function person() {
      return ln("hip", "kn", "", 13).replace('class=""', 'stroke="#44506a"') + ln("kn", "an", "", 12).replace('class=""', 'stroke="#44506a"') +
        ln("hip", "kn2", "", 12).replace('class=""', 'stroke="#3a4459"') + ln("kn2", "an2", "", 11).replace('class=""', 'stroke="#3a4459"') +
        ln("neck", "hip", "", 22).replace('class=""', 'class="sv-shirt" stroke="var(--accent)"') +
        ln("sh", "el", "", 10).replace('class=""', 'stroke="var(--accent)"') + ln("el", "wr", "", 9).replace('class=""', 'stroke="#d9a57c"') +
        '<rect class="sv-box" x="208" y="142" width="46" height="38" rx="3"/>' +
        '<circle cx="196" cy="74" r="15" fill="#d9a57c"/><path d="M182 70 Q186 54 204 60 Q210 64 210 70 Q200 62 182 70Z" fill="#3b2a22"/>' +
        '<circle cx="204" cy="73" r="1.8" fill="#3b2a22"/><path d="M203 82 Q207 84 210 81" stroke="#3b2a22" stroke-width="1.5" fill="none"/>';
    }
    function skeleton() {
      let h = '<rect class="sv-bg" x="0" y="0" width="360" height="230"/><line class="sv-grid" x1="0" y1="206" x2="360" y2="206"/>';
      BONES.forEach((b) => { h += ln(b[0], b[1], "sv-bone"); });
      Object.keys(J).forEach((k) => { h += '<circle class="sv-joint" cx="' + J[k][0] + '" cy="' + J[k][1] + '" r="' + (k === "head" ? 9 : 4.5) + '"/>'; });
      h += '<rect class="sv-ghost" x="208" y="142" width="46" height="38" rx="3"/><text class="sv-lbl" x="231" y="196" text-anchor="middle">' + L("¿caja?", "box?") + "</text>";
      return h;
    }
    function imu() {
      // Silueta pequeña con el sensor y tres ejes de aceleración en el tiempo.
      let h = '<rect class="sv-bg" x="0" y="0" width="360" height="230"/>';
      h += '<g transform="translate(-96 34) scale(.75)" opacity=".55">' + BONES.map((b) => ln(b[0], b[1], "", 6).replace('class=""', 'stroke="var(--muted)"')).join("") + '<circle cx="196" cy="74" r="10" fill="var(--muted)"/></g>';
      const s = pos === "waist" ? [160, 142] : [220, 148];
      h += '<circle class="sv-mark" cx="' + (s[0] * 0.75 - 96) + '" cy="' + (s[1] * 0.75 + 34) + '" r="6"/>';
      const X0 = 112, X1 = 350, rows = [[62, 0], [122, 1], [182, 2]];
      const rnd = rng(pos === "waist" ? 3 : 9);
      rows.forEach(([cy, k]) => {
        h += '<line class="sv-grid" x1="' + X0 + '" y1="' + cy + '" x2="' + X1 + '" y2="' + cy + '"/>';
        let d = "";
        for (let i = 0; i <= 120; i++) {
          const t = i / 120;
          // Levantamiento centrado en t = 0,5: bajar, coger, subir.
          const lift = Math.exp(-Math.pow((t - 0.42) / 0.07, 2)) - Math.exp(-Math.pow((t - 0.62) / 0.07, 2));
          let v;
          if (pos === "waist") v = [0.35, 1, 0.2][k] * lift + 0.04 * (rnd() - 0.5);
          else {
            const fidget = (t < 0.3 || t > 0.75) ? 0.32 * Math.sin(t * 90 + k) * Math.sin(t * 13) : 0;
            v = [0.6, 0.8, 0.5][k] * lift + fidget * [1, 0.7, 1.2][k] + 0.12 * (rnd() - 0.5);
          }
          d += (i ? "L" : "M") + (X0 + t * (X1 - X0)).toFixed(1) + " " + (cy - v * 22).toFixed(1);
        }
        h += '<path class="sv-trace sv-t' + k + '" d="' + d + '"/><text class="sv-lbl" x="' + (X0 - 6) + '" y="' + (cy + 4) + '" text-anchor="end">' + ["x", "y", "z"][k] + "</text>";
      });
      h += '<text class="sv-lbl" x="' + X1 + '" y="222" text-anchor="end">' + L("tiempo →", "time →") + "</text>" +
        '<text class="sv-lbl" x="' + X0 + '" y="22">' + L("aceleración en 3 ejes", "acceleration on 3 axes") + "</text>";
      return h;
    }
    const PM = { 1: ["Muy bajo", "Very low"], 2: ["Bajo", "Low"], 3: ["Alto", "High"] };
    const TXT = {
      imu: {
        m: ["La aceleración lineal, la velocidad angular y el campo magnético en tres ejes, como una serie temporal de C canales por T instantes (C = 9 en una IMU de 9 ejes). Con 50 Hz basta, porque los movimientos cotidianos no superan los 15 a 20 Hz.",
            "Linear acceleration, angular velocity and the magnetic field on three axes, as a time series of C channels by T instants (C = 9 in a 9-axis IMU). 50 Hz is enough, because everyday movements don't exceed 15 to 20 Hz."],
        p: 1, pt: ["Solo series numéricas, sin imágenes.", "Only numerical series, no images."]
      },
      pose: {
        m: ["Las coordenadas de las articulaciones principales (hombros, codos, caderas, rodillas…) en cada instante, con cámaras de profundidad como Azure Kinect o con estimadores sobre vídeo normal como OpenPose o MediaPipe.",
            "The coordinates of the main joints (shoulders, elbows, hips, knees…) at each instant, from depth cameras such as Azure Kinect or from estimators run on normal video such as OpenPose or MediaPipe."],
        l: ["Necesita ver las articulaciones, así que sufre con oclusiones y con cámaras muy altas o lejanas, y pierde los objetos y el contexto: aquí la caja ha desaparecido.",
            "It needs to see the joints, so it struggles with occlusions and with very high or distant cameras, and it loses objects and context: here the box has vanished."],
        p: 2, pt: ["Guarda la geometría del cuerpo, no la cara ni el fondo (privacidad por diseño).", "It keeps the body's geometry, not the face or the background (privacy by design)."]
      },
      video: {
        m: ["Una secuencia de fotogramas en color. El flujo óptico calcula cómo se desplaza cada punto entre fotogramas y así separa el movimiento de lo que está quieto.",
            "A sequence of colour frames. Optical flow computes how each point moves between frames and so separates the movement from what stays still."],
        l: ["Es el que más contexto ve, pero es sensible a la luz, las sombras y las oclusiones, y es lo más costoso de procesar.",
            "It sees the most context, but it's sensitive to lighting, shadows and occlusions, and it's the most expensive to process."],
        p: 3, pt: ["Registra imágenes identificables, lo que exige evaluación de impacto y minimización de datos bajo el RGPD.", "It records identifiable images, which requires an impact assessment and data minimisation under the GDPR."]
      }
    };
    const IMUL = {
      waist: ["Hay ruido por holgura del sensor o interferencias, y actividades parecidas dan señales parecidas. En la cintura es lo más fiable para la marcha, las posturas y las caídas, y aquí se ve con claridad cómo baja y sube el cuerpo.",
              "There's noise from a loose sensor or interference, and similar activities give similar signals. At the waist it's most reliable for gait, posture and falls, and here you can clearly see the body going down and up."],
      wrist: ["Hay ruido por holgura del sensor o interferencias, y actividades parecidas dan señales parecidas. En la muñeca sirve para gestos con objetos, pero capta también movimientos que no tienen que ver con la tarea, y la señal se llena de picos.",
              "There's noise from a loose sensor or interference, and similar activities give similar signals. At the wrist it suits gestures with objects, but it also picks up movements unrelated to the task, and the signal fills with spikes."]
    };
    function draw() {
      svg.innerHTML = mode === "video" ? scene() + person() : mode === "pose" ? skeleton() : imu();
      posSeg.hidden = mode !== "imu";
      const t = TXT[mode];
      const lim = mode === "imu" ? IMUL[pos] : t.l;
      let bars = "";
      for (let i = 1; i <= 3; i++) bars += "<i" + (i <= t.p ? ' class="on"' : "") + "></i>";
      info.innerHTML = "<h5>" + L("Qué mide", "What it measures") + "</h5><p>" + T(t.m) + "</p>" +
        "<h5>" + L("Limitaciones", "Limitations") + "</h5><p>" + T(lim) + "</p>" +
        "<h5>" + L("Riesgo para la privacidad", "Privacy risk") + '</h5><div class="pm l' + t.p + '"><span class="pm-bar" aria-hidden="true">' + bars + "</span><b>" + T(PM[t.p]) + '</b></div><p class="small muted">' + T(t.pt) + "</p>";
    }
    seg($("#sens-seg"), "data-s", (v) => { mode = v; draw(); });
    seg(posSeg, "data-p", (v) => { pos = v; draw(); });
    onLang(draw); draw();
  })();

  /* ---------- 03 · de la señal inercial a una etiqueta ---------- */
  (function har() {
    const sig = $("#har-sig"); if (!sig) return;
    const sc = $("#har-sc"), slider = $("#har-w"), feat = $("#har-feat"), msg = $("#har-msg"), acc = $("#har-acc"), vbtn = $("#har-vert"), wt = $("#har-wt");
    const FS = 50, DUR = 24, WL = 2, NW = DUR - WL + 1;
    const CL = [["Quieto", "Still"], ["Caminar", "Walking"], ["Correr", "Running"], ["Escaleras", "Stairs"]];
    const P = {
      still: { f: 0, av: 0, ah: 0, h2: 0, n: 0.025 }, walk: { f: 1.85, av: 0.29, ah: 0.27, h2: 0.06, n: 0.04 },
      run: { f: 2.8, av: 0.92, ah: 0.55, h2: 0.18, n: 0.07 }, stairs: { f: 2.0, av: 0.52, ah: 0.15, h2: 0.14, n: 0.05 },
      fast: { f: 2.2, av: 0.34, ah: 0.49, h2: 0.06, n: 0.045 }
    };
    const SEGS = [{ k: "still", c: 0, t0: 0, t1: 4 }, { k: "walk", c: 1, t0: 4, t1: 9 }, { k: "run", c: 2, t0: 9, t1: 13 }, { k: "stairs", c: 3, t0: 13, t1: 18 }, { k: "fast", c: 1, t0: 18, t1: 24 }];
    const SN = { still: ["quieto", "still"], walk: ["caminar", "walking"], run: ["correr", "running"], stairs: ["escaleras", "stairs"], fast: ["caminar rápido", "fast walking"] };
    function gen(plan, seed) {
      const r = rng(seed);
      const gs = () => { const u = r() || 1e-9, v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
      const V = [], H = []; let ph = 0;
      plan.forEach((p) => {
        const q = P[p.k], n = Math.round(p.dur * FS);
        for (let i = 0; i < n; i++) {
          ph += 2 * Math.PI * q.f / FS;
          V.push(q.av * Math.sin(ph) + q.h2 * Math.sin(2 * ph + 0.6) + q.n * gs());
          H.push(q.ah * Math.sin(ph + 1.1) + q.n * gs());
        }
      });
      return { V, H };
    }
    const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
    const sd = (a) => { const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) * (x - m), 0) / a.length); };
    function domF(a) {
      const n = a.length, m = mean(a), NP = 512, mg = [];
      let best = 0, bk = 4;
      for (let k = 4; k <= 48; k++) {
        let re = 0, im = 0;
        for (let i = 0; i < n; i++) {
          const x = (a[i] - m) * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (n - 1))), ang = 2 * Math.PI * k * i / NP;
          re += x * Math.cos(ang); im -= x * Math.sin(ang);
        }
        mg[k] = re * re + im * im;
        if (mg[k] > best) { best = mg[k]; bk = k; }
      }
      let d = 0;
      if (bk > 4 && bk < 48) { const den = mg[bk - 1] - 2 * mg[bk] + mg[bk + 1]; if (den) d = 0.5 * (mg[bk - 1] - mg[bk + 1]) / den; }
      return (bk + d) * FS / NP;
    }
    function feats(S, i0) {
      const v = S.V.slice(i0, i0 + WL * FS), h = S.H.slice(i0, i0 + WL * FS), sv = sd(v), sh = sd(h), E = Math.hypot(sv, sh);
      return { E, F: E < 0.08 ? 0 : domF(v), R: sv / (sv + sh + 1e-9) };
    }
    // «Entrenamiento»: centroides de cada clase con caminar a ritmo normal (sin caminar rápido).
    const C = [];
    ["still", "walk", "run", "stairs"].forEach((k, c) => {
      const S = gen([{ k, dur: 12 }], 101 + c), fs = [];
      for (let t = 0; t + WL <= 12; t++) fs.push(feats(S, t * FS));
      C[c] = { F: mean(fs.map((f) => f.F)), E: mean(fs.map((f) => f.E)), R: mean(fs.map((f) => f.R)) };
    });
    const S = gen(SEGS.map((s) => ({ k: s.k, dur: s.t1 - s.t0 })), 7);
    const segAt = (t) => SEGS.find((s) => t >= s.t0 && t < s.t1);
    const W = [];
    for (let s = 0; s < NW; s++) {
      const a = segAt(s), b = segAt(s + WL - 0.001);
      W.push({ s, f: feats(S, s * FS), a, b, amb: a !== b });
    }
    let vert = false, cur = +slider.value;
    const SF = 1, SE = 0.25, SR = 0.15;
    function classify(f) {
      let b = 0, bd = Infinity;
      C.forEach((t, c) => {
        let d = Math.pow((f.F - t.F) / SF, 2) + Math.pow((f.E - t.E) / SE, 2);
        if (vert) d += Math.pow((f.R - t.R) / SR, 2);
        if (d < bd) { bd = d; b = c; }
      });
      return b;
    }
    // Señal: dos ejes, actividad real arriba.
    // Ancho del lienzo según la pantalla: estrecho en móvil (texto legible), ancho en escritorio.
    const RV = 76, RH = 130, K = 20;
    let VW = 0, X0 = 8, X1 = 332, base = "", pV = "", pH = "";
    const tx = (t) => X0 + (t / DUR) * (X1 - X0);
    function path(arr, cy) {
      let d = "";
      for (let i = 0; i < arr.length; i += 2) d += (i ? "L" : "M") + tx(i / FS).toFixed(1) + " " + (cy - arr[i] * K).toFixed(1);
      return d;
    }
    function layout() {
      const nw = (sig.parentElement.clientWidth || 340) > 560 ? 660 : 340;
      if (nw === VW) return false;
      VW = nw; X0 = VW > 400 ? 26 : 8; X1 = VW - (VW > 400 ? 14 : 8);
      sig.setAttribute("viewBox", "0 0 " + VW + " 190");
      base = "";
      SEGS.forEach((s) => { base += '<rect class="kf' + s.c + '" x="' + tx(s.t0).toFixed(1) + '" y="18" width="' + (tx(s.t1) - tx(s.t0) - 1.5).toFixed(1) + '" height="5" rx="2"/>'; });
      pV = path(S.V, RV); pH = path(S.H, RH);
      return true;
    }
    layout();
    window.addEventListener("resize", () => { if (layout()) drawSig(); });
    function drawSig() {
      const w = W[cur];
      let h = base;
      SEGS.forEach((s) => { h += '<text x="' + ((tx(s.t0) + tx(s.t1)) / 2).toFixed(1) + '" y="12" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--text)">' + T(SN[s.k]) + "</text>"; });
      h += '<line class="base" x1="' + X0 + '" y1="' + RV + '" x2="' + X1 + '" y2="' + RV + '"/><line class="base" x1="' + X0 + '" y1="' + RH + '" x2="' + X1 + '" y2="' + RH + '"/>';
      if (cur > 0) h += '<rect class="win-prev" x="' + tx(cur - 1) + '" y="32" width="' + (tx(WL) - tx(0)) + '" height="124" rx="4"/>';
      h += '<rect class="win" x="' + tx(cur) + '" y="32" width="' + (tx(WL) - tx(0)) + '" height="124" rx="4"/>';
      h += '<path class="tr-v" d="' + pV + '"/><path class="tr-h" d="' + pH + '"/>';
      h += '<text class="axt" x="' + (X0 + 2) + '" y="' + (RV - 34) + '">' + L("eje vertical", "vertical axis") + '</text><text class="axt" x="' + (X0 + 2) + '" y="' + (RH - 28) + '">' + L("eje de avance", "forward axis") + "</text>";
      for (let t = 0; t <= DUR; t += 4) h += '<text class="axt" x="' + tx(t) + '" y="176" text-anchor="' + (t === 0 ? "start" : t === DUR ? "end" : "middle") + '">' + t + " s</text>";
      sig.innerHTML = h;
      wt.textContent = w.s + "–" + (w.s + WL) + " s";
      slider.setAttribute("aria-valuetext", w.s + "–" + (w.s + WL) + " s");
    }
    // Espacio de características.
    const sx = (F) => 40 + (F / 3.5) * 250, sy = (E) => 190 - (E / 1.0) * 176;
    function shape(c, x, y, r, cls) {
      if (c === 0) return '<rect class="' + cls + '" x="' + (x - r) + '" y="' + (y - r) + '" width="' + 2 * r + '" height="' + 2 * r + '" rx="1"/>';
      if (c === 2) return '<path class="' + cls + '" d="M' + x + " " + (y - r * 1.2) + "L" + (x + r * 1.15) + " " + (y + r * 0.85) + "L" + (x - r * 1.15) + " " + (y + r * 0.85) + 'Z"/>';
      if (c === 3) return '<path class="' + cls + '" d="M' + x + " " + (y - r * 1.25) + "L" + (x + r * 1.25) + " " + y + "L" + x + " " + (y + r * 1.25) + "L" + (x - r * 1.25) + " " + y + 'Z"/>';
      return '<circle class="' + cls + '" cx="' + x + '" cy="' + y + '" r="' + r + '"/>';
    }
    const LBL = [[10, -9, "start"], [-10, 16, "end"], [10, -10, "start"], [-10, -9, "end"]];
    function drawSc() {
      let h = '<line class="ax" x1="40" y1="190" x2="292" y2="190"/><line class="ax" x1="40" y1="190" x2="40" y2="10"/>';
      [0, 1, 2, 3].forEach((f) => { h += '<text class="axt" x="' + sx(f) + '" y="203" text-anchor="middle">' + f + "</text>"; });
      [0, 0.5, 1].forEach((e) => { h += '<text class="axt" x="34" y="' + (sy(e) + 4) + '" text-anchor="end">' + fix(e, 1) + "</text>"; });
      h += '<text class="axt" x="292" y="184" text-anchor="end">' + L("frecuencia dominante (Hz) →", "dominant frequency (Hz) →") + "</text>";
      h += '<text class="axt" x="44" y="14">↑ ' + L("energía", "energy") + "</text>";
      W.forEach((w, i) => {
        if (i === cur) return;
        const x = sx(w.f.F), y = sy(w.f.E);
        h += w.amb ? '<circle class="pt kfa" cx="' + x + '" cy="' + y + '" r="3.2"/>' : shape(w.a.c, x, y, 4.6, "pt kf" + w.a.c);
      });
      C.forEach((t, c) => {
        const x = sx(t.F), y = sy(t.E);
        h += '<path class="cen ks' + c + '" d="M' + (x - 7) + " " + y + "H" + (x + 7) + "M" + x + " " + (y - 7) + "V" + (y + 7) + '"/>' +
          '<text class="cen-t" x="' + (x + LBL[c][0]) + '" y="' + (y + LBL[c][1]) + '" text-anchor="' + LBL[c][2] + '">' + T(CL[c]) + "</text>";
      });
      const w = W[cur], x = sx(w.f.F), y = sy(w.f.E);
      h += (w.amb ? '<circle class="pt kfa" cx="' + x + '" cy="' + y + '" r="4.5"/>' : shape(w.a.c, x, y, 6, "pt kf" + w.a.c)) + '<circle class="cur" cx="' + x + '" cy="' + y + '" r="11"/>';
      if (vert) h += '<text class="axt" x="292" y="30" text-anchor="end">' + L("+ proporción vertical (no cabe en el plano)", "+ vertical share (not shown on the plane)") + "</text>";
      sc.innerHTML = h;
    }
    function drawFeat() {
      const w = W[cur], f = w.f, pr = classify(f);
      const row = (name, val, frac, off) => '<div class="hf' + (off ? " off" : "") + '"><div class="hf-top"><span>' + name + "</span><b class=\"num\">" + val + '</b></div><div class="hf-bar"><i style="width:' + Math.min(100, frac * 100).toFixed(0) + '%"></i></div></div>';
      let h = row(L("Energía (desviación típica)", "Energy (standard deviation)"), fix(f.E, 2), f.E / 1.0) +
        row(L("Frecuencia dominante (FFT)", "Dominant frequency (FFT)"), f.F ? fix(f.F, 1) + " Hz" : L("sin ritmo", "no rhythm"), f.F / 3.5) +
        row(L("Proporción vertical", "Vertical share") + (vert ? "" : L(" · no se usa", " · not used")), pc(f.R), f.R, !vert);
      const real = w.amb ? L("1 s de " + SN[w.a.k][0] + " y 1 s de " + SN[w.b.k][0], "1 s of " + SN[w.a.k][1] + " and 1 s of " + SN[w.b.k][1]) : T(SN[w.a.k]);
      const ok = !w.amb && pr === w.a.c;
      h += '<div class="hf-pred ' + (w.amb ? "amb" : ok ? "ok" : "no") + '">' + L("Predicción: ", "Prediction: ") + '<b><i class="kdot kf' + pr + '" style="background:var(--k' + pr + ')"></i>' + T(CL[pr]) + "</b><br>" +
        L("Real: ", "Actual: ") + real + (w.amb ? "" : ok ? " ✓" : " ✗") + "</div>";
      feat.innerHTML = h;
      // Mensaje.
      let m;
      if (w.amb) m = L("Esta ventana mezcla un segundo de " + SN[w.a.k][0] + " y otro de " + SN[w.b.k][0] + ", así que ni siquiera hay una etiqueta correcta clara. Así de borrosas son las fronteras entre actividades, y el clasificador solo puede dar una etiqueta por ventana.",
        "This window mixes one second of " + SN[w.a.k][1] + " with one of " + SN[w.b.k][1] + ", so there isn't even a clear correct label. That's how fuzzy the boundaries between activities are, and the classifier can only give one label per window.");
      else if (w.a.k === "fast" && !ok) m = L("Es caminar, pero más rápido que el caminar con el que se entrenó, y su ritmo y su energía se parecen más a subir escaleras. Es la ambigüedad entre clases de perfil parecido; prueba a añadir el eje vertical.",
        "It's walking, but faster than the walking it was trained on, and its rhythm and energy look more like climbing stairs. That's the ambiguity between classes with similar profiles; try adding the vertical axis.");
      else if (w.a.k === "fast" && vert) m = L("Ahora sí: al subir escaleras casi todo el movimiento es vertical, mientras que al caminar rápido hay mucho avance, y la proporción vertical lo separa. Elegir bien las características es justo el trabajo del enfoque clásico.",
        "Now it works: when climbing stairs almost all the movement is vertical, whereas fast walking has a lot of forward motion, and the vertical share separates them. Choosing the right features is exactly the job of the classical approach.");
      else if (!ok) m = L("El clasificador se equivoca, porque las características de esta ventana caen más cerca de «" + CL[pr][0].toLowerCase() + "» que de lo que se entrenó como «" + CL[w.a.c][0].toLowerCase() + "».",
        "The classifier gets it wrong, because this window's features fall closer to “" + CL[pr][1].toLowerCase() + "” than to what it was trained on as “" + CL[w.a.c][1].toLowerCase() + "”.");
      else m = {
        still: L("Casi sin energía ni ritmo, así que encaja con estar quieto.", "Almost no energy and no rhythm, so it fits standing still."),
        walk: L("Un ritmo de unos dos pasos por segundo con energía moderada encaja con caminar.", "A rhythm of about two steps a second with moderate energy fits walking."),
        run: L("Correr eleva a la vez la energía y la frecuencia dominante respecto a caminar, y esta ventana está claramente en esa zona.", "Running raises both the energy and the dominant frequency compared with walking, and this window sits clearly in that zone."),
        stairs: vert ? L("Al subir escaleras casi todo el movimiento es vertical, y con esa característica se reconoce sin dudas.", "Climbing stairs is almost all vertical movement, and with that feature it's recognised without doubt.")
                     : L("Acierta, aunque en este plano las escaleras quedan muy cerca de caminar rápido: se notan sobre todo en el eje vertical.", "It's right, although on this plane stairs sit very close to fast walking: they show up mainly on the vertical axis.")
      }[w.a.k] || "";
      msg.textContent = m;
      let good = 0, n = 0;
      W.forEach((x) => { if (!x.amb) { n++; if (classify(x.f) === x.a.c) good++; } });
      acc.textContent = L("Ventanas bien clasificadas: " + good + " de " + n, "Windows classified correctly: " + good + " of " + n);
    }
    function draw() { drawSig(); drawSc(); drawFeat(); }
    slider.addEventListener("input", () => { cur = +slider.value; draw(); });
    vbtn.addEventListener("click", () => { vert = !vert; vbtn.classList.toggle("on", vert); vbtn.setAttribute("aria-pressed", vert ? "true" : "false"); draw(); });
    onLang(draw); draw();
  })();

  /* ---------- 03 · de la cara a una etiqueta ---------- */
  (function facePipe() {
    const host = $("#fpipe"); if (!host) return;
    const svg = $("#face-svg"), txt = $("#face-txt"), steps = $$(".face-st", host);
    let cur = 0;
    function face(x, y, s, rot) {
      return '<g transform="translate(' + x + " " + y + ") rotate(" + rot + ") scale(" + s + ')">' +
        '<ellipse class="fs-skin" cx="0" cy="0" rx="30" ry="38"/><path class="fs-dk" d="M-31 -6 Q-30 -44 0 -40 Q30 -44 31 -6 Q24 -30 0 -28 Q-24 -30 -31 -6Z"/>' +
        '<ellipse class="fs-dk" cx="-11" cy="-4" rx="3.2" ry="3.6"/><ellipse class="fs-dk" cx="11" cy="-4" rx="3.2" ry="3.6"/>' +
        '<path class="fs-line" d="M-17 -13 Q-11 -16 -5 -13 M5 -13 Q11 -16 17 -13"/><path class="fs-line" d="M0 0 L-2 9 L2 10"/><path class="fs-line" d="M-12 18 Q0 27 12 18"/></g>';
    }
    const SC = [["alegría", "joy", 0.58], ["sorpresa", "surprise", 0.17], ["neutral", "neutral", 0.12], ["tristeza", "sadness", 0.05], ["miedo", "fear", 0.04], ["ira", "anger", 0.02], ["asco", "disgust", 0.02]];
    function drawSvg() {
      let h = "";
      if (cur === 0) h = face(66, 86, 0.62, -18) + '<text class="fs-t" x="196" y="142" text-anchor="end">' + L("girada, pequeña, descentrada", "tilted, small, off-centre") + "</text>";
      else if (cur === 1) {
        h = face(100, 76, 1, 0) + '<rect class="fs-box" x="62" y="30" width="76" height="92" rx="6"/>';
        [[-11, -4], [11, -4], [0, 9], [-12, 18], [12, 18]].forEach((p) => { h += '<circle class="fs-lm" cx="' + (100 + p[0]) + '" cy="' + (76 + p[1]) + '" r="3.4"/>'; });
      } else if (cur === 2) {
        const tile = (x, lab, inner) => '<rect class="fs-tile" x="' + x + '" y="34" width="52" height="58" rx="6"/>' + inner + '<text class="fs-t" x="' + (x + 26) + '" y="108" text-anchor="middle">' + lab + "</text>";
        let e = "";
        [[10, 44, 20, 50], [28, 46, 36, 40], [14, 70, 26, 76], [38, 62, 46, 70], [12, 58, 22, 58], [36, 80, 46, 80]].forEach((l) => { e += '<line class="fs-edge" x1="' + (6 + l[0]) + '" y1="' + l[1] + '" x2="' + (6 + l[2]) + '" y2="' + l[3] + '"/>'; });
        const parts = '<ellipse class="fs-dk" cx="84" cy="52" rx="4" ry="4.5"/><ellipse class="fs-dk" cx="100" cy="52" rx="4" ry="4.5"/><path class="fs-line" d="M80 74 Q92 82 104 74"/>';
        h = tile(6, L("bordes", "edges"), e) + '<text class="fs-t" x="63" y="66" text-anchor="middle">→</text>' + tile(66, L("partes", "parts"), parts) +
          '<text class="fs-t" x="123" y="66" text-anchor="middle">→</text>' + tile(130, L("cara", "face"), face(156, 63, 0.55, 0)) +
          '<text class="fs-t" x="100" y="136" text-anchor="middle">' + L("capas de la red, de simples a complejas", "network layers, from simple to complex") + "</text>";
      } else {
        SC.forEach((s, i) => {
          const y = 14 + i * 18, w = s[2] * 190;
          h += '<text class="fs-bt" x="58" y="' + (y + 9) + '" text-anchor="end">' + T(s) + '</text><rect class="fs-bar' + (i === 0 ? " top" : "") + '" x="64" y="' + y + '" width="' + w.toFixed(1) + '" height="12" rx="3"/>' +
            '<text class="fs-bt" x="' + (70 + w).toFixed(1) + '" y="' + (y + 9) + '">' + fix(s[2], 2) + "</text>";
        });
      }
      svg.innerHTML = h;
    }
    const TX = [
      ["El sistema recibe la imagen o el vídeo tal como llega: la cara puede estar girada, lejos o mal iluminada, y esa variación no tiene nada que ver con la expresión.",
       "The system receives the image or video as it comes: the face may be tilted, far away or badly lit, and that variation has nothing to do with the expression."],
      ["Primero se detecta la cara y se alinea con puntos de referencia como los ojos, la nariz y la boca. Así se reduce la variación de tamaño y de giro, lo que mejora el rendimiento.",
       "First the face is detected and aligned using landmarks such as the eyes, nose and mouth. That reduces variation in size and rotation, which improves performance."],
      ["La imagen normalizada entra en una red convolucional (CNN), que la recorre con filtros pequeños: las primeras capas captan bordes y las siguientes los combinan en partes de la cara cada vez más complejas. Con vídeo, la CNN se combina con redes que procesan secuencias.</p><p>Hacen falta muchas imágenes etiquetadas, porque con pocas la red se sobreajusta, es decir, memoriza los ejemplos en lugar de generalizar, y además tiene que aprender a ignorar la iluminación, la postura de la cabeza o la identidad de la persona.",
       "The normalised image goes into a convolutional network (CNN), which scans it with small filters: the first layers pick up edges and later ones combine them into increasingly complex parts of the face. With video, the CNN is combined with networks that process sequences.</p><p>It needs a lot of labelled images, because with few the network overfits, that is, it memorises the examples instead of generalising, and it also has to learn to ignore lighting, head pose and the person's identity."],
      ["Las capas finales dan una puntuación por categoría y el sistema elige la más alta; con un enfoque dimensional devolvería en su lugar valores de valencia y activación.</p><p>«Alegría» significa que la imagen se parece a las que los anotadores del dataset etiquetaron así, no que la persona esté alegre. <span class=\"muted\">Puntuaciones ilustrativas.</span>",
       "The final layers give a score per category and the system picks the highest; with a dimensional approach it would return valence and arousal values instead.</p><p>“Joy” means the image looks like the ones the dataset's annotators labelled that way, not that the person is happy. <span class=\"muted\">Illustrative scores.</span>"]
    ];
    function draw() {
      steps.forEach((b, i) => { b.classList.toggle("on", i === cur); b.setAttribute("aria-pressed", i === cur ? "true" : "false"); });
      drawSvg();
      txt.innerHTML = "<p>" + T(TX[cur]) + "</p>";
    }
    steps.forEach((b) => b.addEventListener("click", () => { cur = +b.dataset.i; draw(); }));
    onLang(draw); draw();
  })();

  /* ---------- 03 · fusión temprana o tardía ---------- */
  (function fusion() {
    const svg = $("#fus-svg"); if (!svg) return;
    const msg = $("#fus-msg");
    let mode = "early";
    const box = (x, y, w, h, cls, t, sub, tcls) => '<rect class="bx ' + cls + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="9"/>' +
      '<text class="t' + (tcls ? " " + tcls : "") + '" x="' + (x + w / 2) + '" y="' + (y + h / 2 - (sub ? 7 : 0)) + '">' + t + "</text>" +
      (sub ? '<text class="t sm" x="' + (x + w / 2) + '" y="' + (y + h / 2 + 10) + '">' + sub + "</text>" : "");
    const line = (x1, y1, x2, y2) => '<path class="ln" d="M' + x1 + " " + y1 + " C" + x1 + " " + (y1 + y2) / 2 + " " + x2 + " " + (y1 + y2) / 2 + " " + x2 + " " + y2 + '"/>';
    function draw() {
      const IN = [L("Cara", "Face"), L("Voz", "Voice"), "EEG"];
      let h = '<defs><marker id="fus-ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--muted)"/></marker></defs>';
      IN.forEach((t, i) => { h += box(10 + i * 120, 8, 100, 34, "in", t); });
      if (mode === "early") {
        h += "<g>";
        [60, 180, 300].forEach((x, i) => { h += line(x, 42, 100 + i * 80, 96); });
        h += box(30, 98, 300, 60, "mid", L("Un solo vector con todas las características", "One vector with all the features"));
        for (let i = 0; i < 9; i++) h += '<rect class="vec c' + Math.floor(i / 3) + '" x="' + (110 + i * 16) + '" y="136" width="12" height="12" rx="2"/>';
        h += line(180, 158, 180, 188) + box(105, 190, 150, 38, "", L("Un clasificador", "One classifier")) + line(180, 228, 180, 248) +
          box(120, 250, 120, 32, "out", L("Etiqueta", "Label"), null, "o") + "</g>";
      } else {
        const dec = [L("alegría 0,7", "joy 0.7"), L("neutro 0,6", "neutral 0.6"), L("alegría 0,5", "joy 0.5")];
        h += "<g>";
        [0, 1, 2].forEach((i) => { const x = 10 + i * 120; h += line(x + 50, 42, x + 50, 92) + box(x, 94, 100, 48, "", L("Clasificador", "Classifier"), dec[i]) + line(x + 50, 142, 180, 188); });
        h += box(85, 190, 190, 38, "mid", L("Combinar las decisiones", "Combine the decisions")) + line(180, 228, 180, 248) +
          box(120, 250, 120, 32, "out", L("alegría", "joy"), null, "o") + "</g>";
      }
      svg.innerHTML = h;
      msg.textContent = mode === "early"
        ? L("Las características de las tres señales se juntan en un único vector antes de clasificar, así que un solo modelo decide con toda la información a la vez.",
            "The features of the three signals are joined into a single vector before classifying, so one model decides with all the information at once.")
        : L("Cada señal tiene su propio clasificador y al final se combinan sus decisiones, como hizo DEAP. Las decisiones del ejemplo son ilustrativas, y fíjate en que los tres clasificadores se entrenan contra la misma etiqueta.",
            "Each signal has its own classifier and their decisions are combined at the end, as DEAP did. The example decisions are illustrative, and notice that all three classifiers are trained against the same label.");
    }
    seg($("#fus-seg"), "data-f", (v) => { mode = v; draw(); });
    onLang(draw); draw();
  })();

  /* ---------- 04 · matriz de confusión ---------- */
  (function confusion() {
    const grid = $("#cm-grid"); if (!grid) return;
    const met = $("#cm-met"), msg = $("#cm-msg"), sTP = $("#cm-tp"), sFP = $("#cm-fp"), vTP = $("#cm-tpv"), vFP = $("#cm-fpv"), pre = $("#cm-pre");
    let tp = 0, fp = 0;
    function cell(n, tot, good, lab) {
      return '<div class="cm-c ' + (good ? "g" : "r") + '"><i style="opacity:' + (0.05 + 0.4 * n / tot).toFixed(2) + '"></i><b>' + n + "</b><small>" + lab + "</small></div>";
    }
    function bar(name, v, txtNA) {
      if (v == null) return '<div class="mt na"><div class="mt-top"><span>' + name + "</span><b>" + txtNA + '</b></div><div class="mt-bar"><i style="width:0"></i></div></div>';
      return '<div class="mt"><div class="mt-top"><span>' + name + "</span><b>" + pc(v) + '</b></div><div class="mt-bar"><i style="width:' + (v * 100).toFixed(1) + '%"></i></div></div>';
    }
    function draw() {
      const fn = 200 - tp, tn = 800 - fp;
      const accV = (tp + tn) / 1000, prec = tp + fp > 0 ? tp / (tp + fp) : null, rec = tp / 200, f1 = prec && rec ? 2 * prec * rec / (prec + rec) : 0;
      vTP.textContent = tp; vFP.textContent = fp;
      grid.innerHTML = '<div></div><div class="cm-h">' + L("Predicho: enfado", "Predicted: anger") + '</div><div class="cm-h">' + L("Predicho: neutro", "Predicted: neutral") + "</div>" +
        '<div class="cm-h r">' + L("Real: enfado (200)", "Actual: anger (200)") + "</div>" + cell(tp, 200, true, L("aciertos", "correct")) + cell(fn, 200, false, L("enfados sin detectar", "missed anger")) +
        '<div class="cm-h r">' + L("Real: neutro (800)", "Actual: neutral (800)") + "</div>" + cell(fp, 800, false, L("falsas alarmas", "false alarms")) + cell(tn, 800, true, L("aciertos", "correct"));
      met.innerHTML = bar(L("Exactitud", "Accuracy"), accV) + bar(L("Precisión (enfado)", "Precision (anger)"), prec, L("no se puede calcular", "can't be computed")) +
        bar(L("Recall (enfado)", "Recall (anger)"), rec) + bar("F1 (" + L("enfado", "anger") + ")", f1);
      let m;
      if (tp === 0 && fp === 0) m = L("Acierta el 80 % sin detectar ni un enfado. Como no marca ninguno, la precisión ni siquiera se puede calcular, y el recall y el F1 son 0: la clase mayoritaria infla la exactitud.",
        "It's right 80% of the time without detecting a single case of anger. Since it flags none, precision can't even be computed, and recall and F1 are 0: the majority class inflates the accuracy.");
      else if (rec >= 0.9 && accV < 0.8) m = L("La exactitud es peor que la del modelo que dice siempre «neutro» y, sin embargo, este detecta casi todos los enfados, a costa de muchas falsas alarmas. Cuál es mejor depende de lo que cueste cada error.",
        "Accuracy is worse than the always-“neutral” model's, and yet this one detects almost every case of anger, at the cost of many false alarms. Which is better depends on what each error costs.");
      else if (accV >= 0.85 && rec >= 0.6) m = L("La exactitud solo sube " + Math.round((accV - 0.8) * 100) + " puntos respecto al 80 %, pero el recall pasa de 0 a " + pc(rec) + ". La diferencia real entre los modelos solo se ve en las métricas por clase.",
        "Accuracy only rises " + Math.round((accV - 0.8) * 100) + " points above 80%, but recall goes from 0 to " + pc(rec) + ". The real difference between the models only shows in the per-class metrics.");
      else m = L("Fíjate en que la exactitud se mueve poco mientras el recall cambia mucho, porque el enfado es solo el 20 % de los datos.",
        "Notice that accuracy barely moves while recall changes a lot, because anger is only 20% of the data.");
      msg.textContent = m;
      $$(".btn", pre).forEach((b) => { const on = +b.dataset.tp === tp && +b.dataset.fp === fp; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
    }
    $$(".btn", pre).forEach((b) => b.addEventListener("click", () => { tp = +b.dataset.tp; fp = +b.dataset.fp; sTP.value = tp; sFP.value = fp; draw(); }));
    sTP.addEventListener("input", () => { tp = +sTP.value; draw(); });
    sFP.addEventListener("input", () => { fp = +sFP.value; draw(); });
    onLang(draw); draw();
  })();

  /* ---------- 04 · 19 de cada 100 ---------- */
  (function u19() {
    const grid = $("#u19-grid"); if (!grid) return;
    const big = $("#u19-big"), cap = $("#u19-cap");
    let v = 19;
    const order = Array.from({ length: 100 }, (_, i) => i), r = rng(19);
    for (let i = 99; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = order[i]; order[i] = order[j]; order[j] = t; }
    const lit = new Set(order.slice(0, 19));
    const cells = [];
    for (let i = 0; i < 100; i++) { const c = document.createElement("i"); grid.appendChild(c); cells.push(c); }
    function draw() {
      cells.forEach((c, i) => { const on = v === 100 || lit.has(i); c.style.transitionDelay = on ? (i * 4) + "ms" : "0ms"; c.classList.toggle("on", on); });
      big.textContent = v + L(" de 100", " in 100");
      cap.textContent = v === 19
        ? L("De media, el gesto asociado a una emoción apareció en solo un 19 % de los casos en que la persona vivía esa emoción (metaanálisis de 47 estudios y 3.599 participantes, en la revisión de Barrett et al.). El gesto no es un indicador fiable ni específico de lo que se siente.",
            "On average, the gesture associated with an emotion appeared in only 19% of the cases where the person was feeling that emotion (a meta-analysis of 47 studies and 3,599 participants, in Barrett et al.'s review). The gesture isn't a reliable or specific indicator of what someone feels.")
        : L("Para «leer» la emoción en la cara, el gesto tendría que aparecer casi siempre que se vive la emoción (fiabilidad) y casi nunca sin ella (especificidad). Es lo que da por hecho un sistema que traduce una sonrisa en alegría.",
            "To “read” the emotion in the face, the gesture would have to appear almost every time the emotion is felt (reliability) and almost never without it (specificity). That's what a system assumes when it translates a smile into joy.");
    }
    seg($("#u19-seg"), "data-v", (x) => { v = +x; draw(); });
    onLang(draw); draw();
  })();

  /* ---------- 04 · ¿qué demuestra este resultado? ---------- */
  (function sorter() {
    const host = $("#sort"); if (!host) return;
    const IT = [
      { r: ["Un modelo acierta el 90 % de las etiquetas de AffectNet.", "A model gets 90% of AffectNet's labels right."],
        c: ["Identifica lo que sienten las personas.", "It identifies what people feel."], ok: false,
        w: ["Demuestra que coincide con lo que los anotadores creen ver en las caras, que es rendimiento predictivo. Si esas etiquetas son lo que la persona siente es una cuestión de validez que la cifra no responde.",
            "It shows the model agrees with what annotators think they see in the faces, which is predictive performance. Whether those labels are what the person feels is a validity question the figure doesn't answer."] },
      { r: ["Al evaluar con personas que no estaban en el entrenamiento, un modelo de actividades mantiene su rendimiento.", "When tested on people who weren't in the training data, an activity model keeps its performance."],
        c: ["Es razonable esperar que funcione con personas nuevas en condiciones parecidas.", "It's reasonable to expect it to work with new people in similar conditions."], ok: true,
        w: ["Esa es justo la prueba adecuada para esa conclusión. Eso sí, no dice nada de otros sensores, posiciones o entornos, que habría que probar aparte.",
            "That's exactly the right test for that conclusion. It says nothing, though, about other sensors, placements or settings, which would need testing separately."] },
      { r: ["Al añadir la voz y el EEG a la cara, el F1 sube.", "Adding voice and EEG to the face raises the F1."],
        c: ["La etiqueta ya representa mejor la emoción.", "The label now represents the emotion better."], ok: false,
        w: ["La fusión ajusta mejor el modelo a la misma etiqueta, pero no cambia lo que esa etiqueta mide, que es justo lo que advierte la aclaración del profesorado.",
            "Fusion fits the model better to the same label, but it doesn't change what that label measures, which is exactly what the teaching staff's clarification warns about."] },
      { r: ["Un detector de caídas acierta casi siempre con voluntarios jóvenes en el laboratorio.", "A fall detector is almost always right with young volunteers in the lab."],
        c: ["Funcionará igual de bien en una residencia.", "It will work just as well in a care home."], ok: false,
        w: ["En una residencia cambian la población (marcha lenta, bastones, sillas de ruedas) y el entorno, así que hay que validarlo allí con personas representativas.",
            "In a care home both the population (slow walking, sticks, wheelchairs) and the setting change, so it has to be validated there with representative people."] },
      { r: ["Un modelo de emociones en la voz rinde mucho peor al evaluarlo con un corpus distinto del de entrenamiento.", "A speech emotion model does much worse when tested on a different corpus from its training one."],
        c: ["Sus cifras en el corpus original eran optimistas para un uso real.", "Its figures on the original corpus were optimistic for real use."], ok: true,
        w: ["Es lo que encontraron Schuller et al.: las diferencias de grabación, ruido, idioma y forma de etiquetar hacen que el rendimiento dentro del mismo corpus sobreestime lo que pasará fuera.",
            "That's what Schuller et al. found: differences in recording, noise, language and labelling mean that performance within the same corpus overestimates what will happen outside it."] },
      { r: ["Los responsables de una empresa usuaria informan de un 13 % más de satisfacción tras implantar el sistema.", "The managers of a client company report 13% higher satisfaction after deploying the system."],
        c: ["Está demostrado que el sistema mejora la atención al cliente.", "It's proven that the system improves customer service."], ok: false,
        w: ["Es el caso de MetLife con Cogito: son datos que comunican ellos mismos, sin una evaluación independiente, así que conviene tomarlos con cautela.",
            "That's the MetLife case with Cogito: the figures are self-reported, with no independent evaluation, so they should be treated with caution."] },
      { r: ["En pruebas con datos del propio almacén y con sus operarios, un sistema de posturas tiene buenas métricas por clase.", "In tests with data from the warehouse itself and its own workers, a posture system has good per-class metrics."],
        c: ["Hay una base razonable para usarlo como apoyo en ese almacén.", "There's a reasonable basis for using it as a support in that warehouse."], ok: true,
        w: ["Se ha validado en las condiciones concretas de uso, con métricas por clase y sobre una acción observable, que es lo que pide la wiki para confiar en estos sistemas. Seguiría haciendo falta supervisión humana y vigilar la deriva.",
            "It's been validated in the specific conditions of use, with per-class metrics and on an observable action, which is what the wiki asks for before trusting these systems. Human oversight and monitoring for drift would still be needed."] },
      { r: ["La monitorización del conductor por cámara funciona bien de día y con la cara despejada.", "Camera-based driver monitoring works well by day and with the face unobstructed."],
        c: ["Protege al conductor en todas las condiciones.", "It protects the driver in all conditions."], ok: false,
        w: ["El propio manual de Tesla indica que no actúa con la cámara tapada, con poca luz o con gafas de sol o gorra que cubran los ojos. Que funcione en condiciones favorables no demuestra que proteja en todas.",
            "Tesla's own manual says it doesn't work with the camera covered, in low light or with sunglasses or a cap covering the eyes. Working in favourable conditions doesn't prove it protects in all of them."] },
      { r: ["HireVue retiró el análisis facial tras las críticas y una revisión interna.", "HireVue withdrew facial analysis after criticism and an internal review."],
        c: ["Esta tecnología es inútil en cualquier escenario.", "This technology is useless in any scenario."], ok: false,
        w: ["La retirada no lo demuestra por sí sola, aunque sí refleja los problemas prácticos y legales de aplicarla en selección de personal.",
            "The withdrawal doesn't prove that on its own, although it does reflect the practical and legal problems of using it in recruitment."] }
    ];
    const ans = {};
    function draw() {
      let h = "", good = 0, n = 0;
      IT.forEach((it, i) => {
        const a = ans[i], done = a != null, right = done && a === it.ok;
        if (done) { n++; if (right) good++; }
        h += '<div class="so' + (done ? (right ? " right" : " wrong") : "") + '"><p class="so-r"><small>' + L("Resultado", "Result") + "</small>" + T(it.r) + '</p><p class="so-c"><small>' + L("Conclusión", "Conclusion") + "</small>" + T(it.c) + '</p><div class="so-b">' +
          '<button class="btn sm' + (a === true ? " pick" : "") + '" data-i="' + i + '" data-v="1"' + (done ? " disabled" : "") + ">✓ " + L("Se sostiene", "Holds up") + "</button>" +
          '<button class="btn sm' + (a === false ? " pick" : "") + '" data-i="' + i + '" data-v="0"' + (done ? " disabled" : "") + ">✗ " + L("No se sostiene", "Doesn't hold") + "</button></div>" +
          (done ? '<p class="so-w"><b>' + (right ? L("Bien. ", "Right. ") : L("No exactamente. ", "Not quite. ")) + "</b>" + T(it.w) + "</p>" : "") + "</div>";
      });
      h += '<p class="sort-sc num">' + L("Llevas " + good + " de " + n + " bien", "You have " + good + " of " + n + " right") + (n === IT.length ? "" : L(" · quedan " + (IT.length - n), " · " + (IT.length - n) + " to go")) + "</p>";
      host.innerHTML = h;
    }
    host.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-i]"); if (!b || b.disabled) return;
      const i = +b.dataset.i; ans[i] = b.dataset.v === "1"; draw();
      const nb = host.querySelectorAll(".so")[i]; if (nb) nb.querySelector(".so-w").setAttribute("tabindex", "-1");
    });
    onLang(draw); draw();
  })();

  /* ---------- 05 · ¿con quién se evalúa? ---------- */
  (function split() {
    const grid = $("#split-grid"); if (!grid) return;
    const msg = $("#split-msg"), segEl = $("#split-seg");
    let mode = "rand", seed = 3;
    function assign() {
      const r = rng(seed), A = [];
      if (mode === "rand") {
        const idx = Array.from({ length: 64 }, (_, i) => i);
        for (let i = 63; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = idx[i]; idx[i] = idx[j]; idx[j] = t; }
        const te = new Set(idx.slice(0, 16));
        for (let p = 0; p < 8; p++) A.push(Array.from({ length: 8 }, (_, w) => te.has(p * 8 + w)));
      } else {
        const a = Math.floor(r() * 8); let b = Math.floor(r() * 7); if (b >= a) b++;
        for (let p = 0; p < 8; p++) A.push(Array.from({ length: 8 }, () => p === a || p === b));
      }
      return A;
    }
    function draw() {
      const A = assign();
      let h = "", both = 0, testP = [];
      A.forEach((row, p) => {
        const nt = row.filter(Boolean).length, isBoth = nt > 0 && nt < 8;
        if (isBoth) both++;
        if (nt === 8) testP.push(p + 1);
        h += '<div class="sp-row' + (isBoth ? " both" : "") + '"><span>' + L("Persona ", "Person ") + (p + 1) + '</span><div class="sp-cells">' +
          row.map((t) => '<i class="' + (t ? "te" : "tr") + '"></i>').join("") + "</div><b>" + (isBoth ? "⚠" + sr(L("en los dos lados", "on both sides")) : "") + "</b></div>";
      });
      grid.innerHTML = h;
      msg.textContent = mode === "rand"
        ? L(both + " de 8 personas tienen ventanas en entrenamiento y en prueba, así que el modelo se evalúa con gente cuya forma de moverse ya ha visto. Por eso el resultado suele ser más optimista de lo que pasará con alguien nuevo.",
            both + " of 8 people have windows in both training and test, so the model is tested on people whose way of moving it has already seen. That's why the result tends to be more optimistic than what will happen with someone new.")
        : L("Las personas " + testP.join(" y ") + " solo aparecen en prueba, así que el modelo nunca las ha visto, igual que pasará con un trabajador nuevo. Es la evaluación cross-subject, más exigente y más realista, y la wiki la señala como uno de los principales cuellos de botella.",
            "People " + testP.join(" and ") + " only appear in the test set, so the model has never seen them, just as will happen with a new worker. This is cross-subject evaluation, tougher and more realistic, and the wiki flags it as one of the main bottlenecks.");
    }
    $$(".btn", segEl).forEach((b) => b.addEventListener("click", () => {
      if (b.dataset.m === "re") { seed++; draw(); return; }
      mode = b.dataset.m;
      $$(".btn", segEl).forEach((x) => { if (x.dataset.m !== "re") { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b ? "true" : "false"); } });
      draw();
    }));
    onLang(draw); draw();
  })();

  /* ---------- 05 · un modelo que solo conoce cuatro respuestas ---------- */
  (function closedSet() {
    const bars = $("#cs-bars"); if (!bars) return;
    const msg = $("#cs-msg");
    const CL = [["Caminar", "Walking"], ["Correr", "Running"], ["Sentarse", "Sitting down"], ["Caerse", "Falling"]];
    const D = {
      walk: { p: [86, 8, 4, 2], m: ["Es una actividad que vio en el entrenamiento, y la reconoce con claridad.", "It's an activity it saw in training, and it recognises it clearly."] },
      jump: { p: [6, 34, 2, 58], m: ["Saltar no está entre sus clases y su impacto se parece al de una caída, así que la marca como caída con bastante confianza. Es el falso positivo del que avisa Apple con las actividades de alto impacto.",
        "Jumping isn't one of its classes and its impact resembles a fall, so it flags it as a fall with fair confidence. That's the false positive Apple warns about with high-impact activities."] },
      old: { p: [39, 3, 37, 21], m: ["Es una caída de verdad, pero lenta y de alguien que se mueve distinto a los voluntarios jóvenes del entrenamiento, así que el modelo no la reconoce. Es la pérdida de sensibilidad que la wiki señala en residencias, y aquí el error es un falso negativo: una persona que se queda sin ayuda.",
        "It's a real fall, but a slow one by someone who moves differently from the young training volunteers, so the model doesn't recognise it. That's the loss of sensitivity the wiki points to in care homes, and here the error is a false negative: a person left without help."] },
      sweep: { p: [63, 17, 15, 5], m: ["Barrer no está entre sus clases, pero el modelo no puede decir «no lo sé», así que reparte toda la confianza entre las cuatro que conoce y elige caminar.",
        "Sweeping isn't one of its classes, but the model can't say “I don't know”, so it spreads all its confidence across the four it knows and picks walking."] }
    };
    let cur = "walk";
    function draw() {
      const d = D[cur], top = d.p.indexOf(Math.max.apply(null, d.p));
      bars.innerHTML = d.p.map((v, i) => '<div class="cs-b' + (i === top ? " top" : "") + '"><span>' + T(CL[i]) + '</span><div class="cs-t"><i style="width:' + v + '%"></i></div><b>' + v + (EN() ? "%" : " %") + "</b></div>").join("");
      msg.textContent = T(d.m) + (cur === "walk" ? "" : L(" Las cuatro barras siempre suman el 100 %, aunque la actividad sea nueva.", " The four bars always add up to 100%, even when the activity is new."));
    }
    seg($("#cs-seg"), "data-k", (v) => { cur = v; draw(); });
    onLang(draw); draw();
  })();

  /* ---------- 06 · casos ---------- */
  (function cases() {
    const body = $("#cases-body"); if (!body) return;
    const A = ["wa", "A · Emociones", "A · Emotions"], B = ["ok", "B · Actividad y comportamiento", "B · Activity and behaviour"];
    const D = {
      hire: {
        dom: A, sec: ["Selección de personal", "Recruitment"],
        prob: ["Una empresa que recibe miles de candidaturas necesita filtrarlas rápido, y una solución que se popularizó fue grabar entrevistas en vídeo y dejar que un algoritmo valorase a los candidatos. En 2021 la plataforma de HireVue ya había recogido más de 19 millones de entrevistas para más de 700 clientes, y analizaba lo que respondía el candidato, cómo hablaba y, hasta 2020, los gestos de su cara.",
               "A company receiving thousands of applications needs to filter them quickly, and one solution that caught on was to record video interviews and let an algorithm assess the candidates. By 2021 HireVue's platform had collected more than 19 million interviews for over 700 clients, and it analysed what candidates answered, how they spoke and, until 2020, their facial movements."],
        val: ["La etiqueta no puede salir de la cara, porque una cara no dice si alguien será un buen empleado: sale de opiniones de personas o de cómo rindieron después los empleados, y si esas opiniones tienen prejuicios el modelo puede copiarlos. Tampoco se presentan métricas independientes que demuestren que identifica a los mejores empleados.",
              "The label can't come from the face, because a face doesn't say whether someone will be a good employee: it comes from people's opinions or from how employees later performed, and if those opinions are prejudiced the model can copy them. Nor are there independent metrics showing that it identifies the best employees."],
        dem: ["La escala de uso, la retirada del análisis facial tras las críticas y una revisión interna, y que la normativa europea limita hoy este uso.", "The scale of use, the withdrawal of facial analysis after criticism and an internal review, and the fact that EU rules now restrict this use."],
        pos: ["Que la tecnología sea inútil en cualquier escenario no se deduce de la retirada, aunque esta sí refleja sus problemas prácticos y legales en selección.", "That the technology is useless in every scenario doesn't follow from the withdrawal, although it does reflect its practical and legal problems in recruitment."],
        fn: ["Se descarta injustamente a un candidato válido por una expresión que no refleja su capacidad profesional.", "A suitable candidate is unfairly rejected over an expression that doesn't reflect their professional ability."],
        fp: ["Se valora mejor a alguien por señales ajenas al puesto, lo que también perjudica injustamente a otros candidatos.", "Someone is rated higher on signals unrelated to the job, which also unfairly harms other candidates."],
        law: ["no", "Prohibido", "Prohibited", "El Reglamento europeo de IA prohíbe inferir emociones en la selección de personal desde febrero de 2025.", "The EU AI Act has prohibited inferring emotions in recruitment since February 2025."]
      },
      tesla: {
        dom: B, sec: ["Automoción", "Automotive"],
        prob: ["Autopilot y el FSD supervisado son sistemas de nivel 2, así que el conductor sigue siendo responsable en todo momento y detectar su distracción o somnolencia es un problema de seguridad central. Desde 2021 la cámara de cabina, sobre el retrovisor, vigila su atención mientras Autopilot está activo, y desde 2024 es el monitor principal, con un aviso de somnolencia que vigila el cierre de ojos, la duración de los parpadeos, los bostezos y la posición de la cabeza.",
               "Autopilot and supervised FSD are level 2 systems, so the driver remains responsible at all times and detecting their distraction or drowsiness is a central safety problem. Since 2021 the cabin camera above the rear-view mirror has monitored their attention while Autopilot is on, and since 2024 it's been the main monitor, with a drowsiness alert that tracks eye closure, blink duration, yawning and head position."],
        val: ["La etiqueta (atento, distraído, somnoliento) es un estado físico observable y no una emoción, pero Tesla no publica su modelo ni sus métricas, así que su validez solo se puede juzgar con pruebas externas. Consumer Reports pudo usar Autopilot con la cámara completamente tapada y usar el móvil sin recibir aviso, y el propio manual reconoce que la vigilancia por cámara no actúa con poca luz, con la mirada fuera de la carretera o con gafas de sol o gorra que cubran los ojos, en cuyo caso recurre a comprobar el par en el volante, un control mucho más débil.",
              "The label (attentive, distracted, drowsy) is an observable physical state rather than an emotion, but Tesla publishes neither its model nor its metrics, so its validity can only be judged through external tests. Consumer Reports was able to use Autopilot with the camera fully covered and to use a phone without any warning, and the manual itself admits that camera monitoring doesn't work in low light, with eyes off the road or with sunglasses or a cap covering the eyes, in which case it falls back on checking steering-wheel torque, a much weaker control."],
        dem: ["La activación de la monitorización por cámara en 2021, las condiciones en las que no funciona y las carencias detectadas en pruebas independientes.", "The camera monitoring being switched on in 2021, the conditions in which it doesn't work, and the shortcomings found in independent tests."],
        pos: ["Que evite siniestros, porque no hay cifras públicas, o que un registro de eventos sirva para repartir responsabilidades y mejorar el modelo, algo que depende del consentimiento del conductor y abre un debate de privacidad.", "That it prevents crashes, since there are no public figures, or that an event log could help allocate responsibility and improve the model, which depends on the driver's consent and opens a privacy debate."],
        fn: ["No detectar a un conductor dormido puede acabar en un accidente a velocidad de autovía.", "Failing to detect a sleeping driver can end in a crash at motorway speed."],
        fp: ["Los avisos innecesarios pueden hacer que el conductor acabe ignorándolos (interpretación del grupo).", "Needless alerts can lead the driver to ignore them (the group's interpretation)."],
        law: ["ok", "No es reconocimiento de emociones", "Not emotion recognition", "Detectar somnolencia o distracción es detectar un estado físico, que la ley trata de forma distinta a las emociones. En cuanto a la privacidad, compartir imágenes con Tesla es opcional, y otros fabricantes afirman no grabar ni transmitir datos.", "Detecting drowsiness or distraction means detecting a physical state, which the law treats differently from emotions. On privacy, sharing images with Tesla is optional, and other manufacturers say they don't record or transmit data."]
      },
      cogito: {
        dom: A, sec: ["Atención al cliente", "Customer service"],
        prob: ["Cogito detecta más de 200 señales de voz y de comportamiento durante la llamada y avisa al agente en tiempo real, por ejemplo cuando busca señales de frustración del cliente en Humana.", "Cogito detects more than 200 voice and behavioural signals during a call and alerts the agent in real time, for instance when it looks for signs of customer frustration at Humana."],
        val: ["Medir la voz es comprobable, pero la «frustración» es una emoción inferida, con los mismos límites de validez que la cara.", "Measuring the voice is checkable, but “frustration” is an inferred emotion, with the same validity limits as the face."],
        dem: ["Que se usa en empresas reales y qué señales vigila.", "That it's used in real companies and which signals it monitors."],
        pos: ["En MetLife sus responsables informan de una mejora del 3,5 % en la resolución en la primera llamada y del 13 % en la satisfacción, pero son datos que comunican ellos mismos, así que conviene tomarlos con cautela.", "At MetLife, managers report a 3.5% improvement in first-call resolution and 13% in satisfaction, but these are figures they report themselves, so they should be treated with caution."],
        err: ["La wiki no analiza sus errores. Como el sistema solo apoya al agente durante la conversación, la decisión sigue siendo de una persona.", "The wiki doesn't analyse its errors. Since the system only supports the agent during the conversation, the decision is still a person's."],
        law: ["wa", "No prohibido, pero de alto riesgo", "Not prohibited, but high risk", "Analiza las emociones del cliente, que la ley no prohíbe, a diferencia de las de los empleados del propio centro de llamadas. Fuera del trabajo y la educación, el reconocimiento de emociones es de alto riesgo.", "It analyses the customer's emotions, which the law doesn't ban, unlike those of the call centre's own employees. Outside work and education, emotion recognition is high risk."]
      },
      apple: {
        dom: B, sec: ["Salud y cuidado", "Health and care"],
        prob: ["Usa el acelerómetro y el giroscopio de la muñeca para detectar una caída fuerte. Si la persona queda inmóvil durante aproximadamente un minuto, inicia una cuenta atrás de 30 segundos y llama a emergencias.", "It uses the wrist accelerometer and gyroscope to detect a hard fall. If the person stays still for about a minute, it starts a 30-second countdown and calls the emergency services."],
        val: ["La etiqueta es muy comprobable, porque hubo caída o no la hubo, y como no hay imágenes el impacto en privacidad es muy bajo. Pero la muñeca no es la posición más fiable para detectar caídas, lo que ayuda a explicar sus límites (interpretación del grupo).", "The label is highly checkable, because there either was a fall or there wasn't, and with no images the privacy impact is very low. But the wrist isn't the most reliable placement for detecting falls, which helps explain its limits (the group's interpretation)."],
        dem: ["Apple advierte de que no detecta todas las caídas y de que puede confundir una actividad de alto impacto con una caída.", "Apple warns that it doesn't detect every fall and can mistake a high-impact activity for a fall."],
        pos: ["Que combinar sensores reduzca los errores en eventos críticos es una expectativa del grupo, no un resultado.", "That combining sensors would reduce errors on critical events is the group's expectation, not a result."],
        fn: ["Una persona herida se queda sin ayuda.", "An injured person is left without help."],
        fp: ["Se hace una llamada de emergencia innecesaria.", "An unnecessary emergency call is made."],
        law: ["ok", "No prohibido", "Not prohibited", "En un uso particular no está prohibido. Si una organización usara este tipo de sistema para vigilar o evaluar a sus trabajadores, sería de alto riesgo.", "For personal use it isn't prohibited. If an organisation used this kind of system to monitor or assess its workers, it would be high risk."]
      }
    };
    let cur = "hire";
    function draw() {
      const d = D[cur];
      const sec = (h, p) => '<div class="cs-sec"><h5>' + h + "</h5><p>" + p + "</p></div>";
      const bx = (cls, h, p) => '<div class="cs-box ' + cls + '"><h5>' + h + "</h5><p>" + p + "</p></div>";
      let h = '<div class="cs-head">' + pill(d.dom[0], L(d.dom[1], d.dom[2])) + pill("", T(d.sec)) + "</div>" +
        sec(L("Problema y datos", "Problem and data"), T(d.prob)) + sec(L("Validez y evaluación", "Validity and evaluation"), T(d.val)) +
        '<div class="cs-two">' + bx("ok", L("Lo demostrado", "What's been shown"), T(d.dem)) + bx("mb", L("Lo que solo es posible", "What's merely possible"), T(d.pos)) + "</div>";
      if (d.err) h += sec(L("Si se equivoca", "If it gets it wrong"), T(d.err));
      else h += '<div class="cs-two">' + bx("fn", L("Falso negativo", "False negative"), T(d.fn)) + bx("fp", L("Falso positivo", "False positive"), T(d.fp)) + "</div>";
      h += '<p class="cs-law">' + pill(d.law[0], L(d.law[1], d.law[2])) + " " + L(d.law[3], d.law[4]) + "</p>";
      body.innerHTML = h;
    }
    seg($("#cases-seg"), "data-c", (v) => { cur = v; draw(); });
    onLang(draw); draw();
  })();

  /* ---------- 06 · ¿qué dice el Reglamento europeo de IA? ---------- */
  (function aiAct() {
    const out = $("#act-out"); if (!out) return;
    const q3 = $("#act-q3");
    let what = "emo", who = "work", why = "no";
    const ICON = { no: "⛔", wa: "⚠", ok: "✓" };
    function verdict() {
      if (what === "emo" && (who === "work" || who === "edu")) {
        if (why === "no") return ["no", ["Prohibido", "Prohibited"],
          [["Desde febrero de 2025, el Reglamento europeo de IA (art. 5.1.f) prohíbe los sistemas que infieren emociones en el trabajo y en la educación.", "Since February 2025, the EU AI Act (art. 5.1.f) has prohibited systems that infer emotions at work and in education."]]
            .concat(who === "work" ? [["Según las directrices de la Comisión, esto incluye la selección de personal y a los empleados de un centro de llamadas.", "According to the Commission's guidelines, this covers recruitment and the employees of a call centre."]] : []),
          who === "work" ? ["Ejemplo: el análisis facial de HireVue en entrevistas de trabajo.", "Example: HireVue's facial analysis in job interviews."] : null];
        return ["wa", ["Excepción: no prohibido", "Exception: not prohibited"],
          [["La prohibición no se aplica cuando el uso responde a motivos médicos o de seguridad. Sigue siendo un sistema de reconocimiento de emociones, así que le corresponden las garantías de alto riesgo y el RGPD.", "The ban doesn't apply when the use is for medical or safety reasons. It's still an emotion recognition system, so the high-risk safeguards and the GDPR apply."]], null];
      }
      if (what === "emo") return ["wa", ["Alto riesgo", "High risk"],
        [["No está prohibido, pero fuera del trabajo y la educación el reconocimiento de emociones es de alto riesgo, lo que exige gestión de riesgos, calidad de los datos, supervisión humana, precisión y robustez, informar a las personas expuestas y tratar sus datos conforme al RGPD.", "It isn't prohibited, but outside work and education emotion recognition is high risk, which requires risk management, data quality, human oversight, accuracy and robustness, informing the people exposed and handling their data under the GDPR."],
         ["Ser de alto riesgo no significa estar permitido automáticamente, porque el uso tiene que cumplir también otras normas.", "Being high risk doesn't mean being automatically allowed, because the use must also comply with other rules."]],
        ["Ejemplo: Cogito, que analiza la frustración de los clientes y no la de los agentes.", "Example: Cogito, which analyses customers' frustration rather than the agents'."]];
      if (what === "phys") return [who === "work" ? "wa" : "ok", ["No es reconocimiento de emociones", "Not emotion recognition"],
        [["El Reglamento no considera reconocimiento de emociones detectar estados físicos como el dolor o la fatiga, ni expresiones, gestos o movimientos evidentes como una sonrisa o un tono elevado, salvo que se usen para identificar o inferir emociones.", "The Act doesn't count detecting physical states such as pain or fatigue, or obvious expressions, gestures or movements such as a smile or a raised voice, as emotion recognition, unless they're used to identify or infer emotions."]]
          .concat(who === "work" ? [["Aun así, si se usara para vigilar o evaluar a trabajadores, habría que comprobar si entra en los usos de alto riesgo del anexo III (punto 4.b).", "Even so, if it were used to monitor or assess workers, you'd need to check whether it falls under the high-risk uses in Annex III (point 4.b)."]] : []),
        ["Ejemplo: el aviso de somnolencia de Tesla.", "Example: Tesla's drowsiness alert."]];
      if (who === "work") return ["wa", ["Alto riesgo si se usa para vigilar o evaluar", "High risk if used to monitor or assess"],
        [["Reconocer actividades no está prohibido, pero si se usa para monitorizar o evaluar el rendimiento de los trabajadores o asignarles tareas, el anexo III (punto 4.b) lo clasifica como de alto riesgo, con obligaciones plenas a partir del 2 de diciembre de 2027 tras el paquete Digital Omnibus.", "Recognising activities isn't prohibited, but if it's used to monitor or assess workers' performance or to assign them tasks, Annex III (point 4.b) classes it as high risk, with full obligations from 2 December 2027 following the Digital Omnibus package."],
         ["Esas obligaciones incluyen una gobernanza de datos libre de sesgos (art. 10), transparencia y documentación (art. 13), supervisión humana efectiva (art. 14) e información previa a los trabajadores afectados (art. 26.7).", "Those obligations include bias-free data governance (art. 10), transparency and documentation (art. 13), effective human oversight (art. 14) and informing the affected workers beforehand (art. 26.7)."]],
        ["Ejemplo: detectar si un operario levanta mal una carga.", "Example: detecting whether a worker lifts a load badly."]];
      if (who === "edu") return ["ok", ["No prohibido", "Not prohibited"],
        [["Reconocer actividades físicas no está prohibido. La wiki solo analiza el caso de los trabajadores, así que en educación habría que revisar si el uso concreto encaja en algún supuesto de alto riesgo.", "Recognising physical activities isn't prohibited. The wiki only analyses the case of workers, so in education you'd need to check whether the specific use fits any high-risk category."]], null];
      return ["ok", ["No prohibido", "Not prohibited"],
        [["Reconocer actividades no está prohibido, y el supuesto de alto riesgo por vigilar a trabajadores no se aplica. Sigue aplicando el RGPD, y con vídeo hacen falta una evaluación de impacto y minimizar los datos.", "Recognising activities isn't prohibited, and the high-risk category for monitoring workers doesn't apply. The GDPR still applies, and video requires an impact assessment and data minimisation."]],
        ["Ejemplo: la detección de caídas del Apple Watch.", "Example: the Apple Watch's fall detection."]];
    }
    function draw() {
      q3.hidden = !(what === "emo" && (who === "work" || who === "edu"));
      const v = verdict();
      out.className = "act-out " + v[0];
      out.innerHTML = "<h5><span aria-hidden=\"true\">" + ICON[v[0]] + "</span>" + T(v[1]) + "</h5>" + v[2].map((p) => "<p>" + T(p) + "</p>").join("") +
        (v[3] ? '<p class="act-ex">' + T(v[3]) + "</p>" : "");
    }
    seg($("#act-what"), "data-v", (x) => { what = x; draw(); });
    seg($("#act-who"), "data-v", (x) => { who = x; draw(); });
    seg($("#act-why"), "data-v", (x) => { why = x; draw(); });
    onLang(draw); draw();
  })();

  /* ---------- 08 · test ---------- */
  const Q = [
    { tag: "P1", q: "¿Cuál es la diferencia principal entre reconocer actividades y reconocer emociones?",
      o: ["La etiqueta de una actividad describe un movimiento observable y comprobable, mientras que la de una emoción describe un estado interno que solo se puede inferir.",
          "Las actividades se reconocen con aprendizaje profundo y las emociones solo con modelos clásicos, porque hay menos datos.",
          "Las emociones tienen etiquetas más objetivas, porque a menudo las declara la propia persona.",
          "Solo el reconocimiento de emociones necesita datos etiquetados; las actividades se reconocen con reglas físicas."], a: 0,
      why: "Una acción física se describe con magnitudes mecánicas y se puede contrastar con un protocolo o un vídeo. La emoción no se ve: su etiqueta es actuada, anotada por otros o autodeclarada, y ninguna da acceso directo a lo que se siente.",
      en: { q: "What is the main difference between recognising activities and recognising emotions?",
        o: ["An activity's label describes an observable, checkable movement, whereas an emotion's label describes an internal state that can only be inferred.",
            "Activities are recognised with deep learning and emotions only with classical models, because there's less data.",
            "Emotions have more objective labels, because the person often reports them themselves.",
            "Only emotion recognition needs labelled data; activities are recognised with physical rules."],
        why: "A physical action is described with mechanical quantities and can be checked against a protocol or a video. An emotion can't be seen: its label is acted, annotated by others or self-reported, and none of these gives direct access to what is felt." } },
    { tag: "P1", q: "En AffectNet, ¿quién pone la etiqueta y qué aprende realmente un modelo entrenado con ese dataset?",
      o: ["Un anotador que mira la imagen, así que el modelo aprende a predecir lo que el anotador cree ver.",
          "La propia persona fotografiada, así que el modelo aprende lo que sentía en ese momento.",
          "Un protocolo experimental, así que el modelo aprende la emoción que se indujo.",
          "Un actor profesional, así que el modelo aprende emociones espontáneas."], a: 0,
      why: "AffectNet reúne más de un millón de caras en entornos reales, la mitad anotadas a mano por personas que miran la imagen. La etiqueta es una opinión externa, y el modelo aprende a reproducirla, no necesariamente la emoción.",
      en: { q: "In AffectNet, who provides the label and what does a model trained on it really learn?",
        o: ["An annotator looking at the image, so the model learns to predict what the annotator thinks they see.",
            "The person photographed, so the model learns what they felt at that moment.",
            "An experimental protocol, so the model learns the emotion that was induced.",
            "A professional actor, so the model learns spontaneous emotions."],
        why: "AffectNet gathers over a million faces in real-world settings, half annotated by hand by people looking at the image. The label is an outside opinion, and the model learns to reproduce it, not necessarily the emotion." } },
    { tag: "P1", q: "¿Qué dificultad de etiquetado es característica del reconocimiento de actividades?",
      o: ["Es difícil decidir dónde empieza y termina cada sub-acción, y los eventos críticos como las caídas son escasos y difíciles de capturar sin simularlos.",
          "La etiqueta solo la puede poner la propia persona, porque nadie más sabe qué estaba haciendo.",
          "Las actividades no se pueden describir con magnitudes físicas, así que no hay forma de contrastarlas.",
          "No existen datasets públicos, así que cada organización debe grabar los suyos."], a: 0,
      why: "Las etiquetas de actividades son más verificables, pero no perfectas: las fronteras temporales son borrosas en actividades largas, hay clases de perfil parecido y las caídas reales escasean, lo que desbalancea las clases.",
      en: { q: "Which labelling difficulty is typical of activity recognition?",
        o: ["It's hard to decide where each sub-action starts and ends, and critical events such as falls are scarce and hard to capture without simulating them.",
            "Only the person themselves can provide the label, because nobody else knows what they were doing.",
            "Activities can't be described with physical quantities, so there's no way to check them.",
            "There are no public datasets, so each organisation must record its own."],
        why: "Activity labels are more verifiable but not perfect: time boundaries are fuzzy in long activities, some classes have similar profiles, and real falls are scarce, which unbalances the classes." } },
    { tag: "P1", q: "¿Qué propone el enfoque dimensional de Russell para describir las emociones?",
      o: ["Situar cada estado como un punto en dos ejes, valencia y activación, que recogen más matices aunque hacen más difícil etiquetar.",
          "Un conjunto reducido de seis emociones básicas que encaja bien con la clasificación.",
          "Describir los movimientos de la cara mediante unidades de acción que se pueden comprobar.",
          "Medir la emoción directamente con el EEG, sin necesidad de etiquetas."], a: 0,
      why: "Frente al enfoque categórico de Ekman (seis emociones básicas), Russell usa dos dimensiones continuas. Gana matices, pero etiquetar valores de valencia y activación es más difícil, y se evalúa con RMSE y CCC en lugar de exactitud.",
      en: { q: "What does Russell's dimensional approach propose for describing emotions?",
        o: ["Placing each state as a point on two axes, valence and arousal, which capture more nuance but make labelling harder.",
            "A small set of six basic emotions that fits classification well.",
            "Describing facial movements through checkable action units.",
            "Measuring emotion directly with EEG, with no need for labels."],
        why: "Unlike Ekman's categorical approach (six basic emotions), Russell uses two continuous dimensions. It gains nuance, but labelling valence and arousal values is harder, and it's evaluated with RMSE and CCC instead of accuracy." } },
    { tag: "P2", q: "¿Qué ventaja tiene la pose (esqueleto) frente al vídeo RGB para reconocer actividades?",
      o: ["Trabaja con la geometría del cuerpo sin guardar caras ni fondo, lo que reduce el riesgo para la privacidad, aunque no garantiza el anonimato.",
          "Ve mejor los objetos y el contexto de la escena que el vídeo.",
          "Funciona igual aunque las articulaciones queden tapadas o la cámara esté muy alta.",
          "Garantiza el anonimato, así que no hace falta aplicar el RGPD."], a: 0,
      why: "La pose aporta privacidad por diseño, pero pierde los objetos y el contexto y necesita ver las articulaciones. Y, como aclara el profesorado, un sensor menos invasivo reduce riesgos sin garantizar el anonimato.",
      en: { q: "What advantage does pose (skeleton) have over RGB video for recognising activities?",
        o: ["It works with the body's geometry without storing faces or backgrounds, which lowers the privacy risk, although it doesn't guarantee anonymity.",
            "It sees objects and the scene's context better than video.",
            "It works just as well when joints are hidden or the camera is very high.",
            "It guarantees anonymity, so the GDPR doesn't need to be applied."],
        why: "Pose offers privacy by design, but it loses objects and context and needs to see the joints. And, as the teaching staff clarify, a less invasive sensor reduces risks without guaranteeing anonymity." } },
    { tag: "P2", q: "¿Dónde es más fiable colocar una IMU para detectar la marcha, las posturas y las caídas?",
      o: ["En la cintura.",
          "En la muñeca, porque capta más movimientos.",
          "Da igual dónde se coloque, porque la señal es la misma.",
          "En la cabeza, junto a la cámara del sistema."], a: 0,
      why: "Según la wiki, la cintura es lo más fiable para marcha, posturas y caídas. La muñeca sirve para gestos con objetos, pero capta movimientos irrelevantes, lo que ayuda a explicar los límites de la detección de caídas del Apple Watch.",
      en: { q: "Where is it most reliable to place an IMU to detect gait, posture and falls?",
        o: ["At the waist.",
            "At the wrist, because it picks up more movement.",
            "It doesn't matter where it's placed, because the signal is the same.",
            "On the head, next to the system's camera."],
        why: "According to the wiki, the waist is most reliable for gait, posture and falls. The wrist suits gestures with objects but picks up irrelevant movements, which helps explain the limits of the Apple Watch's fall detection." } },
    { tag: "P2", q: "¿Qué limitación tienen las señales fisiológicas (ritmo cardíaco, conductividad de la piel, EEG) para reconocer emociones?",
      o: ["Requieren sensores en contacto con el cuerpo y suelen informar mejor de la activación que de la emoción concreta.",
          "Dependen sobre todo del idioma y del acento del hablante.",
          "Son las más sensibles a la iluminación y a la postura de la cabeza.",
          "Identifican de forma única cada emoción, pero son caras de procesar."], a: 0,
      why: "Son más difíciles de controlar a voluntad que un gesto, pero una sola refleja con dificultad los cambios emocionales, y Barrett et al. advierten de que no hay ninguna medida objetiva, sola o combinada, que identifique una emoción de forma única.",
      en: { q: "What limitation do physiological signals (heart rate, skin conductance, EEG) have for recognising emotions?",
        o: ["They need sensors in contact with the body and tend to say more about arousal than about the specific emotion.",
            "They depend mainly on the speaker's language and accent.",
            "They're the most sensitive to lighting and head pose.",
            "They uniquely identify each emotion, but they're expensive to process."],
        why: "They're harder to control at will than a gesture, but a single one struggles to reflect emotional changes, and Barrett et al. warn that no objective measure, alone or combined, uniquely identifies an emotion." } },
    { tag: "P3", q: "En el ejemplo de HAR con sensores inerciales, ¿qué orden siguen las etapas?",
      o: ["Datos de la IMU, filtro paso-bajo y ventanas deslizantes, características estadísticas y de la FFT, y un clasificador como SVM, Random Forest o HMM.",
          "Características de la FFT, datos de la IMU, clasificador y, al final, filtro paso-bajo para limpiar la etiqueta.",
          "Ventanas deslizantes, clasificador, datos de la IMU y características estadísticas.",
          "Datos de la IMU, clasificador y, después, ventanas deslizantes para revisar el resultado."], a: 0,
      why: "Se capta la señal (6 canales a 50 Hz), se filtra y se corta en ventanas de 2 a 5 s solapadas al 50 %, se calculan estadísticos y características espectrales y el clasificador da una etiqueta por ventana.",
      en: { q: "In the HAR example with inertial sensors, what order do the stages follow?",
        o: ["IMU data, low-pass filter and sliding windows, statistical and FFT features, and a classifier such as an SVM, Random Forest or HMM.",
            "FFT features, IMU data, classifier and, finally, a low-pass filter to clean the label.",
            "Sliding windows, classifier, IMU data and statistical features.",
            "IMU data, classifier and then sliding windows to review the result."],
        why: "The signal is captured (6 channels at 50 Hz), filtered and cut into 2–5 s windows overlapping by 50%, statistical and spectral features are computed, and the classifier gives one label per window." } },
    { tag: "P3", q: "¿En qué se diferencian la fusión temprana y la fusión tardía?",
      o: ["En la temprana se juntan las características de las señales antes de clasificar; en la tardía cada señal tiene su clasificador y se combinan las decisiones al final.",
          "En la temprana se usa una sola señal y en la tardía se añaden las demás cuando el modelo ya está entrenado.",
          "La temprana usa modelos clásicos y la tardía, aprendizaje profundo.",
          "En la temprana se combinan las etiquetas de varios anotadores y en la tardía las de la propia persona."], a: 0,
      why: "Son dos formas de combinar señales en un sistema multimodal. DEAP, por ejemplo, combinó por fusión de decisiones (tardía) el EEG, las señales periféricas y el contenido multimedia.",
      en: { q: "How do early and late fusion differ?",
        o: ["In early fusion the signals' features are joined before classifying; in late fusion each signal has its own classifier and the decisions are combined at the end.",
            "Early fusion uses a single signal and late fusion adds the others once the model is trained.",
            "Early fusion uses classical models and late fusion uses deep learning.",
            "Early fusion combines several annotators' labels and late fusion the person's own."],
        why: "They're two ways of combining signals in a multimodal system. DEAP, for example, combined EEG, peripheral signals and multimedia content through decision (late) fusion." } },
    { tag: "P3", q: "Según la aclaración del profesorado, combinar señales o usar modelos más complejos…",
      o: ["…no resuelve necesariamente que las etiquetas no representen bien el fenómeno que se quiere reconocer.",
          "…garantiza la validez de la inferencia siempre que el F1 mejore.",
          "…elimina los sesgos del dataset porque cada señal compensa a las demás.",
          "…hace innecesario validar el sistema en el entorno real."], a: 0,
      why: "Todas las señales se entrenan contra la misma etiqueta. Un modelo mejor la imitará mejor, pero si la etiqueta no representa la emoción, el problema de validez sigue ahí.",
      en: { q: "According to the teaching staff's clarification, combining signals or using more complex models…",
        o: ["…doesn't necessarily fix labels that fail to represent the phenomenon you want to recognise.",
            "…guarantees the inference's validity as long as F1 improves.",
            "…removes dataset bias because each signal compensates for the others.",
            "…makes validating the system in the real setting unnecessary."],
        why: "Every signal is trained against the same label. A better model will imitate it better, but if the label doesn't represent the emotion, the validity problem remains." } },
    { tag: "P4", q: "Con 800 audios neutros y 200 de enfado, ¿qué obtiene un modelo que responde siempre «neutro»?",
      o: ["Un 80 % de exactitud y un 0 % de recall para el enfado.",
          "Un 20 % de exactitud, porque falla todos los enfados.",
          "Un 80 % de exactitud y un 80 % de recall para el enfado.",
          "Un F1 del 80 %, porque acierta la mayoría de los casos."], a: 0,
      why: "Acierta los 800 neutros, (0 + 800) / 1.000 = 80 %, pero no detecta ningún enfado (recall 0 / 200 = 0 %), la precisión no se puede calcular y el F1 es 0. Por eso hay que mirar las métricas por clase.",
      en: { q: "With 800 neutral and 200 angry audio clips, what does a model that always answers “neutral” get?",
        o: ["80% accuracy and 0% recall for anger.",
            "20% accuracy, because it misses every case of anger.",
            "80% accuracy and 80% recall for anger.",
            "An F1 of 80%, because it gets most cases right."],
        why: "It gets all 800 neutral clips right, (0 + 800) / 1,000 = 80%, but detects no anger (recall 0 / 200 = 0%), precision can't be computed and F1 is 0. That's why you need per-class metrics." } },
    { tag: "P4", q: "¿Qué diferencia hay entre el rendimiento predictivo y la validez de la inferencia?",
      o: ["El rendimiento mide cuánto reproduce el modelo sus etiquetas; la validez, hasta qué punto esas etiquetas representan el fenómeno real.",
          "El rendimiento se mide en el laboratorio y la validez en el entorno real, pero miden lo mismo.",
          "La validez es el rendimiento medido con métricas por clase en lugar de con la exactitud.",
          "El rendimiento depende del sensor y la validez del algoritmo de aprendizaje."], a: 0,
      why: "Un modelo puede tener un rendimiento alto y una validez baja: acertar las etiquetas de AffectNet no demuestra que se identifique lo que la persona siente.",
      en: { q: "What is the difference between predictive performance and inference validity?",
        o: ["Performance measures how well the model reproduces its labels; validity, how far those labels represent the real phenomenon.",
            "Performance is measured in the lab and validity in the real setting, but they measure the same thing.",
            "Validity is performance measured with per-class metrics rather than accuracy.",
            "Performance depends on the sensor and validity on the learning algorithm."],
        why: "A model can have high performance and low validity: getting AffectNet's labels right doesn't show that it identifies what the person feels." } },
    { tag: "P4", q: "¿Qué concluye la revisión de Barrett et al. sobre las expresiones faciales?",
      o: ["Que no son indicadores fiables de la emoción: el gesto asociado apareció de media en solo un 19 % de los casos en que la persona vivía esa emoción.",
          "Que la sonrisa indica alegría en más del 90 % de los casos si la imagen está bien iluminada.",
          "Que las expresiones son universales y basta con detectarlas bien para conocer la emoción.",
          "Que el sistema FACS no sirve para describir los movimientos de la cara."], a: 0,
      why: "Su metaanálisis (47 estudios, 3.599 participantes) muestra que no se cumplen con solidez la fiabilidad, la especificidad, la generalización y la validez que exige la inferencia inversa. Describir el gesto (FACS) sí es comprobable.",
      en: { q: "What does Barrett et al.'s review conclude about facial expressions?",
        o: ["That they aren't reliable indicators of emotion: the associated gesture appeared on average in only 19% of the cases where the person felt that emotion.",
            "That a smile indicates joy in over 90% of cases if the image is well lit.",
            "That expressions are universal and detecting them well is enough to know the emotion.",
            "That the FACS system is useless for describing facial movements."],
        why: "Their meta-analysis (47 studies, 3,599 participants) shows that the reliability, specificity, generalisation and validity required by reverse inference aren't robustly met. Describing the gesture (FACS) is checkable." } },
    { tag: "P5", q: "¿Qué encontraron Schuller et al. al evaluar el reconocimiento de emociones en la voz con un corpus distinto al de entrenamiento?",
      o: ["Que los resultados eran claramente peores, por diferencias de grabación, ruido, idioma y forma de etiquetar.",
          "Que los resultados mejoraban, porque el modelo veía datos más variados.",
          "Que los resultados se mantenían si el corpus era de emociones actuadas.",
          "Que solo empeoraban los modelos clásicos, no las redes profundas."], a: 0,
      why: "Probaron seis conjuntos de datos y, al cambiar de corpus, el rendimiento cayó; un estudio posterior con redes modernas lo confirmó. Además, los datos actuados, más exagerados, tienden a dar cifras demasiado optimistas.",
      en: { q: "What did Schuller et al. find when evaluating speech emotion recognition on a different corpus from the training one?",
        o: ["That the results were clearly worse, because of differences in recording, noise, language and labelling.",
            "That the results improved, because the model saw more varied data.",
            "That the results held up if the corpus contained acted emotions.",
            "That only classical models got worse, not deep networks."],
        why: "They tested six datasets and performance dropped when switching corpus; a later study with modern networks confirmed it. Acted data, being more exaggerated, also tends to give overly optimistic figures." } },
    { tag: "P5", q: "Un detector de caídas entrenado con voluntarios jóvenes y sanos se instala en una residencia. ¿Qué es esperable?",
      o: ["Más falsos positivos o pérdida de sensibilidad, por la marcha lenta y el uso de bastones o sillas de ruedas.",
          "Que funcione mejor, porque las personas mayores se mueven más despacio y es más fácil seguirlas.",
          "Que funcione igual, porque una caída es un evento físico objetivo.",
          "Que solo falle si se cambia el sensor de la cintura a la muñeca."], a: 0,
      why: "La población del entrenamiento no representa a la de uso. Que la etiqueta sea objetiva no impide que el modelo generalice mal a personas que se mueven de otra forma.",
      en: { q: "A fall detector trained on young, healthy volunteers is installed in a care home. What should you expect?",
        o: ["More false positives or a loss of sensitivity, because of slow walking and the use of sticks or wheelchairs.",
            "That it works better, because older people move more slowly and are easier to track.",
            "That it works the same, because a fall is an objective physical event.",
            "That it only fails if the sensor is moved from the waist to the wrist."],
        why: "The training population doesn't represent the population of use. An objective label doesn't stop the model from generalising badly to people who move differently." } },
    { tag: "P5", q: "¿Qué hace un modelo con un conjunto cerrado de clases ante una actividad que no vio en el entrenamiento?",
      o: ["Le asigna una de las clases que conoce, porque no tiene la opción de decir que no lo sabe.",
          "La rechaza automáticamente y avisa de que es una actividad nueva.",
          "Crea una clase nueva y se reentrena solo con ese ejemplo.",
          "Devuelve probabilidades que no suman el 100 % para indicar duda."], a: 0,
      why: "Es una de las causas de error fuera del laboratorio: el modelo reparte toda su confianza entre las clases que conoce, como cuando una actividad de alto impacto se confunde con una caída.",
      en: { q: "What does a model with a closed set of classes do with an activity it never saw in training?",
        o: ["It assigns it one of the classes it knows, because it has no way of saying it doesn't know.",
            "It automatically rejects it and warns that it's a new activity.",
            "It creates a new class and retrains itself on that single example.",
            "It returns probabilities that don't add up to 100% to signal doubt."],
        why: "It's one of the causes of error outside the lab: the model spreads all its confidence across the classes it knows, as when a high-impact activity is mistaken for a fall." } },
    { tag: "P6", q: "Según el Reglamento europeo de IA, ¿qué está prohibido desde febrero de 2025?",
      o: ["Los sistemas que infieren emociones en el trabajo y en la educación, salvo por motivos médicos o de seguridad.",
          "Cualquier sistema de reconocimiento de emociones, también el que analiza a los clientes.",
          "El reconocimiento de actividades físicas de los trabajadores.",
          "Detectar la fatiga o la somnolencia de un conductor."], a: 0,
      why: "La prohibición (art. 5.1.f) incluye la selección de personal y a los empleados de un centro de llamadas, pero no a sus clientes. Fuera del trabajo y la educación, el reconocimiento de emociones es de alto riesgo, y detectar estados físicos como la fatiga no cuenta como reconocimiento de emociones.",
      en: { q: "Under the EU AI Act, what has been prohibited since February 2025?",
        o: ["Systems that infer emotions at work and in education, except for medical or safety reasons.",
            "Any emotion recognition system, including one that analyses customers.",
            "Recognising workers' physical activities.",
            "Detecting a driver's fatigue or drowsiness."],
        why: "The ban (art. 5.1.f) covers recruitment and call-centre employees, but not their customers. Outside work and education, emotion recognition is high risk, and detecting physical states such as fatigue doesn't count as emotion recognition." } },
    { tag: "P6", q: "Una empresa quiere usar sensores inerciales para evaluar el rendimiento de sus operarios. ¿Cómo lo trata el Reglamento?",
      o: ["No está prohibido, pero es de alto riesgo (anexo III, 4.b) y exige, entre otras cosas, supervisión humana e informar antes a los trabajadores.",
          "Está prohibido, igual que inferir emociones en el trabajo.",
          "No tiene ninguna obligación, porque los sensores inerciales no captan imágenes.",
          "Solo es de alto riesgo si se usa vídeo; con sensores inerciales no lo es."], a: 0,
      why: "Reconocer actividades no está prohibido, pero monitorizar o evaluar a trabajadores con ello es de alto riesgo, con obligaciones plenas desde el 2 de diciembre de 2027: gobernanza de datos (art. 10), transparencia (art. 13), supervisión humana (art. 14) e información a los trabajadores (art. 26.7).",
      en: { q: "A company wants to use inertial sensors to assess its workers' performance. How does the AI Act treat this?",
        o: ["It isn't prohibited, but it's high risk (Annex III, 4.b) and requires, among other things, human oversight and informing workers beforehand.",
            "It's prohibited, just like inferring emotions at work.",
            "It has no obligations, because inertial sensors don't capture images.",
            "It's only high risk if video is used; with inertial sensors it isn't."],
        why: "Recognising activities isn't prohibited, but monitoring or assessing workers with it is high risk, with full obligations from 2 December 2027: data governance (art. 10), transparency (art. 13), human oversight (art. 14) and informing workers (art. 26.7)." } },
    { tag: "P6", q: "Un centro de llamadas analiza la voz de sus clientes para detectar frustración, como Cogito. ¿Cómo encaja en el Reglamento?",
      o: ["No está prohibido, porque se analiza a los clientes y no a los empleados, pero el reconocimiento de emociones fuera del trabajo y la educación es de alto riesgo.",
          "Está prohibido, porque se trata de un entorno de trabajo.",
          "No le afecta el Reglamento, porque solo se usa la voz y no la cara.",
          "Es libre, siempre que los propios responsables informen de mejoras en la satisfacción."], a: 0,
      why: "Las directrices de la Comisión incluyen en la prohibición a los empleados del centro de llamadas, pero no a sus clientes. Analizar a los clientes es de alto riesgo, y ser de alto riesgo no significa estar permitido automáticamente.",
      en: { q: "A call centre analyses its customers' voices to detect frustration, like Cogito. Where does that fit in the AI Act?",
        o: ["It isn't prohibited, because it analyses customers rather than employees, but emotion recognition outside work and education is high risk.",
            "It's prohibited, because it's a workplace.",
            "The AI Act doesn't apply, because only the voice is used, not the face.",
            "It's unrestricted, as long as the managers themselves report gains in satisfaction."],
        why: "The Commission's guidelines include call-centre employees in the ban, but not their customers. Analysing customers is high risk, and being high risk doesn't mean being automatically allowed." } },
    { tag: "P6", q: "¿Qué permite concluir la evidencia sobre la monitorización del conductor de Tesla?",
      o: ["Que funciona en condiciones favorables, pero tiene carencias demostradas en pruebas independientes y no hay cifras públicas de los siniestros que evita.",
          "Que reduce los accidentes, como demuestran las métricas que publica Tesla.",
          "Que está prohibida en la UE porque infiere emociones del conductor.",
          "Que es infalible, porque si la cámara falla recurre a un control igual de fiable."], a: 0,
      why: "Consumer Reports usó Autopilot con la cámara tapada y el móvil sin aviso, y el manual reconoce que no actúa con poca luz o con gafas de sol, recurriendo al par en el volante, un control más débil. Que funcione en condiciones favorables no demuestra que proteja en todas.",
      en: { q: "What does the evidence on Tesla's driver monitoring allow you to conclude?",
        o: ["That it works in favourable conditions, but has shortcomings shown in independent tests and there are no public figures on the crashes it prevents.",
            "That it reduces accidents, as shown by the metrics Tesla publishes.",
            "That it's banned in the EU because it infers the driver's emotions.",
            "That it's infallible, because if the camera fails it falls back on an equally reliable check."],
        why: "Consumer Reports used Autopilot with the camera covered and a phone without warnings, and the manual admits it doesn't work in low light or with sunglasses, falling back on steering-wheel torque, a weaker check. Working in favourable conditions doesn't prove it protects in all of them." } }
  ];
  if (window.mountQuiz) window.mountQuiz($("#quiz-host"), Q, "pec2-s4-quiz-v1");
})();
