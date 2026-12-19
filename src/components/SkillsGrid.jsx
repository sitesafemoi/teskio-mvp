export default function SkillsGrid({ skills, highlightId, onSelect, onDuplicate, onDelete, onLoadDemo }) {
  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Mi panel de Skills</h2>
        <button className="secondary small" onClick={onLoadDemo}>Cargar demo offline</button>
      </div>
      {skills.length === 0 && <p>Aún no tienes Skills. Guarda una desde el chat o carga la demo.</p>}
      <div className="grid">
        {skills.map((skill) => (
          <article key={skill.id} className={`card ${skill.id === highlightId ? 'new' : ''}`}>
            <button className="card-main" onClick={() => onSelect(skill)}>
              <strong>{skill.name}</strong>
              <small>{skill.taskType} · {skill.tone}</small>
            </button>
            <div className="actions">
              <button className="secondary small" onClick={() => onDuplicate(skill.id)}>Duplicar</button>
              <button
                className="secondary small"
                onClick={() => window.confirm(`¿Borrar "${skill.name}"?`) && onDelete(skill.id)}
              >
                Borrar
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
