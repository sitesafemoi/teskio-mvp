import { Menu } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import ChatPanel from './components/ChatPanel.jsx'
import KioWizard from './components/KioWizard.jsx'
import Sidebar from './components/Sidebar.jsx'
import SlidesPanel from './components/SlidesPanel.jsx'
import SkillsGrid from './components/SkillsGrid.jsx'
import { BRAND } from './config/brand.js'
import mockChats from './data/mockChats.json'
import { extractSkill, routinePrompt } from './services/extractor.js'
import * as store from './services/firestore.js'
import { chat, SIMULATED } from './services/llm.js'
import { isSlidesRoutine, wantsSlides } from './utils/slides.js'
import { detectTheme } from './utils/themes.js'

const CHAT_PROMPT = {
  role: 'system',
  content: `Eres ${BRAND.name}, asistente para estudiantes universitarios. Responde en español y entrega directamente la tarea pedida. Cuando el usuario corrija tono, estructura o formato, devuelve la versión completa corregida y mantén las correcciones anteriores. Escribe en texto plano: sin símbolos de Markdown como ** o #. No inventes nombres, NRC, fechas ni docentes.`,
}

const SLIDES_PROMPT = `

Si la tarea es preparar o corregir diapositivas, genera la presentación completa de una vez, sin preguntar por colores ni detalles (el visor aplica los colores). Formato exacto de cada una, separadas por una línea en blanco:
Diapositiva N: título
Tipo: uno de la lista
- puntos
Notas del orador: lo que dirá el expositor, en 1 a 3 frases.

Tipos y cómo escribir sus puntos:
- portada: 1 a 3 puntos cortos (subtítulo, materia). Solo la primera.
- seccion: sin puntos o con 1 frase. Separa bloques en presentaciones largas.
- idea: 1 frase contundente y, si ayuda, 1 o 2 apoyos.
- tarjetas: 3 a 6 puntos "Etiqueta: explicación breve".
- proceso: 3 a 5 pasos en orden, "Paso: explicación breve".
- comparacion: 2 o 3 puntos "Grupo: elemento; elemento; elemento".
- diagrama: 1 a 5 flujos "Origen -> Bloque -> Salida", con nombres cortos y hasta 5 bloques. Repite el nombre exacto de un bloque compartido.
- tabla: filas "celda | celda | celda"; la primera es el encabezado. Hasta 8 filas y 5 columnas.
- cifras: 2 a 4 puntos "valor: qué significa", con valores reales de hasta 10 caracteres.
- lista: 3 a 6 puntos, si nada más encaja.
- imagen: solo si hace falta una captura o foto que pondrá el estudiante. Un punto "Imagen: qué mostrar" y hasta 3 puntos.
- cierre: 2 a 4 conclusiones o el agradecimiento. Solo la última.

Elige el tipo según el contenido, varía y no repitas el mismo en dos láminas seguidas. Explica los sistemas con diagrama y los datos con tabla. Títulos de hasta 8 palabras; puntos de hasta 16. Entre 8 y 12 láminas, salvo que pidan otra cantidad. Escribe el contenido final que verá el público: si el material es un guion con indicaciones ("Título:", "Texto:", "dos tarjetas", "a la derecha"), aplícalas, pero no las copies. Usa datos concretos del material y no inventes cifras.`

export default function App() {
  const [messages, setMessages] = useState([])
  const [skills, setSkills] = useState([])
  const [routine, setRoutine] = useState(null) // Rutina activa en el chat
  const [picked, setPicked] = useState(null) // paleta elegida en el visor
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

  // Color: el elegido en el visor, el pedido en el chat, el de la Rutina o el base.
  const requested = detectTheme(messages)
  const routineTheme = routine && detectTheme([{ role: 'user', content: routine.rules.join('. ') }])
  const theme = picked ?? requested ?? routineTheme ?? 'verde'
  useEffect(() => setPicked(null), [requested])

  // Al cambiar de chat se descarta la respuesta que siga en camino.
  const request = useRef(0)

  async function refresh() {
    setSkills(await store.getSkills())
  }

  useEffect(() => {
    refresh()
  }, [])

  async function ask(history) {
    const id = ++request.current
    setView('chat')
    setMessages(history)
    setChatError('')
    setNotice('')
    setSaveState(null)
    setBusy(true)
    try {
      const slides = isSlidesRoutine(routine) || wantsSlides(history)
      const content = CHAT_PROMPT.content + (slides ? SLIDES_PROMPT : '') + (routine ? routinePrompt(routine) : '')
      const reply = await chat([{ role: 'system', content }, ...history], { slides })
      if (id !== request.current) return
      setMessages([...history, { role: 'assistant', content: reply.text }])
    } catch (error) {
      if (id !== request.current) return
      setChatError(error.message)
    }
    setBusy(false)
  }

  async function save() {
    const id = request.current
    setBusy(true)
    setNotice('')
    setSaveState({ status: 'saving', text: 'Guardando tu Rutina…' })
    try {
      const { skill, usedFallback } = await extractSkill(messages, { theme, routine })
      await store.saveSkill(skill)
      await refresh()
      if (id !== request.current) return
      setSaveState({
        status: 'saved',
        id: skill.id,
        text: `"${skill.name}" guardada en tus Rutinas${usedFallback ? ' (extracción básica, sin IA)' : ''}.`,
      })
    } catch (error) {
      if (id !== request.current) return
      setSaveState({ status: 'error', text: `No se pudo guardar: ${error.message}` })
    }
    setBusy(false)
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
    request.current++
    setBusy(false)
    setRoutine(null)
    setPicked(null)
    setView('chat')
    setActiveChatId(null)
    setMessages([])
    setNotice('')
    setChatError('')
    setSaveState(null)
  }

  function selectChat(item) {
    reset()
    setActiveChatId(item.id)
    setMessages(item.messages)
  }

  /** Abre un chat nuevo con la Rutina cargada. */
  function activateRoutine(skill) {
    reset()
    setRoutine(skill)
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
              routine={routine}
              onClearRoutine={() => setRoutine(null)}
              onUseSaved={() => activateRoutine(skills.find((skill) => skill.id === saveState.id))}
              recentSkills={skills}
              onSend={(text, attachments) =>
                ask([...messages, { role: 'user', content: text, ...(attachments?.length && { attachments }) }])
              }
              onSave={save}
              onReset={reset}
              onSelectSkill={activateRoutine}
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
              onSelect={activateRoutine}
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
            activateRoutine(skill)
          }}
        />
      )}

      {view === 'chat' && (
        <SlidesPanel
          messages={messages}
          busy={busy}
          theme={theme}
          onPickTheme={setPicked}
          onSend={(text) => ask([...messages, { role: 'user', content: text }])}
        />
      )}
    </div>
  )
}
