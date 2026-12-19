import { useEffect, useRef, useState } from 'react'
import { BRAND } from '../config/brand.js'

const CHIPS = [
  { label: 'Tono académico', prompt: 'Reescríbelo con un tono académico y formal.' },
  { label: 'Más conciso', prompt: 'Hazlo más conciso, sin perder las ideas principales.' },
  { label: 'Por secciones', prompt: 'Reorganízalo por secciones con títulos claros.' },
]

export default function ChatPanel({ messages, busy, saveState, onSend, onSave, onReset }) {
  const [draft, setDraft] = useState('')
  const canCorrect = messages.some((message) => message.role === 'assistant')
  const saving = saveState?.status === 'saving'
  const list = useRef(null)

  // Muestra la respuesta nueva desde su inicio; si no, baja hasta el final.
  useEffect(() => {
    const box = list.current
    const last = box.lastElementChild
    box.scrollTop = last?.classList.contains('assistant')
      ? box.scrollTop + last.getBoundingClientRect().top - box.getBoundingClientRect().top
      : box.scrollHeight
  }, [messages, busy])

  function submit(event) {
    event.preventDefault()
    const text = draft.trim()
    if (!text || busy) return
    setDraft('')
    onSend(text)
  }

  return (
    <section className="panel">
      <h2>Chat</h2>
      <div className="messages" ref={list}>
        {messages.length === 0 && (
          <div className="empty">
            <img src={BRAND.mascotPath} alt="" onError={(e) => (e.currentTarget.hidden = true)} />
            <p>Pide una tarea y luego corrige tono, estructura o formato.</p>
          </div>
        )}
        {messages.map((message, index) => (
          <div key={index} className={`msg ${message.role}`}>{message.content}</div>
        ))}
        {busy && !saving && <p>Pensando…</p>}
      </div>
      {canCorrect && (
        <div className="chips">
          {CHIPS.map((chip) => (
            <button key={chip.label} type="button" className="chip" disabled={busy} onClick={() => onSend(chip.prompt)}>
              {chip.label}
            </button>
          ))}
        </div>
      )}
      <form onSubmit={submit}>
        <textarea
          rows={3}
          value={draft}
          placeholder="Ej.: Hazme un informe sobre energías renovables"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && submit(e)}
        />
        <div className="actions">
          <button type="button" className="secondary" onClick={onReset} disabled={busy || !messages.length}>
            Nuevo chat
          </button>
          <button type="button" className="secondary" onClick={onSave} disabled={busy || !messages.length}>
            {saving ? 'Guardando…' : saveState?.status === 'saved' ? '✓ Guardada' : 'Guardar en mi panel'}
          </button>
          <button type="submit" disabled={busy || !draft.trim()}>Enviar</button>
        </div>
      </form>
      {saveState && <p className={`save-status ${saveState.status}`} role="status">{saveState.text}</p>}
    </section>
  )
}
