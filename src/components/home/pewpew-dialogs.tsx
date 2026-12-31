import {
  BuildRounded,
  CheckRounded,
  CloseRounded,
  ContentCopyRounded,
  WarningAmberRounded,
} from '@mui/icons-material'
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Link,
  Stack,
  Switch,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
  alpha,
  keyframes,
} from '@mui/material'
import type { Theme } from '@mui/material/styles'
import { useQuery } from '@tanstack/react-query'
import { getVersion } from '@tauri-apps/api/app'
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import pewpewLogo from '@/assets/pewpew-logo.svg'
import wechatQr from '@/assets/pewpew-wechat-qr.png'
import {
  PEWPEW_WECHAT_ID,
  WECHAT_GREEN,
  copyToClipboard,
  dialogBackdropSx,
  dialogPaperSx,
  hairlineColor,
  insetColor,
  lineColor,
  isLightTheme,
  pillButtonSx,
  reducedMotion,
  segmentedControlSx,
  INK,
  ORANGE,
  solidEdge,
  logoSx,
} from '@/components/home/pewpew-ui'
import { UpdateStatus } from '@/components/home/pewpew-update'
import { useI18n } from '@/hooks/use-i18n'
import { useVerge } from '@/hooks/use-verge'
import type { ClientLanguageMode } from '@/services/i18n'
import { getCachedClientLanguageMode } from '@/services/i18n'
import { showNotice } from '@/services/notice-service'

type PreferencePatch = Pick<
  IVergeConfig,
  | 'theme_mode'
  | 'enable_auto_launch'
  | 'enable_silent_start'
  | 'auto_close_connection'
>

const DialogHeader = ({
  title,
  closeLabel,
  onClose,
}: {
  title: string
  closeLabel: string
  onClose: () => void
}) => (
  <DialogTitle sx={{ pr: 7, fontWeight: 800 }}>
    {title}
    <IconButton
      aria-label={closeLabel}
      onClick={onClose}
      sx={{ position: 'absolute', right: 14, top: 12 }}
    >
      <CloseRounded />
    </IconButton>
  </DialogTitle>
)

