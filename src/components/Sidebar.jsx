import { History, Layers, MessageSquare, Plus } from 'lucide-react'
import Mascot from './Mascot.jsx'

export default function Sidebar({
  view,
  skillsCount,
  chats,
  activeChatId,
  open,
  onClose,
  onNewChat,
  onOpenRoutines,
  onSelectChat,
}) {
  return (
    <>
      {open && <div className="sidebar-backdrop" onClick={onClose} aria-hidden="true" />}
      <aside className={`sidebar ${open ? 'open' : ''}`} aria-label="Navegación principal">
        <div className="sidebar-top">
          <button
            type="button"
            className="sidebar-action primary-nav"
            onClick={() => {
              onNewChat()
              onClose()
            }}
          >
            <Plus className="nav-icon" strokeWidth={1.5} aria-hidden="true" />
            <span>Nuevo chat</span>
          </button>

          <button
            type="button"
            className={`sidebar-action ${view === 'routines' ? 'active' : ''}`}
            onClick={() => {
              onOpenRoutines()
              onClose()
            }}
          >
            <Layers className="nav-icon" strokeWidth={1.5} aria-hidden="true" />
            <span>Rutinas</span>
            <span className="count-badge">{skillsCount}</span>
          </button>
        </div>

        <div className="sidebar-section">
          <div className="sidebar-label">
            <History className="nav-icon subtle" strokeWidth={1.5} aria-hidden="true" />
            <span>Historial</span>
          </div>

          <nav className="history-list" aria-label="Historial de chats">
            {chats.map((item) => {
              const active = view === 'chat' && item.id === activeChatId
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`history-item ${active ? 'active' : ''}`}
                  onClick={() => {
                    onSelectChat(item)
                    onClose()
                  }}
                >
                  <MessageSquare className="nav-icon subtle" strokeWidth={1.5} aria-hidden="true" />
                  <span className="history-copy">
                    <span className="history-title">{item.title}</span>
                    {item.preview && <small className="history-preview">{item.preview}</small>}
                  </span>
                </button>
              )
            })}
          </nav>
        </div>

        <div className="sidebar-footer">
          <Mascot variant="ayuda" className="kio-mini" alt="" />
          <div>
            <strong>Tip rápido</strong>
            <small>Corrige el tono y pulsa Guardar en mi panel.</small>
          </div>
        </div>
      </aside>
    </>
  )
}
