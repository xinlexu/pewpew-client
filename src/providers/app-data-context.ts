import { type Context, createContext, use } from 'react'
import type { BaseConfig } from 'tauri-plugin-mihomo-api'

import type { calcuProxies, getSystemProxy } from '@/services/cmds'

type Refresh = () => Promise<unknown>

type AppRefreshers = {
  refreshProxy: Refresh
  refreshClashConfig: Refresh
  refreshAll: Refresh
}

type AppData = {
  proxies: Awaited<ReturnType<typeof calcuProxies>> | undefined
  clashConfig: BaseConfig | undefined
  sysproxy: Awaited<ReturnType<typeof getSystemProxy>> | undefined
  isCoreDataPending: boolean
}

export const AppDataContext = createContext<AppData | null>(null)
export const RefreshersContext = createContext<AppRefreshers | null>(null)

const useCtx = <T>(context: Context<T | null>): T => {
  const value = use(context)
  if (!value) throw new Error('App data must be used within AppDataProvider')
  return value
}

export const useAppData = () => useCtx(AppDataContext)
export const useAppRefreshers = () => useCtx(RefreshersContext)
