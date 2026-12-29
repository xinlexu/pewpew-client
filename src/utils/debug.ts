const isEnabled = () => {
  if (import.meta.env.DEV) return true
  try {
    return localStorage.getItem('VERGE_DEBUG_LOGS') === '1'
  } catch {
    return false
  }
}

// Console output for development builds, or with VERGE_DEBUG_LOGS=1 stored.
export const debugLog = (...args: unknown[]) => {
  if (isEnabled()) console.log(...args)
}
