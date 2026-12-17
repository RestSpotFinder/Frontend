import { LatLng } from '@/types'

/**
 * Encoded Polyline(정밀도 5) 문자열을 좌표 배열로 푼다.
 * 서버가 pathFormat=polyline 으로 내려주는 경로 형식이다.
 */
export const decodePolyline = (encoded: string): LatLng[] => {
  const path: LatLng[] = []
  let index = 0
  let lat = 0
  let lng = 0

  const nextDelta = () => {
    let result = 0
    let shift = 0
    let byte: number

    do {
      if (index >= encoded.length) {
        throw new Error('잘린 polyline 문자열입니다.')
      }
      byte = encoded.charCodeAt(index++) - 63
      result |= (byte & 0x1f) << shift
      shift += 5
    } while (byte >= 0x20)

    return result & 1 ? ~(result >> 1) : result >> 1
  }

  while (index < encoded.length) {
    lat += nextDelta()
    lng += nextDelta()
    path.push({ lat: lat / 1e5, lng: lng / 1e5 })
  }

  return path
}
