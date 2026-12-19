import { useState } from 'react'
import { buildSkillMessages } from '../services/extractor.js'
import { chat } from '../services/llm.js'

export default function SkillRunnerModal({ skill, onClose }) {
  const [input, setInput] = useState('')
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)

  async function run() {
    setBusy(true)
    setResult(await chat(buildSkillMessages(skill, input.trim())))
    setBusy(false)
  }

  return (
    <div className="overlay">
      <div className="panel modal" role="dialog" aria-label={skill.name}>
        <h2>{skill.name}</h2>
        <textarea
          rows={5}
          value={input}
          placeholder="Pega un texto o tema nuevo"
          onChange={(e) => setInput(e.target.value)}
          autoFocus
        />
        <div className="actions">
          <button className="secondary" onClick={onClose}>Cerrar</button>
          <button onClick={run} disabled={busy || !input.trim()}>
            {busy ? 'Ejecutando…' : 'Ejecutar'}
          </button>
        </div>
        {result && (
          <>
            {result.source === 'mock' && (
              <p className="notice">Respuesta simulada{result.error ? `: ${result.error}` : ' (modo mock)'}</p>
            )}
            <div className="result">{result.text}</div>
            <div className="actions">
              <button className="secondary" onClick={() => navigator.clipboard.writeText(result.text)}>Copiar</button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
