import { Alert, Box, Button, Stack, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'

import { pillButtonSx } from '@/components/home/pewpew-ui'
import type { RouteAlert } from '@/hooks/use-route-failover'

interface RouteDownBannerProps {
  alert: RouteAlert
  switching: boolean
  disabled?: boolean
  onAccept: () => void
  onDismiss: () => void
}

// Asks whether to leave a route that stopped answering. Stays until answered,
// the route recovers, or another route is selected.
export const RouteDownBanner = ({
  alert,
  switching,
  disabled = false,
  onAccept,
  onDismiss,
}: RouteDownBannerProps) => {
  const { t } = useTranslation()

  return (
    <Alert
      severity="warning"
      sx={{
        mb: 2.5,
        borderRadius: '14px',
        '& .MuiAlert-message': { flex: 1, minWidth: 0 },
      }}
    >
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.5}
        sx={{
          alignItems: { xs: 'stretch', sm: 'center' },
          justifyContent: 'space-between',
        }}
      >
        <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
          <Typography sx={{ fontSize: 14, fontWeight: 700 }}>
            {t('home.pewpew.failover.title', { name: alert.from })}
          </Typography>
          <Typography sx={{ fontSize: 14 }}>
            {t(
              alert.crossRegion
                ? 'home.pewpew.failover.suggestOther'
                : 'home.pewpew.failover.suggest',
              { name: alert.to, delay: alert.delay },
            )}
          </Typography>
        </Box>
        <Stack
          direction="row"
          spacing={1}
          sx={{ flexShrink: 0, justifyContent: 'flex-end' }}
        >
          <Button
            size="small"
            color="inherit"
            disabled={switching}
            onClick={onDismiss}
            sx={pillButtonSx}
          >
            {t('home.pewpew.failover.dismiss')}
          </Button>
          <Button
            size="small"
            variant="contained"
            disabled={switching || disabled}
            onClick={onAccept}
            sx={[pillButtonSx, { px: 2 }]}
          >
            {t(
              switching
                ? 'home.pewpew.failover.switching'
                : 'home.pewpew.failover.accept',
            )}
          </Button>
        </Stack>
      </Stack>
    </Alert>
  )
}
