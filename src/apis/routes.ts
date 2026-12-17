import apiClient from './apiClient'
import { Place, Route } from '@/types'
import { RouteResponse, toRoute } from '@/lib/route'

const toPoint = (place: Place) => `${place.lng},${place.lat}`

/** 출발지·도착지로 경로를 검색한다 */
export const fetchRoutes = async (
  start: Place,
  goal: Place,
): Promise<Route[]> => {
  const { data } = await apiClient.get<RouteResponse[]>('/route', {
    params: {
      start: toPoint(start),
      goal: toPoint(goal),
      startName: start.name,
      goalName: goal.name,
      page: 1,
      pathFormat: 'polyline',
    },
  })

  return data.map(toRoute)
}

/** 이전에 검색한 경로를 searchId 로 다시 불러온다. 서버에서 지워졌으면 404 로 실패한다 */
export const fetchRoutesBySearchId = async (
  searchId: number,
): Promise<Route[]> => {
  const { data } = await apiClient.get<RouteResponse[]>('/route/search', {
    params: { searchId, pathFormat: 'polyline' },
  })

  return data.map(toRoute)
}

/** 서버가 내려준 오류 메시지를 꺼낸다 */
export const errorMessageOf = (error: unknown, fallback: string) => {
  const message = (error as { response?: { data?: { message?: unknown } } })
    ?.response?.data?.message

  return typeof message === 'string' && message ? message : fallback
}
