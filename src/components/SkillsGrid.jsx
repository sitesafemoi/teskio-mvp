export default function SkillsGrid({ skills, onSelect }) {
  return (
    <section className="panel">
      <h2>Mi panel de Skills</h2>
      <div className="grid">
        {skills.map((skill) => (
          <button key={skill.id} className="card" onClick={() => onSelect(skill)}>
            <strong>{skill.name}</strong>
            <small>{skill.taskType} · {skill.tone}</small>
          </button>
        ))}
      </div>
    </section>
  )
}
