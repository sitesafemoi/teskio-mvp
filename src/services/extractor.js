import { chat } from './llm.js'

const EXTRACT_PROMPT = `Analiza la conversación anterior y resume CÓMO quiere el usuario que se haga esta tarea, para repetirla con otros temas.
Responde SOLO con un JSON válido, sin texto adicional, con esta forma exacta:
{"name":"","taskType":"","tone":"","structure":[],"rules":[],"avoid":[]}
No incluyas el tema concreto: solo el estilo, la estructura y las reglas, incluidas las correcciones del usuario.`

const toText = (value) => (typeof value === 'string' ? value.trim() : '')
const toList = (value) =>
  (Array.isArray(value) ? value : [value]).map(toText).filter(Boolean)

/** Garantiza el contrato JSON de Skill. */
export function normalizeSkill(raw = {}) {
  return {
    id: toText(raw.id) || `skill-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: toText(raw.name) || 'Skill sin nombre',
    taskType: toText(raw.taskType) || 'general',
    tone: toText(raw.tone) || 'claro y académico',
    structure: toList(raw.structure),
    rules: toList(raw.rules),
    avoid: toList(raw.avoid),
  }
}

/** Saca el objeto JSON aunque venga con markdown, texto extra o comas sobrantes. */
export function parseSkillJson(text) {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start === -1 || end <= start) return null
  const candidate = text.slice(start, end + 1)
  for (const attempt of [candidate, candidate.replace(/,\s*([}\]])/g, '$1')]) {
    try {
      return JSON.parse(attempt)
    } catch {
      // probar la siguiente variante
    }
  }
  return null
}

function fallbackSkill(messages) {
  const [first = '', ...corrections] = messages
    .filter((m) => m.role === 'user')
    .map((m) => m.content)
  return { name: first.slice(0, 40), rules: [first, ...corrections].filter(Boolean) }
}

/** Devuelve { skill, usedFallback } */
export async function extractSkill(messages) {
  const { text, source } = await chat([...messages, { role: 'user', content: EXTRACT_PROMPT }])
  const parsed = source === 'llm' ? parseSkillJson(text) : null
  // El id siempre lo generamos nosotros para no pisar Skills existentes.
  const raw = { ...(parsed ?? fallbackSkill(messages)), id: '' }
  return { skill: normalizeSkill(raw), usedFallback: !parsed }
}

export function buildSkillMessages(skill, input) {
  const list = (items) => items.map((item) => `- ${item}`).join('\n') || '- (libre)'
  const system = `Eres Teskio. Ejecuta la tarea "${skill.name}" (tipo: ${skill.taskType}).
Tono: ${skill.tone}
Estructura:
${list(skill.structure)}
Reglas:
${list(skill.rules)}
Evita:
${list(skill.avoid)}
Responde en español y entrega solo el resultado.`
  return [
    { role: 'system', content: system },
    { role: 'user', content: input },
  ]
}
