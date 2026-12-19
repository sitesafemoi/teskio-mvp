import { ArrowRight, ArrowUp, Check, Copy, Layers, Mic, Paperclip, Sparkles, Square, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { BRAND } from '../config/brand.js'
import { useDictation } from '../hooks/useDictation.js'
import { ACCEPT, MAX_FILES, formatSize, pendingAttachment, readAttachment } from '../services/attachments.js'
import KioBubble from './KioBubble.jsx'
import Mascot from './Mascot.jsx'
import ModelSelector from './ModelSelector.jsx'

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

const STATUS = {
  loading: 'Extrayendo texto…',
  text: 'Listo para analizar',
  image: 'Listo para analizar',
  scanned: 'PDF escaneado',
  other: 'No se puede leer',
}

function CopyButton({ text }) {
  const [label, setLabel] = useState('Copiar')
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setLabel('Copiado')
    } catch {
      setLabel('No se pudo copiar')
    }
    setTimeout(() => setLabel('Copiar'), 2000)
  }
  return (
    <button type="button" className="secondary small with-icon msg-copy" onClick={copy}>
      {label === 'Copiado' ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />} {label}
    </button>
  )
}

// "Tipo:" solo le sirve al visor de diapositivas.
const visibleText = (message) =>
  message.role === 'assistant' ? message.content.replace(/^Tipo: .*\n/gim, '') : message.content

