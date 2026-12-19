import { useState } from 'react'

export default function ChatPanel({ messages, busy, onSend, onSave, onReset }) {
  const [draft, setDraft] = useState('')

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
      <div className="messages">
        {messages.length === 0 && <p>Pide una tarea y luego corrige tono, estructura o formato.</p>}
        {messages.map((message, index) => (
          <div key={index} className={`msg ${message.role}`}>{message.content}</div>
        ))}
        {busy && <p>Pensando…</p>}
      </div>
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
            Guardar en mi panel
          </button>
          <button type="submit" disabled={busy || !draft.trim()}>Enviar</button>
        </div>
      </form>
    </section>
  )
}
