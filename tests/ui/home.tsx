// Test-only fixture: the full app with mocked IPC. It never calls the native
// service, changes the system proxy or touches the host network.
import { mockIPC, mockWindows } from '@tauri-apps/api/mocks'

const params = new URLSearchParams(location.search)
const scenario = params.get('scenario') || 'ready'
const theme = params.get('theme') || 'light'
const lang = params.get('lang') || 'zh'
const longNames = params.has('long')
const now = Math.floor(Date.now() / 1000)
const day = 86400
const GB = 1024 ** 3

localStorage.clear()
localStorage.setItem('pewpew-language-mode', lang === 'en' ? 'en-US' : 'zh-CN')
localStorage.setItem(
  'pewpew-auto-update-routes-on-startup',
  params.has('autoUpdate') ? 'true' : 'false',
)
// A first start has no stored choice.
if (params.has('firstStart'))
  localStorage.removeItem('pewpew-auto-update-routes-on-startup')
// The route in use when the client was last open.
if (params.get('lastRoute'))
  localStorage.setItem(
    'pewpew-last-route',
    JSON.stringify({
      profile: 'R1',
      mode: 'rule',
      name: params.get('lastRoute'),
    }),
  )
if (params.has('noRouteAlert'))
  localStorage.setItem('pewpew-route-down-alert', 'false')

const connected = ['connected', 'enhanced', 'failedEnhanced'].includes(scenario)
const enhanced =
  ['enhanced', 'failedEnhanced'].includes(scenario) ||
  params.has('enhancedMode')
const hasProfile = scenario !== 'empty'

const routeNames = longNames
  ? [
      '🇭🇰 香港 IEPL 专线 01 | 原生解锁 | 低延迟游戏优化 | 0.8x',
      '🇯🇵 日本 东京 BGP 02 | Netflix Disney+ 解锁 | 1.0x',
      '🇸🇬 新加坡 03',
      '🇺🇸 United States Los Angeles Premium Gaming Line 04',
    ]
  : [
      '🇭🇰 香港 01',
      '🇭🇰 香港 02',
      '🇯🇵 日本 01',
      '🇸🇬 新加坡 01',
      '🇹🇼 台湾 01',
      '🇺🇸 美国 01',
      '🇰🇷 韩国 01',
      '🇬🇧 英国 01',
      // A long list, like real subscriptions with dozens of routes.
      ...(params.has('manyRoutes')
        ? Array.from({ length: 16 }, (_, i) =>
            i % 2 ? `🇯🇵 东京 ${i + 10}` : `🇺🇸 洛杉矶 ${i + 10}`,
          )
        : []),
    ]

let transientTimeout = params.has('transientTimeout')
const remaining =
  scenario === 'dataLow' ? 1.2 : scenario === 'exhausted' ? 0 : 86.42
const expireAt =
  scenario === 'expired'
    ? now - 3 * day
    : scenario === 'expiring'
      ? now + 3 * day
      : now + 58 * day
const infoNodes = [
  `剩余流量：${remaining} GB`,
  '距离下次重置剩余：12 天',
  `套餐到期：${new Date(expireAt * 1000).toISOString().slice(0, 10)}`,
]

const proxy = (name: string, extra: Record<string, unknown> = {}) => ({
  name,
  type: 'Shadowsocks',
  udp: !(
    (params.has('noUdp') && name === routeNames[0]) ||
    (params.has('fastestTcpOnly') && name === routeNames[2])
  ),
  xudp: false,
  tfo: false,
  mptcp: false,
  smux: false,
  history: [],
  alive: true,
  ...extra,
})

// Fixture latency per route; 0 marks a route whose last test timed out.
const ROUTE_DELAYS = [86, 142, 63, 230, 0, 410, 95, 180]

