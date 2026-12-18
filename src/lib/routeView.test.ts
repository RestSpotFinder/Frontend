import { describe, expect, it } from 'vitest'
import {
  addRecent,
  applyFilters,
  buildTimeline,
  DEFAULT_FILTERS,
  errorKindOf,
  facilitiesOf,
  formatDuration,
  formatKm,
  loadingPhaseOf,
  migrateRecent,
  NoRouteError,
  RecentItem,
  summaryOf,
  toRouteCards,
} from './routeView'
import { Place, RestSpot, Route, RouteStop, SleepSpot } from '@/types'

const route = (over: Partial<Route> = {}): Route => ({
  path: [
    { lat: 1, lng: 1 },
    { lat: 2, lng: 2 },
  ],
  createdDate: '',
  distance: '389000',
  duration: String((3 * 60 + 52) * 60000),
  fuelPrice: '0',
  optionText: '실시간 최적',
  routeId: 1,
  routeOption: 'optimal',
  searchId: 1,
  tollFare: '0',
  ...over,
})

const rest = (id: number, km: number, over: Partial<RestSpot> = {}) =>
  ({
    kind: 'rest',
    spot: {
      restAreaId: id,
      name: `휴게소${id}`,
      distanceFromStart: km,
      minutesFromStart: 26,
      hasGasStation: false,
      hasLpgChargingStation: false,
      hasElectricChargingStation: false,
      hasPharmacy: false,
      ...over,
    } as RestSpot,
  }) as RouteStop

const sleep = (id: number, km: number, over: Partial<SleepSpot> = {}) =>
  ({
    kind: 'sleep',
    spot: {
      sleepAreaId: id,
      name: `쉼터${id}`,
      distanceFromStart: km,
      hasRestroom: true,
      parkingSpaceCount: 14,
      ...over,
    } as SleepSpot,
  }) as RouteStop

const place = (name: string, lat = '1', lng = '2'): Place => ({
  name,
  lat,
  lng,
})

describe('formatDuration · formatKm', () => {
  it('밀리초를 시간과 분으로, 미터를 km 로 바꾼다', () => {
    expect(formatDuration((3 * 60 + 52) * 60000)).toBe('3시간 52분')
    expect(formatDuration(26 * 60000)).toBe('26분')
    expect(formatKm(389412)).toBe('389km')
  })
})

describe('toRouteCards', () => {
  it('짧은 이름을 붙이고 같은 길은 카드 하나로 합친다', () => {
    const cards = toRouteCards([
      route(),
      route({
        routeId: 2,
        routeOption: 'comfort',
        optionText: '실시간 편한길',
      }),
      route({
        routeId: 3,
        routeOption: 'avoidtoll',
        distance: '361000',
        duration: String(331 * 60000),
      }),
    ])

    expect(cards.map(card => card.label)).toEqual([
      '추천 · 편한 길',
      '무료 도로',
    ])
    expect(cards[0].route.routeId).toBe(1)
    expect(cards[1]).toMatchObject({ time: '5시간 31분', distance: '361km' })
  })

  it('서버 순서와 상관없이 추천을 맨 앞에 두고, 같은 길이면 시간이 몇 초 달라도 합친다', () => {
    const cards = toRouteCards([
      route({ routeId: 7, routeOption: 'fast', duration: '15130854' }),
      route({ routeId: 8, routeOption: 'optimal', duration: '15145521' }),
    ])

    expect(cards).toHaveLength(1)
    expect(cards[0].label).toBe('추천 · 가장 빠른')
    expect(cards[0].route.routeId).toBe(8)
    expect(cards[0].time).toBe('4시간 12분')
  })

  it('거리가 같아도 지나는 길이 다르면 따로 둔다', () => {
    const cards = toRouteCards([
      route(),
      route({
        routeId: 2,
        routeOption: 'fast',
        path: [
          { lat: 1, lng: 1 },
          { lat: 3, lng: 3 },
        ],
      }),
    ])

    expect(cards).toHaveLength(2)
  })

  it('모르는 옵션은 서버 이름을 그대로 쓴다', () => {
    const [card] = toRouteCards([
      route({ routeOption: 'new', optionText: '새 옵션' }),
    ])

    expect(card.label).toBe('새 옵션')
  })
})

describe('facilitiesOf', () => {
  it('주유(LPG 포함) · 충전 · 식당 · 약국만 아이콘으로 고른다', () => {
    const spot = rest(1, 0, {
      hasLpgChargingStation: true,
      hasRestaurant: true,
      hasRestroom: true,
    }).spot as RestSpot

    expect(facilitiesOf(spot).map(item => item.label)).toEqual(['주유', '식당'])
  })
})

