import { getVersion } from '@tauri-apps/api/app'
import { fetch } from '@tauri-apps/plugin-http'

export type ExitInfo = { code: string; country: string; org: string }

type Service = {
  url: string
  // Name, code and network of the exit, wherever this service puts them.
  read: (data: any) => { code?: string; country?: string; org?: string }
}

const SERVICES: Service[] = [
  {
    url: 'https://api.ip.sb/geoip',
    read: (data) => ({
      code: data.country_code,
      country: data.country,
      org: data.asn_organization || data.organization || data.isp,
    }),
  },
  {
    url: 'https://ipapi.co/json',
    read: (data) => ({
      code: data.country_code,
      country: data.country_name,
      org: data.org,
    }),
  },
  {
    url: 'https://api.ipapi.is/',
    read: (data) => ({
      code: data.location?.country_code,
      country: data.location?.country,
      org: data.asn?.org || data.company?.name,
    }),
  },
  {
    url: 'https://ipwho.is/',
    read: (data) => ({
      code: data.country_code,
      country: data.country,
      org: data.connection?.isp || data.connection?.org,
    }),
  },
  {
    url: 'https://ip.api.skk.moe/cf-geoip',
    read: (data) => ({
      code: data.country,
      country: data.country,
      org: data.asOrg,
    }),
  },
  {
    url: 'https://get.geojs.io/v1/ip/geo.json',
    read: (data) => ({
      code: data.country_code,
      country: data.country,
      org: data.organization_name,
    }),
  },
]

const SERVICE_TIMEOUT = 5000

// Where the current route comes out. Tries the services in random order, so
// no single one gets every request, until one answers.
export const getExitInfo = async (): Promise<ExitInfo> => {
  // Not the product name: it is Chinese, and headers only take Latin letters.
  const userAgent = await getVersion()
    .then((version) => `pewpew-client/${version}`)
    .catch(() => 'pewpew-client')
  let lastError: unknown
  for (const { url, read } of [...SERVICES].sort(() => Math.random() - 0.5)) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), SERVICE_TIMEOUT)
    try {
      const response = await fetch(url, {
        signal: controller.signal,
        connectTimeout: SERVICE_TIMEOUT,
        headers: { 'User-Agent': userAgent },
      })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const data = await response.json()
      if (!data?.ip) throw new Error('no address in the answer')
      const { code, country, org } = read(data)
      return {
        code: code?.toUpperCase() ?? '',
        country: country ?? '',
        org: org ?? '',
      }
    } catch (error) {
      lastError = error
      console.debug(`[Exit] ${url} failed:`, error)
    } finally {
      clearTimeout(timer)
    }
  }
  throw lastError
}
