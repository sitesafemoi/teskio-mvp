import { Check, Copy, Paperclip, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { ACCEPT, MAX_FILES, pendingAttachment, readAttachment } from '../services/attachments.js'
import { buildSkillMessages } from '../services/extractor.js'
import { chat } from '../services/llm.js'
import { Attachment } from './ChatPanel.jsx'
import Mascot from './Mascot.jsx'

const ORIGINS = {
  openai: 'OpenAI · IA real',
  openrouter: 'OpenRouter · IA real',
  mock: 'Simulado · sin IA real',
}

function originLabel(result) {
  if (ORIGINS[result.provider]) return ORIGINS[result.provider]
  return `${result.provider ?? 'desconocido'} · ${result.source === 'mock' ? 'Simulado' : 'IA real'}`
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // Plan B: sin permiso o fuera de localhost, clipboard no funciona.
    const area = document.createElement('textarea')
    area.value = text
    document.body.append(area)
    area.select()
    const copied = document.execCommand('copy')
    area.remove()
    return copied
  }
}

export default function SkillRunnerModal({ skill, onClose }) {
  const [input, setInput] = useState('')
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [copyState, setCopyState] = useState('idle')
  const [files, setFiles] = useState([])
  const [fileError, setFileError] = useState('')
  const picker = useRef(null)
  const titleId = useId()
  const reading = files.some((file) => file.kind === 'loading')
  const canRun = !busy && !reading && Boolean(input.trim() || files.length)

  async function addFiles(event) {
    const chosen = [...event.target.files]
    event.target.value = '' // permite volver a elegir el mismo archivo
    setFileError(chosen.length + files.length > MAX_FILES ? `Máximo ${MAX_FILES} archivos.` : '')
    for (const file of chosen.slice(0, MAX_FILES - files.length)) {
      const pending = pendingAttachment(file)
      setFiles((current) => [...current, pending])
      try {
        const attachment = await readAttachment(file)
        setFiles((current) => current.map((item) => (item.id === pending.id ? { ...attachment, id: pending.id } : item)))
      } catch (failure) {
        setFiles((current) => current.filter((item) => item.id !== pending.id))
        setFileError(failure.message)
      }
    }
  }

  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  useEffect(() => {
    if (copyState !== 'copied' && copyState !== 'failed') return undefined
    const timer = setTimeout(() => setCopyState('idle'), 2200)
    return () => clearTimeout(timer)
  }, [copyState])

  async function run() {
    if (!canRun) return
    const text = input.trim() || 'Aplica la Rutina al contenido del archivo adjunto.'
    setBusy(true)
    setError('')
    setResult(null)
    setCopyState('idle')
    try {
      const [system, request] = buildSkillMessages(skill, text)
      setResult(await chat([system, { ...request, attachments: files }]))
    } catch (failure) {
      setError(failure.message)
    }
    setBusy(false)
  }

  function handleKeyDown(event) {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault()
      run()
    }
  }

  async function copy() {
    if (!result?.text) return
    setCopyState((await copyText(result.text)) ? 'copied' : 'failed')
  }

  const copyLabel =
    copyState === 'copied'
      ? 'Copiado'
      : copyState === 'failed'
        ? 'No se pudo copiar: selecciona el texto'
        : 'Copiar'

  return (
    <div
      className="overlay"
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <div
        className="panel modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="modal-head">
          <div className="modal-title-group">
            <Mascot variant="puerta" className="kio-inline" alt="" />
            <div>
              <h2 id={titleId}>{skill.name}</h2>
              <p className="modal-meta">
                <span className="skill-type">{skill.taskType}</span>
                <span className="skill-tone">{skill.tone}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            className="secondary small modal-close"
            onClick={onClose}
            aria-label="Cerrar ventana"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <label className="field-label" htmlFor={`${titleId}-input`}>
          Texto o tema nuevo
        </label>
        <textarea
          id={`${titleId}-input`}
          rows={5}
          value={input}
          placeholder="Pega un texto o escribe un tema nuevo para aplicar esta Rutina"
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          autoFocus
        />
        <input ref={picker} type="file" multiple accept={ACCEPT} onChange={addFiles} hidden />
        <button
          type="button"
          className="secondary small with-icon"
          style={{ alignSelf: 'flex-start', marginTop: '0.5rem' }}
          onClick={() => picker.current.click()}
          disabled={busy || reading || files.length >= MAX_FILES}
        >
          <Paperclip size={15} strokeWidth={1.5} aria-hidden="true" /> Adjuntar archivos o fotos
        </button>
        {files.length > 0 && (
          <div className="attachments" style={{ marginTop: '0.5rem' }}>
            {files.map((file) => (
              <Attachment
                key={file.id}
                file={file}
                onRemove={() => setFiles((current) => current.filter((item) => item.id !== file.id))}
              />
            ))}
          </div>
        )}
        {files.some((file) => file.kind === 'scanned' || file.kind === 'other') && (
          <p className="composer-note" role="alert">
            Hay un archivo sin texto legible (por ejemplo, un PDF escaneado). Pega el contenido o sube una imagen.
          </p>
        )}
        {fileError && <p className="composer-note" role="alert">{fileError}</p>}
        <div className="form-foot">
          <small className="input-hint">Ctrl+Enter para ejecutar · Esc para cerrar</small>
          <div className="actions">
            <button type="button" className="secondary" onClick={onClose}>Cerrar</button>
            <button type="button" onClick={run} disabled={!canRun}>
              {busy ? 'Ejecutando…' : 'Ejecutar'}
            </button>
          </div>
        </div>

        {busy && (
          <p className="save-status" role="status">
            Aplicando la Rutina con tu entrada…
          </p>
        )}

        {error && (
          <div className="notice modal-error" role="alert">
            <span>La IA no respondió: {error}</span>
            <button type="button" className="secondary small" disabled={!canRun} onClick={run}>
              Reintentar
            </button>
          </div>
        )}

        {result && (
          <div className="result-wrap">
            <div className="result-head">
              <span className={`badge ${result.source === 'mock' ? 'mock' : result.provider}`}>
                {originLabel(result)}
              </span>
              <button
                type="button"
                className={`secondary small copy-btn ${copyState === 'copied' ? 'copied' : ''}`}
                onClick={copy}
              >
                {copyState === 'copied' ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                {copyLabel}
              </button>
            </div>
            <div className="result">{result.text}</div>
          </div>
        )}

        <details>
          <summary>Ver JSON de la Rutina</summary>
          <pre>{JSON.stringify(skill, null, 2)}</pre>
        </details>
      </div>
    </div>
  )
}
