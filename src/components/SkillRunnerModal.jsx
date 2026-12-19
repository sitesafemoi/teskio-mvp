import { useState } from 'react'
import { buildSkillMessages } from '../services/extractor.js'
import { chat } from '../services/llm.js'

const ORIGINS = { openai: 'OpenAI', openrouter: 'OpenRouter', mock: 'Simulado' }

export default function SkillRunnerModal({ skill, onClose }) {
  const [input, setInput] = useState('')
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [copyState, setCopyState] = useState('Copiar')

  async function run() {
    setBusy(true)
    setError('')
    setResult(null)
    setCopyState('Copiar')
    try {
      setResult(await chat(buildSkillMessages(skill, input.trim())))
    } catch (failure) {
      setError(failure.message)
    }
    setBusy(false)
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(result.text)
      setCopyState('✓ Copiado')
    } catch {
      setCopyState('No se pudo copiar: selecciona el texto')
    }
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
        {error && <p className="notice" role="alert">La IA no respondió: {error}</p>}
        {result && (
          <>
            <span className={`badge ${result.provider}`}>Respondió: {ORIGINS[result.provider]}</span>
            <div className="result">{result.text}</div>
            <div className="actions">
              <button className="secondary" onClick={copy}>{copyState}</button>
            </div>
          </>
        )}
        <details>
          <summary>Ver JSON de la Skill</summary>
          <pre>{JSON.stringify(skill, null, 2)}</pre>
        </details>
      </div>
    </div>
  )
}
