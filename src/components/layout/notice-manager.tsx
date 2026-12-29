import { Alert, Box } from '@mui/material'
import { useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'

import {
  getSnapshotNotices,
  hideNotice,
  showNotice,
  subscribeNotices,
} from '@/services/notice-service'

// Bottom right, so notices never cover the header buttons.
export const NoticeManager = () => {
  const { t } = useTranslation()
  const notices = useSyncExternalStore(subscribeNotices, getSnapshotNotices)

  // Right-click copies the text, for sending it to support.
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      showNotice.success(t('shared.feedback.notifications.common.copySuccess'))
    } catch (error) {
      console.warn('[NoticeManager] copy to clipboard failed:', error)
    }
  }

  return (
    <Box
      sx={{
        position: 'fixed',
        bottom: 20,
        right: 20,
        zIndex: 1500,
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        maxWidth: 360,
      }}
    >
      {notices.map(({ id, type, message }) => (
        <Alert
          key={id}
          severity={type}
          variant="filled"
          onClose={() => hideNotice(id)}
          onContextMenu={(event) => {
            event.preventDefault()
            event.stopPropagation()
            void copy(message)
          }}
        >
          {message}
        </Alert>
      ))}
    </Box>
  )
}
