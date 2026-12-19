import { useEffect, useRef, useState } from 'react'
import { BRAND } from '../config/brand.js'

const STARTERS = [
  'Hazme un informe sobre energías renovables',
  'Prepara diapositivas sobre ciberseguridad básica',
  'Resume los conceptos clave de redes neuronales',
]

const CHIPS = [
  { label: 'Tono académico', prompt: 'Reescríbelo con un tono académico y formal.' },
  { label: 'Más conciso', prompt: 'Hazlo más conciso, sin perder las ideas principales.' },
  { label: 'Por secciones', prompt: 'Reorganízalo por secciones con títulos claros.' },
  { label: 'Con viñetas', prompt: 'Preséntalo en viñetas breves y fáciles de leer.' },
  { label: 'Sin primera persona', prompt: 'Evita la primera persona y usa un estilo impersonal.' },
]

export default function ChatPanel({ messages, busy, saveState, onSend, onSave, onReset }) {
  const [draft, setDraft] = useState('')
  const endRef = useRef(null)
  const canCorrect = messages.some((message) => message.role === 'assistant')
  const saving = saveState?.status === 'saving'
  const saved = saveState?.status === 'saved'

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, busy])

  function submit(event) {
    event?.preventDefault()
    const text = draft.trim()
    if (!text || busy) return
    setDraft('')
    onSend(text)
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      submit(event)
    }
  }

  return (
    <section className="panel chat-panel" aria-label="Chat de creación de Skill">
      <div className="panel-head">
        <h2>Chat</h2>
        {messages.length > 0 && (
          <span className="count-badge">{messages.length} {messages.length === 1 ? 'mensaje' : 'mensajes'}</span>
        )}
      </div>

      <div className="messages" role="log" aria-live="polite" aria-label="Historial de conversación">
        {messages.length === 0 && (
          <div className="empty">
            <img src={BRAND.mascotPath} alt="" onError={(e) => (e.currentTarget.hidden = true)} />
            <p className="empty-title">Pide una tarea y corrige el estilo a tu gusto.</p>
            <p className="empty-hint">Después pulsa <strong>Guardar en mi panel</strong> para reutilizarla en un clic.</p>
            <div className="chips starters">
              {STARTERS.map((starter) => (
                <button
                  key={starter}
                  type="button"
                  className="chip starter"
                  disabled={busy}
                  onClick={() => onSend(starter)}
                >
                  {starter}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((message, index) => (
          <div key={index} className={`msg ${message.role}`}>
            <span className="msg-role">{message.role === 'user' ? 'Tú' : BRAND.name}</span>
            <div className="msg-text">{message.content}</div>
          </div>
        ))}

        {busy && !saving && (
          <div className="msg assistant thinking" role="status">
            <span className="msg-role">{BRAND.name}</span>
            <div className="msg-text">Pensando<span className="dots" aria-hidden="true">…</span></div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {canCorrect && (
        <div className="chips-wrap">
          <span className="chips-label">Ajustes rápidos:</span>
          <div className="chips">
            {CHIPS.map((chip) => (
              <button
                key={chip.label}
                type="button"
                className="chip"
                disabled={busy}
                onClick={() => onSend(chip.prompt)}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <form onSubmit={submit}>
        <textarea
          rows={3}
          value={draft}
          aria-label="Escribe tu tarea o corrección"
          placeholder="Ej.: Hazme un informe sobre energías renovables"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <div className="form-foot">
          <small className="input-hint">Enter para enviar · Shift+Enter nueva línea</small>
          <div className="actions">
            <button type="button" className="secondary" onClick={onReset} disabled={busy || !messages.length}>
              Nuevo chat
            </button>
            <button
              type="button"
              className={`save-btn ${saved ? 'is-saved' : 'secondary'}`}
              onClick={onSave}
              disabled={busy || !messages.length}
            >
              <img className="btn-icon" src="/assets/illustrations/sparkle.svg" alt="" aria-hidden="true" />
              {saving ? 'Guardando…' : saved ? '✓ Guardada' : 'Guardar en mi panel'}
            </button>
            <button type="submit" disabled={busy || !draft.trim()}>Enviar</button>
          </div>
        </div>
      </form>

      {saveState && (
        <p className={`save-status ${saveState.status}`} role="status">
          {saveState.text}
        </p>
      )}
    </section>
  )
}
