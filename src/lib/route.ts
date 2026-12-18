import { LatLng, RestSpot, Route, RouteStop, SleepSpot } from '@/types'
import { decodePolyline } from './polyline'

/** 서버가 내려주는 경로 응답. 좌표는 polyline 또는 coordinates 중 하나로 온다 */
export interface RouteResponse extends Omit<Route, 'path'> {
  polyline?: string
  coordinates?: { lat: number | string; lng: number | string }[]
}

/** 응답 형식과 상관없이 숫자 좌표 배열(path)을 가진 Route 로 맞춘다 */
export const toRoute = ({
  polyline,
  coordinates,
  ...rest
}: RouteResponse): Route => {
  const path: LatLng[] = polyline
    ? decodePolyline(polyline)
    : (coordinates ?? []).map(({ lat, lng }) => ({
        lat: Number(lat),
        lng: Number(lng),
      }))

  return { ...rest, path }
}

/** 경로 전체가 들어오는 영역 */
export const boundsOf = (path: LatLng[]) => {
  if (path.length === 0) return null

  let south = path[0].lat
  let north = path[0].lat
  let west = path[0].lng
  let east = path[0].lng

  for (const { lat, lng } of path) {
    if (lat < south) south = lat
    if (lat > north) north = lat
    if (lng < west) west = lng
    if (lng > east) east = lng
  }

  return { south, north, west, east }
}

/** 휴게소와 졸음쉼터를 출발지에서 가까운 순서로 한 목록에 합친다 */
export const mergeStops = (
  restSpots: RestSpot[] = [],
  sleepSpots: SleepSpot[] = [],
): RouteStop[] => {
  const stops: RouteStop[] = [
    ...restSpots.map(spot => ({ kind: 'rest' as const, spot })),
    ...sleepSpots.map(spot => ({ kind: 'sleep' as const, spot })),
  ]

  // 구버전 서버는 distanceFromStart 를 주지 않는다. 그때는 받은 순서를 그대로 둔다
  if (stops.some(stop => stop.spot.distanceFromStart == null)) return stops

  return stops.sort(
    (a, b) => a.spot.distanceFromStart! - b.spot.distanceFromStart!,
  )
}

/** 0 → "출발 직후", 95 → "1시간 35분" */
export const formatMinutes = (minutes: number) => {
  if (minutes <= 0) return '출발 직후'
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60

  if (hours === 0) return `${rest}분`

  return rest === 0 ? `${hours}시간` : `${hours}시간 ${rest}분`
}
