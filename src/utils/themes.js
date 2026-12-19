// "verde" es el estilo base; los demás se aplican si el usuario los pide.
export const THEMES = {
  verde: { label: 'Verde', bg: '#F6F9F5', bgAlt: '#EAF2EC', card: '#FFFFFF', ink: '#0F3D2E', accent: '#1A7A43', text: '#1C2B24', border: '#DCE8DF', onAccent: '#FFFFFF' },
  azul: { label: 'Azul', bg: '#F5F8FC', bgAlt: '#E8EFF8', card: '#FFFFFF', ink: '#0F2A4D', accent: '#1D5FBF', text: '#1B2533', border: '#D5E0EF', onAccent: '#FFFFFF' },
  oscuro: { label: 'Oscuro', bg: '#111815', bgAlt: '#17211C', card: '#1F2A25', ink: '#EAF6EF', accent: '#5FD08C', text: '#E3ECE7', border: '#32433A', onAccent: '#08150E' },
  corporativo: { label: 'Corporativo', bg: '#F7F8FA', bgAlt: '#EDF0F4', card: '#FFFFFF', ink: '#14213D', accent: '#8A5A00', text: '#222B38', border: '#D9DEE7', onAccent: '#FFFFFF' },
  minimalista: { label: 'Minimalista', bg: '#FFFFFF', bgAlt: '#F6F6F6', card: '#FFFFFF', ink: '#111111', accent: '#333333', text: '#222222', border: '#E2E2E2', onAccent: '#FFFFFF' },
  rojo: { label: 'Rojo', bg: '#FCF7F6', bgAlt: '#F8ECEA', card: '#FFFFFF', ink: '#5A1712', accent: '#B23228', text: '#2D1E1C', border: '#EEDAD7', onAccent: '#FFFFFF' },
  naranja: { label: 'Naranja', bg: '#FDF9F4', bgAlt: '#F9EFE3', card: '#FFFFFF', ink: '#5A2E05', accent: '#A35404', text: '#2E241A', border: '#EFE0CD', onAccent: '#FFFFFF' },
  morado: { label: 'Morado', bg: '#F9F7FC', bgAlt: '#F0EAF8', card: '#FFFFFF', ink: '#33205C', accent: '#6A45B0', text: '#251E33', border: '#E3DAF1', onAccent: '#FFFFFF' },
}

const WORDS = {
  verde: 'verdes?',
  azul: 'azul(?:es)?',
  oscuro: 'oscur[oa]s?|negr[oa]s?|dark',
  corporativo: 'corporativ[oa]s?|empresarial(?:es)?|ejecutiv[oa]s?',
  minimalista: 'minimalistas?|minimal',
  rojo: 'roj[oa]s?',
  naranja: 'naranjas?|anaranjad[oa]s?',
  morado: 'morad[oa]s?|violetas?|p[úu]rpuras?|lilas?',
}

// El color solo cuenta si se pide como estilo, no si es parte del tema ("energía azul").
const CUE = '(?:colou?r(?:es)?|tema|estilo|paleta|tonos?|diseño|fondos?|acentos?|modo|est[ée]tica|diapositivas|l[áa]minas|presentaci[óo]n|en|hazl[oa]s?|ponl[oa]s?|c[áa]mbial[oa]s?\\s+a)'
const FILLER = '(?:\\s+(?:en|de|a|color|colores|tono|tonos|estilo|tipo|modo|con|m[áa]s|un|una))*'
const PATTERNS = Object.entries(WORDS).map(([key, word]) => [key, new RegExp(`${CUE}${FILLER}\\s+(?:${word})(?![\\wáéíóú])`, 'gi')])

/** Paleta pedida en el mensaje más reciente del usuario que mencione una, o null. */
export function detectTheme(messages) {
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].role !== 'user') continue
    const text = messages[i].content
    let best = null
    for (const [key, pattern] of PATTERNS) {
      for (const match of text.matchAll(pattern)) {
        const negated = /\b(?:no|sin)\s+(?:\w+\s+){0,2}$/i.test(text.slice(0, match.index))
        if (!negated && (!best || match.index > best.index)) best = { key, index: match.index }
      }
    }
    if (best) return best.key
  }
  return null
}
