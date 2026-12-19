const ILLUSTRATIONS = [
  [/diapositiva|presenta|exposici/i, 'presentations'],
  [/informe|reporte|ensayo/i, 'reports'],
  [/resum|explic|s[ií]ntesis/i, 'summaries'],
  [/plan|cronograma|horario/i, 'planner'],
  [/flash|tarjeta|memor/i, 'flashcards'],
  [/simula|examen|cuestionario/i, 'simulation'],
]

function illustrationFor(skill) {
  const match = ILLUSTRATIONS.find(([pattern]) => pattern.test(`${skill.taskType} ${skill.name}`))
  return `/assets/illustrations/skills/${match?.[1] ?? 'reports'}.svg`
}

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
              <img src={illustrationFor(skill)} alt="" />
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
