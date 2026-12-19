import { useEffect, useRef, useState } from 'react'
import { BRAND } from '../config/brand.js'
import Mascot from './Mascot.jsx'

const ILLUSTRATIONS = [
  [/diapositiva|presenta|exposici/i, 'presentations'],
  [/informe|reporte|ensayo/i, 'reports'],
  [/resum|explic|s[ií]ntesis|lectura/i, 'summaries'],
  [/plan|cronograma|horario|estudio/i, 'planner'],
  [/flash|tarjeta|memor/i, 'flashcards'],
  [/simula|examen|cuestionario/i, 'simulation'],
]

function illustrationFor(skill) {
  const match = ILLUSTRATIONS.find(([pattern]) => pattern.test(`${skill.taskType} ${skill.name}`))
  return `/assets/illustrations/skills/${match?.[1] ?? 'reports'}.svg`
}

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

export default function ChatPanel({
  messages,
  busy,
  saveState,
  recentSkills = [],
  onSend,
  onSave,
  onReset,
  onSelectSkill,
  onOpenRoutines,
}) {
  const [draft, setDraft] = useState('')
  const list = useRef(null)
  const isEmpty = messages.length === 0
  const canCorrect = messages.some((message) => message.role === 'assistant')
  const saving = saveState?.status === 'saving'
  const saved = saveState?.status === 'saved'

  // Muestra la respuesta nueva desde su inicio; si no, baja hasta el final.
  useEffect(() => {
    const box = list.current
    if (!box) return
    const last = box.lastElementChild
    box.scrollTop = last?.classList.contains('assistant')
      ? box.scrollTop + last.getBoundingClientRect().top - box.getBoundingClientRect().top
      : box.scrollHeight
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
    <section className={`chat-stage ${isEmpty ? 'is-empty' : 'is-active'}`} aria-label="Chat de creación de rutina">
      {isEmpty ? (
        <div className="welcome-view">
          <div className="welcome-hero">
            <Mascot variant="default" className="mascot-hero" alt="Kio, la mascota de Teskio" />
            <h2 className="welcome-title">¿Qué rutina preparamos hoy?</h2>
            <p className="welcome-subtitle">
              Pide una tarea, ajusta el tono con Kio y guárdala como rutina reutilizable.
            </p>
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

          {recentSkills.length > 0 && (
            <div className="recent-routines">
              <div className="recent-head">
                <span className="recent-title">
                  <Mascot variant="preguntas" className="kio-micro" alt="" />
                  Últimas Rutinas
                </span>
                {onOpenRoutines && (
                  <button type="button" className="link-btn" onClick={onOpenRoutines}>
                    Ver todas →
                  </button>
                )}
              </div>
              <div className="recent-grid">
                {recentSkills.slice(0, 3).map((skill) => (
                  <button
                    key={skill.id}
                    type="button"
                    className="routine-compact"
                    onClick={() => onSelectSkill?.(skill)}
                  >
                    <img src={illustrationFor(skill)} alt="" aria-hidden="true" />
                    <span className="routine-compact-copy">
                      <strong>{skill.name}</strong>
                      <small>{skill.taskType} · {skill.tone}</small>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="chat-stream-wrap">
          <div className="messages" ref={list} role="log" aria-live="polite" aria-label="Historial de conversación">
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
          </div>
        </div>
      )}

      <div className="composer-dock">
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

        <form className="composer" onSubmit={submit}>
          <textarea
            rows={isEmpty ? 2 : 2}
            value={draft}
            aria-label="Escribe tu tarea o corrección"
            placeholder="Ej.: Hazme un informe sobre energías renovables"
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <div className="composer-bar">
            <small className="input-hint">Enter para enviar · Shift+Enter nueva línea</small>
            <div className="actions">
              {!isEmpty && (
                <button type="button" className="secondary small" onClick={onReset} disabled={busy}>
                  Nuevo chat
                </button>
              )}
              <button
                type="button"
                className={`save-btn small ${saved ? 'is-saved' : 'secondary'}`}
                onClick={onSave}
                disabled={busy || isEmpty}
              >
                <img className="btn-icon" src="/assets/illustrations/sparkle.svg" alt="" aria-hidden="true" />
                {saving ? 'Guardando…' : saved ? '✓ Guardada' : 'Guardar en mi panel'}
              </button>
              <button type="submit" className="send-btn" disabled={busy || !draft.trim()}>
                Enviar
              </button>
            </div>
          </div>
        </form>

        {saveState && (
          <p className={`save-status ${saveState.status}`} role="status">
            {saveState.text}
          </p>
        )}
      </div>
    </section>
  )
}
