// Adjuntos leídos solo en el navegador: no se suben ni se guardan.
export const MAX_FILES = 3
const MAX_BYTES = 8 * 1024 * 1024
const MAX_TEXT = 8000
const MAX_IMAGE_SIDE = 1280
const MAX_PDF_BYTES = 20 * 1024 * 1024
const MAX_PDF_TEXT = 40000
const MAX_PDF_PAGES = 40
const TEXT_EXTENSIONS = /^(txt|md|csv|json|js|jsx|ts|tsx|py|java|c|cpp|cs|html|css|sql|xml|yml|yaml)$/

export const ACCEPT = 'image/*,.txt,.md,.csv,.json,.js,.jsx,.ts,.tsx,.py,.java,.c,.cpp,.cs,.html,.css,.sql,.xml,.yml,.yaml,.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx'

export function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

// pdf.js se descarga solo cuando alguien adjunta un PDF; el worker va incluido en el build.
async function readPdf(file) {
  const [pdfjs, worker] = await Promise.all([
    import('pdfjs-dist/legacy/build/pdf.mjs'),
    import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'),
  ])
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default

  const task = pdfjs.getDocument({ data: await file.arrayBuffer() })
  try {
    const pdf = await task.promise
    const limit = Math.min(pdf.numPages, MAX_PDF_PAGES)
    let text = ''
    let read = 0
    while (read < limit && text.length <= MAX_PDF_TEXT) {
      const page = await pdf.getPage(++read)
      const { items } = await page.getTextContent()
      const content = items.map((item) => (item.str ?? '') + (item.hasEOL ? '\n' : '')).join('').trim()
      if (content) text += `${content}\n\n`
    }
    text = text.trim()
    return { text: text.slice(0, MAX_PDF_TEXT), truncated: read < pdf.numPages || text.length > MAX_PDF_TEXT }
  } finally {
    await task.destroy()
  }
}

// Reduce la imagen para que el envío a la IA sea rápido.
async function shrinkImage(file) {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const context = canvas.getContext('2d')
  context.fillStyle = '#fff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.85)
}

const extensionOf = (name) => (name.includes('.') ? name.split('.').pop().toLowerCase() : '')

/** Datos visibles mientras el archivo se está leyendo. */
export function pendingAttachment(file) {
  const id = `${file.name}-${file.size}-${Math.random()}`
  return { id, name: file.name, size: file.size, ext: extensionOf(file.name), kind: 'loading' }
}

/** Devuelve { id, name, size, ext, kind: 'image' | 'text' | 'scanned' | 'other', text?, dataUrl? } */
export async function readAttachment(file) {
  const ext = extensionOf(file.name)
  const maxBytes = ext === 'pdf' ? MAX_PDF_BYTES : MAX_BYTES
  if (file.size > maxBytes) throw new Error(`"${file.name}" supera los ${formatSize(maxBytes)}`)
  const base = { ...pendingAttachment(file), kind: 'other' }

  try {
    if (ext === 'pdf') {
      const { text, truncated } = await readPdf(file)
      // Con texto extraído viaja igual que un .txt; sin texto es un escaneo.
      return text ? { ...base, kind: 'text', text, truncated } : { ...base, kind: 'scanned' }
    }
    if (file.type.startsWith('image/') && ext !== 'svg') {
      return { ...base, kind: 'image', dataUrl: await shrinkImage(file) }
    }
    if (TEXT_EXTENSIONS.test(ext) || file.type.startsWith('text/')) {
      const text = await file.text()
      return { ...base, kind: 'text', text: text.slice(0, MAX_TEXT), truncated: text.length > MAX_TEXT }
    }
  } catch (error) {
    console.warn(`No se pudo leer ${file.name}:`, error.message)
    // Formato que el navegador no puede abrir: queda solo como referencia.
  }
  return base
}
