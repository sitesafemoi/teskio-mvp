import { useEffect, useState } from 'react'
import ChatPanel from './components/ChatPanel.jsx'
import Sidebar from './components/Sidebar.jsx'
import SkillRunnerModal from './components/SkillRunnerModal.jsx'
import SkillsGrid from './components/SkillsGrid.jsx'
import { BRAND } from './config/brand.js'
import mockChats from './data/mockChats.json'
import { extractSkill } from './services/extractor.js'
import * as store from './services/firestore.js'
import { chat, SIMULATED } from './services/llm.js'

const CHAT_PROMPT = {
  role: 'system',
  content: `Eres ${BRAND.name}, asistente para estudiantes universitarios. Responde en español y entrega directamente la tarea pedida. Cuando el usuario corrija tono, estructura o formato, devuelve la versión completa corregida y mantén las correcciones anteriores. Escribe en texto plano: sin símbolos de Markdown como ** o #.`,
}

export default function App() {
  const [messages, setMessages] = useState([])
  const [skills, setSkills] = useState([])
  const [selected, setSelected] = useState(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [chatError, setChatError] = useState('')
  const [localMode, setLocalMode] = useState(store.isLocalMode())
  const [saveState, setSaveState] = useState(null)
  const [projection, setProjection] = useState(false)
  const [view, setView] = useState('chat')
  const [activeChatId, setActiveChatId] = useState(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  useEffect(() => {
    document.documentElement.classList.toggle('projection', projection)
  }, [projection])

  async function refresh() {
    setSkills(await store.getSkills())
    setLocalMode(store.isLocalMode())
  }

  useEffect(() => {
    refresh()
  }, [])

  async function ask(history) {
    setView('chat')
    setMessages(history)
    setChatError('')
    setNotice('')
    setSaveState(null)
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
    setNotice('')
    setSaveState({ status: 'saving', text: 'Guardando tu Rutina…' })
    try {
      const { skill, usedFallback } = await extractSkill(messages)
      await store.saveSkill(skill)
      await refresh()
      setSaveState({
        status: 'saved',
        id: skill.id,
        text: `✓ "${skill.name}" guardada en tus Rutinas${usedFallback ? ' (extracción básica, sin IA)' : ''}.`,
      })
    } catch (error) {
      setSaveState({ status: 'error', text: `No se pudo guardar: ${error.message}` })
    } finally {
      setBusy(false)
    }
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
    setNotice('Rutinas de ejemplo cargadas.')
  }

  function reset() {
    setView('chat')
    setActiveChatId(null)
    setMessages([])
    setNotice('')
    setChatError('')
    setSaveState(null)
  }

  function selectChat(item) {
    setView('chat')
    setActiveChatId(item.id)
    setMessages(item.messages)
    setNotice('')
    setChatError('')
    setSaveState(null)
  }

  const modes = [
    SIMULATED && 'IA simulada',
    localMode && 'Guardado local',
  ].filter(Boolean)

  return (
    <div className="app-shell">
      <Sidebar
        view={view}
        skillsCount={skills.length}
        chats={mockChats}
        activeChatId={activeChatId}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onNewChat={reset}
        onOpenRoutines={() => setView('routines')}
        onSelectChat={selectChat}
      />

      <div className="app-main">
        <header className="app-header">
          <button
            type="button"
            className="secondary small menu-toggle"
            aria-label={sidebarOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={sidebarOpen}
            onClick={() => setSidebarOpen((open) => !open)}
          >
            ☰
          </button>

          <button type="button" className="brand-lockup" onClick={reset} aria-label={`${BRAND.name}, ir a Nuevo chat`}>
            <img className="logo-mark" src={BRAND.symbolPath} alt="" />
            <span className="brand-name">{BRAND.name}</span>
            <span className="brand-cap" aria-hidden="true">🎓</span>
          </button>

          {modes.length > 0 && (
            <span className="banner status-pill">{modes.join(' · ')}</span>
          )}

          <button
            type="button"
            className="projection-toggle"
            aria-pressed={projection}
            onClick={() => setProjection((on) => !on)}
          >
            {projection ? 'Salir de proyección' : 'Modo proyección'}
          </button>
        </header>

        {notice && <p className="notice" role="status">{notice}</p>}
        {chatError && (
          <p className="notice" role="alert">
            La IA no respondió: {chatError}{' '}
            <button type="button" className="secondary small" disabled={busy} onClick={() => ask(messages)}>
              Reintentar
            </button>
          </p>
        )}

        <main className="workspace">
          {view === 'chat' ? (
            <ChatPanel
              messages={messages}
              busy={busy}
              saveState={saveState}
              recentSkills={skills}
              onSend={(text) => ask([...messages, { role: 'user', content: text }])}
              onSave={save}
              onReset={reset}
              onSelectSkill={setSelected}
              onOpenRoutines={() => setView('routines')}
            />
          ) : (
            <SkillsGrid
              skills={skills}
              highlightId={saveState?.id}
              onSelect={setSelected}
              onDuplicate={duplicate}
              onDelete={remove}
              onLoadDemo={loadDemo}
            />
          )}
        </main>
      </div>

      {selected && <SkillRunnerModal skill={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}
