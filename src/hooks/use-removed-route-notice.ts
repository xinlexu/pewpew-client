import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

import { notifyOutsideWindow } from '@/hooks/use-route-failover'
import { showNotice } from '@/services/notice-service'
import type { resolvePewPewProxyGroup } from '@/utils/pewpew-client'
import { selectionUsesAutoGroup } from '@/utils/route-health'

// Kept in storage because the update may happen while the page is not loaded.
const LAST_ROUTE_KEY = 'pewpew-last-route'
// The new profile and its routes do not reach the page in the same render;
// comparing them in between would report the old profile's route as removed.
const SETTLE_DELAY = 1000

type LastRoute = { profile: string; mode: string; name: string }

const readLastRoute = (): LastRoute | null => {
  try {
    return JSON.parse(localStorage.getItem(LAST_ROUTE_KEY) || 'null')
  } catch {
    return null
  }
}

const writeLastRoute = (route: LastRoute | null) => {
  try {
    localStorage.setItem(LAST_ROUTE_KEY, JSON.stringify(route))
  } catch {}
}

type RemovedRouteOptions = {
  // False while routes are being imported or updated.
  ready: boolean
  profile?: string
  mode?: string
  proxies: any
  routes: ReturnType<typeof resolvePewPewProxyGroup>
}

// On the first start after upgrading, storage has no route yet. Capture the
// live selection before an update can remove it, rather than waiting for the
// page's settled render. Keep an older missing route so its notice is not lost.
export const rememberRouteBeforeUpdate = ({
  profile,
  mode,
  proxies,
  routes: { group, options, currentName },
}: Omit<RemovedRouteOptions, 'ready'>) => {
  if (!profile || !mode || !group) return
  if (!options.some((option) => option.name === currentName)) return
  const last = readLastRoute()
  if (
    last?.profile === profile &&
    last.mode === mode &&
    !options.some((option) => option.name === last.name)
  )
    return
  writeLastRoute(
    selectionUsesAutoGroup(proxies?.records ?? {}, group.name)
      ? null
      : { profile, mode, name: currentName },
  )
}

// The core keeps the selected route across updates, except when the update no
// longer contains it: then the first entry of the group is used. Say so, or it
// looks as if the client had changed the route on its own.
export const useRemovedRouteNotice = ({
  ready,
  profile,
  mode,
  proxies,
  routes: { group, options, currentName },
}: RemovedRouteOptions) => {
  const { t } = useTranslation()

  useEffect(() => {
    if (!ready || !profile || !mode || !group) return undefined
    if (!options.some((option) => option.name === currentName)) return undefined

    const compare = () => {
      const last = readLastRoute()
      // Routes picked by an automatic group come and go; only the user's own
      // choice is worth a notice.
      writeLastRoute(
        selectionUsesAutoGroup(proxies?.records ?? {}, group.name)
          ? null
          : { profile, mode, name: currentName },
      )
      if (
        !last ||
        last.profile !== profile ||
        last.mode !== mode ||
        options.some((option) => option.name === last.name)
      )
        return

      const title = t('home.pewpew.route.removed', { name: last.name })
      const body = t('home.pewpew.route.removedNow', { name: currentName })
      showNotice.error(`${title} ${body}`)
      void notifyOutsideWindow(title, body)
    }
    const timer = window.setTimeout(compare, SETTLE_DELAY)
    return () => window.clearTimeout(timer)
  }, [ready, profile, mode, proxies, group, options, currentName, t])
}
