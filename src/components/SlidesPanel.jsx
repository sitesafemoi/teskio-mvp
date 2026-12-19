import { ChevronLeft, ChevronRight, PanelRightClose, Presentation } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { findSlides } from '../utils/slides.js'

/** Vista previa lateral; no se muestra si no hay diapositivas. */
export default function SlidesPanel({ messages }) {
  const slides = useMemo(() => findSlides(messages), [messages])
  const [index, setIndex] = useState(0)
  const [open, setOpen] = useState(() => window.innerWidth > 1100)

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

      <article className="slide-card">
        <small>Diapositiva {slide.number}</small>
        <h3>{slide.title || 'Sin título'}</h3>
        <ul>
          {slide.points.map((point, i) => (
            <li key={i}>{point}</li>
          ))}
        </ul>
      </article>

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
    </aside>
  )
}
