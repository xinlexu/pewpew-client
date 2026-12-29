import { invoke } from '@tauri-apps/api/core'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { delayProxyByName, getBaseConfig } from 'tauri-plugin-mihomo-api'

import { useRouteReplacement } from '@/hooks/use-fastest-route'
import { useRoutesBusy } from '@/hooks/use-route-guard'
import { calcuProxies } from '@/services/cmds'
import delayManager from '@/services/delay'
import { showNotice } from '@/services/notice-service'
import { resolvePewPewProxyGroup } from '@/utils/pewpew-client'
import {
  isUsableDelay,
  routeRegion,
  selectionUsesAutoGroup,
} from '@/utils/route-health'

// How often the current route is checked while connected, and how long to
// wait before confirming a failure. The user is asked about a dead route
// within about CHECK_INTERVAL + CONFIRM_DELAY.
const CHECK_INTERVAL = 30_000
const CONFIRM_DELAY = 5_000
const ALL_DOWN_NOTICE_GAP = 10 * 60_000
const PROBE_TIMEOUT = 5000

// Not the 0.1.7 "switch automatically" key: turning that off meant "don't
// change my route", which is now always the case.
const ROUTE_ALERT_KEY = 'pewpew-route-down-alert'

export const readRouteAlertEnabled = () => {
  try {
    return localStorage.getItem(ROUTE_ALERT_KEY) !== 'false'
  } catch {
    return true
  }
}

export const writeRouteAlertEnabled = (enabled: boolean) => {
  try {
    localStorage.setItem(ROUTE_ALERT_KEY, String(enabled))
  } catch {}
}

export type RouteAlert = {
  group: string
  mode: string
  // The route that stopped answering and the one suggested instead.
  from: string
  to: string
  delay: number
  // Nothing in the failed route's region answered.
  crossRegion: boolean
}

const probe = async (name: string, url: string) => {
  try {
    const result = await delayProxyByName(name, url, PROBE_TIMEOUT)
    return result.delay
  } catch {
    return 0
  }
}

const wait = (ms: number) =>
  new Promise<void>((resolve) => window.setTimeout(resolve, ms))

const toAlert = (
  found: {
    group: string
    from: string
    option: { name: string }
    delay: number
  },
  mode: string,
): RouteAlert => {
  const region = routeRegion(found.from)
  return {
    group: found.group,
    mode,
    from: found.from,
    to: found.option.name,
    delay: found.delay,
    crossRegion: !!region && routeRegion(found.option.name) !== region,
  }
}

// The window is often closed to the tray, where the in-app prompt is unseen.
export const notifyOutsideWindow = async (title: string, body: string) => {
  try {
    if (await getCurrentWindow().isFocused()) return
    await invoke('plugin:notification|notify', { options: { title, body } })
  } catch (error) {
    console.warn('[PewPew] 系统通知发送失败:', error)
  }
}

