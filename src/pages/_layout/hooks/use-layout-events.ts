import { listen } from '@tauri-apps/api/event'
import { getCurrentWebviewWindow } from '@tauri-apps/api/webviewWindow'
import { useEffect } from 'react'

import { queryClient } from '@/services/query-client'

const revalidate = (keys: readonly string[]) =>
  keys.forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }))

export const useLayoutEvents = (
  handleNotice: (payload: [string, string]) => void,
) => {
  useEffect(() => {
    const appWindow = getCurrentWebviewWindow()
    const listeners = [
      listen('verge://refresh-clash-config', () =>
        revalidate(['getProxies', 'getClashConfig']),
      ),
      listen('verge://refresh-verge-config', () =>
        revalidate(['getVergeConfig', 'getSystemProxy', 'getAutotemProxy']),
      ),
      listen<[string, string]>('verge://notice-message', ({ payload }) =>
        handleNotice(payload),
      ),
      listen('verge://hide-window', () => appWindow.hide()),
      listen('verge://show-window', () => appWindow.show()),
    ]
    return () => {
      for (const listener of listeners) {
        listener
          .then((unlisten) => unlisten())
          .catch((error) =>
            console.error('[Event Listener] Registration failed:', error),
          )
      }
    }
  }, [handleNotice])
}
