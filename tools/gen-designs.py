# Genera assets/designs.css y comprueba el contraste (WCAG) de cada diseño.
# Uso: python tools/gen-designs.py assets/designs.css
import sys, io
OUT = sys.argv[1]
K = ["bg","surface","surface-2","text","muted","line","accent","accent-soft","up","up-soft","down","down-soft","warn","warn-soft"]
D = {
 "papel": dict(
   l="#f4eddd #fffaf0 #efe5cf #2b2418 #67593f #e2d4b6 #1f4fa3 #e3e9f6 #2e6f31 #e2efdc #b3261e #f8e1dc #845400 #f5e7c8",
   d="#1c1914 #26221b #302a21 #efe6d4 #b5a88f #3d3529 #9db9ff #27304a #84cc92 #1f3322 #ff9282 #43231d #e8b85e #3a2e17",
   sh_l="0 1px 2px rgba(60,40,10,.06),0 8px 22px rgba(60,40,10,.07)", sh_d="0 1px 2px rgba(0,0,0,.35),0 8px 22px rgba(0,0,0,.3)",
   rad="6px", body='"Iowan Old Style","Charter","Palatino Linotype","Book Antiqua",Georgia,"Noto Serif",serif',
   head='"Iowan Old Style","Charter","Palatino Linotype","Book Antiqua",Georgia,"Noto Serif",serif', fx=".45"),
 "pizarra": dict(
   l="#f3f5f3 #ffffff #eaeef0 #1d2733 #566170 #d7dde3 #1458b0 #e1ebf8 #1b7a36 #dff0e4 #c62828 #fbe2e2 #8a5200 #f7ead3",
   d="#1f3127 #283d30 #304839 #eef2ea #b6c5b8 #42594a #ffe08a #3d4a32 #a3e9ad #2b4a33 #ffa3a3 #4d3333 #ffbf85 #4b3d2c",
   sh_l="0 1px 2px rgba(20,30,40,.06),0 6px 18px rgba(20,30,40,.06)", sh_d="0 1px 2px rgba(0,0,0,.3),0 6px 18px rgba(0,0,0,.25)",
   rad="10px", body='system-ui,-apple-system,"Segoe UI",Roboto,sans-serif',
   head='"Segoe Print","Ink Free","Chalkboard SE","Noteworthy","Comic Sans MS",system-ui,sans-serif', fx="1"),
 "terminal": dict(
   l="#f3f7ee #fbfdf8 #e6efdf #16301e #4a6352 #cadcc6 #0b6a92 #dceef6 #17733a #ddefe1 #b8322a #f6e0dd #835a00 #f3e8cc",
   d="#0a0f0c #101812 #16211a #cfe8d4 #82a98c #1f3326 #5ad6ff #123040 #5ce58f #12331f #ff7a70 #3d1b19 #f2c94c #352d12",
   sh_l="none", sh_d="none",
   rad="3px", body='system-ui,-apple-system,"Segoe UI",Roboto,sans-serif',
   head='ui-monospace,"Cascadia Code","SFMono-Regular",Consolas,Menlo,monospace', fx=".8"),
 "neon": dict(
   l="#fbf5ff #ffffff #f3e8fb #22113a #644f7c #eadcf5 #a8107f #fbe2f3 #0d7a66 #dcf3ee #c41c48 #fbe0e7 #8a5800 #f8ecd2",
   d="#110a22 #1b1233 #251a43 #f4ecff #b6a7d0 #362a5e #ff66d4 #3d1942 #3cebc9 #123a39 #ff8094 #47192a #ffd166 #3d3119",
   sh_l="0 1px 2px rgba(80,20,120,.06),0 8px 24px rgba(160,40,160,.08)", sh_d="0 0 0 1px rgba(255,102,212,.08),0 10px 30px rgba(0,0,0,.45)",
   rad="18px", body='system-ui,-apple-system,"Segoe UI",Roboto,sans-serif',
   head='"Avenir Next","Century Gothic","Futura","Trebuchet MS",system-ui,sans-serif', fx="1"),
 "oceano": dict(
   l="#e9f3f4 #fbfefe #dcecee #0d2a33 #496770 #cde1e4 #0a6a80 #d8eef2 #187550 #dbf0e6 #b23522 #f8e1dc #845a00 #f4e9cf",
   d="#061a22 #0b2731 #10323f #e3f4f6 #95b7be #1a414e #5ed6e8 #0f3b48 #62e2aa #10372b #ff9079 #40221b #f1c463 #382d15",
   sh_l="0 1px 2px rgba(10,50,60,.06),0 8px 24px rgba(10,60,80,.08)", sh_d="0 1px 2px rgba(0,0,0,.35),0 8px 24px rgba(0,0,0,.35)",
   rad="22px", body='system-ui,-apple-system,"Segoe UI",Roboto,sans-serif',
   head='"Seravek","Gill Sans","Gill Sans MT","Trebuchet MS",system-ui,sans-serif', fx=".9"),
}

