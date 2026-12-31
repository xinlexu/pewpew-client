import { alpha, keyframes, type Theme } from '@mui/material'
import { writeText } from '@tauri-apps/plugin-clipboard-manager'

// PewPew look, taken from the cat-in-a-cloud logo and the price list. Light is
// the price list itself: cream paper, ink outlines with a solid lower edge.
// Dark builds the same layout from tone instead: a warm, barely tinted grey that
// gets lighter with every level, faint lines, and orange only where it matters.
export const INK = '#3a2517'
export const ORANGE = '#fead59'
export const YELLOW = '#ffdc85'
export const MINT = '#a3e2cb'
export const CORAL = '#ffa595'
export const WECHAT_GREEN = '#07c160'
export const PEWPEW_WECHAT_ID = 'PewPew_VPN'

export const reducedMotion = '@media (prefers-reduced-motion: reduce)'

export const isLightTheme = (theme: Theme) => theme.palette.mode === 'light'

// Accent for text and icons; plain orange is too light to read on white.
export const brandColor = (theme: Theme) => theme.palette.primary.main

// Cream at low opacity; every line and highlight on the dark theme.
const glow = (opacity: number) => `rgba(255, 238, 218, ${opacity})`

// Outline of the main surfaces and buttons.
export const lineColor = (theme: Theme) =>
  isLightTheme(theme) ? INK : glow(0.1)

// Quiet outline for controls inside a card.
export const softLineColor = (theme: Theme) =>
  isLightTheme(theme) ? '#e3cfb4' : glow(0.12)

export const hairlineColor = (theme: Theme) =>
  isLightTheme(theme) ? '#f0e3d0' : glow(0.07)

const cardColor = (theme: Theme) =>
  isLightTheme(theme) ? '#ffffff' : '#211b17'

// Dialogs and menus sit one step above the cards.
export const raisedColor = (theme: Theme) =>
  isLightTheme(theme) ? '#ffffff' : '#2a231e'

// Fill for tracks and panels inside a card.
export const insetColor = (theme: Theme) =>
  isLightTheme(theme) ? '#fcf5ea' : '#191411'

// Secondary copy that sits close to a headline (status detail, values).
export const strongMutedColor = (theme: Theme) =>
  isLightTheme(theme) ? '#5f4636' : '#d3c5b8'

// Lifts a surface: a solid lower edge on paper, a lit upper edge and a soft
// shadow in the dark. The global theme resets `box-shadow` and `outline` with
// `!important`, so PewPew surfaces opt back in explicitly.
export const liftShadow = (theme: Theme, height: number) =>
  isLightTheme(theme)
    ? `0 ${height}px 0 ${INK} !important`
    : `inset 0 1px 0 ${glow(0.06)}, 0 ${height * 2}px ${height * 7}px rgba(0, 0, 0, 0.34) !important`

export const surfaceSx =
  (variant: 'primary' | 'secondary' = 'secondary') =>
  (theme: Theme) => {
    const light = isLightTheme(theme)
    return {
      position: 'relative' as const,
      boxSizing: 'border-box' as const,
      ...(variant === 'primary'
        ? {
            borderRadius: '24px',
            bgcolor: cardColor(theme),
            border: `${light ? 2 : 1}px solid ${lineColor(theme)}`,
            boxShadow: liftShadow(theme, 4),
          }
        : {
            borderRadius: '20px',
            bgcolor: light ? '#fffbf5' : '#1b1613',
            border: `1px solid ${light ? softLineColor(theme) : hairlineColor(theme)}`,
          }),
    }
  }

// Panel nested inside a card (account summary). Tone alone sets it apart.
export const insetPanelSx = (theme: Theme) => ({
  borderRadius: '16px',
  bgcolor: insetColor(theme),
})

// Outlined input root (route select, subscription link).
export const fieldSx = (theme: Theme) => ({
  borderRadius: '14px',
  bgcolor: isLightTheme(theme) ? '#ffffff' : '#191411',
  transition: 'background-color 160ms ease',
  '& .MuiOutlinedInput-notchedOutline': {
    borderWidth: '1px',
    borderColor: softLineColor(theme),
    transition: 'border-color 160ms ease',
  },
  '&:hover:not(.Mui-disabled):not(.Mui-focused) .MuiOutlinedInput-notchedOutline':
    { borderColor: isLightTheme(theme) ? '#c9ab85' : glow(0.24) },
  '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
    borderColor: brandColor(theme),
    borderWidth: '1.5px',
  },
})

// Popover paper for menus such as the route list.
export const menuPaperSx = (theme: Theme) => ({
  mt: 0.75,
  borderRadius: '16px',
  backgroundImage: 'none',
  bgcolor: raisedColor(theme),
  border: `${isLightTheme(theme) ? 2 : 1}px solid`,
  // The global theme forces paper border colors with !important.
  '&.MuiPaper-root': { borderColor: `${lineColor(theme)} !important` },
  boxShadow: liftShadow(theme, 4),
  '& .MuiMenuItem-root': {
    mx: 0.75,
    borderRadius: '10px',
  },
  '& .MuiMenuItem-root.Mui-selected': {
    bgcolor: alpha(ORANGE, isLightTheme(theme) ? 0.24 : 0.13),
  },
})

