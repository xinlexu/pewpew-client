import { useEffect } from 'react'

// Fades out the plain background index.html shows until the app has rendered.
export const useLoadingOverlay = () => {
  useEffect(() => {
    const overlay = document.getElementById('initial-loading-overlay')
    if (!overlay) return
    overlay.dataset.hidden = 'true'
    const timer = window.setTimeout(() => overlay.remove(), 200)
    return () => window.clearTimeout(timer)
  }, [])
}
