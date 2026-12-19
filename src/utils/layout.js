// Cada lámina se describe como formas y textos en 1920x1080.
// El visor, el HTML y el PPTX dibujan esta misma lista.
const W = 1920
const H = 1080
const M = 96

/* ---------- piezas ---------- */
const box = (x, y, w, h, fill, extra) => ({ type: 'box', x, y, w, h, fill, ...extra })
const oval = (x, y, w, fill, extra) => ({ type: 'oval', x, y, w, h: w, fill, ...extra })
const arrow = (x, y, w, color) => ({ type: 'arrow', x, y, w, h: 0, color })

function lineCount(text, w, size, bold) {
  const perLine = Math.max(1, Math.floor(w / (size * (bold ? 0.58 : 0.54))))
  return String(text).split('\n').reduce((total, paragraph) => {
    let lines = 1
    let used = 0
    for (const word of paragraph.split(/\s+/)) {
      if (word.length > perLine) return total + 99 // la palabra no cabe: reducir letra
      if (used && used + 1 + word.length > perLine) {
        lines++
        used = word.length
      } else used += (used ? 1 : 0) + word.length
    }
    return total + lines
  }, 0)
}

/** Mayor tamaño de letra con el que el texto cabe en su caja. */
function fit(text, w, h, max, bold, min = 20) {
  let size = max
  while (size > min && lineCount(text, w, size, bold) * size * 1.34 > h) size -= 2
  return size
}
// Mismo tamaño para todos los elementos de un grupo.
const fitAll = (texts, w, h, max, bold) => Math.min(max, ...texts.filter(Boolean).map((t) => fit(t, w, h, max, bold)))

const text = (x, y, w, h, value, { max = 40, size, bold = false, ...rest } = {}) => ({
  type: 'text', x, y, w, h, text: String(value), bold, size: size ?? fit(value, w, h, max, bold), ...rest,
})

/* ---------- lectura del contenido ---------- */
const ARROW = /\s*(?:->|→|=>|➜)\s*/
const capital = (value) => value.replace(/^[a-záéíóúñ](?=[a-záéíóúñ\s])/, (c) => c.toUpperCase())
const label = (point) => {
  const match = point.match(/^([^:|]{1,48})(?::\s+|\s*\|\s*)(.+)$/)
  return match ? { head: match[1].trim(), body: capital(match[2].trim()) } : { head: '', body: point }
}
const listOf = (body) => body.split(/\s*;\s*/).map((item) => item.replace(/\.$/, '').trim()).filter(Boolean)
const isFigure = (point) => {
  const { head } = label(point)
  return Boolean(head) && head.length <= 12 && /\d/.test(head) && /^[\d$≈~<>+±-]/.test(head)
}

/** Diseño pedido por la IA si el contenido lo permite; si no, el que mejor le queda. */
function pickLayout({ kind, title, points }, position, total) {
  const n = points.length
  const labelled = n > 0 && points.every((point) => label(point).head)
  const can = {
    portada: true,
    seccion: n <= 1,
    cierre: n <= 5,
    idea: n >= 1 && n <= 3,
    imagen: true,
    diagrama: points.some((point) => ARROW.test(point)),
    tabla: n >= 2 && points.filter((point) => point.includes('|')).length >= 2,
    cifras: n >= 1 && n <= 4 && labelled && points.every((point) => label(point).head.length <= 12),
    comparacion: n >= 2 && n <= 3 && labelled,
    proceso: n >= 2 && n <= 5,
    tarjetas: n >= 2 && n <= 6,
    lista: true,
  }
  if (kind && can[kind]) return kind
  if (position === 0 && n <= 4) return 'portada'
  if (position === total - 1 && /gracias|preguntas|cierre/i.test(title)) return 'cierre'
  if (!n) return 'seccion'
  if (can.diagrama) return 'diagrama'
  if (can.tabla && points.every((point) => point.split('|').length > 2)) return 'tabla'
  if (points.every(isFigure) && can.cifras) return 'cifras'
  if (can.comparacion && points.every((point) => listOf(label(point).body).length > 1)) return 'comparacion'
  if (n === 1) return 'idea'
  if (/pasos?|proceso|etapas?|fases?|metodolog|cronograma|funciona/i.test(title) && can.proceso) return 'proceso'
  return can.tarjetas && (labelled || n <= 4) ? 'tarjetas' : 'lista'
}