export const PreferencesDialog = ({
  autoUpdateRoutesOnStartup,
  routeAlertEnabled,
  onRouteAlertChange,
  open,
  onClose,
  onAutoUpdateRoutesOnStartupChange,
  onCopyDiagnostics,
  onRepairNetwork,
  repairingNetwork,
}: {
  autoUpdateRoutesOnStartup: boolean
  routeAlertEnabled: boolean
  onRouteAlertChange: (enabled: boolean) => void
  open: boolean
  onClose: () => void
  onAutoUpdateRoutesOnStartupChange: (enabled: boolean) => void
  onCopyDiagnostics: () => Promise<void>
  onRepairNetwork: () => Promise<void>
  repairingNetwork: boolean
}) => {
  const { t } = useTranslation()
  const { verge, mutateVerge, patchVerge } = useVerge()
  const { switchClientLanguageMode, isLoading: languageLoading } = useI18n()
  const [languageMode, setLanguageMode] = useState<ClientLanguageMode>(
    () => getCachedClientLanguageMode() ?? 'system',
  )
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (open) {
      queueMicrotask(() =>
        setLanguageMode(getCachedClientLanguageMode() ?? 'system'),
      )
    }
  }, [open])

  const updatePreference = async (patch: Partial<PreferencePatch>) => {
    setSaving(true)
    mutateVerge((prev) => (prev ? { ...prev, ...patch } : prev), false)

    try {
      await patchVerge(patch)
    } catch (error) {
      console.error('[PewPew] 偏好设置保存失败:', error)
      showNotice.error(t('home.pewpew.preferences.saveFailed'))
      mutateVerge()
    } finally {
      setSaving(false)
    }
  }

  const handleThemeModeChange = (_event: unknown, value: string | null) => {
    if (!value) return
    void updatePreference({
      theme_mode: value as NonNullable<IVergeConfig['theme_mode']>,
    })
  }

  const handleLanguageModeChange = async (
    _event: unknown,
    value: ClientLanguageMode | null,
  ) => {
    if (!value) return
    const previous = languageMode
    setLanguageMode(value)

    try {
      await switchClientLanguageMode(value)
    } catch {
      setLanguageMode(previous)
      showNotice.error(t('home.pewpew.preferences.saveFailed'))
    }
  }

  const preferenceDisabled = saving || languageLoading
  const themeMode = verge?.theme_mode ?? 'system'

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      className="pewpew-dialog"
      slotProps={{
        paper: { sx: dialogPaperSx },
        backdrop: { sx: dialogBackdropSx },
      }}
    >
      <DialogHeader
        title={t('home.pewpew.preferences.title')}
        closeLabel={t('home.pewpew.about.close')}
        onClose={onClose}
      />
      <DialogContent dividers sx={{ px: { xs: 2, sm: 3 } }}>
        <Stack spacing={2.25}>
          <PreferenceSection title={t('home.pewpew.preferences.appearance')}>
            <ToggleButtonGroup
              exclusive
              fullWidth
              size="small"
              value={themeMode}
              onChange={handleThemeModeChange}
              disabled={preferenceDisabled}
              aria-label={t('home.pewpew.preferences.appearance')}
              sx={segmentedControlSx}
            >
              <ToggleButton value="system">
                {t('home.pewpew.preferences.followSystem')}
              </ToggleButton>
              <ToggleButton value="light">
                {t('home.pewpew.preferences.light')}
              </ToggleButton>
              <ToggleButton value="dark">
                {t('home.pewpew.preferences.dark')}
              </ToggleButton>
            </ToggleButtonGroup>
          </PreferenceSection>

          <PreferenceSection title={t('home.pewpew.preferences.language')}>
            <ToggleButtonGroup
              exclusive
              fullWidth
              size="small"
              value={languageMode}
              onChange={handleLanguageModeChange}
              disabled={preferenceDisabled}
              aria-label={t('home.pewpew.preferences.language')}
              sx={segmentedControlSx}
            >
              <ToggleButton value="system">
                {t('home.pewpew.preferences.followSystem')}
              </ToggleButton>
              <ToggleButton value="zh-CN" lang="zh-CN">
                简体中文
              </ToggleButton>
              <ToggleButton value="en-US" lang="en">
                English
              </ToggleButton>
            </ToggleButtonGroup>
          </PreferenceSection>

          <PreferenceSection title={t('home.pewpew.preferences.startup')}>
            <Stack spacing={0.25}>
              <PreferenceSwitch
                label={t('home.pewpew.preferences.autoLaunch')}
                checked={verge?.enable_auto_launch ?? false}
                disabled={preferenceDisabled}
                onChange={(checked) =>
                  void updatePreference({ enable_auto_launch: checked })
                }
              />
              <PreferenceSwitch
                label={t('home.pewpew.preferences.silentStart')}
                checked={verge?.enable_silent_start ?? false}
                disabled={preferenceDisabled}
                onChange={(checked) =>
                  void updatePreference({ enable_silent_start: checked })
                }
              />
              <PreferenceSwitch
                label={t('home.pewpew.preferences.autoUpdateRoutesOnStartup')}
                checked={autoUpdateRoutesOnStartup}
                disabled={preferenceDisabled}
                onChange={onAutoUpdateRoutesOnStartupChange}
              />
              <Typography
                variant="caption"
                color="text.secondary"
                component="p"
                sx={{ pt: 0.5, lineHeight: 1.5 }}
              >
                {t('home.pewpew.preferences.restoreHint')}
              </Typography>
            </Stack>
          </PreferenceSection>

          <PreferenceSection title={t('home.pewpew.preferences.connection')}>
            <PreferenceSwitch
              label={t('home.pewpew.preferences.routeAlert')}
              description={t('home.pewpew.preferences.routeAlertHint')}
              checked={routeAlertEnabled}
              disabled={preferenceDisabled}
              onChange={onRouteAlertChange}
            />
            <PreferenceSwitch
              label={t('home.pewpew.preferences.autoCloseConnections')}
              description={t(
                'home.pewpew.preferences.autoCloseConnectionsHint',
              )}
              checked={verge?.auto_close_connection ?? true}
              disabled={preferenceDisabled}
              onChange={(checked) =>
                void updatePreference({ auto_close_connection: checked })
              }
            />
          </PreferenceSection>
        </Stack>
      </DialogContent>
      <DialogActions
        sx={{ px: { xs: 2, sm: 3 }, py: 2, gap: 1, flexWrap: 'wrap' }}
      >
        <Button
          variant="outlined"
          onClick={() => void onRepairNetwork().catch(() => {})}
          disabled={preferenceDisabled || repairingNetwork}
          startIcon={<BuildRounded />}
          sx={pillButtonSx}
        >
          {t('home.pewpew.connectionStatus.repairNetwork')}
        </Button>
        <Button
          variant="text"
          onClick={() => void onCopyDiagnostics()}
          startIcon={<ContentCopyRounded />}
          sx={{ ...pillButtonSx, mr: 'auto', ml: '0 !important' }}
        >
          {t('home.pewpew.diagnostics.copy')}
        </Button>
        <Button
          variant="outlined"
          onClick={onClose}
          sx={{ ...pillButtonSx, ml: '0 !important' }}
        >
          {t('home.pewpew.about.close')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

const PreferenceSection = ({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) => {
  return (
    <Stack spacing={1}>
      <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
        {title}
      </Typography>
      {children}
    </Stack>
  )
}

const PreferenceSwitch = ({
  label,
  description,
  checked,
  disabled,
  onChange,
}: {
  label: string
  description?: string
  checked: boolean
  disabled: boolean
  onChange: (checked: boolean) => void
}) => {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1fr) auto',
        gap: 2,
        alignItems: 'center',
        minHeight: 42,
        minWidth: 0,
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography
          variant="body2"
          sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}
        >
          {label}
        </Typography>
        {description && (
          <Typography
            variant="caption"
            color="text.secondary"
            component="p"
            sx={{ lineHeight: 1.45 }}
          >
            {description}
          </Typography>
        )}
      </Box>
      <Switch
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        slotProps={{ input: { 'aria-label': label } }}
        sx={pewpewSwitchSx}
      />
    </Box>
  )
}

