import {
  alpha,
  createTheme,
  type Shadows,
  type Theme as MuiTheme,
} from '@mui/material'
import { getCurrentWebviewWindow } from '@tauri-apps/api/webviewWindow'
import { useEffect, useMemo } from 'react'

import { useVerge } from '@/hooks/use-verge'
import { defaultDarkTheme, defaultTheme } from '@/pages/_theme'
import { useSetThemeMode, useThemeMode } from '@/services/states'

const PEWPEW_DARK_PRIMARY_TEXT = '#0b1530'

// PewPew keeps button labels in sentence case, rounder dialogs and frosted
// navy tooltips that match the glass home page.
const PEWPEW_COMPONENTS = {
  MuiButton: { styleOverrides: { root: { textTransform: 'none' as const } } },
  MuiToggleButton: {
    styleOverrides: { root: { textTransform: 'none' as const } },
  },
  MuiDialog: { styleOverrides: { paper: { borderRadius: 22 } } },
  MuiAlert: {
    styleOverrides: {
      root: ({ theme }: { theme: MuiTheme }) => ({
        borderRadius: 12,
        // Toasts float over glass cards; give them depth.
        '&.MuiAlert-filled': {
          boxShadow:
            theme.palette.mode === 'light'
              ? '0 12px 30px rgba(15, 23, 42, 0.2) !important'
              : '0 12px 30px rgba(0, 0, 0, 0.5) !important',
        },
      }),
    },
  },
  MuiTooltip: {
    styleOverrides: {
      tooltip: {
        backgroundColor: 'rgba(15, 23, 42, 0.86)',
        WebkitBackdropFilter: 'blur(8px)',
        backdropFilter: 'blur(8px)',
        borderRadius: 8,
        fontSize: 12,
        fontWeight: 600,
        padding: '6px 10px',
      },
    },
  },
}

const globalStyles = (dark: boolean) => `
  ::-webkit-scrollbar {
    width: 8px;
    height: 8px;
    background-color: ${dark ? '#2E303D' : '#f1f1f1'};
  }
  ::-webkit-scrollbar-thumb {
    background-color: ${dark ? '#555555' : '#c1c1c1'};
    border-radius: 4px;
  }
  ::-webkit-scrollbar-thumb:hover {
    background-color: ${dark ? '#666666' : '#a1a1a1'};
  }
  body {
    background-color: var(--background-color);
  }
  .MuiPaper-root {
    border-color: ${dark ? '#1E1E1E' : '#cccccc'} !important;
  }
  .MuiDialog-paper {
    background-color: ${dark ? '#2E303D' : '#ffffff'} !important;
  }
  * {
    outline: none !important;
    box-shadow: none !important;
  }
`

const applyGlobalStyles = (theme: MuiTheme) => {
  const dark = theme.palette.mode === 'dark'
  const primary = theme.palette.primary.main
  const variables = {
    '--divider-color': dark
      ? 'rgba(255, 255, 255, 0.06)'
      : 'rgba(0, 0, 0, 0.06)',
    '--background-color': dark ? theme.palette.background.default : '#ECECEC',
    '--selection-color': dark ? '#3E3E3E' : '#f5f5f5',
    '--scroller-color': dark ? '#555555' : '#90939980',
    '--primary-main': primary,
    '--background-color-alpha': alpha(primary, 0.1),
  }
  for (const [name, value] of Object.entries(variables))
    document.documentElement.style.setProperty(name, value)

  let style = document.querySelector('style#verge-theme')
  if (!style) {
    style = document.createElement('style')
    style.id = 'verge-theme'
    document.head.appendChild(style)
  }
  style.textContent = globalStyles(dark)
}

export const useCustomTheme = () => {
  const { verge } = useVerge()
  const themeMode = verge?.theme_mode
  const mode = useThemeMode()
  const setMode = useSetThemeMode()

  useEffect(() => {
    const appWindow = getCurrentWebviewWindow()
    const report = (error: unknown) =>
      console.error('[theme] Failed to sync the window theme:', error)

    if (themeMode === 'light' || themeMode === 'dark') {
      setMode(themeMode)
      appWindow.setTheme(themeMode).catch(report)
      return
    }
    if (themeMode !== 'system') return

    let active = true
    const follow = (theme: 'light' | 'dark' | null) => {
      if (active && theme) setMode(theme)
    }
    appWindow
      .setTheme(null)
      .then(() => appWindow.theme())
      .then(follow)
      .catch(report)
    const listener = appWindow.onThemeChanged(({ payload }) => follow(payload))
    return () => {
      active = false
      listener.then((unlisten) => unlisten?.()).catch(report)
    }
  }, [themeMode, setMode])

  return useMemo(() => {
    const colors = mode === 'dark' ? defaultDarkTheme : defaultTheme
    const theme = createTheme({
      breakpoints: {
        values: { xs: 0, sm: 650, md: 900, lg: 1200, xl: 1536 },
      },
      palette: {
        mode,
        primary: {
          main: colors.primary_color,
          // The brighter dark-mode brand blue needs dark text on filled buttons.
          ...(mode === 'dark' && { contrastText: PEWPEW_DARK_PRIMARY_TEXT }),
        },
        secondary: { main: colors.secondary_color },
        info: { main: colors.info_color },
        error: { main: colors.error_color },
        warning: { main: colors.warning_color },
        success: { main: colors.success_color },
        text: {
          primary: colors.primary_text,
          secondary: colors.secondary_text,
        },
        background: {
          paper: colors.background_color,
          default: colors.background_color,
        },
      },
      shadows: Array(25).fill('none') as Shadows,
      typography: { fontFamily: colors.font_family },
      components: PEWPEW_COMPONENTS,
    })
    applyGlobalStyles(theme)
    return theme
  }, [mode])
}