XTRA = {
 "papel": dict(l="--deco:linear-gradient(90deg,transparent calc(50% - 488px),rgba(179,38,30,.28) calc(50% - 488px) calc(50% - 486px),transparent calc(50% - 486px)),radial-gradient(ellipse at 50% 0,rgba(255,255,255,.7),transparent 60%);--glow:none;",
               d="--deco:linear-gradient(90deg,transparent calc(50% - 488px),rgba(255,146,130,.18) calc(50% - 488px) calc(50% - 486px),transparent calc(50% - 486px)),radial-gradient(ellipse at 50% 0,rgba(255,220,160,.06),transparent 60%);--glow:none;"),
 "pizarra": dict(l="--deco:radial-gradient(ellipse at 15% 8%,rgba(20,88,176,.05),transparent 45%),radial-gradient(ellipse at 90% 75%,rgba(29,39,51,.04),transparent 50%);--glow:none;",
                 d="--deco:radial-gradient(ellipse at 18% 10%,rgba(255,255,255,.07),transparent 45%),radial-gradient(ellipse at 85% 70%,rgba(255,255,255,.05),transparent 50%),radial-gradient(ellipse at 50% 120%,rgba(0,0,0,.25),transparent 60%);--glow:none;"),
 "terminal": dict(l="--deco:repeating-linear-gradient(180deg,rgba(23,115,58,.055) 0 52px,transparent 52px 104px);--glow:none;",
                  d="--deco:repeating-linear-gradient(180deg,rgba(207,232,212,.03) 0 1px,transparent 1px 3px),radial-gradient(ellipse at 50% 0,rgba(90,214,255,.06),transparent 60%);--glow:0 0 12px rgba(92,229,143,.35);"),
 "neon": dict(l="--deco:radial-gradient(ellipse at 0 0,rgba(168,16,127,.10),transparent 45%),radial-gradient(ellipse at 100% 100%,rgba(13,122,102,.09),transparent 50%);--glow:none;",
              d="--deco:radial-gradient(ellipse at 0 0,rgba(255,102,212,.20),transparent 45%),radial-gradient(ellipse at 100% 100%,rgba(60,235,201,.14),transparent 50%),radial-gradient(ellipse at 100% 0,rgba(120,80,255,.12),transparent 40%);--glow:0 0 18px rgba(255,102,212,.45);"),
 "oceano": dict(l="--deco:radial-gradient(ellipse at 80% -10%,rgba(10,106,128,.10),transparent 50%),radial-gradient(ellipse at 0 110%,rgba(24,117,80,.08),transparent 55%);--glow:none;",
                d="--deco:radial-gradient(ellipse at 80% -10%,rgba(94,214,232,.14),transparent 50%),radial-gradient(ellipse at 0 110%,rgba(98,226,170,.08),transparent 55%);--glow:0 0 14px rgba(94,214,232,.3);"),
}

def lum(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    c=[x/12.92 if x<=0.03928 else ((x+0.055)/1.055)**2.4 for x in c]
    return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2]
def cr(a,b):
    A,B=lum(a),lum(b); return (max(A,B)+0.05)/(min(A,B)+0.05)
CHECKS=[("text","bg",7),("text","surface",7),("muted","surface",4.5),("muted","surface-2",4.5),("muted","bg",4.5),
        ("accent","surface",4.5),("accent","accent-soft",4.5),("accent","bg",4.5),("up","up-soft",4.5),("down","down-soft",4.5),
        ("warn","warn-soft",4.5),("up","surface",3),("down","surface",3),("text","surface-2",7)]
bad=0
for n,v in D.items():
    for m in "ld":
        c=dict(zip(K,v[m].split()))
        assert len(c)==len(K),(n,m)
        for a,b,t in CHECKS:
            r=cr(c[a],c[b])
            if r<t: bad+=1; print(f"FAIL {n}/{m} {a} on {b}: {r:.2f} < {t}")
print("contrast failures:",bad)

def block(n,m):
    v=D[n]; c=dict(zip(K,v[m].split()))
    s="".join(f"--{k}:{c[k]};" for k in K)
    s+=f"--shadow:{v['sh_'+m]};color-scheme:{'light' if m=='l' else 'dark'};"+XTRA[n][m]
    return s
css=["/* PEC 2 · Seminarios — diseños alternativos (los elige el menú 🎨 de site.js).",
     "   Generado: cada diseño define los mismos colores que site.css, en claro y oscuro.",
     "   El original no tiene reglas aquí: es site.css tal cual. */",""]
