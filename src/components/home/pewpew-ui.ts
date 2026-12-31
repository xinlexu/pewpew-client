import { alpha, keyframes, type Theme } from '@mui/material'
import { writeText } from '@tauri-apps/plugin-clipboard-manager'

// PewPew look, taken from the cat-in-a-cloud logo and the price list: cream
// paper, dark brown ink outlines with a solid lower edge, and an orange accent.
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

// Outline of the main surfaces and buttons. Ink disappears on the dark theme,
// so the line is lighter than the card there.
export const lineColor = (theme: Theme) =>
  isLightTheme(theme) ? INK : '#94704f'

// Quiet outline for what sits inside a card or comes second.
export const softLineColor = (theme: Theme) =>
  isLightTheme(theme) ? '#dcc3a4' : '#755940'

export const hairlineColor = (theme: Theme) =>
  isLightTheme(theme) ? '#ecdcc6' : '#574232'

const cardColor = (theme: Theme) =>
  isLightTheme(theme) ? '#ffffff' : '#33241a'

// Dialogs and menus sit one step above the cards.
const raisedColor = (theme: Theme) =>
  isLightTheme(theme) ? '#ffffff' : '#3e2d21'

// Tinted fill for tracks and panels inside a card.
export const insetColor = (theme: Theme) =>
  isLightTheme(theme) ? '#fff6e9' : '#261a12'

// Secondary copy that sits close to a headline (status detail, values).
export const strongMutedColor = (theme: Theme) =>
  isLightTheme(theme) ? '#5f4636' : '#e6d3c0'

// The solid lower edge. The global theme resets `box-shadow` and `outline`
// with `!important`, so PewPew surfaces opt back in explicitly.
export const solidEdge = (theme: Theme, height: number) =>
  `0 ${height}px 0 ${lineColor(theme)} !important`

export const surfaceSx =
  (variant: 'primary' | 'secondary' = 'secondary') =>
  (theme: Theme) => ({
    position: 'relative' as const,
    boxSizing: 'border-box' as const,
    ...(variant === 'primary'
      ? {
          borderRadius: '24px',
          bgcolor: cardColor(theme),
          border: `2.5px solid ${lineColor(theme)}`,
          boxShadow: solidEdge(theme, 5),
        }
      : {
          borderRadius: '20px',
          bgcolor: isLightTheme(theme) ? '#fffaf2' : '#2a1d15',
          border: `1.5px solid ${softLineColor(theme)}`,
        }),
  })

// Panel nested inside a card (account summary).
export const insetPanelSx = (theme: Theme) => ({
  borderRadius: '16px',
  bgcolor: insetColor(theme),
  border: `1.5px solid ${hairlineColor(theme)}`,
})

// Outlined input root (route select, subscription link).
export const fieldSx = (theme: Theme) => ({
  borderRadius: '14px',
  bgcolor: isLightTheme(theme) ? '#ffffff' : '#261a12',
  '& .MuiOutlinedInput-notchedOutline': {
    borderWidth: '1.5px',
    borderColor: softLineColor(theme),
    transition: 'border-color 160ms ease',
  },
  '&:hover:not(.Mui-disabled):not(.Mui-focused) .MuiOutlinedInput-notchedOutline':
    { borderColor: brandColor(theme) },
  '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
    borderColor: brandColor(theme),
    borderWidth: '2px',
  },
})

// Popover paper for menus such as the route list.
export const menuPaperSx = (theme: Theme) => ({
  mt: 0.75,
  borderRadius: '16px',
  backgroundImage: 'none',
  bgcolor: raisedColor(theme),
  border: '2px solid',
  // The global theme forces paper border colors with !important.
  '&.MuiPaper-root': { borderColor: `${lineColor(theme)} !important` },
  boxShadow: solidEdge(theme, 4),
  '& .MuiMenuItem-root': {
    mx: 0.75,
    borderRadius: '10px',
  },
  '& .MuiMenuItem-root.Mui-selected': {
    bgcolor: alpha(ORANGE, isLightTheme(theme) ? 0.28 : 0.18),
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
  border: `1.5px solid ${softLineColor(theme)}`,
  '& .MuiToggleButtonGroup-grouped': {
    m: 0,
    border: '1.5px solid transparent',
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
    '&:hover': { bgcolor: alpha(ORANGE, 0.16) },
    '&.Mui-selected, &.Mui-selected:hover': {
      color: theme.palette.text.primary,
      bgcolor: isLightTheme(theme) ? '#ffdfb5' : '#7a5232',
      borderColor: isLightTheme(theme) ? INK : '#d79a58',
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
  border: '2.5px solid',
  // The global theme forces dialog backgrounds and paper borders.
  '&.MuiDialog-paper': {
    backgroundColor: `${raisedColor(theme)} !important`,
  },
  '&.MuiPaper-root': { borderColor: `${lineColor(theme)} !important` },
  boxShadow: solidEdge(theme, 6),
})

export const dialogBackdropSx = (theme: Theme) => ({
  bgcolor: isLightTheme(theme)
    ? 'rgba(58, 37, 23, 0.42)'
    : 'rgba(10, 5, 2, 0.66)',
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
