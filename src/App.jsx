import { useEffect, useState } from 'react'
import ChatPanel from './components/ChatPanel.jsx'
import SkillRunnerModal from './components/SkillRunnerModal.jsx'
import SkillsGrid from './components/SkillsGrid.jsx'
import { BRAND } from './config/brand.js'
import { extractSkill } from './services/extractor.js'
import { getSkills, saveSkill } from './services/firestore.js'
import { chat } from './services/llm.js'

export default function App() {
  const [messages, setMessages] = useState([])
  const [skills, setSkills] = useState([])
  const [selected, setSelected] = useState(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    getSkills().then(setSkills)
  }, [])

  async function send(text) {
    const history = [...messages, { role: 'user', content: text }]
    setMessages(history)
    setBusy(true)
    const reply = await chat(history)
    setMessages([...history, { role: 'assistant', content: reply.text }])
    setNotice(reply.source === 'mock' ? `Respuesta simulada${reply.error ? `: ${reply.error}` : ' (modo mock)'}` : '')
    setBusy(false)
  }

  async function save() {
    setBusy(true)
    const { skill, usedFallback } = await extractSkill(messages)
    const { storage } = await saveSkill(skill)
    setSkills((current) => [...current, skill])
    setNotice(`"${skill.name}" guardada (${storage})${usedFallback ? ' con extracción básica' : ''}.`)
    setBusy(false)
  }

  return (
    <>
      <header>
        <img src={BRAND.mascotPath} alt="" onError={(e) => (e.currentTarget.style.display = 'none')} />
        <div>
          <h1>{BRAND.name}</h1>
          <p>{BRAND.tagline}</p>
        </div>
      </header>
      {notice && <p className="notice" role="status">{notice}</p>}
      <main>
        <ChatPanel
          messages={messages}
          busy={busy}
          onSend={send}
          onSave={save}
          onReset={() => {
            setMessages([])
            setNotice('')
          }}
        />
        <SkillsGrid skills={skills} onSelect={setSelected} />
      </main>
      {selected && <SkillRunnerModal skill={selected} onClose={() => setSelected(null)} />}
    </>
  )
}
