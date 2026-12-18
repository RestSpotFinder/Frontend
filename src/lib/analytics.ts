import type { ErrorKind, StopFilters } from './routeView'

/**
 * 웹에서 보내는 GA4 이벤트 목록. 앱(App/src/lib/analytics/events.ts)과 이름·파라미터를 맞춘다.
 * 출발지·도착지 이름, 주소, 좌표, 검색어는 넣지 않는다(개인정보).
 * get_directions · route_selected · rest_spot_area_clicked 는 예전부터 쌓인 이름이라 바꾸지 않는다.
 */
export type AnalyticsEvent =
  | {
      name: 'place_selected'
      params: { target: PlaceTarget; source: 'search' | 'recent' }
    }
  | { name: 'places_swapped' }
  | { name: 'get_directions' }
  | {
      name: 'directions_result'
      params: {
        result: 'ok' | ErrorKind
        route_count: number
        elapsed_ms: number
      }
    }
  | {
      name: 'route_selected'
      params: { route_index: number; route_count: number }
    }
  | {
      name: 'filter_toggled'
      params: { filter: keyof StopFilters; on: boolean }
    }
  | { name: 'filters_cleared' }
  | {
      name: 'rest_spot_area_clicked'
      params: { rest_area_name: string; from: 'list' | 'map' }
    }
  | {
      name: 'navigation_started'
      params: { rest_area_name: string; opened: boolean }
    }
  | { name: 'recent_route_selected' }
  | { name: 'recent_route_removed'; params: { all: boolean } }
  | { name: 'notices_opened'; params: { has_unread: boolean } }
  | { name: 'retry_clicked'; params: { where: 'routes' | 'stops' | 'detail' } }

export type PlaceTarget = 'start' | 'goal'

let enabled = false

/**
 * 앱 시작 때 한 번 부른다. 켜져 있고 측정 ID 가 있을 때만 gtag.js 를 불러온다.
 * 개발 중(import.meta.env.DEV)에는 enabled=false 로 불러 운영 데이터에 섞이지 않게 한다.
 */
export const initAnalytics = ({
  measurementId,
  enabled: on,
}: {
  measurementId?: string
  enabled: boolean
}) => {
  enabled = on && !!measurementId
  if (!enabled || !measurementId) return

  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`
  document.head.appendChild(script)

  window.dataLayer = window.dataLayer || []
  if (typeof window.gtag !== 'function') {
    window.gtag = function gtag() {
      // gtag.js 는 arguments 객체 그대로를 dataLayer 에서 읽는다
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer.push(arguments)
    }
  }
  window.gtag('js', new Date())
  window.gtag('config', measurementId)
}

/** 사용자 동작 하나를 기록한다. 실패해도 던지지 않는다. boolean 은 'true' / 'false' 로 보낸다 */
export const track = (event: AnalyticsEvent) => {
  if (!enabled) return
  const params: Record<string, string | number | boolean> =
    'params' in event ? event.params : {}
  try {
    window.gtag(
      'event',
      event.name,
      Object.fromEntries(
        Object.entries(params).map(([key, value]) => [
          key,
          typeof value === 'boolean' ? String(value) : value,
        ]),
      ),
    )
  } catch {
    // 광고 차단 등으로 막혀도 화면은 계속 돈다
  }
}

/** 필터 칩 하나를 누른 결과에서 어떤 칩이 바뀌었는지 찾는다. 칩 하나의 변화가 아니면 null */
export const filterToggleOf = (
  prev: StopFilters,
  next: StopFilters,
): { filter: keyof StopFilters; on: boolean } | null => {
  const changed = (Object.keys(next) as (keyof StopFilters)[]).filter(
    key => prev[key] !== next[key],
  )
  if (changed.length !== 1) return null

  return { filter: changed[0], on: next[changed[0]] }
}