const pewpewSwitchSx = (theme: Theme) => ({
  width: 48,
  height: 30,
  p: 0.75,
  flexShrink: 0,
  '& .MuiSwitch-switchBase': {
    p: 0.75,
    transitionDuration: '220ms',
    '&.Mui-checked': {
      transform: 'translateX(18px)',
      color: '#fff',
      '& + .MuiSwitch-track': {
        bgcolor: ORANGE,
        opacity: 1,
      },
    },
    '&.Mui-disabled': {
      color: theme.palette.mode === 'light' ? '#fbf3e8' : '#8a7462',
      '& + .MuiSwitch-track': {
        opacity: 1,
        bgcolor: hairlineColor(theme),
      },
    },
  },
  '& .MuiSwitch-thumb': {
    width: 18,
    height: 18,
    bgcolor: '#fff',
    border: `1.5px solid ${INK}`,
    boxSizing: 'border-box',
  },
  '& .MuiSwitch-track': {
    borderRadius: 999,
    opacity: 1,
    boxSizing: 'border-box',
    border: `1.5px solid ${isLightTheme(theme) ? '#b89873' : '#b08a66'}`,
    bgcolor: isLightTheme(theme) ? '#eadac5' : '#4d392b',
  },
})

export const AboutDialog = ({
  open,
  onClose,
  onOpenWechat,
  onOpenUpdate,
}: {
  open: boolean
  onClose: () => void
  onOpenWechat: () => void
  onOpenUpdate: () => void
}) => {
  const { t } = useTranslation()
  const { data: version } = useQuery({
    queryKey: ['pewpewAppVersion'],
    queryFn: () => getVersion(),
    staleTime: Infinity,
    enabled: open,
  })

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      className="pewpew-dialog"
      slotProps={{
        paper: { sx: dialogPaperSx },
        backdrop: { sx: dialogBackdropSx },
      }}
    >
      <DialogHeader
        title={t('home.pewpew.about.title')}
        closeLabel={t('home.pewpew.about.close')}
        onClose={onClose}
      />
      <DialogContent dividers sx={{ px: { xs: 2, sm: 3 } }}>
        <Stack spacing={2.25}>
          <Stack direction="row" spacing={1.75} sx={{ alignItems: 'center' }}>
            <Box component="img" src={pewpewLogo} alt="" sx={logoSx(68)} />
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                {t('home.pewpew.about.clientName')}
              </Typography>
              {version && (
                <Typography variant="body2" color="text.secondary">
                  {t('home.pewpew.about.version', { version })}
                </Typography>
              )}
            </Box>
          </Stack>

          <UpdateStatus onOpenUpdate={onOpenUpdate} />

          <Typography variant="body2" color="text.secondary">
            {t('home.pewpew.about.description')}
          </Typography>

          <Divider />

          <Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 0.5 }}>
              {t('home.pewpew.about.licenseTitle')}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {t('home.pewpew.about.license')}
            </Typography>
          </Box>

          <Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 0.5 }}>
              {t('home.pewpew.about.credits')}
            </Typography>
            <Stack spacing={0.5}>
              <Link
                href="https://github.com/clash-verge-rev/clash-verge-rev"
                target="_blank"
                rel="noreferrer"
                underline="hover"
              >
                Clash Verge Rev
              </Link>
              <Link
                href="https://github.com/MetaCubeX/mihomo"
                target="_blank"
                rel="noreferrer"
                underline="hover"
              >
                mihomo / Clash.Meta
              </Link>
              <Link
                href="https://tauri.app/"
                target="_blank"
                rel="noreferrer"
                underline="hover"
              >
                Tauri
              </Link>
            </Stack>
          </Box>

          <Stack
            direction="row"
            spacing={1}
            sx={(theme) => ({
              alignItems: 'center',
              justifyContent: 'space-between',
              borderRadius: '14px',
              px: 1.5,
              py: 1,
              bgcolor: insetColor(theme),
            })}
          >
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {t('home.pewpew.about.support')}
            </Typography>
            <Button size="small" onClick={onOpenWechat} sx={pillButtonSx}>
              {t('home.pewpew.support.wechatTitle')}
            </Button>
          </Stack>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button variant="outlined" onClick={onClose} sx={pillButtonSx}>
          {t('home.pewpew.about.close')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

const qrIn = keyframes`
  from { opacity: 0; transform: scale(0.94); }
  to { opacity: 1; transform: none; }
`

// Says "copied" for a moment in place of its label.
const CopyButton = ({
  label,
  copy,
  variant = 'text',
}: {
  label: string
  variant?: 'text' | 'contained'
  // Resolves false when nothing was copied.
  copy: () => Promise<boolean>
}) => {
  const { t } = useTranslation()
  const [copied, setCopied] = useState(false)
  const timerRef = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timerRef.current), [])

  const handleClick = async () => {
    if (!(await copy())) {
      showNotice.error(t('home.pewpew.diagnostics.copyFailed'))
      return
    }
    setCopied(true)
    window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => setCopied(false), 1800)
  }

  return (
    <Button
      size="small"
      variant={variant}
      onClick={() => void handleClick()}
      startIcon={copied ? <CheckRounded /> : <ContentCopyRounded />}
      aria-live="polite"
      sx={{
        ...pillButtonSx,
        px: 1.5,
        ...(copied && variant === 'text' && { color: 'success.main' }),
      }}
    >
      {copied ? t('home.pewpew.support.copied') : label}
    </Button>
  )
}

