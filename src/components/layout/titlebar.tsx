import { Close, CropSquare, FilterNone, Minimize } from '@mui/icons-material'
import { Box, IconButton } from '@mui/material'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { type ReactNode, useEffect, useState } from 'react'

import getSystem from '@/utils/get-system'

const isMac = getSystem() === 'macos'

// Waits a moment so the button loses its hover style before the window hides.
const afterHover = (action: () => Promise<void>, ms: number) => () =>
  void new Promise((resolve) => setTimeout(resolve, ms)).then(action)

// Window buttons for systems where PewPew draws its own title bar.
export const Titlebar = () => {
  const [appWindow] = useState(getCurrentWindow)
  const [decorated, setDecorated] = useState<boolean | null>(null)
  const [maximized, setMaximized] = useState(false)

  useEffect(() => {
    void appWindow.isDecorated().then(setDecorated)
    void appWindow.setMinimizable?.(true)
  }, [appWindow])

  useEffect(() => {
    let timer = 0
    const listener = appWindow.onResized(() => {
      window.clearTimeout(timer)
      timer = window.setTimeout(
        () => void appWindow.isMaximized().then(setMaximized),
        300,
      )
    })
    return () => {
      window.clearTimeout(timer)
      listener
        .then((unlisten) => unlisten())
        .catch((err) => console.warn('[Titlebar] 清理监听器失败:', err))
    }
  }, [appWindow])

  // macOS draws only its three window buttons over the page (see
  // resolve/window.rs); this strip keeps the page clear of them.
  if (decorated !== false)
    return isMac ? (
      <div className="mac_titlebar" data-tauri-drag-region="true" />
    ) : null

  const toggleMaximize = async () => {
    const next = !(await appWindow.isMaximized())
    await (next ? appWindow.maximize() : appWindow.unmaximize())
    setMaximized(next)
  }
  const button = (icon: ReactNode, onClick: () => void, close = false) => (
    <IconButton
      size="small"
      onClick={onClick}
      sx={{
        fontSize: isMac ? 14 : 16,
        ...(close &&
          !isMac && { ':hover': { bgcolor: 'red', color: 'white' } }),
      }}
    >
      {icon}
    </IconButton>
  )
  const close = button(
    <Close fontSize="inherit" />,
    afterHover(() => appWindow.close(), 20),
    true,
  )
  const minimize = button(
    <Minimize fontSize="inherit" />,
    afterHover(() => appWindow.minimize(), 10),
  )

  return (
    <div className="the_titlebar">
      <div className="the_titlebar-drag-region" data-tauri-drag-region="true" />
      <Box
        sx={{
          display: 'flex',
          gap: 1,
          alignItems: 'center',
          '> button': { cursor: 'default' },
        }}
      >
        {isMac && close}
        {minimize}
        {button(
          maximized ? (
            <FilterNone fontSize="inherit" />
          ) : (
            <CropSquare fontSize="inherit" />
          ),
          () => void toggleMaximize(),
        )}
        {!isMac && close}
      </Box>
    </div>
  )
}