// While connected, checks the current route in the background. When it stops
// answering, suggests another one and leaves the decision to the user; the
// route never changes on its own. Automatic groups (url-test, fallback)
// already switch by themselves and are left alone.
export const useRouteFailover = (active: boolean) => {
  const { t } = useTranslation()
  const routesBusy = useRoutesBusy()
  const { findReplacement, switchTo } = useRouteReplacement()
  const [alert, setAlert] = useState<RouteAlert | null>(null)
  // Set while the current route is known to be down, even after "not now".
  const [downRoute, setDownRoute] = useState('')
  const [switching, setSwitching] = useState(false)
  const switchingRef = useRef(false)
  // Bumped when checking stops, so older async work can tell it is stale.
  const runRef = useRef(0)
  // The failure the user was already asked about. It is not raised again
  // until the route recovers or another one is selected.
  const askedRef = useRef('')
  const latestRef = useRef({ t, routesBusy, findReplacement })
  useEffect(() => {
    latestRef.current = { t, routesBusy, findReplacement }
  })

  useEffect(() => {
    if (!active) return undefined
    runRef.current += 1
    const run = runRef.current
    const stopped = () => run !== runRef.current
    let timer = 0
    let lastAllDownNotice = 0

    const reset = () => {
      askedRef.current = ''
      setDownRoute('')
      setAlert(null)
    }

    const checkOnce = async () => {
      if (latestRef.current.routesBusy || switchingRef.current) return
      const [proxies, config] = await Promise.all([
        calcuProxies(),
        getBaseConfig(),
      ])
      if (stopped()) return
      const mode = config.mode?.toLowerCase()
      if (mode !== 'rule' && mode !== 'global') return reset()
      const { group, options, currentName } = resolvePewPewProxyGroup(
        proxies,
        mode,
      )
      const current = options.find((option) => option.name === currentName)
      if (
        !group ||
        !current ||
        options.length < 2 ||
        selectionUsesAutoGroup(proxies.records ?? {}, group.name)
      ) {
        return reset()
      }
      const key = [mode, group.name, current.name].join('\n')
      if (askedRef.current && askedRef.current !== key) reset()

      const url = delayManager.getUrl(group.name)
      let delay = await probe(current.name, url)
      if (!isUsableDelay(delay)) {
        // One slow answer is not a dead route.
        await wait(CONFIRM_DELAY)
        if (stopped()) return
        delay = await probe(current.name, url)
      }
      if (stopped() || switchingRef.current) return
      delayManager.setDelay(
        current.name,
        group.name,
        isUsableDelay(delay) ? delay : 0,
      )
      if (isUsableDelay(delay)) return reset()
      setDownRoute(current.name)
      if (latestRef.current.routesBusy || askedRef.current === key) return

      const result = await latestRef.current.findReplacement({
        group: group.name,
        route: current.name,
        mode,
        cancelled: () => stopped() || latestRef.current.routesBusy,
      })
      if (stopped()) return
      const { t: translate } = latestRef.current
      if (result.status === 'found') {
        askedRef.current = key
        setAlert(toAlert(result, mode))
        void notifyOutsideWindow(
          translate('home.pewpew.failover.title', { name: result.from }),
          translate('home.pewpew.failover.systemBody'),
        )
      } else if (
        result.status === 'allDown' &&
        Date.now() - lastAllDownNotice > ALL_DOWN_NOTICE_GAP
      ) {
        lastAllDownNotice = Date.now()
        showNotice.error(translate('home.pewpew.failover.allDown'))
      }
    }

    const tick = async () => {
      try {
        await checkOnce()
      } catch (error) {
        console.warn('[PewPew] 线路自动检测失败:', error)
      }
      if (!stopped()) timer = window.setTimeout(tick, CHECK_INTERVAL)
    }

    timer = window.setTimeout(tick, CHECK_INTERVAL)
    return () => {
      runRef.current += 1
      window.clearTimeout(timer)
      reset()
    }
  }, [active])

  const accept = useCallback(async () => {
    if (!alert || switchingRef.current) return
    const run = runRef.current
    const stopped = () => run !== runRef.current
    switchingRef.current = true
    setSwitching(true)
    try {
      const result = await switchTo(
        {
          group: alert.group,
          route: alert.from,
          mode: alert.mode,
          cancelled: stopped,
        },
        alert.to,
      )
      if (stopped()) return
      if (result.status === 'found') {
        // The suggested route died meanwhile; ask about the next one.
        setAlert(toAlert(result, alert.mode))
      } else if (result.status === 'allDown') {
        showNotice.error(t('home.pewpew.failover.allDown'))
      } else if (result.status === 'unavailable') {
        showNotice.error(t('home.pewpew.connection.routeChangeFailed'))
      } else {
        askedRef.current = ''
        setDownRoute('')
        setAlert(null)
        if (result.status === 'switched') {
          showNotice.success(
            t('home.pewpew.check.switched', {
              name: result.to,
              delay: result.delay,
            }),
          )
        }
      }
    } finally {
      switchingRef.current = false
      setSwitching(false)
    }
  }, [alert, switchTo, t])

  const dismiss = useCallback(() => setAlert(null), [])

  return { alert, downRoute, switching, accept, dismiss }
}
