const HEADER = /^(?:diapositiva|slide|l[áa]mina)\s*(\d+)\s*(?:[:.)\-–—]\s*(.*))?$/i
const NOTES = /^(?:notas?(?:\s+del\s+(?:orador|presentador|expositor))?|speaker\s+notes?)\s*:\s*(.*)$/i
const BULLET = /^(?:[-•*]|\d+[.)])\s+/

// Quita adornos de Markdown por si el modelo los incluye.
const clean = (line) => line.replace(/\*\*|__/g, '').replace(/^\s*#+\s*/, '').trim()

/** Devuelve [{ number, title, points, notes }] a partir del texto de una respuesta. */
export function parseSlides(text = '') {
  const slides = []
  let current = null
  let mode = 'body' // body | notes | closed
  for (const raw of text.split('\n')) {
    const line = clean(raw)
    const header = line.match(HEADER)
    if (header) {
      current = { number: Number(header[1]), title: header[2]?.trim() ?? '', points: [], notes: '' }
      slides.push(current)
      mode = 'body'
      continue
    }
    if (!current) continue
    if (!line || /^[-=_]{3,}$/.test(line)) {
      // Una línea en blanco cierra las notas: lo que siga suelto no es de la lámina.
      if (mode === 'notes' && current.notes) mode = 'closed'
      continue
    }
    const notes = line.match(NOTES)
    if (notes) {
      mode = 'notes'
      current.notes = notes[1]
    } else if (BULLET.test(line)) {
      mode = 'body'
      current.points.push(line.replace(BULLET, ''))
    } else if (mode === 'notes') {
      current.notes = `${current.notes} ${line}`.trim()
    } else if (mode === 'body') {
      if (/^t[íi]tulo\s*:/i.test(line)) current.title = line.replace(/^[^:]+:\s*/, '')
      else if (!current.title) current.title = line
      else current.points.push(line)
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
