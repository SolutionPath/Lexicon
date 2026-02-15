'use client'

import { useEffect, useState } from 'react'

type CapabilityFlags = {
  supportsBackdropFilter: boolean
  supportsGradients: boolean
  supportsColorMix: boolean
}

const supportsCss = (property: string, value: string) => {
  if (typeof CSS === 'undefined' || typeof CSS.supports !== 'function') {
    return false
  }
  return CSS.supports(property, value)
}

export const detectCapabilities = (): CapabilityFlags => {
  const supportsBackdropFilter =
    supportsCss('backdrop-filter', 'blur(12px)') ||
    supportsCss('-webkit-backdrop-filter', 'blur(12px)')

  const supportsGradients = supportsCss(
    'background-image',
    'linear-gradient(#000, #fff)'
  )

  const supportsColorMix = supportsCss('color', 'color-mix(in srgb, #000, #fff)')

  return {
    supportsBackdropFilter,
    supportsGradients,
    supportsColorMix,
  }
}

const isLowEndDevice = () => {
  if (typeof navigator === 'undefined') {
    return false
  }

  const connection = (navigator as Navigator & {
    connection?: {
      effectiveType?: string
      saveData?: boolean
    }
  }).connection

  const deviceMemory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory
  const hardwareConcurrency = navigator.hardwareConcurrency

  const slowConnection =
    connection?.saveData ||
    (connection?.effectiveType &&
      ['slow-2g', '2g', '3g'].includes(connection.effectiveType))

  const lowMemory = typeof deviceMemory === 'number' && deviceMemory <= 4
  const lowCpu = typeof hardwareConcurrency === 'number' && hardwareConcurrency <= 4

  return Boolean(slowConnection || lowMemory || lowCpu)
}

export const useReducedEffects = () => {
  const [reduced, setReduced] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined') {
      return
    }

    const media = window.matchMedia('(prefers-reduced-motion: reduce)')

    const update = () => {
      const prefersReducedMotion = media.matches
      const lowEnd = isLowEndDevice()
      const capabilities = detectCapabilities()
      const lacksEffects =
        !capabilities.supportsBackdropFilter || !capabilities.supportsGradients

      setReduced(prefersReducedMotion || lowEnd || lacksEffects)
    }

    update()

    if (typeof media.addEventListener === 'function') {
      media.addEventListener('change', update)
      return () => media.removeEventListener('change', update)
    }

    media.addListener(update)
    return () => media.removeListener(update)
  }, [])

  return reduced
}