const records: Record<string, any> = {}
function populateRoutes() {
  records.DIRECT = proxy('DIRECT', { type: 'Direct' })
  records.REJECT = proxy('REJECT', { type: 'Reject' })
  infoNodes.forEach((name) => (records[name] = proxy(name)))
  routeNames.forEach((name, index) => {
    records[name] = proxy(name, {
      type:
        index % 3 === 0 ? 'Trojan' : index % 3 === 1 ? 'Shadowsocks' : 'Vmess',
      history: [
        {
          time: new Date().toISOString(),
          delay: ROUTE_DELAYS[index % 8],
        },
      ],
    })
  })
  records['自动选择'] = proxy('自动选择', {
    type: 'URLTest',
    all: routeNames,
    now: routeNames[0],
  })
  records['PewPew 云'] = proxy('PewPew 云', {
    type: 'Selector',
    all: [...infoNodes, '自动选择', ...routeNames],
    now:
      params.get('ruleNow') ||
      (params.has('infoSelected') ? infoNodes[0] : routeNames[0]),
  })
  records.GLOBAL = proxy('GLOBAL', {
    type: 'Selector',
    all: [
      'DIRECT',
      'REJECT',
      'PewPew 云',
      '自动选择',
      ...infoNodes,
      ...routeNames,
    ],
    now: params.get('globalNow') || 'PewPew 云',
  })
}
let exitRequest = ''

// The core keeps the selection unless the route is gone; then the group falls
// back to its first entry.
function removeRoute(gone: string) {
  delete records[gone]
  for (const record of Object.values(records)) {
    if (!record.all) continue
    record.all = record.all.filter((name: string) => name !== gone)
    if (record.now === gone)
      record.now = record.all.find((name: string) => routeNames.includes(name))
  }
}
if (hasProfile) populateRoutes()

const state = {
  verge: {
    theme_mode: theme,
    language: lang,
    enable_system_proxy: connected,
    enable_tun_mode: connected && enhanced,
    pewpew_enhanced_mode: enhanced,
    pewpew_enhanced_accepted: enhanced || params.has('accepted'),
    verge_mixed_port: 7966,
    proxy_host: '127.0.0.1',
    auto_close_connection: true,
    enable_auto_launch: false,
    enable_silent_start: false,
    collapse_navbar: false,
    notice_position: 'top-right',
  } as Record<string, any>,
  profiles: hasProfile
    ? {
        current: 'R1',
        items: [
          {
            uid: 'R1',
            type: 'remote',
            name: 'PewPew 云',
            url: 'https://sub.example.invalid/api?token=demo',
            updated: now - 2 * 3600,
            option: { with_proxy: false, self_proxy: false },
            extra: {
              upload: 0,
              download: Math.round((200 - remaining) * GB),
              total: 200 * GB,
              expire: expireAt,
            },
          },
        ],
      }
    : { current: null, items: [] },
  config: {
    port: 0,
    socksPort: 0,
    redirPort: 0,
    tproxyPort: 0,
    // 0 means another program already holds the proxy port.
    mixedPort: params.has('portBusy') ? 0 : 7966,
    allowLan: false,
    bindAddress: '*',
    mode: params.get('mode') || 'rule',
    logLevel: 'info',
    ipv6: false,
    tun: { enable: scenario === 'enhanced' },
  },
  system: { enable: connected, server: '127.0.0.1:7966', bypass: '' },
  coreDown: params.has('coreDown'),
}

const calls: Array<{ command: string; args: any; mode: string }> = []
const speedTest = { running: false, cancelled: false }
;(window as any).homeTest = {
  state,
  records,
  calls,
  unknown: [] as string[],
  // Routes that stop answering; tests may change the list later.
  deadRoutes: (params.get('deadRoutes') || '').split(','),
}