function Attachment({ file, onRemove }) {
  return (
    <div className="attachment">
      {file.kind === 'image' ? (
        <img src={file.dataUrl} alt="" />
      ) : (
        <span className="file-ext" aria-hidden="true">{file.ext || '?'}</span>
      )}
      <span className="attachment-info">
        <strong title={file.name}>{file.name}</strong>
        <small>
          {formatSize(file.size)} · {STATUS[file.kind]}
          {file.truncated && ' (parcial)'}
        </small>
      </span>
      {onRemove && (
        <button type="button" className="attachment-remove" onClick={onRemove} aria-label={`Quitar ${file.name}`}>
          <X size={14} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

export default function ChatPanel({
  messages,
  busy,
  saveState,
  routine,
  onClearRoutine,
  onUseSaved,
  recentSkills = [],
  onSend,
  onSave,
  onReset,
  onSelectSkill,
  onOpenRoutines,
  onGuide,
}) {
  const [draft, setDraft] = useState('')
  const list = useRef(null)
  const picker = useRef(null)
  const input = useRef(null)
  const [files, setFiles] = useState([])
  const [fileError, setFileError] = useState('')
  const [reading, setReading] = useState(false)
  const dictation = useDictation(setDraft)
  const isEmpty = messages.length === 0

  // "Nuevo chat" limpia también lo que no se llegó a enviar.
  useEffect(() => {
    if (!isEmpty) return
    dictation.stop()
    setDraft('')
    setFiles([])
    setFileError('')
  }, [isEmpty])
  // Con una Rutina cargada solo falta escribir el tema.
  useEffect(() => {
    if (routine) input.current?.focus()
  }, [routine])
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
    if ((!text && !files.length) || busy || reading) return
    dictation.stop()
    dictation.clearError()
    setDraft('')
    setFiles([])
    setFileError('')
    onSend(text || (routine && isEmpty ? 'Aplica la Rutina al archivo adjunto.' : 'Revisa el archivo adjunto.'), files)
  }

  async function addFiles(event) {
    const chosen = [...event.target.files]
    event.target.value = '' // permite volver a elegir el mismo archivo
    setFileError(chosen.length + files.length > MAX_FILES ? `Máximo ${MAX_FILES} archivos.` : '')
    setReading(true)
    for (const file of chosen.slice(0, MAX_FILES - files.length)) {
      const pending = pendingAttachment(file)
      setFiles((current) => [...current, pending])
      try {
        const attachment = await readAttachment(file)
        // Si se quitó mientras se leía, no reaparece.
        setFiles((current) => current.map((item) => (item.id === pending.id ? { ...attachment, id: pending.id } : item)))
      } catch (error) {
        setFiles((current) => current.filter((item) => item.id !== pending.id))
        setFileError(error.message)
      }
    }
    setReading(false)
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
            <h2 className="welcome-title">{routine ? 'Tu Rutina está lista' : '¿Qué rutina preparamos hoy?'}</h2>
            <p className="welcome-subtitle">
              {routine
                ? 'Escribe el tema nuevo o adjunta el material, y Teskio lo hará con el mismo estilo.'
                : 'Pide una tarea, ajusta el tono con Kio y guárdala como rutina reutilizable.'}
            </p>
            {!routine && (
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
            )}
          </div>

          {!routine && recentSkills.length > 0 && (
            <div className="recent-routines">
              <div className="recent-head">
                <span className="recent-title">
                  <Mascot variant="preguntas" className="kio-micro" alt="" />
                  Últimas Rutinas
                </span>
                {onOpenRoutines && (
                  <button type="button" className="link-btn" onClick={onOpenRoutines}>
                    Ver todas <ArrowRight size={14} aria-hidden="true" />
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
                <div className="msg-text">{visibleText(message)}</div>
                {message.role === 'assistant' && <CopyButton text={visibleText(message)} />}
                {message.attachments && (
                  <div className="attachments">
                    {message.attachments.map((file) => (
                      <Attachment key={file.id} file={file} />
                    ))}
                  </div>
                )}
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

      <KioBubble compact={!isEmpty} onClick={onGuide} />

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
          {routine && (
            <details className="active-routine">
              <summary>
                <Layers size={15} strokeWidth={1.5} aria-hidden="true" />
                <span>Usando la Rutina <strong>{routine.name}</strong></span>
                <small>Ver detalle</small>
                <button
                  type="button"
                  className="attachment-remove"
                  onClick={(event) => {
                    event.preventDefault()
                    onClearRoutine()
                  }}
                  disabled={busy}
                  aria-label="Dejar de usar la Rutina"
                  title="Dejar de usar la Rutina"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              </summary>
              <pre>{JSON.stringify(routine, null, 2)}</pre>
            </details>
          )}
          {files.length > 0 && (
            <div className="attachments">
              {files.map((file) => (
                <Attachment
                  key={file.id}
                  file={file}
                  onRemove={() => setFiles((current) => current.filter((item) => item.id !== file.id))}
                />
              ))}
            </div>
          )}
          <textarea
            ref={input}
            rows={isEmpty ? 2 : 2}
            value={draft}
            aria-label="Escribe tu tarea o corrección"
            placeholder={routine && isEmpty ? 'Ej.: Energía solar en el Ecuador' : 'Ej.: Hazme un informe sobre energías renovables'}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            readOnly={dictation.listening}
          />
          {files.some((file) => file.kind === 'scanned') && (
            <p className="composer-note" role="alert">
              Este PDF está escaneado y no tiene texto para leer. Pega un resumen o sube capturas de las páginas como imagen.
            </p>
          )}
          {files.some((file) => file.kind === 'other') && (
            <p className="composer-note" role="alert">
              No se puede leer este archivo. Pega el texto o súbelo como PDF, .txt, .md o imagen.
            </p>
          )}
          {(fileError || dictation.error) && (
            <p className="composer-note" role="alert">{fileError || dictation.error}</p>
          )}
          <div className="composer-bar">
            <div className="composer-tools">
              <input ref={picker} type="file" multiple accept={ACCEPT} onChange={addFiles} hidden />
              <button
                type="button"
                className="icon-btn attach-btn"
                onClick={() => picker.current.click()}
                disabled={busy || reading || files.length >= MAX_FILES}
                aria-label="Adjuntar archivos o fotos"
                title="Adjuntar archivos o fotos"
              >
                <Paperclip size={18} strokeWidth={1.5} aria-hidden="true" />
              </button>
              <button
                type="button"
                className={`icon-btn mic-btn ${dictation.listening ? 'recording' : ''}`}
                onClick={() => (dictation.listening ? dictation.stop() : dictation.start(draft))}
                disabled={!dictation.supported || (busy && !dictation.listening)}
                aria-pressed={dictation.listening}
                aria-label={dictation.listening ? 'Detener dictado' : 'Dictar por voz'}
                title={dictation.supported ? 'Dictar por voz (no envía solo)' : 'Este navegador no soporta dictado'}
              >
                {dictation.listening ? (
                  <Square size={14} fill="currentColor" aria-hidden="true" />
                ) : (
                  <Mic size={18} strokeWidth={1.5} aria-hidden="true" />
                )}
              </button>
              <ModelSelector />
              <small className="input-hint">
                {dictation.listening ? 'Escuchando… pulsa detener para terminar' : 'Enter para enviar · Shift+Enter nueva línea'}
              </small>
            </div>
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
                {saved ? <Check size={15} aria-hidden="true" /> : <Sparkles size={15} strokeWidth={1.5} aria-hidden="true" />}
                {saving ? 'Guardando…' : saved ? 'Guardada' : 'Guardar en mi panel'}
              </button>
              <button type="submit" className="send-btn" disabled={busy || reading || (!draft.trim() && !files.length)} aria-label="Enviar" title="Enviar">
                <ArrowUp size={18} strokeWidth={2.2} aria-hidden="true" />
              </button>
            </div>
          </div>
        </form>

        {saveState && (
          <p className={`save-status ${saveState.status}`} role="status">
            {saveState.text}{' '}
            {saved && (
              <button type="button" className="small" onClick={onUseSaved}>
                Usar con otro tema
              </button>
            )}
          </p>
        )}
      </div>
    </section>
  )
}
