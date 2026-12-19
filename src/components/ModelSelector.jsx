import { Check, ChevronDown } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

// Solo visual: no cambia qué proveedor responde. Las demás opciones son de referencia.
const MODELS = [
  { id: 'auto', label: 'Teskio Auto', hint: 'Activo', available: true },
  { id: 'gpt-4o', label: 'GPT-4o', hint: 'Próximamente' },
  { id: 'claude', label: 'Claude', hint: 'Próximamente' },
  { id: 'reasoning', label: 'Razonamiento', hint: 'Próximamente' },
]

export default function ModelSelector() {
  const [open, setOpen] = useState(false)
  const root = useRef(null)

  // Se cierra con Esc o al hacer clic fuera.
  useEffect(() => {
    if (!open) return undefined
    const close = (event) => {
      if (event.key === 'Escape' || (event.type === 'pointerdown' && !root.current.contains(event.target))) {
        setOpen(false)
      }
    }
    document.addEventListener('keydown', close)
    document.addEventListener('pointerdown', close)
    return () => {
      document.removeEventListener('keydown', close)
      document.removeEventListener('pointerdown', close)
    }
  }, [open])

  return (
    <div className="model-selector" ref={root}>
      <button
        type="button"
        className="model-trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        Auto
        <ChevronDown size={14} aria-hidden="true" />
      </button>
      {open && (
        <div className="model-menu" role="menu" aria-label="Modelo">
          {MODELS.map((model) => (
            <button
              key={model.id}
              type="button"
              role="menuitemradio"
              aria-checked={Boolean(model.available)}
              className="model-option"
              disabled={!model.available}
              onClick={() => setOpen(false)}
            >
              <span>{model.label}</span>
              <small>{model.hint}</small>
              {model.available && <Check size={15} aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
