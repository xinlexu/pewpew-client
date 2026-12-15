import { useCallback } from 'react'
import { getBaseConfig } from 'tauri-plugin-mihomo-api'

import { useProxySelection } from '@/hooks/use-proxy-selection'
import { useAppRefreshers } from '@/providers/app-data-context'
import { calcuProxies } from '@/services/cmds'
import delayManager from '@/services/delay'
import { resolvePewPewProxyGroup } from '@/utils/pewpew-client'
import { pickFastestRoute, selectionUsesAutoGroup } from '@/utils/route-health'

const ROUTE_TEST_TIMEOUT = 5000

export type FastestRouteResult =
  | { status: 'switched'; from: string; to: string; delay: number }
  // Every other route failed too: most likely the local network is down.
  | { status: 'allDown' }
  // No route list, or switching failed.
  | { status: 'unavailable' }

type Failover = {
  group: string
  route: string
  mode: string
  cancelled: () => boolean
}

export const useFastestRoute = () => {
  const { refreshProxy } = useAppRefreshers()
  const { selectRoute } = useProxySelection({
    onError: (error) => {
      console.error('[PewPew] 切换到最快线路失败:', error)
    },
  })

  return useCallback(
    async (failover?: Failover): Promise<FastestRouteResult> => {
      try {
        const [proxies, config] = await Promise.all([
          calcuProxies(),
          getBaseConfig(),
        ])
        const { group, options, currentName } = resolvePewPewProxyGroup(
          proxies,
          config.mode,
        )
        if (!group) return { status: 'unavailable' }
        if (
          failover &&
          (failover.cancelled() ||
            failover.route !== currentName ||
            failover.group !== group.name ||
            failover.mode !== config.mode?.toLowerCase() ||
            selectionUsesAutoGroup(proxies.records ?? {}, group.name))
        ) {
          return { status: 'unavailable' }
        }
        const candidates = options.filter(
          (option) => option.name !== currentName,
        )
        if (candidates.length === 0) return { status: 'unavailable' }

        await delayManager.checkListDelay(
          candidates.map((option) => option.name),
          group.name,
          ROUTE_TEST_TIMEOUT,
          10,
        )
        // A manual selection, disconnect or mode change supersedes an old test.
        const [latest, latestConfig] = await Promise.all([
          calcuProxies(),
          getBaseConfig(),
        ])
        const live = resolvePewPewProxyGroup(latest, latestConfig.mode)
        if (
          failover?.cancelled() ||
          config.mode !== latestConfig.mode ||
          config.tun?.enable !== latestConfig.tun?.enable ||
          live.group?.name !== group.name ||
          live.group.now !== group.now ||
          live.currentName !== currentName ||
          (failover && selectionUsesAutoGroup(latest.records ?? {}, group.name))
        ) {
          return { status: 'unavailable' }
        }
        const tested = new Set(candidates.map((option) => option.name))
        const best = pickFastestRoute(
          live.options.filter((option) => tested.has(option.name)),
          (option) => delayManager.getDelay(option.name, group.name),
          currentName,
          !!failover && !!config.tun?.enable,
        )
        if (!best) return { status: 'allDown' }

        const applied = await selectRoute(
          group.name,
          best.option.name,
          group.now,
          best.option.selectionPath,
        )
        return applied
          ? {
              status: 'switched',
              from: currentName,
              to: best.option.name,
              delay: best.delay,
            }
          : { status: 'unavailable' }
      } catch (error) {
        console.error('[PewPew] 查找最快线路失败:', error)
        return { status: 'unavailable' }
      } finally {
        refreshProxy().catch(() => {})
      }
    },
    [refreshProxy, selectRoute],
  )
}