for n,v in D.items():
    sel=f':root[data-design="{n}"]'
    css.append(f'{sel}{{{block(n,"l")}--radius:{v["rad"]};--font-body:{v["body"]};--font-head:{v["head"]};--fx:{v["fx"]}}}')
    css.append(f'@media (prefers-color-scheme:dark){{{sel}:not([data-theme="light"]){{{block(n,"d")}}}}}')
    css.append(f'{sel}[data-theme="dark"]{{{block(n,"d")}}}')
    css.append("")

FLOURISH = """
/* ---------- comunes a todos los diseños ---------- */
:root[data-design] body{background-image:var(--deco,none);background-attachment:fixed}
:root[data-design] :is(.hero h1,.sec-h h2){text-shadow:var(--glow,none)}

/* ---------- Papel: cuaderno, letra con serifa ---------- */
[data-design="papel"] body{font-size:17px}
[data-design="papel"] :is(.hero h1,.sec-h h2){font-weight:700;letter-spacing:-.005em}
[data-design="papel"] .sec-n{background:transparent;border:2px solid var(--accent);border-radius:50%;min-width:36px;text-align:center;padding:8px 4px}
[data-design="papel"] .eyebrow{letter-spacing:.12em}
[data-design="papel"] :is(.key,.warn,.note){border-radius:4px}

/* ---------- Pizarra: blanca (claro) o de tiza (oscuro) ---------- */
[data-design="pizarra"] :is(.hero h1,.sec-h h2,h3,.card h4){font-weight:700;letter-spacing:0}
[data-design="pizarra"] .sec-h h2{text-decoration:underline wavy color-mix(in srgb,var(--accent) 60%,transparent);text-decoration-thickness:2px;text-underline-offset:7px;text-decoration-skip-ink:none}
[data-design="pizarra"] :is(.card,.q,.face){border-width:1.5px}
[data-design="pizarra"] .sec-n{transform:rotate(-4deg)}

/* ---------- Terminal: consola ---------- */
[data-design="terminal"] .hero h1{font-size:clamp(24px,4.4vw,36px);font-weight:700;letter-spacing:-.02em}
[data-design="terminal"] .hero h1::after{content:"_";color:var(--accent);animation:dz-blink 1.1s steps(1) infinite;margin-left:.08em}
[data-design="terminal"] .sec-h h2{font-size:clamp(19px,3vw,24px);font-weight:700;letter-spacing:-.02em}
[data-design="terminal"] .sec-h h2::before{content:"> ";color:var(--accent)}
[data-design="terminal"] :is(.tab,.btn,.chip,.toc a,.tag,.eyebrow,.pill,.q-n,.quiz-score,.brand){font-family:var(--font-head)}
[data-design="terminal"] :is(.btn,.tab,.chip,.toc a,.seg,.tag,.sec-n,.pill,.opt,.q,.face,.key,.warn,.note,.why){border-radius:3px}
[data-design="terminal"] :is(.card,.q,.face.front){border-color:color-mix(in srgb,var(--accent) 22%,var(--line))}
@keyframes dz-blink{50%{opacity:0}}
@media (max-width:440px){[data-design="terminal"] .top :is(.brand,.btn){font-family:var(--font-body)}}

/* ---------- Neón: synthwave ---------- */
:root[data-design="neon"] .hero h1{background:linear-gradient(90deg,var(--accent),var(--up));-webkit-background-clip:text;background-clip:text;color:transparent;text-shadow:none}
[data-design="neon"] .sec-n{background:linear-gradient(135deg,var(--accent-soft),color-mix(in srgb,var(--up) 20%,var(--surface)));text-shadow:var(--glow,none)}
[data-design="neon"] :is(.card,.q,.face.front){border-color:color-mix(in srgb,var(--accent) 22%,var(--line))}
[data-design="neon"] .prog i{background:linear-gradient(90deg,var(--accent),var(--up))}
[data-design="neon"] .eyebrow{letter-spacing:.16em}

/* ---------- Océano: azules y verdes ---------- */
[data-design="oceano"] .sec-n{border-radius:50%;min-width:36px;text-align:center;padding:8px 4px}
[data-design="oceano"] :is(.hero h1,.sec-h h2){font-weight:650;letter-spacing:-.01em}
[data-design="oceano"] .hero h1{color:var(--accent)}
[data-design="oceano"] .prog i{background:linear-gradient(90deg,var(--accent),var(--up))}

@media (prefers-reduced-motion:reduce){[data-design="terminal"] .hero h1::after{animation:none}}
"""

css.append(FLOURISH)
io.open(OUT,"w",encoding="utf-8",newline="\n").write("\n".join(css))
