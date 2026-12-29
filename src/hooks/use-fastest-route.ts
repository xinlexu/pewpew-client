import { useCallback } from 'react'
import { getBaseConfig } from 'tauri-plugin-mihomo-api'

import { useProxySelection } from '@/hooks/use-proxy-selection'
import { useAppRefreshers } from '@/providers/app-data-context'
import { calcuProxies } from '@/services/cmds'
import delayManager from '@/services/delay'
import {
  type PewPewProxyOption,
  resolvePewPewProxyGroup,
} from '@/utils/pewpew-client'
import {
  isUsableDelay,
  pickFastestRoute,
  selectionUsesAutoGroup,
  splitByRegion,
} from '@/utils/route-health'

const ROUTE_TEST_TIMEOUT = 5000

type FoundRoute = {
  status: 'found'
  group: string
  groupNow?: string
  from: string
  option: PewPewProxyOption
  delay: number
}

type NoRoute =
  // Every other route failed too: most likely the local network is down.
  | { status: 'allDown' }
  // No route list, or switching failed.
  | { status: 'unavailable' }

type FastestRouteResult =
  | { status: 'switched'; from: string; to: string; delay: number }
  | NoRoute

// The route that stopped answering. `cancelled` tells whether the caller has
// lost interest, for example after disconnecting.
type FailedRoute = {
  group: string
  route: string
  mode: string
  cancelled: () => boolean
}

const readRoutes = async () => {
  const [proxies, config] = await Promise.all([calcuProxies(), getBaseConfig()])
  return {
    proxies,
    config,
    ...resolvePewPewProxyGroup(proxies, config.mode),
  }
}

type Routes = Awaited<ReturnType<typeof readRoutes>>

// A manual selection, disconnect or mode change supersedes an old failure.
const isSuperseded = (routes: Routes, failed: FailedRoute) =>
  failed.cancelled() ||
  failed.route !== routes.currentName ||
  failed.group !== routes.group?.name ||
  failed.mode !== routes.config.mode?.toLowerCase() ||
  selectionUsesAutoGroup(routes.proxies.records ?? {}, failed.group)

// Tests the other routes and returns the fastest. When replacing a failed
// route, routes in the same region are tried first: another country can break
// streaming and AI sites.
const findFastest = async (
  failed?: FailedRoute,
): Promise<FoundRoute | NoRoute> => {
  const start = await readRoutes()
  const { group, options, currentName, config } = start
  if (!group || (failed && isSuperseded(start, failed)))
    return { status: 'unavailable' }
  const candidates = options.filter((option) => option.name !== currentName)
  if (candidates.length === 0) return { status: 'unavailable' }

  const batches = failed ? splitByRegion(candidates, currentName) : [candidates]
  for (const batch of batches) {
    await delayManager.checkListDelay(
      batch.map((option) => option.name),
      group.name,
      ROUTE_TEST_TIMEOUT,
      10,
    )
    const live = await readRoutes()
    if (
      (failed && isSuperseded(live, failed)) ||
      config.mode !== live.config.mode ||
      config.tun?.enable !== live.config.tun?.enable ||
      live.group?.name !== group.name ||
      live.group.now !== group.now ||
      live.currentName !== currentName
    ) {
      return { status: 'unavailable' }
    }
    const tested = new Set(batch.map((option) => option.name))
    const best = pickFastestRoute(
      live.options.filter((option) => tested.has(option.name)),
      (option) => delayManager.getDelay(option.name, group.name),
      currentName,
      !!failed && !!config.tun?.enable,
    )
    if (best) {
      return {
        status: 'found',
        group: group.name,
        groupNow: group.now,
        from: currentName,
        option: best.option,
        delay: best.delay,
      }
    }
  }
  return { status: 'allDown' }
}

const useApplyRoute = () => {
  const { selectRoute } = useProxySelection({
    onError: (error) => {
      console.error('[PewPew] 切换线路失败:', error)
    },
  })

  return useCallback(
    async (found: FoundRoute): Promise<FastestRouteResult> => {
      const applied = await selectRoute({
        groupName: found.group,
        proxyName: found.option.name,
        previousProxy: found.groupNow,
        path: found.option.selectionPath,
      })
      return applied
        ? {
            status: 'switched',
            from: found.from,
            to: found.option.name,
            delay: found.delay,
          }
        : { status: 'unavailable' }
    },
    [selectRoute],
  )
}

export const useFastestRoute = () => {
  const { refreshProxy } = useAppRefreshers()
  const applyRoute = useApplyRoute()

  return useCallback(async (): Promise<FastestRouteResult> => {
    try {
      const found = await findFastest()
      return found.status === 'found' ? await applyRoute(found) : found
    } catch (error) {
      console.error('[PewPew] 查找最快线路失败:', error)
      return { status: 'unavailable' }
    } finally {
      refreshProxy().catch(() => {})
    }
  }, [applyRoute, refreshProxy])
}

// Finds a replacement for a failed route without switching to it, and switches
// once the user agrees.
export const useRouteReplacement = () => {
  const { refreshProxy } = useAppRefreshers()
  const applyRoute = useApplyRoute()

  const findReplacement = useCallback(
    async (failed: FailedRoute) => {
      try {
        return await findFastest(failed)
      } finally {
        refreshProxy().catch(() => {})
      }
    },
    [refreshProxy],
  )

  // The suggestion may be minutes old, so `to` is checked again first. If it
  // no longer answers, returns another route to ask about instead of switching.
  const switchTo = useCallback(
    async (
      failed: FailedRoute,
      to: string,
    ): Promise<FastestRouteResult | FoundRoute | { status: 'superseded' }> => {
      try {
        const { delay } = await delayManager.checkDelay(
          to,
          failed.group,
          ROUTE_TEST_TIMEOUT,
        )
        const live = await readRoutes()
        if (isSuperseded(live, failed)) return { status: 'superseded' }
        const option = live.options.find((item) => item.name === to)
        if (!option?.selectionPath?.length || !isUsableDelay(delay))
          return await findFastest(failed)
        return await applyRoute({
          status: 'found',
          group: failed.group,
          groupNow: live.group?.now,
          from: live.currentName,
          option,
          delay,
        })
      } catch (error) {
        console.error('[PewPew] 换线失败:', error)
        return { status: 'unavailable' }
      } finally {
        refreshProxy().catch(() => {})
      }
    },
    [applyRoute, refreshProxy],
  )

  return { findReplacement, switchTo }
}