/* ---------- diseños ---------- */
const AREA = { x: M, y: 290, w: W - 2 * M, h: 660 }

function heading(slide, p) {
  return [box(M, 84, 110, 12, p.accent, { radius: 6 }), text(M, 112, W - 2 * M, 136, slide.title, { max: 64, bold: true, color: p.ink })]
}

// Título en un panel lateral de color; alterna con el título superior.
function sidePanel(slide, p) {
  return {
    shapes: [
      box(0, 0, 600, H, p.panel),
      oval(-170, 770, 460, p.accent),
      box(80, 200, 110, 12, p.accent, { radius: 6 }),
      text(80, 240, 450, 440, slide.title, { max: 64, bold: true, color: p.onPanel, valign: 'top' }),
    ],
    area: { x: 690, y: 96, w: W - 690 - M, h: 860 },
  }
}

const LAYOUTS = {
  portada(slide, p) {
    const subtitle = slide.points.join('\n')
    return [
      box(0, 0, W, H, p.panel),
      oval(1330, -230, 900, p.accent),
      oval(1420, 620, 330, p.panel, { stroke: p.onPanel, line: 6 }),
      oval(1700, 830, 120, p.onPanel),
      box(120, 270, 150, 14, p.accent, { radius: 7 }),
      text(120, 310, 1130, 400, slide.title, { max: 116, bold: true, color: p.onPanel, valign: 'top' }),
      ...(subtitle ? [text(120, 740, 1130, 220, subtitle, { max: 42, color: p.onPanel, valign: 'top' })] : []),
    ]
  },

  seccion(slide, p) {
    return [
      box(0, 0, W, H, p.accent),
      oval(-260, 560, 800, p.panel),
      text(560, 300, 1230, 330, slide.title, { max: 120, bold: true, color: p.onAccent, valign: 'bottom' }),
      ...(slide.points[0] ? [text(560, 670, 1230, 220, slide.points[0], { max: 46, color: p.onAccent, valign: 'top' })] : []),
    ]
  },

  cierre(slide, p) {
    const n = slide.points.length
    if (!n) return [...LAYOUTS.portada(slide, p)]
    const h = Math.min(190, 800 / n)
    const size = fitAll(slide.points, 830, h - 30, 42)
    const top = (H - h * n) / 2
    return [
      box(0, 0, W, H, p.panel),
      box(0, 0, 780, H, p.accent),
      text(90, 200, 600, 680, slide.title, { max: 96, bold: true, color: p.onAccent }),
      ...slide.points.flatMap((point, i) => [
        oval(860, top + i * h + h / 2 - 14, 28, p.accent, { stroke: p.onPanel, line: 4 }),
        text(930, top + i * h + 15, 860, h - 30, point, { size, color: p.onPanel }),
      ]),
    ]
  },

  idea(slide, p) {
    const [main, ...rest] = slide.points
    const { head, body } = label(main)
    return [
      ...heading(slide, p),
      box(M, AREA.y + 20, AREA.w, rest.length ? 400 : 600, p.panel, { radius: 36 }),
      box(M + 70, AREA.y + 90, 14, rest.length ? 260 : 460, p.accent, { radius: 7 }),
      text(M + 140, AREA.y + 60, AREA.w - 220, rest.length ? 320 : 520, head ? `${head}: ${body}` : body, { max: 76, bold: true, color: p.onPanel }),
      ...rest.map((point, i) => {
        const w = (AREA.w - 40 * (rest.length - 1)) / rest.length
        return text(M + i * (w + 40), AREA.y + 460, w, 180, point, { max: 38, color: p.text, valign: 'top' })
      }),
    ]
  },

  tarjetas(slide, p, position) {
    const items = slide.points.map(label)
    const n = items.length
    const side = position % 2 === 1 && n <= 4
    const { shapes, area } = side ? sidePanel(slide, p) : { shapes: heading(slide, p), area: AREA }
    const cols = side ? 1 : n <= 3 ? n : n === 4 ? 2 : 3
    const rows = Math.ceil(n / cols)
    const gap = 36
    const w = (area.w - gap * (cols - 1)) / cols
    const h = (area.h - gap * (rows - 1)) / rows
    // Tarjetas anchas: número a la izquierda. Altas: número arriba.
    const wide = side || rows > 1
    const tx = wide ? 150 : 44
    const ty = wide ? 28 : 160
    const tw = w - tx - 36
    const th = h - ty - 28
    const headed = items.some((item) => item.head)
    const headH = headed ? Math.min(th * 0.4, 110) : 0
    const headSize = fitAll(items.map((item) => item.head), tw, headH, 52, true)
    const bodySize = fitAll(items.map((item) => item.body), tw, th - headH - 6, 46)
    return [
      ...shapes,
      ...items.flatMap((item, i) => {
        const x = area.x + (i % cols) * (w + gap)
        const y = area.y + Math.floor(i / cols) * (h + gap)
        return [
          box(x, y, w, h, p.card, { radius: 28, stroke: p.border, line: 3 }),
          oval(x + 40, wide ? y + h / 2 - 40 : y + 44, 80, p.accent),
          text(x + 40, wide ? y + h / 2 - 40 : y + 44, 80, 80, i + 1, { size: 38, bold: true, color: p.onAccent, align: 'center' }),
          ...(item.head ? [text(x + tx, y + ty, tw, headH, item.head, { size: headSize, bold: true, color: p.ink, valign: wide ? 'bottom' : 'middle' })] : []),
          text(x + tx, item.head ? y + ty + headH + 6 : y + ty, tw, item.head ? th - headH - 6 : th, item.body, { size: bodySize, color: p.text, valign: item.head || !wide ? 'top' : 'middle' }),
        ]
      }),
    ]
  },

  lista(slide, p, position) {
    const side = position % 2 === 1
    const { shapes, area } = side ? sidePanel(slide, p) : { shapes: heading(slide, p), area: AREA }
    const n = slide.points.length
    const cols = n > 6 ? 2 : 1
    const rows = Math.ceil(n / cols)
    const w = (area.w - 60 * (cols - 1)) / cols
    const h = Math.min(170, area.h / rows)
    const top = area.y + (side ? (area.h - h * rows) / 2 : 0)
    const size = fitAll(slide.points, w - 60, h - 24, 42)
    return [
      ...shapes,
      ...slide.points.flatMap((point, i) => {
        const x = area.x + Math.floor(i / rows) * (w + 60)
        const y = top + (i % rows) * h
        return [
          box(x, y + h * 0.2, 12, h * 0.6, p.accent, { radius: 6 }),
          text(x + 44, y + 10, w - 60, h - 20, point, { size, color: p.text }),
          ...(i % rows < rows - 1 ? [box(x, y + h - 1, w, 2, p.border)] : []),
        ]
      }),
    ]
  },

  proceso(slide, p) {
    const items = slide.points.map(label)
    const n = items.length
    const gap = 32
    const w = (AREA.w - gap * (n - 1)) / n
    const tw = w - 56
    const headed = items.some((item) => item.head)
    const headH = headed ? 120 : 0
    const headSize = fitAll(items.map((item) => item.head), tw, headH, 48, true)
    const bodySize = fitAll(items.map((item) => item.body), tw, 380 - headH, 44)
    return [
      ...heading(slide, p),
      box(M + w / 2, AREA.y + 72, (w + gap) * (n - 1), 8, p.border),
      ...items.flatMap((item, i) => {
        const x = M + i * (w + gap)
        return [
          oval(x + w / 2 - 70, AREA.y + 6, 140, p.accent, { stroke: p.bg, line: 10 }),
          text(x + w / 2 - 70, AREA.y + 6, 140, 140, i + 1, { size: 64, bold: true, color: p.onAccent, align: 'center' }),
          box(x, AREA.y + 190, w, 440, p.card, { radius: 28, stroke: p.border, line: 3 }),
          ...(item.head ? [text(x + 28, AREA.y + 215, tw, headH, item.head, { size: headSize, bold: true, color: p.ink, align: 'center' })] : []),
          text(x + 28, AREA.y + 225 + headH, tw, 380 - headH, item.body, { size: bodySize, color: p.text, align: 'center', valign: 'top' }),
        ]
      }),
    ]
  },

  comparacion(slide, p) {
    const items = slide.points.map(label).map((item) => ({ ...item, list: listOf(item.body) }))
    const n = items.length
    const gap = 48
    const w = (AREA.w - gap * (n - 1)) / n
    const most = Math.max(...items.map((item) => item.list.length))
    const rowH = Math.min(150, 470 / most)
    const size = fitAll(items.flatMap((item) => item.list), w - 140, rowH - 16, 42)
    const headSize = fitAll(items.map((item) => item.head), w - 80, 110, 50, true)
    return [
      ...heading(slide, p),
      ...items.flatMap((item, i) => {
        const x = M + i * (w + gap)
        const [fill, color] = i % 2 ? [p.accent, p.onAccent] : [p.panel, p.onPanel]
        return [
          box(x, AREA.y, w, AREA.h, p.card, { radius: 28, stroke: p.border, line: 3 }),
          box(x, AREA.y, w, 130, fill, { radius: 28 }),
          text(x + 40, AREA.y + 10, w - 80, 110, item.head, { size: headSize, bold: true, color, align: 'center' }),
          ...item.list.flatMap((entry, k) => [
            ...(item.list.length > 1 ? [oval(x + 48, AREA.y + 160 + k * rowH + rowH / 2 - 11, 22, p.accent)] : []),
            text(x + 96, AREA.y + 160 + k * rowH + 8, w - 140, item.list.length > 1 ? rowH - 16 : 460, entry, { size, color: p.text, valign: item.list.length > 1 ? 'middle' : 'top' }),
          ]),
        ]
      }),
    ]
  },

  cifras(slide, p) {
    const items = slide.points.map(label)
    const n = items.length
    const gap = 40
    const w = (AREA.w - gap * (n - 1)) / n
    const size = fitAll(items.map((item) => item.head), w - 60, 220, 170, true)
    const bodySize = fitAll(items.map((item) => item.body), w - 90, 230, 42)
    return [
      ...heading(slide, p),
      ...items.flatMap((item, i) => {
        const x = M + i * (w + gap)
        const dark = i % 2 === 0
        return [
          box(x, AREA.y + 20, w, 600, dark ? p.panel : p.card, { radius: 36, stroke: dark ? p.panel : p.border, line: 3 }),
          text(x + 30, AREA.y + 70, w - 60, 230, item.head, { size, bold: true, color: dark ? p.onPanel : p.accent, align: 'center' }),
          box(x + w / 2 - 50, AREA.y + 320, 100, 10, dark ? p.onPanel : p.accent, { radius: 5 }),
          text(x + 45, AREA.y + 360, w - 90, 230, item.body, { size: bodySize, color: dark ? p.onPanel : p.text, align: 'center', valign: 'top' }),
        ]
      }),
    ]
  },

  tabla(slide, p) {
    const rows = slide.points
      .filter((point) => point.includes('|') && !/^[\s|:-]+$/.test(point))
      .map((point) => point.replace(/^\s*\||\|\s*$/g, '').split('|').map((cell) => cell.trim()))
    const cols = Math.max(...rows.map((row) => row.length))
    const w = AREA.w / cols
    const h = Math.min(120, AREA.h / rows.length)
    const size = fitAll(rows.flat(), w - 40, h - 12, 38, true)
    return [
      ...heading(slide, p),
      ...rows.flatMap((row, r) => [
        box(M, AREA.y + r * h, AREA.w, h, r === 0 ? p.panel : r % 2 ? p.card : p.bgAlt, { stroke: p.border, line: 2 }),
        ...row.map((cell, c) =>
          text(M + c * w + 20, AREA.y + r * h + 6, w - 40, h - 12, cell, { size, bold: r === 0 || c === 0, color: r === 0 ? p.onPanel : c === 0 ? p.ink : p.text, align: c === 0 ? 'left' : 'center' }),
        ),
      ]),
    ]
  },

  diagrama(slide, p) {
    const chains = slide.points.filter((point) => ARROW.test(point)).slice(0, 6).map((point) => point.split(ARROW).map((node) => node.trim()).filter(Boolean))
    const captions = slide.points.filter((point) => !ARROW.test(point))
    const cols = Math.max(...chains.map((chain) => chain.length))
    const areaH = captions.length ? 520 : AREA.h
    const gapX = cols > 4 ? 70 : 120
    const w = (AREA.w - gapX * (cols - 1)) / cols
    const rowH = areaH / chains.length
    const nodeH = Math.min(220, rowH - 30)
    const size = fitAll(chains.flat(), w - 48, nodeH - 20, 42, true)
    const shapes = []
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < chains.length; r++) {
        const node = chains[r][c]
        if (!node) continue
        // Un mismo bloque en filas seguidas se dibuja una sola vez, más alto.
        let last = r
        while (chains[last + 1]?.[c] === node) last++
        const y = AREA.y + r * rowH + (rowH - nodeH) / 2
        const h = (last - r) * rowH + nodeH
        const [fill, color, stroke] = c === 0 ? [p.card, p.ink, p.accent] : c === cols - 1 ? [p.accent, p.onAccent, p.accent] : [p.panel, p.onPanel, p.panel]
        shapes.push(box(M + c * (w + gapX), y, w, h, fill, { radius: 24, stroke, line: 4 }))
        shapes.push(text(M + c * (w + gapX) + 24, y + 10, w - 48, h - 20, node, { size, bold: true, color, align: 'center' }))
        for (let k = r; k <= last; k++) {
          if (chains[k][c + 1]) shapes.push(arrow(M + c * (w + gapX) + w + 10, AREA.y + k * rowH + rowH / 2, gapX - 20, p.accent))
        }
        r = last
      }
    }
    if (captions.length) shapes.push(text(M, AREA.y + 545, AREA.w, 115, captions.join('\n'), { max: 34, color: p.text, align: 'center' }))
    return [...heading(slide, p), ...shapes]
  },

  // Solo cuando la lámina necesita una captura que debe poner el estudiante.
  imagen(slide, p) {
    const isCaption = (point) => /^(?:imagen|captura|foto)\s*:/i.test(point)
    const caption = slide.points.find(isCaption)?.replace(/^[^:]+:\s*/, '') ?? slide.title
    const points = slide.points.filter((point) => !isCaption(point)).slice(0, 4)
    const left = points.length ? 660 : 0
    const h = points.length ? Math.min(200, AREA.h / points.length) : 0
    const size = fitAll(points, left - 110, h - 20, 40)
    const x = M + left
    const w = AREA.w - left
    return [
      ...heading(slide, p),
      ...points.flatMap((point, i) => [
        box(M, AREA.y + i * h + h * 0.2, 12, h * 0.6, p.accent, { radius: 6 }),
        text(M + 44, AREA.y + i * h + 10, left - 104, h - 20, point, { size, color: p.text }),
      ]),
      box(x, AREA.y, w, AREA.h, p.card, { radius: 28, stroke: p.accent, line: 4, dash: true }),
      text(x + 80, AREA.y + 80, w - 160, AREA.h - 160, `Inserta aquí: ${caption}`, { max: 48, color: p.ink, align: 'center' }),
    ]
  },
}

/** Formas de una lámina, de atrás hacia adelante. */
export function slideShapes(slide, position, total, theme) {
  // En paletas oscuras "ink" es claro: el panel usa el color de tarjeta.
  const lightInk = parseInt(theme.ink.slice(1, 3), 16) > 128
  const p = { ...theme, panel: lightInk ? theme.card : theme.ink, onPanel: lightInk ? theme.ink : '#FFFFFF' }
  const item = { ...slide, title: slide.title || 'Sin título' }
  const layout = pickLayout(item, position, total)
  const shapes = [box(0, 0, W, H, p.bg), ...LAYOUTS[layout](item, p, position)]
  if (!['portada', 'seccion', 'cierre'].includes(layout)) {
    shapes.push(text(W - M - 200, 1000, 200, 44, `${position + 1} / ${total}`, { size: 26, color: p.ink, align: 'right' }))
  }
  return shapes
}
