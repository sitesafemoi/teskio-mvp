import { useLayoutEffect, useState } from 'react'
import Mascot from './Mascot.jsx'

/** Acceso flotante al asistente, siempre por encima del composer. */
export default function KioBubble({ compact, onClick }) {
  const [bottom, setBottom] = useState(null)

  // El composer cambia de alto (chips, adjuntos, avisos), así que se mide.
  useLayoutEffect(() => {
    const dock = document.querySelector('.composer-dock')
    if (!dock) return undefined
    const place = () => setBottom(Math.max(window.innerHeight - dock.getBoundingClientRect().top + 8, 8))
    const observer = new ResizeObserver(place)
    observer.observe(dock)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    place()
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [compact])

  return (
    <button
      type="button"
      className={`kio-bubble ${compact ? 'compact' : ''}`}
      style={{ bottom: bottom ?? undefined }}
      onClick={onClick}
      aria-label="Guiar con Kio: abrir el asistente de rutinas"
      title="Guiar con Kio"
    >
      {!compact && <span className="kio-callout">¿Necesitas ayuda con tu rutina?</span>}
      <span className="kio-frame">
        <Mascot variant="preguntas" className="kio-figure" alt="" />
      </span>
    </button>
  )
}
