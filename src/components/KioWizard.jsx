import { ArrowLeft, ArrowRight, Check, Paperclip, Play, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { formatSize, readAttachment } from '../services/attachments.js'
import { buildSkillMessages } from '../services/extractor.js'
import { chat } from '../services/llm.js'
import Mascot from './Mascot.jsx'

const CATEGORIES = [
  { id: 'trabajo', label: 'Trabajo universitario', taskType: 'trabajo universitario', tone: 'académico y claro', structure: ['Portada', 'Introducción', 'Desarrollo', 'Conclusiones', 'Referencias'] },
  { id: 'diapositivas', label: 'Diapositivas', taskType: 'diapositivas', tone: 'directo y didáctico', structure: ['Portada', 'Problema', 'Conceptos clave', 'Ejemplo', 'Conclusiones'] },
  { id: 'informe', label: 'Informe', taskType: 'informe', tone: 'formal y en tercera persona', structure: ['Título', 'Introducción', 'Objetivos', 'Desarrollo', 'Conclusiones'] },
  { id: 'tecnico', label: 'Técnico', taskType: 'documento técnico', tone: 'técnico y preciso', structure: ['Contexto', 'Requisitos', 'Solución paso a paso', 'Pruebas', 'Recomendaciones'] },
  { id: 'otro', label: 'Otro', taskType: 'general', tone: 'claro y ordenado', structure: ['Introducción', 'Desarrollo', 'Cierre'] },
]

const FORMATS = ['APA 7', 'IEEE', 'Rúbrica del docente', 'Sin formato específico']

const ADJUSTMENTS = [
  { label: 'Más formal', rule: 'Usa un registro formal e impersonal' },
  { label: 'Por secciones', rule: 'Organiza el contenido en secciones con títulos claros' },
  { label: 'Más resumido', rule: 'Sé breve: solo las ideas principales' },
  { label: 'Con bibliografía', rule: 'Termina con bibliografía; no inventes fuentes y marca las que haya que verificar' },
  { label: 'Con ejemplos', rule: 'Incluye al menos un ejemplo concreto por idea importante' },
]

const MAX_TEMPLATE = 1500
const UNREADABLE_NOTE = 'Este archivo no se puede leer. Usa PDF, .txt, .md o una imagen.'

function buildSkill(data) {
  const { category, adjustments, template } = data
  const rules = []
  if (category.id === 'trabajo' || category.id === 'informe') {
    if (data.format !== 'Sin formato específico') rules.push(`Aplica el formato ${data.format}`)
  }
  if (category.id === 'diapositivas') {
    rules.push(`Prepara ${Number(data.slides) || 8} láminas para una exposición de ${Number(data.minutes) || 10} minutos`)
    rules.push('Máximo 5 viñetas por lámina')
  }
  if (data.detail.trim()) rules.push(data.detail.trim())
  if (template?.kind === 'text') rules.push(`Respeta este formato o rúbrica de referencia: ${template.text.slice(0, MAX_TEMPLATE)}`)
  if (template?.kind === 'image' && template.summary) rules.push(`Respeta este formato de la plantilla: ${template.summary}`)
  rules.push(...ADJUSTMENTS.filter((item) => adjustments.includes(item.label)).map((item) => item.rule))

  return {
    id: '',
    name: data.name.trim() || `${category.label} con Kio`,
    taskType: category.taskType,
    tone: adjustments.includes('Más formal') ? 'formal y académico' : category.tone,
    structure: adjustments.includes('Con bibliografía')
      ? [...category.structure.filter((part) => part !== 'Referencias'), 'Bibliografía']
      : category.structure,
    rules,
    avoid: ['Inventar datos o citas', 'Frases de relleno'],
  }
}

function Choices({ options, value, onChange }) {
  return (
    <div className="chips wizard-choices">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          className="chip"
          aria-pressed={Array.isArray(value) ? value.includes(option) : value === option}
          onClick={() => onChange(option)}
        >
          {option}
        </button>
      ))}
    </div>
  )
}

