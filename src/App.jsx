import { useEffect, useState } from 'react'
import ChatPanel from './components/ChatPanel.jsx'
import SkillRunnerModal from './components/SkillRunnerModal.jsx'
import SkillsGrid from './components/SkillsGrid.jsx'
import { BRAND } from './config/brand.js'
import { extractSkill } from './services/extractor.js'
import * as store from './services/firestore.js'
import { chat, SIMULATED } from './services/llm.js'

const CHAT_PROMPT = {
  role: 'system',
  content: `Eres ${BRAND.name}, asistente para estudiantes universitarios. Responde en español y entrega directamente la tarea pedida. Cuando el usuario corrija tono, estructura o formato, devuelve la versión completa corregida y mantén las correcciones anteriores.`,
}

export default function App() {
  const [messages, setMessages] = useState([])
  const [skills, setSkills] = useState([])
  const [selected, setSelected] = useState(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [chatError, setChatError] = useState('')
  const [localMode, setLocalMode] = useState(store.isLocalMode())

  async function refresh() {
    setSkills(await store.getSkills())
    setLocalMode(store.isLocalMode())
  }

  useEffect(() => {
    refresh()
  }, [])

  async function ask(history) {
    setMessages(history)
    setChatError('')
    setNotice('')
    setBusy(true)
    try {
      const reply = await chat([CHAT_PROMPT, ...history])
      setMessages([...history, { role: 'assistant', content: reply.text }])
    } catch (error) {
      setChatError(error.message)
    }
    setBusy(false)
  }

  async function save() {
    setBusy(true)
    const { skill, usedFallback } = await extractSkill(messages)
    await store.saveSkill(skill)
    await refresh()
    setNotice(`"${skill.name}" guardada en tu panel${usedFallback ? ' (extracción básica, sin IA)' : ''}.`)
    setBusy(false)
  }

  async function duplicate(id) {
    await store.duplicateSkill(id)
    await refresh()
  }

  async function remove(id) {
    await store.deleteSkill(id)
    await refresh()
  }

  function loadDemo() {
    setSkills(store.seedDemo())
    setNotice('Skills de ejemplo cargadas.')
  }

  function reset() {
    setMessages([])
    setNotice('')
    setChatError('')
  }

  const modes = [
    SIMULATED && 'IA simulada',
    localMode && 'Skills guardadas solo en este navegador',
  ].filter(Boolean)

  return (
    <>
      <header>
        <img src={BRAND.mascotPath} alt="" onError={(e) => (e.currentTarget.style.display = 'none')} />
        <div>
          <h1>{BRAND.name}</h1>
          <p>{BRAND.tagline}</p>
        </div>
      </header>
      {modes.length > 0 && <p className="banner">{modes.join(' · ')}</p>}
      {notice && <p className="notice" role="status">{notice}</p>}
      {chatError && (
        <p className="notice" role="alert">
          La IA no respondió: {chatError}{' '}
          <button className="secondary small" disabled={busy} onClick={() => ask(messages)}>Reintentar</button>
        </p>
      )}
      <main>
        <ChatPanel
          messages={messages}
          busy={busy}
          onSend={(text) => ask([...messages, { role: 'user', content: text }])}
          onSave={save}
          onReset={reset}
        />
        <SkillsGrid
          skills={skills}
          onSelect={setSelected}
          onDuplicate={duplicate}
          onDelete={remove}
          onLoadDemo={loadDemo}
        />
      </main>
      {selected && <SkillRunnerModal skill={selected} onClose={() => setSelected(null)} />}
    </>
  )
}
