import './assets/styles/index.scss'

import { QueryClientProvider } from '@tanstack/react-query'
import React from 'react'
import { createRoot } from 'react-dom/client'
import { MihomoWebSocket } from 'tauri-plugin-mihomo-api'

import { BaseErrorBoundary } from './components/base/base-error-boundary'
import Layout from './pages/_layout'
import { AppDataProvider } from './providers/app-data-provider'
import {
  preloadAppData,
  resolveThemeMode,
  getPreloadConfig,
} from './services/preload'
import { queryClient } from './services/query-client'
import { ThemeModeProvider } from './services/states'
import { disableWebViewShortcuts } from './utils/disable-webview-shortcuts'

const container = document.getElementById('root')

if (!container) {
  throw new Error("No container 'root' found to render application")
}

disableWebViewShortcuts()

const initializeApp = (initialThemeMode: 'light' | 'dark') => {
  createRoot(container).render(
    <React.StrictMode>
      <ThemeModeProvider initialState={initialThemeMode}>
        <BaseErrorBoundary>
          <QueryClientProvider client={queryClient}>
            <AppDataProvider>
              <Layout />
            </AppDataProvider>
          </QueryClientProvider>
        </BaseErrorBoundary>
      </ThemeModeProvider>
    </React.StrictMode>,
  )
}

const bootstrap = async () => {
  const { initialThemeMode } = await preloadAppData()
  initializeApp(initialThemeMode)
}

bootstrap().catch((error) => {
  console.error('[main.tsx] App bootstrap failed:', error)
  initializeApp(resolveThemeMode(getPreloadConfig()))
})

// Error handling
window.addEventListener('error', (event) => {
  console.error('[main.tsx] Global error:', event.error)
})

window.addEventListener('unhandledrejection', (event) => {
  console.error('[main.tsx] Unhandled promise rejection:', event.reason)
})

// Page close/refresh events
window.addEventListener('beforeunload', () => {
  // Clean up all WebSocket instances to prevent memory leaks
  MihomoWebSocket.cleanupAll()
})

// Page loaded event
window.addEventListener('DOMContentLoaded', () => {
  // Clean up all WebSocket instances to prevent memory leaks
  MihomoWebSocket.cleanupAll()
})
