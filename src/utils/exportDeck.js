import { deckDoc } from './deck.js'
import { slideShapes } from './layout.js'
import { THEMES } from './themes.js'

const fileName = (slides, ext) =>
  `${(slides[0].title || 'presentacion').normalize('NFD').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-').slice(0, 50) || 'presentacion'}.${ext}`

export function downloadHtml(slides, theme) {
  const url = URL.createObjectURL(new Blob([deckDoc(slides, theme)], { type: 'text/html' }))
  const link = Object.assign(document.createElement('a'), { href: url, download: fileName(slides, 'html') })
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const inches = (px) => px / 144 // 1920 px = 13.33 pulgadas
const color = (hex) => hex.slice(1)

function drawShape(page, s) {
  const at = { x: inches(s.x), y: inches(s.y), w: inches(s.w), h: inches(s.h) }
  if (s.type === 'text') {
    page.addText(s.text, { ...at, margin: 0, fontFace: 'Segoe UI', fontSize: s.size / 2, bold: s.bold, color: color(s.color), align: s.align ?? 'left', valign: s.valign ?? 'middle' })
  } else if (s.type === 'arrow') {
    page.addShape('line', { ...at, line: { color: color(s.color), width: 3, endArrowType: 'triangle' } })
  } else {
    page.addShape(s.type === 'oval' ? 'ellipse' : s.radius ? 'roundRect' : 'rect', {
      ...at,
      fill: { color: color(s.fill) },
      ...(s.radius && { rectRadius: inches(Math.min(s.radius, s.w / 2, s.h / 2)) }),
      ...(s.stroke && { line: { color: color(s.stroke), width: s.line / 2, dashType: s.dash ? 'dash' : 'solid' } }),
    })
  }
}

export async function downloadPptx(slides, theme = 'verde') {
  const { default: PptxGenJS } = await import('pptxgenjs')
  const pptx = new PptxGenJS()
  pptx.layout = 'LAYOUT_WIDE' // 13.33 x 7.5 pulgadas (16:9)
  slides.forEach((slide, i) => {
    const page = pptx.addSlide()
    slideShapes(slide, i, slides.length, THEMES[theme]).forEach((shape) => drawShape(page, shape))
    if (slide.notes) page.addNotes(slide.notes)
  })
  await pptx.writeFile({ fileName: fileName(slides, 'pptx') })
}