// The one place to reach support: the WeChat QR code, and the diagnostics to
// paste into the chat when something is wrong.
export const SupportDialog = ({
  open,
  onClose,
  copyDiagnostics,
}: {
  open: boolean
  onClose: () => void
  copyDiagnostics: () => Promise<boolean>
}) => {
  const { t } = useTranslation()

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      className="pewpew-dialog"
      slotProps={{
        paper: { sx: dialogPaperSx },
        backdrop: { sx: dialogBackdropSx },
      }}
    >
      <DialogHeader
        title={t('home.pewpew.support.title')}
        closeLabel={t('home.pewpew.about.close')}
        onClose={onClose}
      />
      <DialogContent sx={{ px: { xs: 2, sm: 3 }, pb: 3 }}>
        <Stack spacing={2} sx={{ alignItems: 'center' }}>
          <Box
            sx={(theme) => ({
              p: 1.25,
              borderRadius: '20px',
              // Scanners need dark modules on white, in both themes.
              bgcolor: '#ffffff',
              border: `2.5px solid ${lineColor(theme)}`,
              boxShadow: solidEdge(theme, 4),
              animation: `${qrIn} 320ms cubic-bezier(0.2, 0.8, 0.2, 1) both`,
              [reducedMotion]: { animation: 'none' },
            })}
          >
            <Box
              component="img"
              src={wechatQr}
              alt={t('home.pewpew.support.scanHint')}
              sx={{ width: 196, height: 196, display: 'block' }}
            />
          </Box>
          <Typography variant="body2" color="text.secondary">
            {t('home.pewpew.support.scanHint')}
          </Typography>
          <Stack
            direction="row"
            spacing={1}
            sx={(theme) => ({
              alignItems: 'center',
              borderRadius: 999,
              pl: 1.5,
              pr: 0.5,
              py: 0.25,
              bgcolor: alpha(WECHAT_GREEN, isLightTheme(theme) ? 0.08 : 0.12),
            })}
          >
            <Typography variant="body2" sx={{ fontWeight: 700 }}>
              {t('home.pewpew.support.wechatId', { id: PEWPEW_WECHAT_ID })}
            </Typography>
            <CopyButton
              label={t('home.pewpew.support.copyId')}
              copy={() =>
                copyToClipboard(PEWPEW_WECHAT_ID).then(
                  () => true,
                  () => false,
                )
              }
            />
          </Stack>
          <Divider flexItem />
          <Stack spacing={1} sx={{ alignItems: 'center', textAlign: 'center' }}>
            <Typography component="h3" sx={{ fontWeight: 800 }}>
              {t('home.pewpew.support.problem')}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {t('home.pewpew.support.problemHint')}
            </Typography>
            <CopyButton
              variant="contained"
              label={t('home.pewpew.diagnostics.copy')}
              copy={copyDiagnostics}
            />
          </Stack>
        </Stack>
      </DialogContent>
    </Dialog>
  )
}

