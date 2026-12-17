import { useQuery } from '@tanstack/react-query'
import apiClient from '../apiClient'
import { SleepSpot } from '@/types'

interface Request {
  routeId: number | undefined
}

const useGetSleepSpots = ({ routeId }: Request) => {
  const getSleepSpots = async () => {
    const response = await apiClient.get(`/sleeparea/route`, {
      params: { routeId },
    })

    return response.data
  }

  return useQuery<SleepSpot[], Error>({
    queryKey: ['sleepSpots', routeId],
    queryFn: getSleepSpots,
    enabled: !!routeId,
    staleTime: 5 * 60 * 1000,
    // 졸음쉼터는 부가 정보라 실패해도 다시 시도하지 않고 휴게소만 보여준다
    retry: false,
  })
}

export default useGetSleepSpots
