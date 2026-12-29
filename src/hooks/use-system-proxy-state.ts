import { useQuery } from '@tanstack/react-query'

import { useVerge } from '@/hooks/use-verge'
import { useAppData } from '@/providers/app-data-context'
import { getAutotemProxy } from '@/services/cmds'
import { PEWPEW_DEFAULT_MIXED_PORT } from '@/utils/pewpew-ports'

// Whether the system really uses PewPew: turned on, and set to its address.
export const useSystemProxyState = () => {
  const { verge } = useVerge()
  const { sysproxy, clashConfig } = useAppData()
  const { data: autoproxy } = useQuery({
    queryKey: ['getAutotemProxy'],
    queryFn: getAutotemProxy,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  })

  const host = verge?.proxy_host || '127.0.0.1'
  const port =
    verge?.verge_mixed_port ||
    clashConfig?.mixedPort ||
    PEWPEW_DEFAULT_MIXED_PORT
  const pacPort = import.meta.env.DEV ? 11233 : 33331
  return Boolean(
    (sysproxy?.enable && sysproxy.server === `${host}:${port}`) ||
      (autoproxy?.enable &&
        autoproxy.url === `http://${host}:${pacPort}/commands/pac`),
  )
}
