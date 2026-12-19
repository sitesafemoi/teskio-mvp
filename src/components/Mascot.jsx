import { useEffect, useState } from 'react'
import { BRAND } from '../config/brand.js'

export default function Mascot({ variant = 'default', className = 'mascot', alt = '' }) {
  const preferred = BRAND.mascotVariants?.[variant] ?? BRAND.mascotPath
  const [stage, setStage] = useState(0)

  useEffect(() => {
    setStage(0)
  }, [preferred])

  const src = stage === 0 ? preferred : stage === 1 ? BRAND.mascotPath : null

  function handleError() {
    if (stage === 0 && preferred !== BRAND.mascotPath) {
      setStage(1)
    } else {
      setStage(2)
    }
  }

  if (!src) {
    return (
      <span className={`${className} placeholder`} aria-hidden={alt === ''}>
        {BRAND.mascotFallback}
      </span>
    )
  }

  return (
    <img
      className={className}
      src={src}
      alt={alt}
      data-kio-slot={variant}
      onError={handleError}
    />
  )
}
