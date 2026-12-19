import { useState } from 'react'
import { BRAND } from '../config/brand.js'

export default function Mascot() {
  const [missing, setMissing] = useState(false)

  if (missing) {
    return <span className="mascot placeholder" aria-hidden="true">{BRAND.mascotFallback}</span>
  }
  return <img className="mascot" src={BRAND.mascotPath} alt="" onError={() => setMissing(true)} />
}
