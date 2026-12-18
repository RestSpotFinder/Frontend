import { describe, expect, it } from 'vitest'
import { boundsOf, formatMinutes, mergeStops, toRoute } from './route'
import { RestSpot, SleepSpot } from '@/types'

const base = {
  createdDate: '2026-12-17T09:00:00',
  distance: '1000',
  duration: '60000',
  fuelPrice: '100',
  optionText: '실시간 최적',
  routeId: 1,
  routeOption: 'optimal',
  searchId: 2,
  tollFare: '0',
}

describe('toRoute', () => {
  it('polyline 응답을 숫자 좌표로 푼다', () => {
    const route = toRoute({ ...base, polyline: '_p~iF~ps|U_ulLnnqC' })

    expect(route.path).toEqual([
      { lat: 38.5, lng: -120.2 },
      { lat: 40.7, lng: -120.95 },
    ])
    expect(route).not.toHaveProperty('polyline')
  })

  it('구버전 서버의 coordinates 응답(문자열 좌표 포함)도 받는다', () => {
    const route = toRoute({
      ...base,
      coordinates: [
        { lat: '37.5', lng: '127.0' },
        { lat: 37.6, lng: 127.1 },
      ],
    })

    expect(route.path).toEqual([
      { lat: 37.5, lng: 127.0 },
      { lat: 37.6, lng: 127.1 },
    ])
  })
})

describe('boundsOf', () => {
  it('경로 전체를 감싸는 영역을 구한다', () => {
    expect(
      boundsOf([
        { lat: 37.5, lng: 127.0 },
        { lat: 35.1, lng: 129.0 },
        { lat: 36.0, lng: 126.5 },
      ]),
    ).toEqual({ south: 35.1, north: 37.5, west: 126.5, east: 129.0 })
  })

  it('빈 경로는 null 이다', () => {
    expect(boundsOf([])).toBeNull()
  })
})

describe('mergeStops', () => {
  const rest = (name: string, distanceFromStart?: number) =>
    ({ name, distanceFromStart }) as RestSpot
  const sleep = (name: string, distanceFromStart?: number) =>
    ({ name, distanceFromStart }) as SleepSpot

  it('휴게소와 졸음쉼터를 출발지에서 가까운 순서로 합친다', () => {
    const stops = mergeStops(
      [rest('휴게소A', 10), rest('휴게소B', 50)],
      [sleep('쉼터1', 30), sleep('쉼터2', 5)],
    )

    expect(stops.map(stop => `${stop.kind}:${stop.spot.name}`)).toEqual([
      'sleep:쉼터2',
      'rest:휴게소A',
      'sleep:쉼터1',
      'rest:휴게소B',
    ])
  })

  it('거리 정보가 없는 구버전 응답은 받은 순서를 유지한다', () => {
    const stops = mergeStops([rest('휴게소B'), rest('휴게소A')])

    expect(stops.map(stop => stop.spot.name)).toEqual(['휴게소B', '휴게소A'])
  })

  it('둘 다 없으면 빈 목록이다', () => {
    expect(mergeStops(undefined, undefined)).toEqual([])
  })
})

describe('formatMinutes', () => {
  it.each([
    [0, '출발 직후'],
    [35, '35분'],
    [60, '1시간'],
    [95, '1시간 35분'],
  ])('%i분 → %s', (minutes, expected) => {
    expect(formatMinutes(minutes)).toBe(expected)
  })
})
