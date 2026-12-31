import {
  alpha,
  createTheme,
  type Shadows,
  type Theme as MuiTheme,
} from '@mui/material'
import { getCurrentWebviewWindow } from '@tauri-apps/api/webviewWindow'
import { useEffect, useMemo } from 'react'

import {
  CORAL,
  INK,
  MINT,
  ORANGE,
  YELLOW,
  insetColor,
  lineColor,
  softLineColor,
  solidEdge,
} from '@/components/home/pewpew-ui'
import { useVerge } from '@/hooks/use-verge'
import { defaultDarkTheme, defaultTheme } from '@/pages/_theme'
import { useSetThemeMode, useThemeMode } from '@/services/states'

// Sentence-case labels, and filled buttons that look like the stickers on the
// PewPew price list: ink outline, solid lower edge, pressed flat on click.
const PEWPEW_COMPONENTS = {
  MuiButton: {
    styleOverrides: {
      root: { textTransform: 'none' as const },
      contained: ({ theme }: { theme: MuiTheme }) => ({
        color: INK,
        backgroundColor: ORANGE,
        border: `2px solid ${INK}`,
        boxShadow: solidEdge(theme, 3),
        transition: 'background-color 160ms ease, transform 80ms ease',
        '&:hover': { backgroundColor: '#ffbe78' },
        '&:active': {
          transform: 'translateY(2px)',
          boxShadow: solidEdge(theme, 1),
        },
        '&.Mui-disabled': {
          color: alpha(theme.palette.text.primary, 0.45),
          backgroundColor: alpha(ORANGE, 0.25),
          borderColor: softLineColor(theme),
        },
      }),
      outlined: ({ theme }: { theme: MuiTheme }) => ({
        color: theme.palette.text.primary,
        border: `2px solid ${lineColor(theme)}`,
        backgroundColor: insetColor(theme),
        '&:hover': {
          border: `2px solid ${lineColor(theme)}`,
          backgroundColor: alpha(ORANGE, 0.3),
        },
        '&.Mui-disabled': {
          border: `2px solid ${softLineColor(theme)}`,
        },
      }),
    },
  },
  MuiToggleButton: {
    styleOverrides: { root: { textTransform: 'none' as const } },
  },
  MuiDialog: { styleOverrides: { paper: { borderRadius: 24 } } },
  MuiAlert: {
    styleOverrides: {
      root: ({ theme }: { theme: MuiTheme }) => ({
        borderRadius: 14,
        // Toasts float over the page; give them the sticker outline.
        '&.MuiAlert-filled': {
          color: INK,
          border: `2px solid ${INK}`,
          boxShadow: solidEdge(theme, 3),
          '& .MuiAlert-icon': { color: INK },
        },
        '&.MuiAlert-filledSuccess': { backgroundColor: MINT },
        '&.MuiAlert-filledInfo': { backgroundColor: '#ffffff' },
        '&.MuiAlert-filledWarning': { backgroundColor: YELLOW },
        '&.MuiAlert-filledError': { backgroundColor: CORAL },
      }),
    },
  },
  MuiTooltip: {
    styleOverrides: {
      tooltip: {
        backgroundColor: INK,
        color: '#fff3e3',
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
    background-color: ${dark ? '#261A12' : '#F6E6D0'};
  }
  ::-webkit-scrollbar-thumb {
    background-color: ${dark ? '#755940' : '#D9BF9F'};
    border-radius: 4px;
  }
  ::-webkit-scrollbar-thumb:hover {
    background-color: ${dark ? '#94704F' : '#C5A783'};
  }
  body {
    background-color: var(--background-color);
  }
  .MuiPaper-root {
    border-color: ${dark ? '#755940' : '#DCC3A4'} !important;
  }
  .MuiDialog-paper {
    background-color: ${dark ? '#3E2D21' : '#FFFFFF'} !important;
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
    '--background-color': theme.palette.background.default,
    '--selection-color': dark ? INK : '#ffffff',
    '--scroller-color': dark ? '#755940' : '#D9BF9F',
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
          contrastText: mode === 'dark' ? INK : '#ffffff',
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
