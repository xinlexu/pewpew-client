import { useQuery } from '@tanstack/react-query'

import { getProfiles, patchProfile } from '@/services/cmds'

export const useProfiles = () => {
  const {
    data: profiles,
    refetch,
    error,
  } = useQuery({
    queryKey: ['getProfiles'],
    queryFn: getProfiles,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    staleTime: 500,
    retry: 3,
    retryDelay: 1000,
  })

  const patchCurrent = async (value: Partial<IProfileItem>) => {
    if (!profiles?.current) return
    await patchProfile(profiles.current, value)
    if (!value.selected) void refetch()
  }

  return {
    profiles,
    current: profiles?.items?.find((item) => item?.uid === profiles.current),
    patchCurrent,
    mutateProfiles: async () => {
      await refetch()
    },
    error,
  }
}
