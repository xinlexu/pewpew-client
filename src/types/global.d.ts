// Replaced at build time; see vite.config.mts.
declare const OS_PLATFORM: string

type ValidationOutcome =
  | { status: 'valid' | 'busy' }
  | { status: 'invalid'; kind: string; message: string }
  | { status: 'skipped'; reason: string }

interface IProxyItem {
  name: string
  type: string
  udp: boolean
  history: { time: string; delay: number }[]
  all?: string[]
  now?: string
  hidden?: boolean
  // Set when the route comes from a proxy provider.
  provider?: string
}

type IProxyGroupItem = Omit<IProxyItem, 'all'> & { all: IProxyItem[] }

interface IProfileOption {
  with_proxy?: boolean
  self_proxy?: boolean
}

interface IProfileItem {
  uid: string
  type?: 'local' | 'remote' | 'merge' | 'script'
  name?: string
  desc?: string
  url?: string
  updated?: number
  selected?: { name?: string; now?: string }[]
  extra?: { upload: number; download: number; total: number; expire: number }
  option?: IProfileOption
}

interface IProfilesConfig {
  current?: string
  items?: IProfileItem[]
}

// The settings PewPew reads or writes; the backend keeps many more.
interface IVergeConfig {
  pewpew_enhanced_mode?: boolean
  pewpew_enhanced_accepted?: boolean
  language?: string
  theme_mode?: 'light' | 'dark' | 'system'
  enable_tun_mode?: boolean
  enable_auto_launch?: boolean
  enable_silent_start?: boolean
  enable_system_proxy?: boolean
  proxy_host?: string
  verge_mixed_port?: number
  auto_close_connection?: boolean
}
