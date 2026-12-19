import { Menu } from 'lucide-react'
import { useEffect, useState } from 'react'
import ChatPanel from './components/ChatPanel.jsx'
import KioWizard from './components/KioWizard.jsx'
import Sidebar from './components/Sidebar.jsx'
import SlidesPanel from './components/SlidesPanel.jsx'
import SkillRunnerModal from './components/SkillRunnerModal.jsx'
import SkillsGrid from './components/SkillsGrid.jsx'
import { BRAND } from './config/brand.js'
import mockChats from './data/mockChats.json'
import { extractSkill } from './services/extractor.js'
import * as store from './services/firestore.js'
import { chat, SIMULATED } from './services/llm.js'

const CHAT_PROMPT = {
  role: 'system',
  content: `Eres ${BRAND.name}, asistente para estudiantes universitarios. Responde en español y entrega directamente la tarea pedida. Cuando el usuario corrija tono, estructura o formato, devuelve la versión completa corregida y mantén las correcciones anteriores. Escribe en texto plano: sin símbolos de Markdown como ** o #. Si preparas diapositivas, usa para cada una "Diapositiva N: título", viñetas con "- " y una línea "Notas del orador: ...". Genera las diapositivas de una vez, sin preguntar antes por colores ni detalles; el visor aplica los colores pedidos. No inventes nombres, NRC, fechas ni docentes.`,
}

export default function App() {
  const [messages, setMessages] = useState([])
  const [skills, setSkills] = useState([])
  const [selected, setSelected] = useState(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [chatError, setChatError] = useState('')
  const [saveState, setSaveState] = useState(null)
  const [view, setView] = useState('chat')
  const [activeChatId, setActiveChatId] = useState(null)
  const [wizardOpen, setWizardOpen] = useState(false)
  const [wizardId, setWizardId] = useState(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  async function refresh() {
    setSkills(await store.getSkills())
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
        text: `"${skill.name}" guardada en tus Rutinas${usedFallback ? ' (extracción básica, sin IA)' : ''}.`,
      })
    } catch (error) {
      setSaveState({ status: 'error', text: `No se pudo guardar: ${error.message}` })
    } finally {
      setBusy(false)
    }
  }

  async function createRoutine(draft) {
    const { skill } = await store.saveSkill(draft)
    await refresh()
    setSaveState(null)
    setWizardId(skill.id)
    return skill
  }

  function closeWizard() {
    setWizardOpen(false)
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


  return (
    <div className="app-shell">
      <Sidebar
        view={view}
        skillsCount={skills.length}
        chats={mockChats}
        activeChatId={activeChatId}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((value) => !value)}
        simulated={SIMULATED}
        onNewChat={reset}
        onOpenRoutines={() => setView('routines')}
        onSelectChat={selectChat}
      />

      <div className="app-main">
        <button
          type="button"
          className="secondary menu-toggle"
          aria-label="Abrir menú"
          aria-expanded={sidebarOpen}
          onClick={() => setSidebarOpen(true)}
        >
          <Menu size={18} aria-hidden="true" />
        </button>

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
              onSend={(text, attachments) =>
                ask([...messages, { role: 'user', content: text, ...(attachments?.length && { attachments }) }])
              }
              onSave={save}
              onReset={reset}
              onSelectSkill={setSelected}
              onOpenRoutines={() => setView('routines')}
              onGuide={() => {
                setWizardId(null)
                setWizardOpen(true)
              }}
            />
          ) : (
            <SkillsGrid
              skills={skills}
              highlightId={saveState?.id ?? wizardId}
              onGuide={() => {
                setWizardId(null)
                setWizardOpen(true)
              }}
              onSelect={setSelected}
              onDuplicate={duplicate}
              onDelete={remove}
              onLoadDemo={loadDemo}
            />
          )}
        </main>
      </div>

      {wizardOpen && (
        <KioWizard
          onClose={() => {
            // Al cerrar tras guardar se muestra la Rutina nueva en el panel.
            if (wizardId) setView('routines')
            closeWizard()
          }}
          onSave={createRoutine}
          onRun={(skill) => {
            closeWizard()
            setView('routines')
            setSelected(skill)
          }}
        />
      )}

      {view === 'chat' && <SlidesPanel
          messages={messages}
          busy={busy}
          onSend={(text) => ask([...messages, { role: 'user', content: text }])}
        />}

      {selected && <SkillRunnerModal skill={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}
