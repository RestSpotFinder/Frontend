import { describe, expect, it } from 'vitest'
import { decodePolyline } from './polyline'

describe('decodePolyline', () => {
  it('Encoded Polyline 표준 예제를 좌표로 푼다', () => {
    // https://developers.google.com/maps/documentation/utilities/polylinealgorithm 의 예제
    expect(decodePolyline('_p~iF~ps|U_ulLnnqC_mqNvxq`@')).toEqual([
      { lat: 38.5, lng: -120.2 },
      { lat: 40.7, lng: -120.95 },
      { lat: 43.252, lng: -126.453 },
    ])
  })

  it('빈 문자열은 빈 경로다', () => {
    expect(decodePolyline('')).toEqual([])
  })

  it('중간에 잘린 문자열은 오류로 처리한다', () => {
    expect(() => decodePolyline('_p~iF~ps|U_ul')).toThrow()
  })
})
