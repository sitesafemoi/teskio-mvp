// Adjuntos leídos solo en el navegador: no se suben ni se guardan.
export const MAX_FILES = 3
const MAX_BYTES = 8 * 1024 * 1024
const MAX_TEXT = 8000
const MAX_IMAGE_SIDE = 1280
const TEXT_EXTENSIONS = /^(txt|md|csv|json|js|jsx|ts|tsx|py|java|c|cpp|cs|html|css|sql|xml|yml|yaml)$/

export const ACCEPT = 'image/*,.txt,.md,.csv,.json,.js,.jsx,.ts,.tsx,.py,.java,.c,.cpp,.cs,.html,.css,.sql,.xml,.yml,.yaml,.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx'

export function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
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

/** Devuelve { id, name, size, ext, kind: 'image' | 'text' | 'other', text?, dataUrl? } */
export async function readAttachment(file) {
  if (file.size > MAX_BYTES) throw new Error(`"${file.name}" supera los ${formatSize(MAX_BYTES)}`)
  const ext = file.name.includes('.') ? file.name.split('.').pop().toLowerCase() : ''
  const base = { id: `${file.name}-${file.size}-${Math.random()}`, name: file.name, size: file.size, ext, kind: 'other' }

  try {
    if (file.type.startsWith('image/') && ext !== 'svg') {
      return { ...base, kind: 'image', dataUrl: await shrinkImage(file) }
    }
    if (TEXT_EXTENSIONS.test(ext) || file.type.startsWith('text/')) {
      const text = await file.text()
      return { ...base, kind: 'text', text: text.slice(0, MAX_TEXT), truncated: text.length > MAX_TEXT }
    }
  } catch {
    // Formato que el navegador no puede abrir: queda solo como referencia.
  }
  return base
}
