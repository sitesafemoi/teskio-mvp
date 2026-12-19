import { History, Layers, MessageSquare, PanelLeft, Plus, X } from 'lucide-react'
import { BRAND } from '../config/brand.js'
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
  collapsed,
  onToggleCollapse,
  simulated,
}) {
  const toggleLabel = collapsed ? 'Desplegar menú' : 'Colapsar menú'

  return (
    <>
      {open && <div className="sidebar-backdrop" onClick={onClose} aria-hidden="true" />}
      <aside className={`sidebar ${open ? 'open' : ''} ${collapsed ? 'collapsed' : ''}`} aria-label="Navegación principal">
        <div className="sidebar-brand">
          <button
            type="button"
            className="brand-lockup"
            onClick={() => {
              onNewChat()
              onClose()
            }}
            aria-label={`${BRAND.name}, ir a Nuevo chat`}
          >
            <img className="logo-mark" src={BRAND.symbolPath} alt="" />
            <span className="brand-name">{BRAND.name}</span>
          </button>
          <button
            type="button"
            className="side-toggle collapse-btn"
            onClick={onToggleCollapse}
            aria-label={toggleLabel}
            aria-expanded={!collapsed}
            title={toggleLabel}
          >
            <PanelLeft size={18} strokeWidth={1.5} aria-hidden="true" />
          </button>
          <button type="button" className="side-toggle drawer-close" onClick={onClose} aria-label="Cerrar menú">
            <X size={18} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>

        {simulated && <span className="status-pill" title="IA simulada">IA simulada</span>}

        <div className="sidebar-top">
          <button
            type="button"
            className="sidebar-action primary-nav"
            title="Nuevo chat"
            aria-label="Nuevo chat"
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
            title="Rutinas"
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
