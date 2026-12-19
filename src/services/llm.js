// Cadena de proveedores: principal -> OpenRouter de respaldo -> respuesta simulada.
const env = import.meta.env ?? {}
const TIMEOUT_MS = Number(env.VITE_LLM_TIMEOUT_MS) || 45000
const OPENROUTER_URL = 'https://openrouter.ai/api/v1'

export const MOCK_MODE = env.VITE_MOCK_MODE === 'true'

function providers() {
  return [
    {
      baseUrl: env.VITE_LLM_BASE_URL || OPENROUTER_URL,
      key: env.VITE_LLM_API_KEY,
      model: env.VITE_LLM_MODEL,
    },
    {
      baseUrl: OPENROUTER_URL,
      key: env.VITE_OPENROUTER_API_KEY,
      model: env.VITE_OPENROUTER_FALLBACK_MODEL || 'prime-intellect/intellect-4:free',
    },
  ].filter((p) => p.key && p.model)
}

async function callProvider({ baseUrl, key, model }, messages) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    const res = await fetch(`${baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages }),
      signal: controller.signal,
    })
    if (res.status === 429) throw new Error('Límite de solicitudes (429)')
    if (!res.ok) throw new Error(`Error HTTP ${res.status}`)
    const data = await res.json()
    const text = data.choices?.[0]?.message?.content
      ?.replace(/<think>[\s\S]*?<\/think>/gi, '')
      .trim()
    if (!text) throw new Error('Respuesta vacía del modelo')
    return text
  } catch (error) {
    if (error.name === 'AbortError') throw new Error('Tiempo de espera agotado')
    throw error
  } finally {
    clearTimeout(timer)
  }
}

function mockReply(messages) {
  const last = [...messages].reverse().find((m) => m.role === 'user')?.content ?? ''
  return `Borrador de ejemplo para: "${last.slice(0, 200)}"\n\n1. Introducción\n2. Desarrollo\n3. Conclusiones`
}

/** Nunca lanza: devuelve { text, source: 'llm' | 'mock', error } */
export async function chat(messages) {
  if (MOCK_MODE) return { text: mockReply(messages), source: 'mock', error: null }

  const errors = []
  for (const provider of providers()) {
    try {
      return { text: await callProvider(provider, messages), source: 'llm', error: null }
    } catch (error) {
      errors.push(`${provider.model}: ${error.message}`)
    }
  }
  const error = errors.join(' | ') || 'No hay claves de IA en .env'
  return { text: mockReply(messages), source: 'mock', error }
}
