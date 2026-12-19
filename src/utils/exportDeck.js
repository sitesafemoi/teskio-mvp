import { PALETTE, bodySize, deckDoc } from './deck.js'

const fileName = (slides, ext) =>
  `${(slides[0].title || 'presentacion').normalize('NFD').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-').slice(0, 50) || 'presentacion'}.${ext}`

export function downloadHtml(slides) {
  const url = URL.createObjectURL(new Blob([deckDoc(slides)], { type: 'text/html' }))
  const link = Object.assign(document.createElement('a'), { href: url, download: fileName(slides, 'html') })
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export async function downloadPptx(slides) {
  const { default: PptxGenJS } = await import('pptxgenjs')
  const color = (hex) => hex.slice(1)
  const pptx = new PptxGenJS()
  pptx.layout = 'LAYOUT_WIDE' // 13.33 x 7.5 pulgadas (16:9)

  slides.forEach((slide, i) => {
    const page = pptx.addSlide()
    page.background = { color: color(i % 2 ? PALETTE.bgAlt : PALETTE.bg) }
    page.addShape('rect', { x: 0, y: 0, w: 13.33, h: 0.14, fill: { color: color(PALETTE.ink) } })
    page.addText(String(slide.number), { shape: 'roundRect', x: 0.6, y: 0.55, w: 0.75, h: 0.75, fill: { color: color(PALETTE.accent) }, color: 'FFFFFF', fontSize: 24, bold: true, align: 'center', valign: 'middle' })
    page.addText(slide.title || 'Sin título', { x: 1.55, y: 0.45, w: 11.2, h: 0.95, fontSize: 30, bold: true, color: color(PALETTE.ink), valign: 'middle', fit: 'shrink' })
    page.addShape('line', { x: 0.6, y: 1.6, w: 12.13, h: 0, line: { color: color(PALETTE.accent), width: 2 } })
    if (slide.points.length) {
      page.addText(
        slide.points.map((point) => ({ text: point, options: { bullet: true, breakLine: true, paraSpaceAfter: 12 } })),
        { x: 0.6, y: 1.9, w: 7.2, h: 4.8, fontSize: Math.round(bodySize(slide) / 2), color: color(PALETTE.text), valign: 'middle', fit: 'shrink' },
      )
    }
    page.addText('Espacio para diagrama o captura', { x: 8.2, y: 1.9, w: 4.53, h: 4.8, fill: { color: 'FFFFFF' }, line: { color: color(PALETTE.accent), width: 2, dashType: 'dash' }, color: color(PALETTE.ink), fontSize: 14, align: 'center', valign: 'middle' })
    page.addText(`Teskio · ${i + 1} / ${slides.length}`, { x: 0.6, y: 6.9, w: 12.13, h: 0.35, fontSize: 11, color: color(PALETTE.ink), align: 'right' })
    if (slide.notes) page.addNotes(slide.notes)
  })

  await pptx.writeFile({ fileName: fileName(slides, 'pptx') })
}
