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
  isLightTheme,
  softLineColor,
  liftShadow,
  raisedColor,
} from '@/components/home/pewpew-ui'
import { useVerge } from '@/hooks/use-verge'
import { defaultDarkTheme, defaultTheme } from '@/pages/_theme'
import { setWindowFrame } from '@/services/cmds'
import { useSetThemeMode, useThemeMode } from '@/services/states'
import getSystem from '@/utils/get-system'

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
        boxShadow: liftShadow(theme, 3),
        transition: 'background-color 160ms ease, transform 80ms ease',
        '&:hover': { backgroundColor: '#ffbe78' },
        '&:active': {
          transform: 'translateY(2px)',
          boxShadow: liftShadow(theme, 1),
        },
        // Ink outlines vanish in the dark; light on the edges shapes it there.
        ...(!isLightTheme(theme) && {
          border: 0,
          boxShadow:
            'inset 0 1px 0 rgba(255, 246, 232, 0.55), inset 0 -2px 0 rgba(140, 66, 8, 0.32), 0 2px 8px rgba(0, 0, 0, 0.35) !important',
          '&:active': { transform: 'translateY(1px)' },
        }),
        '&.Mui-disabled': {
          color: alpha(theme.palette.text.primary, 0.45),
          backgroundColor: alpha(ORANGE, 0.25),
          borderColor: softLineColor(theme),
        },
      }),
      outlined: ({ theme }: { theme: MuiTheme }) => ({
        color: theme.palette.text.primary,
        ...(isLightTheme(theme)
          ? {
              border: `1.5px solid ${INK}`,
              backgroundColor: '#ffffff',
              '&:hover': {
                border: `1.5px solid ${INK}`,
                backgroundColor: '#fff0dc',
              },
            }
          : {
              border: `1px solid ${softLineColor(theme)}`,
              backgroundColor: 'rgba(255, 238, 218, 0.05)',
              '&:hover': {
                border: `1px solid ${softLineColor(theme)}`,
                backgroundColor: 'rgba(255, 238, 218, 0.1)',
              },
            }),
        '&.Mui-disabled': { borderColor: softLineColor(theme) },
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
        // Toasts float over the page: coloured stickers on paper; in the dark a
        // raised surface where only the icon carries the colour.
        '&.MuiAlert-filled': {
          fontWeight: 600,
          color: theme.palette.text.primary,
          boxShadow: liftShadow(theme, 3),
          ...(isLightTheme(theme)
            ? {
                border: `2px solid ${INK}`,
                '& .MuiAlert-icon': { color: INK },
                '&.MuiAlert-colorSuccess': { backgroundColor: MINT },
                '&.MuiAlert-colorInfo': { backgroundColor: '#ffffff' },
                '&.MuiAlert-colorWarning': { backgroundColor: YELLOW },
                '&.MuiAlert-colorError': { backgroundColor: CORAL },
              }
            : {
                border: `1px solid ${softLineColor(theme)}`,
                backgroundColor: raisedColor(theme),
                '&.MuiAlert-colorSuccess .MuiAlert-icon': {
                  color: theme.palette.success.main,
                },
                '&.MuiAlert-colorInfo .MuiAlert-icon': {
                  color: theme.palette.info.main,
                },
                '&.MuiAlert-colorWarning .MuiAlert-icon': {
                  color: theme.palette.warning.main,
                },
                '&.MuiAlert-colorError .MuiAlert-icon': {
                  color: theme.palette.error.main,
                },
              }),
        },
      }),
    },
  },
  MuiTooltip: {
    styleOverrides: {
      tooltip: {
        backgroundColor: '#3a2e25',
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
    background-color: ${dark ? '#1A1613' : '#F6E6D0'};
  }
  ::-webkit-scrollbar-thumb {
    background-color: ${dark ? '#4A4039' : '#DCC6AA'};
    border-radius: 4px;
  }
  ::-webkit-scrollbar-thumb:hover {
    background-color: ${dark ? '#62564D' : '#C5A783'};
  }
  body {
    background-color: var(--background-color);
  }
  .MuiPaper-root {
    border-color: ${dark ? '#3A322C' : '#E3CFB4'} !important;
  }
  .MuiDialog-paper {
    background-color: ${dark ? '#2A231E' : '#FFFFFF'} !important;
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
    '--scroller-color': dark ? '#4A4039' : '#DCC6AA',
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

  useEffect(() => {
    if (getSystem() !== 'windows') return
    setWindowFrame(mode === 'dark').catch((error) =>
      console.error('[theme] Failed to color the window frame:', error),
    )
  }, [mode])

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
