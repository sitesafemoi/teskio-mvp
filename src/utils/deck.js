// Dibuja las láminas (1920x1080) para la vista previa y el HTML descargable.
import { slideShapes } from './layout.js'
import { THEMES } from './themes.js'

const escape = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const ALIGN = { left: 'flex-start', top: 'flex-start', center: 'center', middle: 'center', right: 'flex-end', bottom: 'flex-end' }

function shapeHtml(s) {
  const at = `left:${s.x}px;top:${s.y}px;width:${s.w}px;height:${s.h}px;`
  if (s.type === 'text') {
    const { align = 'left', valign = 'middle' } = s
    return `<div class="t" style="${at}font-size:${s.size}px;font-weight:${s.bold ? 700 : 400};color:${s.color};text-align:${align};justify-content:${ALIGN[align]};align-items:${ALIGN[valign]}"><span>${escape(s.text)}</span></div>`
  }
  if (s.type === 'arrow') {
    return `<svg style="left:${s.x}px;top:${s.y - 16}px" width="${s.w}" height="32"><path d="M0 16H${s.w - 20}" stroke="${s.color}" stroke-width="6"/><path d="M${s.w - 26} 2L${s.w} 16L${s.w - 26} 30Z" fill="${s.color}"/></svg>`
  }
  const border = s.stroke ? `border:${s.line}px ${s.dash ? 'dashed' : 'solid'} ${s.stroke};` : ''
  return `<div style="${at}background:${s.fill};border-radius:${s.type === 'oval' ? '50%' : `${s.radius ?? 0}px`};${border}"></div>`
}

const slideHtml = (slide, position, total, palette) =>
  `<section class="slide">${slideShapes(slide, position, total, palette).map(shapeHtml).join('')}</section>`

const slideCss = `*{box-sizing:border-box;margin:0;padding:0}
.slide{position:relative;width:1920px;height:1080px;overflow:hidden;font-family:"Segoe UI",system-ui,sans-serif}
.slide>*{position:absolute}
.slide .t{display:flex;line-height:1.25;white-space:pre-line}`

export const previewDoc = (slide, position, total, theme = 'verde') => {
  const p = THEMES[theme]
  return `<!doctype html><meta charset="utf-8"><style>${slideCss}</style>${slideHtml(slide, position, total, p)}`
}

/** Documento autocontenido: flechas para navegar, N para las notas, Ctrl+P para PDF. */
export function deckDoc(slides, theme = 'verde') {
  const p = THEMES[theme]
  const pages = slides
    .map((slide, i) => `<div class="page"><div class="frame">${slideHtml(slide, i, slides.length, p)}</div><aside class="notes"><b>Notas del orador</b><p>${escape(slide.notes || 'Sin notas.')}</p></aside></div>`)
    .join('')
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(slides[0].title || 'Presentación')}</title><style>${slideCss}
body{background:#10231b;font-family:"Segoe UI",system-ui,sans-serif;overflow:hidden}
.page{display:none;position:fixed;inset:0}.page.on{display:block}
.frame{position:absolute;left:50%;top:50%;width:1920px;height:1080px;transform:translate(-50%,-50%) scale(var(--scale,0.5))}
.notes{display:none;position:fixed;left:0;right:0;bottom:56px;max-height:28vh;overflow:auto;padding:16px 24px;background:${p.card};color:${p.text};border-top:4px solid ${p.accent}}
body.show-notes .notes{display:block}
nav{position:fixed;bottom:10px;left:50%;transform:translateX(-50%);display:flex;gap:8px}
nav button{font:600 16px "Segoe UI",sans-serif;padding:8px 18px;border:0;border-radius:999px;background:${p.accent};color:${p.onAccent};cursor:pointer}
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
