import { useEffect, useRef, useState } from 'react'

const Recognition = globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition

const ERRORS = {
  'not-allowed': 'Permite el uso del micrófono en el navegador.',
  'service-not-allowed': 'El navegador bloqueó el dictado.',
  'audio-capture': 'No se encontró un micrófono.',
  'no-speech': 'No se escuchó nada. Inténtalo otra vez.',
  network: 'El dictado necesita conexión a internet.',
}

/** Voz a texto. Entrega el texto a onText; nunca envía el mensaje. */
export function useDictation(onText) {
  const [listening, setListening] = useState(false)
  const [error, setError] = useState('')
  const active = useRef(null)

  function stop() {
    const recognition = active.current
    active.current = null
    setListening(false)
    if (!recognition) return
    // Sin manejadores, un resultado tardío no puede reescribir el campo.
    recognition.onresult = recognition.onerror = recognition.onend = null
    recognition.abort()
  }

  function start(baseText, lang = 'es-EC') {
    stop()
    setError('')
    const recognition = new Recognition()
    recognition.lang = lang
    recognition.continuous = true
    recognition.interimResults = true
    recognition.onresult = (event) => {
      const spoken = Array.from(event.results, (result) => result[0].transcript).join('')
      onText([baseText.trim(), spoken.trim()].filter(Boolean).join(' '))
    }
    recognition.onerror = (event) => {
      if (event.error === 'language-not-supported' && lang === 'es-EC') return start(baseText, 'es-ES')
      stop()
      setError(ERRORS[event.error] ?? 'No se pudo usar el dictado.')
    }
    recognition.onend = stop
    active.current = recognition
    try {
      recognition.start()
      setListening(true)
    } catch {
      stop()
      setError('No se pudo iniciar el dictado.')
    }
  }

  useEffect(() => stop, [])

  const clearError = () => setError('')

  return { supported: Boolean(Recognition), listening, error, start, stop, clearError }
}
