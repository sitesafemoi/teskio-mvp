const HEADER = /^(?:diapositiva|slide|l[áa]mina)\s*(\d+)\s*(?:[:.)\-–—]\s*(.*))?$/i
const NOTES = /^(?:notas?(?:\s+del\s+(?:orador|presentador|expositor))?|speaker\s+notes?)\s*:\s*(.*)$/i
const KIND = /^(?:tipo|dise[ñn]o|layout)\s*:\s*(.+)$/i
const BULLET = /^(?:[-•*]|\d+[.)])\s+/

// Quita adornos de Markdown por si el modelo los incluye.
const clean = (line) => line.replace(/\*\*|__/g, '').replace(/^\s*#+\s*/, '').trim()

const plain = (value) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '')
// "Texto: "..."" -> solo el contenido, por si la IA copia las indicaciones de un guion.
const unwrap = (value) => value.replace(/^(?:texto|subt[íi]tulo|contenido|vi[ñn]eta)\s*:\s*/i, '').replace(/^["“«]([^"“”»]*)["”»]\.?$/, '$1').trim()

/** Devuelve [{ number, kind, title, points, notes }] a partir del texto de una respuesta. */
export function parseSlides(text = '') {
  const slides = []
  let current = null
  let mode = 'body' // body | notes | closed
  for (const raw of text.split('\n')) {
    const line = clean(raw)
    const header = line.match(HEADER)
    if (header) {
      current = { number: Number(header[1]), kind: '', title: unwrap(header[2] ?? ''), points: [], notes: '' }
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
    const content = line.replace(BULLET, '')
    const kind = content.match(KIND)
    if (kind && !current.kind && !current.points.length) {
      current.kind = plain(kind[1])
      continue
    }
    if (mode === 'body' && /^t[íi]tulo\s*:/i.test(content)) {
      const title = unwrap(content.replace(/^[^:]+:\s*/, ''))
      if (!current.title) current.title = title
      continue
    }
    const notes = line.match(NOTES)
    if (notes) {
      mode = 'notes'
      current.notes = notes[1]
    } else if (BULLET.test(line)) {
      mode = 'body'
      current.points.push(unwrap(content))
    } else if (mode === 'notes') {
      current.notes = `${current.notes} ${line}`.trim()
    } else if (mode === 'body') {
      if (!current.title) current.title = unwrap(line)
      else current.points.push(unwrap(line))
    }
  }
  return slides
}

const SLIDES_WORDS = /diapositiva|l[áa]mina|slide|presentaci[óo]n|exposici[óo]n|power\s?point|pptx/i
export const isSlidesRoutine = (skill) => Boolean(skill) && SLIDES_WORDS.test(`${skill.taskType} ${skill.name}`)

/** ¿El último mensaje pide diapositivas, o se está corrigiendo una presentación? */
export function wantsSlides(messages) {
  const last = messages.findLast((message) => message.role === 'user')
  return SLIDES_WORDS.test(last?.content ?? '') || findSlides(messages).length > 0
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
