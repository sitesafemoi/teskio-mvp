const HEADER = /^(?:diapositiva|slide|l[áa]mina)\s*(\d+)\s*(?:[:.)\-–—]\s*(.*))?$/i
const NOTES = /^(?:notas?(?:\s+del\s+(?:orador|presentador|expositor))?|speaker\s+notes?)\s*:\s*(.*)$/i

// Quita adornos de Markdown por si el modelo los incluye.
const clean = (line) => line.replace(/\*\*|__/g, '').replace(/^\s*#+\s*/, '').trim()

/** Devuelve [{ number, title, points, notes }] a partir del texto de una respuesta. */
export function parseSlides(text = '') {
  const slides = []
  let current = null
  let inNotes = false
  for (const raw of text.split('\n')) {
    const line = clean(raw)
    if (!line || /^[-=_]{3,}$/.test(line)) continue
    const header = line.match(HEADER)
    if (header) {
      current = { number: Number(header[1]), title: header[2]?.trim() ?? '', points: [], notes: '' }
      slides.push(current)
      inNotes = false
      continue
    }
    if (!current) continue
    const notes = line.match(NOTES)
    if (notes) {
      inNotes = true
      current.notes = notes[1]
    } else if (inNotes) {
      current.notes = `${current.notes} ${line}`.trim()
    } else if (/^t[íi]tulo\s*:/i.test(line)) {
      current.title = line.replace(/^[^:]+:\s*/, '')
    } else if (!current.title) {
      current.title = line
    } else {
      current.points.push(line.replace(/^(?:[-•*]|\d+[.)])\s*/, ''))
    }
  }
  return slides
}

/** Diapositivas de la respuesta más reciente que las contenga. */
export function findSlides(messages) {
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].role !== 'assistant') continue
    const slides = parseSlides(messages[i].content)
    if (slides.length) return slides
  }
  return []
}