export type ConflictPrompt = {
  apps: string[]
  busyPort: number | null
}

// Asks before connecting while another proxy app runs or the port is taken.
export const ConflictDialog = ({
  open,
  conflict,
  onCancel,
  onConfirm,
}: {
  open: boolean
  conflict: ConflictPrompt | null
  onCancel: () => void
  onConfirm: () => void
}) => {
  const { t, i18n } = useTranslation()
  const apps = conflict?.apps.length
    ? new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format(
        conflict.apps,
      )
    : ''

  return (
    <Dialog
      open={open}
      onClose={onCancel}
      maxWidth="xs"
      fullWidth
      className="pewpew-dialog"
      slotProps={{
        paper: { sx: dialogPaperSx },
        backdrop: { sx: dialogBackdropSx },
      }}
    >
      <DialogTitle
        sx={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: 1 }}
      >
        <WarningAmberRounded sx={{ color: 'warning.main' }} />
        {t('home.pewpew.conflict.title')}
      </DialogTitle>
      <DialogContent>
        <Stack spacing={1.25}>
          {apps && (
            <Typography variant="body2" sx={{ lineHeight: 1.7 }}>
              {t('home.pewpew.conflict.apps', { apps })}
            </Typography>
          )}
          {conflict?.busyPort && (
            <Typography variant="body2" sx={{ lineHeight: 1.7 }}>
              {t('home.pewpew.conflict.port', { port: conflict.busyPort })}
            </Typography>
          )}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onCancel} sx={pillButtonSx}>
          {t('shared.actions.cancel')}
        </Button>
        <Button variant="contained" onClick={onConfirm} sx={pillButtonSx}>
          {t(
            conflict?.busyPort
              ? 'home.pewpew.conflict.switchAndConnect'
              : 'home.pewpew.conflict.continue',
          )}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
