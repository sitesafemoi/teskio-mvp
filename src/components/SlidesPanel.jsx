import { ChevronLeft, ChevronRight, FileCode, FileDown, PanelRightClose, Presentation } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { previewDoc } from '../utils/deck.js'
import { downloadHtml, downloadPptx } from '../utils/exportDeck.js'
import { THEMES, detectTheme } from '../utils/themes.js'
import { findSlides } from '../utils/slides.js'

/** Vista previa lateral; no se muestra si no hay diapositivas. */
const ADJUSTMENTS = [
  { label: 'Menos láminas', prompt: 'Rehaz las diapositivas con menos láminas, conservando lo esencial.' },
  { label: 'Más láminas', prompt: 'Rehaz las diapositivas con más láminas y más detalle.' },
  { label: 'Más práctico', prompt: 'Rehaz las diapositivas con un enfoque práctico y ejemplos.' },
]

export default function SlidesPanel({ messages, busy, onSend }) {
  const requested = detectTheme(messages)
  const [picked, setPicked] = useState(null)
  const theme = picked ?? requested ?? 'verde'
  // Un color pedido en el chat manda sobre el elegido antes con un chip.
  useEffect(() => setPicked(null), [requested])
  const slides = useMemo(() => findSlides(messages), [messages])
  const [index, setIndex] = useState(0)
  const [open, setOpen] = useState(() => window.innerWidth > 1100)

  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState('')

  async function exportPptx() {
    setExporting(true)
    setExportError('')
    try {
      await downloadPptx(slides, theme)
    } catch (error) {
      console.warn('No se pudo crear el PPTX:', error)
      setExportError('No se pudo crear el PPTX. Usa "Descargar HTML".')
    }
    setExporting(false)
  }

  // Una respuesta nueva vuelve a la primera diapositiva.
  useEffect(() => setIndex(0), [slides])

  if (!slides.length) return null

  if (!open) {
    return (
      <button type="button" className="slides-open" onClick={() => setOpen(true)}>
        <Presentation size={16} strokeWidth={1.5} aria-hidden="true" /> Ver diapositivas ({slides.length})
      </button>
    )
  }

  const position = Math.min(index, slides.length - 1)
  const slide = slides[position]

  return (
    <aside className="slides-panel" aria-label="Vista previa de diapositivas">
      <div className="slides-head">
        <strong>Diapositivas</strong>
        <button type="button" className="slides-icon" onClick={() => setOpen(false)} aria-label="Ocultar diapositivas">
          <PanelRightClose size={18} strokeWidth={1.5} aria-hidden="true" />
        </button>
      </div>

      <div className="slide-preview">
        <iframe title={`Diapositiva ${slide.number}`} sandbox="" srcDoc={previewDoc(slide, position, slides.length, theme)} />
      </div>

      {slide.notes && (
        <div className="slide-notes">
          <small>Notas del orador</small>
          <p>{slide.notes}</p>
        </div>
      )}

      <div className="slides-nav">
        <button type="button" className="slides-icon" onClick={() => setIndex(position - 1)} disabled={position === 0} aria-label="Anterior">
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
        <span>{position + 1} de {slides.length}</span>
        <button type="button" className="slides-icon" onClick={() => setIndex(position + 1)} disabled={position === slides.length - 1} aria-label="Siguiente">
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      </div>
      <div className="slides-tune">
        <small>¿Ajustamos el color o el contenido?</small>
        <div className="swatches">
          {Object.entries(THEMES).map(([key, palette]) => (
            <button
              key={key}
              type="button"
              className="swatch"
              style={{ background: `linear-gradient(135deg, ${palette.bg} 50%, ${palette.accent} 50%)` }}
              aria-pressed={theme === key}
              aria-label={`Paleta ${palette.label}`}
              title={palette.label}
              onClick={() => setPicked(key)}
            />
          ))}
        </div>
        <div className="chips">
          {ADJUSTMENTS.map((item) => (
            <button key={item.label} type="button" className="chip" disabled={busy} onClick={() => onSend(item.prompt)}>
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="slides-export">
        <button type="button" onClick={() => downloadHtml(slides, theme)}>
          <FileCode size={16} aria-hidden="true" /> Descargar HTML
        </button>
        <button type="button" className="secondary" onClick={exportPptx} disabled={exporting}>
          <FileDown size={16} aria-hidden="true" /> {exporting ? 'Creando…' : 'Exportar PPTX'}
        </button>
      </div>
      {exportError && <p className="composer-note" role="alert">{exportError}</p>}
    </aside>
  )
}
