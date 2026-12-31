import { Box } from '@mui/material'

// Fills the window behind everything, the macOS title bar strip included.
export const Backdrop = () => (
  <Box
    aria-hidden
    sx={{
      position: 'fixed',
      inset: 0,
      zIndex: -1,
      pointerEvents: 'none',
      bgcolor: 'background.default',
      transition: 'background-color 240ms ease',
      '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
    }}
  />
)
