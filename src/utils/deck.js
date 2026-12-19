// Un solo diseño de lámina (1920x1080) para la vista previa y el HTML descargable.
export const PALETTE = { bg: '#F6F9F5', bgAlt: '#EAF2EC', ink: '#0F3D2E', accent: '#1E8A4C', text: '#1F2A24', border: '#C9DCCD' }

const escape = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

/** Tamaño de letra según la cantidad de texto, para que nada se salga. */
export function bodySize(slide) {
  const length = slide.points.join('').length
  if (length > 520 || slide.points.length > 6) return 30
  return length > 320 || slide.points.length > 4 ? 36 : 42
}

const diagram = `<svg viewBox="0 0 600 440" aria-hidden="true">
<g fill="#fff" stroke="${PALETTE.accent}" stroke-width="4"><rect x="170" y="30" width="260" height="90" rx="18"/><rect x="30" y="250" width="240" height="90" rx="18"/><rect x="330" y="250" width="240" height="90" rx="18"/></g>
<path d="M300 120v60M150 250v-70h300v70" fill="none" stroke="${PALETTE.ink}" stroke-width="4"/>
<text x="300" y="405" text-anchor="middle" font-size="28" fill="${PALETTE.ink}">Espacio para diagrama o captura</text></svg>`

export function slideHtml(slide, position, total) {
  return `<section class="slide ${position % 2 ? 'alt' : ''}">
<header><span class="badge">${escape(slide.number)}</span><h1 style="font-size:${slide.title.length > 60 ? 46 : 60}px">${escape(slide.title || 'Sin título')}</h1></header>
<div class="content"><ul style="font-size:${bodySize(slide)}px">${slide.points.map((point) => `<li>${escape(point)}</li>`).join('')}</ul><figure>${diagram}</figure></div>
<footer><span>Teskio</span><span>${position + 1} / ${total}</span></footer>
</section>`
}

export const SLIDE_CSS = `*{box-sizing:border-box;margin:0;padding:0}
.slide{width:1920px;height:1080px;overflow:hidden;display:flex;flex-direction:column;gap:48px;padding:80px 96px 48px;background:${PALETTE.bg};color:${PALETTE.text};font-family:"Segoe UI",system-ui,sans-serif;border-top:18px solid ${PALETTE.ink}}
.slide.alt{background:${PALETTE.bgAlt}}
.slide header{display:flex;align-items:center;gap:36px;padding-bottom:36px;border-bottom:4px solid ${PALETTE.accent}}
.slide h1{color:${PALETTE.ink};line-height:1.15}
.badge{flex:none;width:104px;height:104px;border-radius:28px;background:${PALETTE.accent};color:#fff;font-size:52px;font-weight:700;display:grid;place-items:center}
.content{flex:1;min-height:0;display:grid;grid-template-columns:1.35fr 1fr;gap:56px}
.slide ul{list-style:none;display:flex;flex-direction:column;justify-content:center;gap:22px;line-height:1.35;overflow:hidden}
.slide li{padding:20px 28px;background:#fff;border:2px solid ${PALETTE.border};border-left:12px solid ${PALETTE.accent};border-radius:16px}
.slide figure{display:grid;place-items:center;padding:32px;border:4px dashed ${PALETTE.accent};border-radius:28px;background:#ffffffb3}
.slide figure svg{width:100%;height:auto}
.slide footer{display:flex;justify-content:space-between;color:${PALETTE.ink};font-size:26px;font-weight:600}`

export const previewDoc = (slide, position, total) =>
  `<!doctype html><meta charset="utf-8"><style>${SLIDE_CSS}</style>${slideHtml(slide, position, total)}`

/** Documento autocontenido: flechas para navegar, N para las notas, Ctrl+P para PDF. */
export function deckDoc(slides) {
  const pages = slides
    .map((slide, i) => `<div class="page"><div class="frame">${slideHtml(slide, i, slides.length)}</div><aside class="notes"><b>Notas del orador</b><p>${escape(slide.notes || 'Sin notas.')}</p></aside></div>`)
    .join('')
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(slides[0].title || 'Presentación')}</title><style>${SLIDE_CSS}
body{background:#10231b;font-family:"Segoe UI",system-ui,sans-serif;overflow:hidden}
.page{display:none;position:fixed;inset:0}.page.on{display:block}
.frame{position:absolute;left:50%;top:50%;width:1920px;height:1080px;transform:translate(-50%,-50%) scale(var(--scale,0.5))}
.notes{display:none;position:fixed;left:0;right:0;bottom:56px;max-height:28vh;overflow:auto;padding:16px 24px;background:#fffffff2;color:${PALETTE.text};border-top:4px solid ${PALETTE.accent}}
body.show-notes .notes{display:block}
nav{position:fixed;bottom:10px;left:50%;transform:translateX(-50%);display:flex;gap:8px}
nav button{font:600 16px "Segoe UI",sans-serif;padding:8px 18px;border:0;border-radius:999px;background:${PALETTE.accent};color:#fff;cursor:pointer}
@page{size:1920px 1080px;margin:0}
@media print{*{-webkit-print-color-adjust:exact;print-color-adjust:exact}body{overflow:visible;background:none}nav,.notes{display:none!important}.page{display:block;position:static;width:1920px;height:1080px;break-after:page}.frame{position:static;transform:none}}
</style></head><body>${pages}
<nav><button id="prev" aria-label="Anterior">←</button><button id="toggle">Notas (N)</button><button id="next" aria-label="Siguiente">→</button></nav>
<script>
const pages=[...document.querySelectorAll('.page')];let i=0
const go=(n)=>{i=Math.max(0,Math.min(pages.length-1,n));pages.forEach((p,k)=>p.classList.toggle('on',k===i))}
const fit=()=>document.documentElement.style.setProperty('--scale',Math.min(innerWidth/1920,(innerHeight-60)/1080))
addEventListener('resize',fit)
addEventListener('keydown',(e)=>{if(['ArrowRight','PageDown',' '].includes(e.key)){e.preventDefault();go(i+1)}if(['ArrowLeft','PageUp'].includes(e.key))go(i-1);if(e.key.toLowerCase()==='n')document.body.classList.toggle('show-notes')})
prev.onclick=()=>go(i-1);next.onclick=()=>go(i+1);toggle.onclick=()=>document.body.classList.toggle('show-notes')
fit();go(0)
</script></body></html>`
}