export default function KioWizard({ onClose, onSave, onRun }) {
  const [step, setStep] = useState(1)
  const [category, setCategory] = useState(null)
  const [format, setFormat] = useState('APA 7')
  const [slides, setSlides] = useState(8)
  const [minutes, setMinutes] = useState(10)
  const [detail, setDetail] = useState('')
  const [adjustments, setAdjustments] = useState(['Por secciones'])
  const [template, setTemplate] = useState(null)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(null)
  const picker = useRef(null)

  useEffect(() => {
    const onKeyDown = (event) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const draft = category && buildSkill({ category, format, slides, minutes, detail, adjustments, template, name })
  const usesTemplate = category?.id === 'trabajo' || category?.id === 'informe'

  async function pickTemplate(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    setError('')
    setBusy('Leyendo plantilla…')
    try {
      const attachment = await readAttachment(file)
      // Una imagen se convierte en indicaciones de formato; si no se puede, queda como referencia.
      if (attachment.kind === 'image') {
        try {
          const reply = await chat([
            {
              role: 'user',
              content: 'Describe en máximo 5 líneas, en texto plano, el formato y la estructura que muestra esta plantilla. No incluyas su tema.',
              attachments: [attachment],
            },
          ])
          if (reply.provider === 'openai') attachment.summary = reply.text.slice(0, MAX_TEMPLATE)
        } catch (failure) {
          console.warn('No se pudo analizar la plantilla:', failure.message)
        }
      }
      setTemplate(attachment)
    } catch (failure) {
      setError(failure.message)
    }
    setBusy('')
  }

  async function confirm() {
    setBusy('Guardando…')
    setError('')
    try {
      setSaved(await onSave(draft))
    } catch (failure) {
      setError(`No se pudo guardar: ${failure.message}`)
    }
    setBusy('')
  }

  const toggle = (label) =>
    setAdjustments((current) => (current.includes(label) ? current.filter((item) => item !== label) : [...current, label]))

  return (
    <div className="overlay">
      <div className="panel modal wizard" role="dialog" aria-modal="true" aria-label="Guiar con Kio">
        <div className="modal-head">
          <div className="modal-title-group">
            <Mascot variant="preguntas" className="kio-wizard" alt="Kio" />
            <div>
              <h2>Guiar con Kio</h2>
              <p className="modal-meta">{saved ? 'Rutina lista' : `Paso ${step} de 3`}</p>
            </div>
          </div>
          <button type="button" className="secondary small modal-close" onClick={onClose} aria-label="Cerrar asistente">
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {saved ? (
          <>
            <p className="save-status saved" role="status">"{saved.name}" ya está en tus Rutinas.</p>
            <div className="actions">
              <button type="button" className="secondary" onClick={onClose}>Ver en Rutinas</button>
              <button type="button" className="with-icon" onClick={() => onRun(saved)}>
                <Play size={15} aria-hidden="true" /> Ejecutar ahora
              </button>
            </div>
          </>
        ) : (
          <>
            {step === 1 && (
              <>
                <p className="wizard-question">¿Qué vas a preparar?</p>
                <Choices
                  options={CATEGORIES.map((item) => item.label)}
                  value={category?.label}
                  onChange={(label) => {
                    setCategory(CATEGORIES.find((item) => item.label === label))
                    setTemplate(null)
                    setDetail('')
                    setStep(2)
                  }}
                />
              </>
            )}

            {step === 2 && usesTemplate && (
              <>
                <p className="wizard-question">¿Hay un formato o rúbrica?</p>
                <Choices options={FORMATS} value={format} onChange={setFormat} />
                <input ref={picker} type="file" accept="image/*,.txt,.md,.pdf,.doc,.docx" onChange={pickTemplate} hidden />
                <button type="button" className="secondary small with-icon" onClick={() => picker.current.click()} disabled={Boolean(busy)}>
                  <Paperclip size={15} aria-hidden="true" /> Adjuntar plantilla (opcional)
                </button>
                {template && (
                  <p className="wizard-hint">
                    {template.name} · {formatSize(template.size)}
                    {template.kind === 'text' && ' · se usará como referencia'}
                    {template.kind === 'image' && (template.summary ? ' · formato analizado' : ' · no se pudo analizar, no se aplicará')}
                  </p>
                )}
                {template?.kind === 'scanned' && <p className="composer-note" role="alert">Este PDF está escaneado y no tiene texto. Sube una captura como imagen.</p>}
                {template?.kind === 'other' && <p className="composer-note" role="alert">{UNREADABLE_NOTE}</p>}
              </>
            )}

            {step === 2 && category.id === 'diapositivas' && (
              <div className="wizard-fields">
                <label>
                  Cantidad de láminas
                  <input type="number" min="1" max="40" value={slides} onChange={(e) => setSlides(e.target.value)} />
                </label>
                <label>
                  Duración (minutos)
                  <input type="number" min="1" max="90" value={minutes} onChange={(e) => setMinutes(e.target.value)} />
                </label>
              </div>
            )}

            {step === 2 && (category.id === 'tecnico' || category.id === 'otro') && (
              <label className="wizard-question">
                {category.id === 'tecnico' ? '¿Qué tecnología o materia usas?' : '¿Cómo quieres el resultado?'}
                <textarea rows={3} value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="Opcional" />
              </label>
            )}

            {step === 3 && (
              <>
                <p className="wizard-question">Ajusta a tu gusto</p>
                <Choices options={ADJUSTMENTS.map((item) => item.label)} value={adjustments} onChange={toggle} />
                <label className="field-label">
                  Nombre de la Rutina
                  <input type="text" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} placeholder={`${category.label} con Kio`} />
                </label>
                <p className="field-label">Vista previa de las instrucciones</p>
                <pre className="wizard-preview">{buildSkillMessages(draft, '')[0].content}</pre>
              </>
            )}

            {busy && <p className="wizard-hint" role="status">{busy}</p>}
            {error && <p className="composer-note" role="alert">{error}</p>}

            {step > 1 && (
              <div className="actions">
                <button type="button" className="secondary with-icon" onClick={() => setStep(step - 1)} disabled={Boolean(busy)}>
                  <ArrowLeft size={15} aria-hidden="true" /> Atrás
                </button>
                {step === 2 ? (
                  <button type="button" className="with-icon" onClick={() => setStep(3)} disabled={Boolean(busy)}>
                    Siguiente <ArrowRight size={15} aria-hidden="true" />
                  </button>
                ) : (
                  <button type="button" className="with-icon" onClick={confirm} disabled={Boolean(busy)}>
                    <Check size={15} aria-hidden="true" /> Guardar Rutina
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