describe('applyFilters · summaryOf', () => {
  const stops = [
    rest(1, 31, { hasGasStation: true, hasElectricChargingStation: true }),
    sleep(1, 43),
    rest(2, 134, { hasGasStation: true, hasPharmacy: true }),
  ]

  it('기본값은 모두 보여 준다', () => {
    expect(applyFilters(stops, DEFAULT_FILTERS)).toHaveLength(3)
    expect(summaryOf(stops)).toBe('휴게소 2곳, 졸음쉼터 1곳을 지나요')
  })

  it('켜진 편의시설을 모두 갖춘 휴게소만 남기고, 졸음쉼터 칩을 끄면 쉼터를 뺀다', () => {
    const filtered = applyFilters(stops, {
      gas: true,
      ev: false,
      pharmacy: true,
      sleep: false,
    })

    expect(filtered).toEqual([stops[2]])
    expect(summaryOf(filtered)).toBe('휴게소 1곳을 지나요')
    expect(summaryOf([])).toBe('경로에 쉴 곳이 없어요')
  })
})

describe('buildTimeline', () => {
  it('출발·쉴 곳·도착 순으로 짧은 거리 정보를 붙인다', () => {
    const rows = buildTimeline(
      [rest(1, 31), sleep(1, 43)],
      place('서산시청'),
      place('부산광역시청'),
      route({ distance: '80000', duration: String(60 * 60000) }),
    )

    expect(rows.map(row => row.kind)).toEqual([
      'start',
      'rest',
      'sleep',
      'goal',
    ])
    expect(rows[1]).toMatchObject({ meta: '31km · 26분' })
    expect(rows[2]).toMatchObject({ meta: '43km · 화장실' })
    expect(rows[3]).toMatchObject({ meta: '도착 · 80km · 1시간' })
  })

  it('50km 넘게 쉴 곳이 없으면 그 사이에 안내 줄을 넣는다', () => {
    const rows = buildTimeline(
      [rest(1, 134), rest(2, 196)],
      place('출발'),
      place('도착'),
      route({ distance: '200000' }),
    )

    expect(rows.map(row => row.kind)).toEqual([
      'start',
      'gap',
      'rest',
      'gap',
      'rest',
      'goal',
    ])
    expect(rows[1]).toMatchObject({ text: '134km 동안 쉴 곳이 없어요' })
    expect(rows[3]).toMatchObject({ text: '62km 동안 쉴 곳이 없어요' })
  })

  it('출발지 기준 거리가 없는 구버전 응답에는 안내 줄을 넣지 않는다', () => {
    const old = rest(1, 0)
    delete (old.spot as Partial<RestSpot>).distanceFromStart
    const rows = buildTimeline(
      [old],
      place('출발'),
      place('도착'),
      route({ distance: '300000' }),
    )

    expect(rows.map(row => row.kind)).toEqual(['start', 'rest', 'goal'])
    expect(rows[1]).toMatchObject({ meta: '' })
  })
})

describe('errorKindOf', () => {
  it('원인을 연결 · 경로 없음 · 서버 셋으로 나눈다', () => {
    expect(errorKindOf(new Error('Network Error'))).toBe('network')
    expect(errorKindOf(new NoRouteError())).toBe('noRoute')
    expect(errorKindOf({ response: { status: 404 } })).toBe('noRoute')
    expect(errorKindOf({ response: { status: 500 } })).toBe('server')
  })
})

describe('loadingPhaseOf', () => {
  it('0.2초 · 8초 · 15초를 기준으로 나눈다', () => {
    expect(loadingPhaseOf(100)).toBe('quiet')
    expect(loadingPhaseOf(200)).toBe('skeleton')
    expect(loadingPhaseOf(8000)).toBe('slow')
    expect(loadingPhaseOf(15000)).toBe('timeout')
  })
})

describe('addRecent · migrateRecent', () => {
  const seoul = place('서울', '37', '127')
  const busan = place('부산', '35', '129')
  const routeItem = (at: number): RecentItem => ({
    type: 'route',
    at,
    route: {
      name: '서울 -> 부산',
      searchId: at,
      startPlace: seoul,
      goalPlace: busan,
    },
  })

  it('같은 항목은 맨 앞으로 올리고 개수를 자른다', () => {
    let list: RecentItem[] = []
    list = addRecent(list, routeItem(1))
    list = addRecent(list, { type: 'place', at: 2, place: seoul })
    list = addRecent(list, routeItem(3))

    expect(list.map(item => item.at)).toEqual([3, 2])
    expect(
      addRecent(list, { type: 'place', at: 4, place: busan }, 2),
    ).toHaveLength(2)
  })

  it('예전 두 목록을 최근 것부터 한 목록으로 합친다', () => {
    const merged = migrateRecent(
      [{ name: 'a', searchId: 1, startPlace: seoul, goalPlace: busan }],
      [seoul, busan],
    )

    expect(merged.map(item => item.type)).toEqual(['route', 'place', 'place'])
    expect(merged[1]).toMatchObject({ place: busan })
  })
})
