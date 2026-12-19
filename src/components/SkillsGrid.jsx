import Mascot from './Mascot.jsx'

const ILLUSTRATIONS = [
  [/diapositiva|presenta|exposici/i, 'presentations'],
  [/informe|reporte|ensayo/i, 'reports'],
  [/resum|explic|s[ií]ntesis|lectura/i, 'summaries'],
  [/plan|cronograma|horario|estudio/i, 'planner'],
  [/flash|tarjeta|memor/i, 'flashcards'],
  [/simula|examen|cuestionario/i, 'simulation'],
]

function illustrationFor(skill) {
  const match = ILLUSTRATIONS.find(([pattern]) => pattern.test(`${skill.taskType} ${skill.name}`))
  return `/assets/illustrations/skills/${match?.[1] ?? 'reports'}.svg`
}

export default function SkillsGrid({ skills, highlightId, onSelect, onDuplicate, onDelete, onLoadDemo, onGuide }) {
  return (
    <section className="panel routines-panel" aria-label="Panel de Rutinas guardadas">
      <div className="panel-head">
        <div className="head-title">
          <Mascot variant="info" className="kio-inline" alt="" />
          <div>
            <div className="head-row">
              <h2>Mis Rutinas</h2>
              <span className="count-badge">{skills.length}</span>
            </div>
            <p className="panel-subtitle">Reutiliza tus formatos guardados en un clic con cualquier tema nuevo.</p>
          </div>
        </div>
        <div className="actions">
          <button type="button" className="kio-guide" onClick={onGuide}>
            <Mascot variant="preguntas" className="kio-btn" alt="" />
            Guiar con Kio
          </button>
          <button type="button" className="secondary small" onClick={onLoadDemo}>
            Cargar ejemplos
          </button>
        </div>
      </div>

      {skills.length === 0 ? (
        <div className="empty empty-skills">
          <Mascot variant="ayuda" className="kio-empty" alt="" />
          <p className="empty-title">Aún no tienes Rutinas guardadas.</p>
          <p className="empty-hint">Crea una desde el chat y pulsa <strong>Guardar en mi panel</strong>, o carga los ejemplos para probar.</p>
          <button type="button" className="secondary" onClick={onLoadDemo}>
            Cargar Rutinas de ejemplo
          </button>
        </div>
      ) : (
        <div className="grid">
          {skills.map((skill) => {
            const isNew = skill.id === highlightId
            return (
              <article key={skill.id} className={`card ${isNew ? 'new' : ''}`}>
                {isNew && <span className="new-tag">Nueva</span>}
                <button
                  type="button"
                  className="card-main"
                  onClick={() => onSelect(skill)}
                  aria-label={`Usar ${skill.name} en el chat`}
                >
                  <img src={illustrationFor(skill)} alt="" />
                  <strong className="skill-name">{skill.name}</strong>
                  <span className="skill-type">{skill.taskType}</span>
                  <small className="skill-tone">{skill.tone}</small>
                </button>
                <div className="actions card-actions">
                  <button
                    type="button"
                    className="small"
                    onClick={() => onSelect(skill)}
                    aria-label={`Usar ${skill.name}`}
                  >
                    Usar en el chat
                  </button>
                  <button
                    type="button"
                    className="secondary small"
                    onClick={() => onDuplicate(skill.id)}
                    aria-label={`Duplicar ${skill.name}`}
                  >
                    Duplicar
                  </button>
                  <button
                    type="button"
                    className="secondary small danger"
                    onClick={() => window.confirm(`¿Eliminar "${skill.name}"?`) && onDelete(skill.id)}
                    aria-label={`Eliminar ${skill.name}`}
                  >
                    Eliminar
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
