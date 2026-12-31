import { Box } from '@mui/material'

import { useThemeMode } from '@/services/states'

// Blurred color fields (blue, violet, mint) that the glass cards sit on.
const FIELDS = {
  light: [
    'radial-gradient(58% 66% at 6% 2%, rgba(147, 197, 253, 0.9), rgba(147, 197, 253, 0) 72%)',
    'radial-gradient(50% 60% at 100% 36%, rgba(196, 181, 253, 0.78), rgba(196, 181, 253, 0) 72%)',
    'radial-gradient(54% 50% at 42% 106%, rgba(153, 246, 228, 0.78), rgba(153, 246, 228, 0) 72%)',
    '#eef3fb',
  ].join(', '),
  dark: [
    'radial-gradient(58% 66% at 6% 2%, rgba(37, 99, 235, 0.5), rgba(37, 99, 235, 0) 72%)',
    'radial-gradient(50% 60% at 100% 36%, rgba(124, 58, 237, 0.38), rgba(124, 58, 237, 0) 72%)',
    'radial-gradient(54% 50% at 42% 106%, rgba(13, 148, 136, 0.38), rgba(13, 148, 136, 0) 72%)',
    '#0b1020',
  ].join(', '),
}

// Fills the window behind everything, the macOS title bar strip included. The
// dark fields fade in and out over the light ones.
export const Backdrop = () => {
  const dark = useThemeMode() === 'dark'
  return (['light', 'dark'] as const).map((shade) => (
    <Box
      key={shade}
      aria-hidden
      sx={{
        position: 'fixed',
        inset: 0,
        zIndex: -1,
        pointerEvents: 'none',
        background: FIELDS[shade],
        opacity: shade === 'light' || dark ? 1 : 0,
        transition: 'opacity 320ms ease',
        '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
      }}
    />
  ))
}
