import { Paper, ThemeProvider } from '@mui/material'
import dayjs from 'dayjs'
import { useCallback, useEffect } from 'react'

import { BaseErrorBoundary } from '@/components/base/base-error-boundary'
import { Backdrop } from '@/components/layout/backdrop'
import { NoticeManager } from '@/components/layout/notice-manager'
import { Titlebar } from '@/components/layout/titlebar'
import { useI18n } from '@/hooks/use-i18n'
import { useVerge } from '@/hooks/use-verge'
import {
  getCachedClientLanguageMode,
  resolveClientLanguage,
} from '@/services/i18n'
import getSystem from '@/utils/get-system'

import { useCustomTheme } from './_layout/hooks/use-custom-theme'
import { useLayoutEvents } from './_layout/hooks/use-layout-events'
import { useLoadingOverlay } from './_layout/hooks/use-loading-overlay'
import { handleNoticeMessage } from './_layout/utils/notification-handlers'
import HomePage from './home'

import 'dayjs/locale/zh-cn'

const OS = getSystem()

const Layout = () => {
  const theme = useCustomTheme()
  const { verge } = useVerge()
  const { language } = verge ?? {}
  const { switchLanguage } = useI18n()

  useLoadingOverlay()

  const handleNotice = useCallback(([status, msg]: [string, string]) => {
    try {
      handleNoticeMessage(status, msg)
    } catch (error) {
      console.error('[通知处理] 失败:', error)
    }
  }, [])
  useLayoutEvents(handleNotice)

  useEffect(() => {
    const target = resolveClientLanguage(
      getCachedClientLanguageMode() ?? language,
    )
    dayjs.locale(target === 'zh' ? 'zh-cn' : 'en')
    void switchLanguage(target)
  }, [language, switchLanguage])

  return (
    <ThemeProvider theme={theme}>
      <NoticeManager />
      <Paper
        square
        elevation={0}
        className={`${OS} layout`}
        onContextMenu={(event) => {
          const { target } = event
          const allowsNativeContextMenu =
            target instanceof HTMLElement &&
            !!target.closest('input, textarea, [contenteditable="true"]')
          if (OS === 'windows' && !allowsNativeContextMenu)
            event.preventDefault()
        }}
        sx={[
          ({ palette }) => ({ bgcolor: palette.background.paper }),
          OS === 'linux' && { borderRadius: '8px' },
        ]}
      >
        <Backdrop />
        <Titlebar />
        <main className="the-content">
          <BaseErrorBoundary>
            <HomePage />
          </BaseErrorBoundary>
        </main>
      </Paper>
    </ThemeProvider>
  )
}

export default Layout