mockWindows('main')
mockIPC(
  async (cmd, args: any) => {
    calls.push({ command: cmd, args, mode: state.config.mode })
    // Real IPC is never instant; a small delay surfaces ordering bugs.
    if (params.has('slowIpc')) await new Promise((r) => setTimeout(r, 30))
    switch (cmd) {
      case 'get_verge_config':
        return structuredClone(state.verge)
      case 'patch_verge_config': {
        await new Promise((r) => setTimeout(r, 120))
        const patch = args.payload
        Object.assign(state.verge, patch)
        // A new proxy port restarts the core on that port.
        if (patch.verge_mixed_port)
          state.config.mixedPort = patch.verge_mixed_port
        if (patch.enable_system_proxy !== undefined) {
          state.system.enable = patch.enable_system_proxy
          state.system.server = `127.0.0.1:${state.verge.verge_mixed_port}`
        }
        if (patch.enable_tun_mode !== undefined)
          state.config.tun.enable = patch.enable_tun_mode
        return null
      }
      case 'get_profiles':
        if (params.has('profilesError')) throw new Error('profiles unavailable')
        if (params.get('slowProfiles'))
          await new Promise((r) =>
            setTimeout(r, Number(params.get('slowProfiles'))),
          )
        return structuredClone(state.profiles)
      case 'get_sys_proxy':
        return structuredClone(state.system)
      case 'get_auto_proxy':
        return { enable: false, url: '' }
      case 'get_running_mode':
        return 'Sidecar'
      case 'detect_proxy_conflicts':
        return {
          apps: params.get('otherApps')
            ? params.get('otherApps')!.split(',')
            : [],
        }
      case 'find_free_proxy_port':
        return params.has('noFreePort') ? null : 7969
      case 'patch_clash_config':
        return null
      case 'get_portable_flag':
        return false
      case 'prepare_update_install':
        if (params.has('cleanupFails')) throw new Error('cleanup incomplete')
        return null
      case 'restart_app':
        if (params.has('restartFails')) throw new Error('restart failed')
        return null
      case 'plugin:resources|close':
        return null
      case 'plugin:updater|check':
        if (params.has('updateCheckFails')) throw new Error('unreachable')
        if (params.has('updateUnsupported'))
          throw 'None of the fallback platforms `["darwin-aarch64-app", "darwin-aarch64"]` were found in the response `platforms` object'
        return params.get('update')
          ? {
              rid: 41,
              currentVersion: '0.1.4',
              version: params.get('update'),
              date: '2026-10-08T00:00:00Z',
              body: '- 修复与 Clash Verge 同时运行时全部超时\n- 新增客服二维码',
              rawJson: {},
            }
          : null
      case 'plugin:updater|download': {
        const send = args.onEvent.onmessage
        send({ event: 'Started', data: { contentLength: 1000 } })
        for (let i = 0; i < 4; i += 1) {
          await new Promise((r) => setTimeout(r, 80))
          send({ event: 'Progress', data: { chunkLength: 250 } })
        }
        send({ event: 'Finished' })
        if (params.has('downloadFails')) throw new Error('download failed')
        return 42
      }
      case 'plugin:updater|install':
        if (params.has('installFails')) throw new Error('installer cancelled')
        // The real client exits here.
        return null
      case 'set_window_frame':
        return null
      case 'get_app_uptime':
        return 120000
      case 'is_service_available':
        return true
      case 'prepare_enhanced_connection':
        if (params.get('prepareError'))
          throw new Error(params.get('prepareError')!)
        return null
      case 'patch_clash_mode':
        if (params.has('failMode')) throw new Error('mode rejected')
        state.config.mode = args.payload
        return null
      case 'update_profile':
        await new Promise((r) =>
          setTimeout(r, Number(params.get('updateDelay') || 300)),
        )
        if (params.has('updateFails')) throw new Error('unreachable')
        if (params.get('dropRoute') === '*') routeNames.forEach(removeRoute)
        else if (params.get('dropRoute')) removeRoute(params.get('dropRoute')!)
        return null
      case 'enhance_profiles':
        return { status: 'valid' }
      case 'patch_profiles_config':
        Object.assign(state.profiles, args.profiles)
        populateRoutes()
        if (params.get('importWithout'))
          removeRoute(params.get('importWithout')!)
        return { status: 'valid' }
      case 'import_profile':
      case 'create_profile':
        if (params.has('failImport')) throw new Error('import rejected')
        state.profiles.items.push({
          uid: 'R2',
          type: cmd === 'import_profile' ? 'remote' : 'local',
          name: 'Imported test routes',
          url: args.url,
          updated: now,
        } as any)
        return null
      case 'patch_profile':
      case 'sync_tray_proxy_selection':
        return null
      case 'plugin:mihomo|get_connections':
        return {
          connections: speedTest.running
            ? [
                {
                  id: 'speed',
                  metadata: { host: 'speed.cloudflare.com' },
                  chains: params.has('speedDirect')
                    ? ['DIRECT']
                    : [routeNames[0], 'PewPew 云'],
                },
              ]
            : [],
        }
      case 'run_speed_test': {
        if (speedTest.running) throw new Error('pewpew-speed-test-running')
        const send = args.onProgress.onmessage
        speedTest.running = true
        speedTest.cancelled = false
        try {
          if (params.has('speedFails')) {
            await new Promise((r) => setTimeout(r, 300))
            throw new Error('pewpew-speed-test-failed')
          }
          const steps =
            params.has('speedDirect') || params.has('speedSlow') ? 12 : 6
          for (let i = 1; i <= steps; i += 1) {
            await new Promise((r) => setTimeout(r, 200))
            if (speedTest.cancelled) {
              if (params.has('speedCancelSlow'))
                await new Promise((r) => setTimeout(r, 800))
              throw new Error('pewpew-speed-test-cancelled')
            }
            send({
              elapsedMs: i * 200,
              bytes: i * 4_000_000,
              mbps: 120 + i * 10,
            })
          }
          return {
            mbps: 186.4,
            averageMbps: 170.2,
            bytes: 150_000_000,
            elapsedMs: 8000,
          }
        } finally {
          speedTest.running = false
        }
      }
      case 'cancel_speed_test':
        speedTest.cancelled = true
        return null
      case 'plugin:mihomo|get_base_config':
        if (state.coreDown) throw new Error('core unreachable')
        return structuredClone(state.config)
      case 'plugin:mihomo|get_proxies':
        if (params.get('slowProxies'))
          await new Promise((r) =>
            setTimeout(r, Number(params.get('slowProxies'))),
          )
        return { proxies: structuredClone(records) }
      case 'plugin:mihomo|get_proxy_providers':
        return { providers: {} }
      case 'plugin:mihomo|get_rules':
        return { rules: [] }
      case 'plugin:mihomo|get_rule_providers':
        return { providers: {} }
      case 'plugin:mihomo|delay_proxy_by_name': {
        if (transientTimeout && args.proxyName === routeNames[0]) {
          transientTimeout = false
          return { delay: 0 }
        }
        // mihomo reports 0 for a route that does not answer.
        const dead: string[] = (window as any).homeTest.deadRoutes
        if (dead.includes(args.proxyName)) return { delay: 0 }
        await new Promise((r) => setTimeout(r, 300))
        // Routes keep their fixture latency, so sorting is predictable.
        const index = routeNames.indexOf(args.proxyName)
        const fixed = index >= 0 ? ROUTE_DELAYS[index % 8] : 0
        if (index >= 0) return { delay: fixed || 999 }
        return { delay: 60 + Math.round(Math.random() * 200) }
      }
      case 'test_delay': {
        // Website timings through the local proxy; 10000 means it failed.
        await new Promise((r) => setTimeout(r, 200))
        const domestic = args.url.includes('baidu')
        // globalDomesticMs: sites in China are slow only in Global mode.
        if (
          domestic &&
          params.get('globalDomesticMs') &&
          state.config.mode === 'global'
        )
          return Number(params.get('globalDomesticMs'))
        return Number(
          params.get(domestic ? 'domesticMs' : 'foreignMs') ||
            (domestic ? 120 : 640),
        )
      }
      case 'plugin:http|fetch':
        // The exit location lookup has no network in tests.
        if (!params.has('exitInfo')) throw new Error('offline')
        exitRequest = args.clientConfig.url
        return 71
      case 'plugin:http|fetch_send':
        return {
          status: 200,
          statusText: 'OK',
          url: exitRequest,
          headers: [['content-type', 'application/json']],
          rid: 72,
        }
      case 'plugin:http|fetch_read_body': {
        // The last byte says whether the body has ended.
        const body = exitRequest
          ? JSON.stringify({
              ip: '203.0.113.7',
              country_code: 'JP',
              country: 'JP',
              country_name: 'Japan',
              location: { country_code: 'JP', country: 'Japan' },
            })
          : ''
        exitRequest = ''
        return [...new TextEncoder().encode(body), body ? 0 : 1]
      }
      case 'plugin:mihomo|select_node_for_group': {
        if (params.get('selectionDelay')) {
          await new Promise((r) =>
            setTimeout(r, Number(params.get('selectionDelay'))),
          )
        }
        if (params.has('failSelection')) throw new Error('selection rejected')
        const group = records[args.groupName]
        if (group && !params.has('ignoreSelection')) group.now = args.node
        return null
      }
      case 'plugin:notification|notify':
        return null
      case 'plugin:window|is_focused':
        return !params.has('unfocused')
      case 'plugin:mihomo|close_all_connections':
      case 'plugin:mihomo|ws_cleanup_all':
        return null
      case 'plugin:app|version':
        return '0.1.0'
      case 'plugin:app|name':
        return 'PewPew 云客户端'
      case 'plugin:window|is_decorated':
        return !params.has('undecorated')
      case 'plugin:window|is_maximized':
      case 'plugin:window|is_fullscreen':
        return false
      case 'plugin:window|theme':
        return theme
      case 'plugin:clipboard-manager|read_text':
        if (params.has('noClipboard')) return 'hello'
        return '  https://sub.example.invalid/api?token=fixture  '
      case 'plugin:clipboard-manager|write_text':
        return null
      case 'plugin:dialog|open':
        if (params.has('failDialog')) throw new Error('dialog unavailable')
        return 'C:/fixture/routes.yaml'
      case 'plugin:fs|read_text_file':
        return Array.from(
          new TextEncoder().encode(
            'proxies:\n  - name: Tokyo\n    type: ss\n    server: 127.0.0.1\n    port: 1080\n    cipher: aes-128-gcm\n    password: fixture\n',
          ),
        )
      default:
        if (
          cmd.startsWith('plugin:window|') ||
          cmd.startsWith('plugin:webview|')
        )
          return null
        ;(window as any).homeTest.unknown.push(cmd)
        return null
    }
  },
  { shouldMockEvents: true },
)
{
  const internals = (window as any).__TAURI_INTERNALS__
  const original = internals.invoke
  const counts: Record<string, number> = {}
  ;(window as any).homeTest.counts = counts
  internals.invoke = (cmd: string, ...rest: unknown[]) => {
    counts[cmd] = (counts[cmd] || 0) + 1
    return original(cmd, ...rest)
  }
}

