// Cadena de proveedores: OpenAI -> OpenRouter de respaldo.
// Solo hay respuesta simulada con VITE_MOCK_MODE=true o sin ninguna clave.
const env = import.meta.env ?? {}
const TIMEOUT_MS = Number(env.VITE_LLM_TIMEOUT_MS) || 45000
const OPENAI_URL = 'https://api.openai.com/v1/chat/completions'
const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions'

export const MOCK_MODE = env.VITE_MOCK_MODE === 'true'

// VITE_LLM_PROVIDER=openrouter salta OpenAI.
function providers() {
  const openai = {
    url: OPENAI_URL,
    key: env.VITE_OPENAI_API_KEY,
    model: env.VITE_OPENAI_MODEL || 'gpt-4o-mini',
  }
  const openrouter = {
    url: OPENROUTER_URL,
    key: env.VITE_OPENROUTER_API_KEY,
    model: env.VITE_OPENROUTER_FALLBACK_MODEL || 'prime-intellect/intellect-4:free',
  }
  const chain = env.VITE_LLM_PROVIDER === 'openrouter' ? [openrouter] : [openai, openrouter]
  return chain.filter((p) => p.key)
}

async function callProvider({ url, key, model }, messages) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages }),
      signal: controller.signal,
    })
    if (res.status === 401) throw new Error('Clave de API inválida (401), revisa .env')
    if (res.status === 429) throw new Error('Límite o saldo agotado (429)')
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

export const SIMULATED = MOCK_MODE || providers().length === 0

/** Devuelve { text, source: 'llm' | 'mock' }. Lanza Error si fallan los proveedores. */
export async function chat(messages) {
  if (MOCK_MODE || providers().length === 0) return { text: mockReply(messages), source: 'mock' }

  const errors = []
  for (const provider of providers()) {
    try {
      return { text: await callProvider(provider, messages), source: 'llm' }
    } catch (error) {
      errors.push(`${provider.model}: ${error.message}`)
    }
  }
  throw new Error(errors.join(' | '))
}
