import { Place, RestSpot, Route, RouteHistory, RouteStop } from '@/types'
import { formatMinutes } from './route'

/** 서버 경로 옵션 → 경로 카드에 쓰는 짧은 이름 */
const OPTION_LABELS: Record<string, string> = {
  optimal: '추천',
  fast: '가장 빠른',
  comfort: '편한 길',
  avoidtoll: '무료 도로',
  avoidcaronly: '일반 도로',
}

export const routeLabel = (route: Pick<Route, 'routeOption' | 'optionText'>) =>
  OPTION_LABELS[route.routeOption] ?? route.optionText

/** 3 * 3600000 + 52 * 60000 → "3시간 52분" */
export const formatDuration = (milliseconds: number) =>
  formatMinutes(Math.round(milliseconds / 60000))

/** 389412 → "389km" */
export const formatKm = (meters: number) => `${Math.round(meters / 1000)}km`

export interface RouteCard {
  /** 카드를 대표하는 경로 (합친 경로 중 첫 번째) */
  route: Route
  label: string
  time: string
  distance: string
}

const OPTION_ORDER = Object.keys(OPTION_LABELS)
const orderOf = (route: Route) => {
  const index = OPTION_ORDER.indexOf(route.routeOption)

  return index === -1 ? OPTION_ORDER.length : index
}

/**
 * 추천 → 가장 빠른 → … 순서로 카드를 만든다.
 * 같은 길(거리와 좌표가 같은 경로)은 카드 하나로 합치고 이름을 "추천 · 가장 빠른" 처럼 잇는다.
 * 실시간 교통 때문에 같은 길도 걸리는 시간이 몇 초씩 다르게 오므로 시간은 비교하지 않는다
 */
export const toRouteCards = (routes: Route[]): RouteCard[] => {
  const cards = new Map<string, RouteCard>()
  const sorted = routes.slice().sort((a, b) => orderOf(a) - orderOf(b))

  for (const route of sorted) {
    const { path } = route
    const middle = path[Math.floor(path.length / 2)]
    const key = [
      route.distance,
      path.length,
      middle && `${middle.lat},${middle.lng}`,
    ].join('|')
    const same = cards.get(key)

    if (same) {
      same.label = `${same.label} · ${routeLabel(route)}`
      continue
    }
    cards.set(key, {
      route,
      label: routeLabel(route),
      time: formatDuration(Number(route.duration)),
      distance: formatKm(Number(route.distance)),
    })
  }

  return [...cards.values()]
}

/** 목록 줄에 아이콘으로만 보여 줄 편의시설 */
export const facilitiesOf = (spot: RestSpot) =>
  [
    (spot.hasGasStation || spot.hasLpgChargingStation) && {
      icon: 'fuel' as const,
      label: '주유',
    },
    spot.hasElectricChargingStation && { icon: 'ev' as const, label: '충전' },
    spot.hasRestaurant && { icon: 'food' as const, label: '식당' },
    spot.hasPharmacy && { icon: 'pharmacy' as const, label: '약국' },
  ].filter(item => !!item)

export interface StopFilters {
  gas: boolean
  ev: boolean
  pharmacy: boolean
  sleep: boolean
}

export const DEFAULT_FILTERS: StopFilters = {
  gas: false,
  ev: false,
  pharmacy: false,
  sleep: true,
}

/** 켜진 편의시설을 모두 갖춘 휴게소만 남긴다. 졸음쉼터 칩이 꺼지면 졸음쉼터를 뺀다 */
export const applyFilters = (stops: RouteStop[], filters: StopFilters) =>
  stops.filter(stop => {
    if (stop.kind === 'sleep') return filters.sleep
    const spot = stop.spot

    return (
      (!filters.gas || spot.hasGasStation || spot.hasLpgChargingStation) &&
      (!filters.ev || spot.hasElectricChargingStation) &&
      (!filters.pharmacy || spot.hasPharmacy)
    )
  })

export const hasFacilityFilter = (filters: StopFilters) =>
  filters.gas || filters.ev || filters.pharmacy

/** "휴게소 9곳, 졸음쉼터 4곳을 지나요" */
export const summaryOf = (stops: RouteStop[]) => {
  const rest = stops.filter(stop => stop.kind === 'rest').length
  const sleep = stops.length - rest

  if (rest === 0 && sleep === 0) return '경로에 쉴 곳이 없어요'
  if (sleep === 0) return `휴게소 ${rest}곳을 지나요`
  if (rest === 0) return `졸음쉼터 ${sleep}곳을 지나요`

  return `휴게소 ${rest}곳, 졸음쉼터 ${sleep}곳을 지나요`
}

/** 이 거리(km)보다 길게 쉴 곳이 없으면 목록 안에 노란 안내 줄을 넣는다 */
export const GAP_KM = 50

export type TimelineRow =
  | { kind: 'start'; key: string; name: string; meta: string }
  | { kind: 'goal'; key: string; name: string; meta: string }
  | { kind: 'gap'; key: string; text: string }
  | { kind: 'rest'; key: string; id: number; spot: RestSpot; meta: string }
  | {
      kind: 'sleep'
      key: string
      id: number
      spot: Extract<RouteStop, { kind: 'sleep' }>['spot']
      meta: string
    }

const distanceMeta = (km?: number, minutes?: number | null) => {
  if (km == null) return ''
  if (minutes == null) return `${km}km`

  return `${km}km · ${formatMinutes(minutes)}`
}