if (params.has('startupBusy')) {
  const { queryClient } = await import('@/services/query-client')
  const pending = queryClient.getMutationCache().build(queryClient, {
    mutationKey: ['pewpewConnection'],
    mutationFn: () =>
      new Promise<void>((resolve) => {
        ;(window as any).homeTest.releaseStartupBusy = resolve
      }),
  })
  void pending.execute(undefined)
}

history.replaceState(null, '', '/')
await import('/src/main.tsx')

if (params.has('guardProbe')) {
  const { useEffect } = await import('react')
  const { createRoot } = await import('react-dom/client')
  const { QueryClientProvider } = await import('@tanstack/react-query')
  const { queryClient } = await import('@/services/query-client')
  const { RefreshersContext } = await import('@/providers/app-data-context')
  const { useRouteGuard } = await import('@/hooks/use-route-guard')
  function Probe() {
    const first = useRouteGuard()
    const second = useRouteGuard()
    useEffect(() => {
      ;(window as any).homeTest.ensureBoth = () =>
        Promise.all([
          first.ensureValidRoute({ mode: 'rule' }),
          second.ensureValidRoute({ mode: 'global' }),
        ])
    }, [first.ensureValidRoute, second.ensureValidRoute])
    return null
  }
  const node = document.createElement('div')
  document.body.append(node)
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ['getProxies'] })
  createRoot(node).render(
    <QueryClientProvider client={queryClient}>
      <RefreshersContext value={{ refreshProxy: refresh } as any}>
        <Probe />
      </RefreshersContext>
    </QueryClientProvider>,
  )
}
