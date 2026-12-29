import { useQuery } from '@tanstack/react-query'
import { listen } from '@tauri-apps/api/event'
import { type ReactNode, useEffect, useMemo } from 'react'
import { getBaseConfig } from 'tauri-plugin-mihomo-api'

import { calcuProxies, getSystemProxy } from '@/services/cmds'

import { AppDataContext, RefreshersContext } from './app-data-context'

const CORE_QUERY = {
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
  staleTime: 1500,
  retry: 3,
  retryDelay: (attempt: number) => Math.min(200 * 2 ** attempt, 3000),
} as const

const PROXY_REFRESH_GAP = 800

export const AppDataProvider = ({ children }: { children: ReactNode }) => {
  // TanStack Query keeps each refetch function stable between renders.
  const {
    data: proxies,
    isPending: proxiesPending,
    refetch: refreshProxy,
  } = useQuery({
    queryKey: ['getProxies'],
    queryFn: calcuProxies,
    ...CORE_QUERY,
  })
  const {
    data: clashConfig,
    isPending: configPending,
    refetch: refreshClashConfig,
  } = useQuery({
    queryKey: ['getClashConfig'],
    queryFn: getBaseConfig,
    ...CORE_QUERY,
  })
  const { data: sysproxy, refetch: refreshSysproxy } = useQuery({
    queryKey: ['getSystemProxy'],
    queryFn: getSystemProxy,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    staleTime: 5000,
    retry: 2,
  })

  // The tray and the backend report route changes made outside the window.
  useEffect(() => {
    let last = 0
    const listener = listen('verge://refresh-proxy-config', () => {
      const now = Date.now()
      if (now - last <= PROXY_REFRESH_GAP) return
      last = now
      void refreshProxy()
    })
    return () => {
      listener
        .then((unlisten) => unlisten())
        .catch((error) =>
          console.warn('[AppDataProvider] 监听线路变化失败:', error),
        )
    }
  }, [refreshProxy])

  const isCoreDataPending = proxiesPending || configPending
  const data = useMemo(
    () => ({ proxies, clashConfig, sysproxy, isCoreDataPending }),
    [proxies, clashConfig, sysproxy, isCoreDataPending],
  )
  const refreshers = useMemo(
    () => ({
      refreshProxy,
      refreshClashConfig,
      refreshAll: () =>
        Promise.all([refreshProxy(), refreshClashConfig(), refreshSysproxy()]),
    }),
    [refreshProxy, refreshClashConfig, refreshSysproxy],
  )

  return (
    <AppDataContext value={data}>
      <RefreshersContext value={refreshers}>{children}</RefreshersContext>
    </AppDataContext>
  )
}
