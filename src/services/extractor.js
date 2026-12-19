import { findSlides, isSlidesRoutine } from '../utils/slides.js'
import { chat } from './llm.js'

const EXTRACT_PROMPT = `Analiza la conversación anterior y resume CÓMO quiere el usuario que se haga esta tarea, para repetirla con otros temas.
Responde SOLO con un JSON válido, sin texto adicional, con esta forma exacta:
{"name":"","taskType":"","tone":"","structure":[],"rules":[],"avoid":[]}
No incluyas el tema concreto: solo el estilo, la estructura y las reglas, incluidas las correcciones del usuario.`

const SLIDES_EXTRACT = `
Es una presentación. En "taskType" pon "diapositivas". En "structure" pon una entrada por cada lámina de la última versión, en orden, con su función genérica y su tipo entre paréntesis; por ejemplo "Portada (portada)", "Objetivo general (idea)", "Funcionamiento por bloques (diagrama)". No menciones el tema, ni colores, ni palabras propias de él.`

function toText(value) {
  if (typeof value === 'string') return value.trim()
  if (typeof value === 'number') return String(value)
  // Algunos modelos devuelven objetos como { "title": "Introducción" }.
  if (value && typeof value === 'object') return Object.values(value).map(toText).filter(Boolean).join(': ')
  return ''
}
const toList = (value) =>
  (Array.isArray(value) ? value : [value]).map(toText).filter(Boolean)

// Sirve como id de documento en Firestore (sin "/" ni espacios).
const isSafeId = (id) => typeof id === 'string' && /^[\w-]{1,80}$/.test(id) && !/^__.*__$/.test(id)
export const newId = () => `skill-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`

/** Garantiza el contrato JSON de Skill. */
export function normalizeSkill(raw = {}) {
  return {
    id: isSafeId(raw.id) ? raw.id : newId(),
    name: toText(raw.name) || 'Skill sin nombre',
    taskType: toText(raw.taskType) || 'general',
    tone: toText(raw.tone) || 'claro y académico',
    structure: toList(raw.structure),
    rules: toList(raw.rules),
    avoid: toList(raw.avoid),
  }
}

/** Saca el JSON de la Skill aunque venga con markdown, texto extra o comas sobrantes. */
export function parseSkillJson(text = '') {
  const end = text.lastIndexOf('}')
  // Prueba desde cada "{" para saltar llaves sueltas en el texto previo.
  for (let start = text.indexOf('{'); start !== -1 && start < end; start = text.indexOf('{', start + 1)) {
    for (let stop = end; stop > start; stop = text.lastIndexOf('}', stop - 1)) {
      const candidate = text.slice(start, stop + 1)
      for (const attempt of [candidate, candidate.replace(/,\s*([}\]])/g, '$1')]) {
        try {
          const data = JSON.parse(attempt)
          const skill = data.skill ?? data
          if (skill.name || skill.structure || skill.rules) return skill
        } catch {
          // probar la siguiente variante
        }
      }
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

/**
 * Devuelve { skill, usedFallback, provider }. Nunca lanza: siempre hay una Skill para guardar.
 * "theme" es la paleta visible al guardar; "routine", la Rutina con la que se hizo el chat.
 */
export async function extractSkill(messages, { theme, routine } = {}) {
  const deck = findSlides(messages)
  const slides = deck.length > 0
  let parsed = null
  let provider = null
  try {
    // Para extraer el estilo no hace falta reenviar los adjuntos.
    const history = messages.map(({ role, content }) => ({ role, content }))
    const base = routine ? [{ role: 'system', content: routinePrompt(routine) }] : []
    const prompt = EXTRACT_PROMPT + (slides ? SLIDES_EXTRACT : '')
    const reply = await chat([...base, ...history, { role: 'user', content: prompt }], { slides })
    provider = reply.provider
    if (reply.source === 'llm') parsed = parseSkillJson(reply.text)
  } catch (error) {
    console.warn('No se pudo extraer con IA:', error.message)
  }
  const backup = fallbackSkill(messages)
  // El id siempre lo generamos nosotros para no pisar Skills existentes.
  const skill = normalizeSkill({ ...(parsed ?? backup), id: '' })
  // Un JSON a medias no debe dejar la Skill sin instrucciones.
  if (!skill.structure.length && !skill.rules.length) skill.rules = backup.rules
  if (slides) {
    if (!isSlidesRoutine(skill)) skill.taskType = 'diapositivas'
    if (!skill.structure.length) skill.structure = deck.map((slide) => (slide.kind ? `${slide.title} (${slide.kind})` : slide.title))
    // detectTheme lee esta regla al usar la Rutina; va al final para que mande.
    if (theme) skill.rules = [...skill.rules.filter((rule) => !/^paleta de color/i.test(rule)), `Paleta de color ${theme}`]
  }
  return { skill, usedFallback: !parsed, provider }
}

/** Instrucciones que aplican una Rutina guardada a un tema nuevo dentro del chat. */
export function routinePrompt(skill) {
  const list = (items) => items.map((item) => `- ${item}`).join('\n') || '- (libre)'
  const slides = isSlidesRoutine(skill)
    ? '\nGenera diapositivas. Si la estructura indica tipos entre paréntesis, haz una por cada elemento, en el mismo orden y con ese tipo; si no, sigue su orden y la cantidad de láminas que digan las reglas. El título de cada una habla del tema nuevo y no lleva ese paréntesis. Cambia el tipo solo si el contenido nuevo no encaja.'
    : ''
  return `

El usuario activó su Rutina guardada "${skill.name}" (tipo: ${skill.taskType}). Su mensaje trae un tema o material nuevo: aplícale la Rutina y entrega el resultado completo, sin preguntar.
Tono: ${skill.tone}
Estructura:
${list(skill.structure)}
Reglas:
${list(skill.rules)}
Evita:
${list(skill.avoid)}${slides}
Si el usuario pide después un cambio, ese cambio manda sobre la Rutina.`
}