/** 출발 → 쉴 곳들 → 도착 순서의 목록 줄을 만든다. 긴 빈 구간에는 안내 줄을 끼운다 */
export const buildTimeline = (
  stops: RouteStop[],
  start: Place | null,
  goal: Place | null,
  route: Pick<Route, 'distance' | 'duration'>,
): TimelineRow[] => {
  const totalKm = Math.round(Number(route.distance) / 1000)
  const rows: TimelineRow[] = []
  let lastKm: number | undefined = 0

  const pushGap = (km: number | undefined) => {
    if (km == null || lastKm == null) return
    const gap = Math.round(km - lastKm)
    if (gap > GAP_KM) {
      rows.push({
        kind: 'gap',
        key: `gap-${lastKm}`,
        text: `${gap}km 동안 쉴 곳이 없어요`,
      })
    }
  }

  rows.push({
    kind: 'start',
    key: 'start',
    name: start?.name ?? '출발지',
    meta: '출발',
  })

  for (const stop of stops) {
    const km = stop.spot.distanceFromStart
    pushGap(km)
    lastKm = km

    if (stop.kind === 'rest') {
      rows.push({
        kind: 'rest',
        key: `rest-${stop.spot.restAreaId}`,
        id: stop.spot.restAreaId,
        spot: stop.spot,
        meta: distanceMeta(km, stop.spot.minutesFromStart),
      })
    } else {
      const extra = stop.spot.hasRestroom
        ? '화장실'
        : stop.spot.parkingSpaceCount > 0
          ? `주차 ${stop.spot.parkingSpaceCount}면`
          : ''
      rows.push({
        kind: 'sleep',
        key: `sleep-${stop.spot.sleepAreaId}`,
        id: stop.spot.sleepAreaId,
        spot: stop.spot,
        meta: [km == null ? '' : `${km}km`, extra].filter(Boolean).join(' · '),
      })
    }
  }

  pushGap(totalKm)
  rows.push({
    kind: 'goal',
    key: 'goal',
    name: goal?.name ?? '도착지',
    meta: `도착 · ${totalKm}km · ${formatDuration(Number(route.duration))}`,
  })

  return rows
}

/** 서버는 응답했지만 경로가 하나도 없을 때 */
export class NoRouteError extends Error {
  constructor() {
    super('no route')
    this.name = 'NoRouteError'
  }
}

export type ErrorKind = 'network' | 'noRoute' | 'server'

export const ERROR_COPY: Record<ErrorKind, { title: string; body: string }> = {
  network: {
    title: '연결이 끊겼어요',
    body: '인터넷 연결을 확인하고 다시 시도해 주세요',
  },
  noRoute: {
    title: '경로를 찾지 못했어요',
    body: '출발지나 도착지를 바꿔 보세요',
  },
  server: {
    title: '잠시 문제가 생겼어요',
    body: '잠시 후 다시 시도해 주세요',
  },
}

/** 오류의 원인을 사용자에게 보여 줄 세 가지 중 하나로 나눈다. 오류 코드는 보여 주지 않는다 */
export const errorKindOf = (error: unknown): ErrorKind => {
  if (error instanceof NoRouteError) return 'noRoute'
  const e = error as { response?: { status?: number }; code?: string }
  if (!e?.response) return 'network'
  const status = e.response.status ?? 0
  if (status === 404 || status === 400 || status === 422) return 'noRoute'

  return 'server'
}

/** 불러오는 데 걸린 시간 → 보여 줄 상태. 0.2초 안에 끝나면 반짝임 없이 바로 보여 준다 */
export type LoadingPhase = 'quiet' | 'skeleton' | 'slow' | 'timeout'

export const SKELETON_DELAY_MS = 200
export const SLOW_MS = 8000
export const TIMEOUT_MS = 15000

export const loadingPhaseOf = (elapsedMs: number): LoadingPhase => {
  if (elapsedMs >= TIMEOUT_MS) return 'timeout'
  if (elapsedMs >= SLOW_MS) return 'slow'
  if (elapsedMs >= SKELETON_DELAY_MS) return 'skeleton'

  return 'quiet'
}

/** 경로와 장소를 한 목록에 최근 순으로 담는 최근 검색 */
export type RecentItem =
  | { type: 'route'; at: number; route: RouteHistory }
  | { type: 'place'; at: number; place: Place }

export const RECENT_LIMIT = 8

export const recentKeyOf = (item: RecentItem) =>
  item.type === 'route'
    ? `route:${item.route.startPlace.lat},${item.route.startPlace.lng}>${item.route.goalPlace.lat},${item.route.goalPlace.lng}`
    : `place:${item.place.lat},${item.place.lng}`

/** 같은 항목은 지우고 맨 앞에 넣은 뒤 개수를 자른다 */
export const addRecent = (
  list: RecentItem[],
  item: RecentItem,
  limit = RECENT_LIMIT,
) => {
  const key = recentKeyOf(item)

  return [item, ...list.filter(other => recentKeyOf(other) !== key)].slice(
    0,
    limit,
  )
}

/** 예전 저장 형식('route', 'place' 두 목록)을 한 목록으로 옮긴다. 시각이 없어 경로를 먼저 둔다 */
export const migrateRecent = (
  routes: RouteHistory[],
  places: Place[],
): RecentItem[] => [
  ...routes
    .slice()
    .reverse()
    .map(route => ({ type: 'route' as const, at: 0, route })),
  ...places
    .slice()
    .reverse()
    .map(place => ({ type: 'place' as const, at: 0, place })),
]