export const sectionLabelSx = {
  fontSize: 13,
  fontWeight: 700,
  color: 'text.secondary',
  letterSpacing: 0,
} as const

// Segmented control used for connection method, routing mode and preferences.
export const segmentedControlSx = (theme: Theme) => ({
  // Padding and border stay inside the full width, so the track lines up
  // with the cards around it.
  boxSizing: 'border-box',
  p: 0.5,
  gap: 0.5,
  borderRadius: '14px',
  bgcolor: insetColor(theme),
  border: `1px solid ${isLightTheme(theme) ? softLineColor(theme) : hairlineColor(theme)}`,
  '& .MuiToggleButtonGroup-grouped': {
    m: 0,
    border: '1px solid transparent',
    borderRadius: '10px !important',
  },
  '& .MuiToggleButton-root': {
    minHeight: 36,
    px: 1.25,
    py: 0.5,
    flex: 1,
    textTransform: 'none',
    fontWeight: 700,
    fontSize: 14,
    lineHeight: 1.25,
    whiteSpace: 'normal',
    color: theme.palette.text.secondary,
    transition: 'background-color 160ms ease, color 160ms ease',
    '&:hover': {
      bgcolor: isLightTheme(theme) ? alpha(ORANGE, 0.16) : glow(0.05),
    },
    '&.Mui-selected, &.Mui-selected:hover': {
      color: theme.palette.text.primary,
      bgcolor: isLightTheme(theme) ? '#ffe4c0' : '#362d27',
      borderColor: isLightTheme(theme) ? '#d9a566' : glow(0.12),
      ...(!isLightTheme(theme) && {
        boxShadow: `inset 0 1px 0 ${glow(0.07)}, 0 1px 3px rgba(0, 0, 0, 0.4) !important`,
      }),
    },
    '&.Mui-disabled': {
      color: theme.palette.text.disabled,
      borderColor: 'transparent',
    },
    '&.Mui-selected.Mui-disabled': {
      color: theme.palette.text.secondary,
      borderColor: softLineColor(theme),
    },
    '&.Mui-focusVisible': {
      outline: `2px solid ${brandColor(theme)} !important`,
      outlineOffset: '2px',
    },
    [reducedMotion]: { transition: 'none' },
  },
})

// Dialogs settle in with a small lift while the backdrop fades.
const dialogIn = keyframes`
  from { opacity: 0; transform: translateY(10px) scale(0.97); }
  to { opacity: 1; transform: none; }
`

export const dialogPaperSx = (theme: Theme) => ({
  animation: `${dialogIn} 240ms cubic-bezier(0.2, 0.8, 0.2, 1) both`,
  [reducedMotion]: { animation: 'none' },
  borderRadius: '24px',
  backgroundImage: 'none',
  border: `${isLightTheme(theme) ? 2 : 1}px solid`,
  // The global theme forces dialog backgrounds and paper borders.
  '&.MuiDialog-paper': {
    backgroundColor: `${raisedColor(theme)} !important`,
  },
  '&.MuiPaper-root': { borderColor: `${lineColor(theme)} !important` },
  boxShadow: liftShadow(theme, 5),
})

export const dialogBackdropSx = (theme: Theme) => ({
  bgcolor: isLightTheme(theme)
    ? 'rgba(58, 37, 23, 0.42)'
    : 'rgba(8, 6, 4, 0.62)',
})

export const pillButtonSx = {
  borderRadius: 999,
  fontWeight: 700,
  textTransform: 'none',
} as const

// Small tile behind an icon, tilted like the ones on the price list.
export const iconTileSx = (size: number) => ({
  width: size,
  height: size,
  boxSizing: 'border-box',
  borderRadius: size >= 30 ? '12px' : '7px',
  border: `${size >= 30 ? 2 : 1.5}px solid ${INK}`,
  transform: 'rotate(-4deg)',
  flexShrink: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: INK,
  bgcolor: ORANGE,
})

// The logo has a dark outline, so on the dark theme it sits on a cream tile.
export const logoSx = (size: number) => (theme: Theme) => ({
  width: size,
  height: size,
  boxSizing: 'border-box',
  flexShrink: 0,
  ...(!isLightTheme(theme) && {
    p: `${Math.round(size * 0.06)}px`,
    borderRadius: `${Math.round(size * 0.28)}px`,
    bgcolor: '#fef3e2',
  }),
})

export const copyToClipboard = async (text: string) => {
  try {
    await writeText(text)
  } catch {
    await navigator.clipboard.writeText(text)
  }
}

// Text colors for warning/error copy that keep WCAG AA contrast on cards.
export const toneTextColor = (theme: Theme, tone: 'warning' | 'error') =>
  isLightTheme(theme)
    ? tone === 'warning'
      ? '#a14400'
      : '#c0281f'
    : tone === 'warning'
      ? '#ffc861'
      : '#ff9b8c'
