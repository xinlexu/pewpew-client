import { useMutation } from '@tanstack/react-query'
import { useRef } from 'react'
import {
  closeConnection,
  getConnections,
  selectNodeForGroup,
} from 'tauri-plugin-mihomo-api'

import { useProfiles } from '@/hooks/use-profiles'
import { useVerge } from '@/hooks/use-verge'
import { syncTrayProxySelection } from '@/services/cmds'
import { debugLog } from '@/utils/debug'
import type { PewPewRouteSelection } from '@/utils/pewpew-client'
import { applyRouteSelection } from '@/utils/route-selection'

const cleanupConnections = async (previousProxy: string) => {
  try {
    const { connections } = await getConnections()
    const cleanupPromises = (connections ?? [])
      .filter((conn) => conn.chains.includes(previousProxy))
      .map((conn) => closeConnection(conn.id))

    if (cleanupPromises.length > 0) {
      await Promise.allSettled(cleanupPromises)
      debugLog(`[ProxySelection] 清理了 ${cleanupPromises.length} 个连接`)
    }
  } catch (error) {
    console.warn('[ProxySelection] 连接清理失败:', error)
  }
}

type ProxySelectionOptions = {
  onSuccess?: () => void
  onError?: (error: unknown) => void
}

type ProxyChange = {
  groupName: string
  proxyName: string
  previousProxy?: string
  path?: PewPewRouteSelection[]
}

export const useProxySelection = ({
  onSuccess,
  onError,
}: ProxySelectionOptions = {}) => {
  const { current, patchCurrent } = useProfiles()
  const { verge } = useVerge()
  const pendingRef = useRef<ProxyChange | null>(null)
  const processingRef = useRef(false)

  // Remembers the choice in the profile, so it survives a restart.
  const save = (path: PewPewRouteSelection[]) => {
    if (!current) return
    const selected = [...(current.selected ?? [])]
    for (const { groupName: name, proxyName: now } of path) {
      const index = selected.findIndex((item) => item.name === name)
      if (index < 0) selected.push({ name, now })
      else selected[index] = { name, now }
    }
    patchCurrent({ selected }).catch((error) =>
      console.error('[ProxySelection] 保存代理选择失败:', error),
    )
  }

  const { mutateAsync: selectQueued } = useMutation({
    mutationKey: ['pewpewRoutes', 'selection'],
    scope: { id: 'pewpewRouteSelection' },
    mutationFn: async (change: ProxyChange): Promise<boolean> => {
      const { groupName, proxyName, previousProxy } = change
      const path = change.path ?? [{ groupName, proxyName, previousProxy }]
      const apply = () => applyRouteSelection(path, selectNodeForGroup)
      try {
        await apply().catch((error) => {
          console.error(
            `[ProxySelection] 代理切换失败: ${groupName} -> ${proxyName}`,
            error,
          )
          return apply()
        })
      } catch (error) {
        console.error(
          `[ProxySelection] 代理切换重试也失败: ${groupName} -> ${proxyName}`,
          error,
        )
        onError?.(error)
        return false
      }
      onSuccess?.()
      syncTrayProxySelection().catch((error) =>
        console.error('[ProxySelection] 托盘状态同步失败:', error),
      )
      save(path)
      if (verge?.auto_close_connection && previousProxy)
        setTimeout(() => cleanupConnections(previousProxy), 0)
      return true
    },
  })

  // Rapid clicks: only the latest choice waits behind the one being applied.
  const changeProxy = async (change: ProxyChange) => {
    pendingRef.current = change
    if (processingRef.current) return
    processingRef.current = true
    try {
      while (pendingRef.current) {
        const next = pendingRef.current
        pendingRef.current = null
        await selectQueued(next)
      }
    } finally {
      processingRef.current = false
    }
  }

  // Awaitable variant used when the UI must know the route is applied first.
  return { changeProxy, selectRoute: selectQueued }
}
