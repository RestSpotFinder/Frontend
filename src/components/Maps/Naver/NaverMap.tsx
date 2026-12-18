import {
  Container as MapDiv,
  Marker,
  NaverMap,
  Polyline,
  useNavermaps,
} from 'react-naver-maps'
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
} from 'react'
import { Place, RestSpot, Route, SleepSpot } from '@/types'
import { boundsOf } from '@/lib/route'

export interface MapInsets {
  top: number
  right: number
  bottom: number
  left: number
}

interface NaverProps {
  start?: Place | null
  goal?: Place | null
  routes?: Route[]
  selectedRouteId?: number
  onSelectRoute: (routeId: number) => void
  restSpots?: RestSpot[]
  sleepSpots?: SleepSpot[]
  selectedKey: string | null
  hoveredKey: string | null
  /** 목록에서 마우스를 올린 곳. 지도 표시를 1.15배로 키운다 */
  highlightKey: string | null
  onSelectStop: (key: string) => void
  onHoverStop: (key: string | null) => void
  onClearSelection: () => void
  /** 경로를 맞출 때 지도 위를 덮는 카드 자리만큼 비워 둔다 */
  insets: MapInsets
  /** 바뀔 때마다 고른 경로 전체가 보이게 맞춘다 */
  fitSignal: number
}

const reduceMotion = () =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

const escapeHtml = (text: string) =>
  text.replace(
    /[&<>"']/g,
    char =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        char
      ]!,
  )

const START_HTML =
  '<div style="width:14px;height:14px;border-radius:9999px;background:#fff;border:5px solid #0B7A4B;box-shadow:0 1px 4px rgba(0,0,0,.2);transform:translate(-50%,-50%)"></div>'
const GOAL_HTML =
  '<div style="width:20px;height:20px;box-sizing:border-box;border-radius:5px;background:#2a3038;border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.2);transform:translate(-50%,-50%)"></div>'

const Naver = ({
  start,
  goal,
  routes = [],
  selectedRouteId,
  onSelectRoute,
  restSpots = [],
  sleepSpots = [],
  selectedKey,
  hoveredKey,
  highlightKey,
  onSelectStop,
  onHoverStop,
  onClearSelection,
  insets,
  fitSignal,
}: NaverProps) => {
  const navermaps = useNavermaps()
  const mapRef = useRef<naver.maps.Map | null>(null)
  const [map, setMap] = useState<naver.maps.Map | null>(null)
  const [hoveredRouteId, setHoveredRouteId] = useState<number | null>(null)

  const handleMapRef = useCallback((instance: naver.maps.Map | null) => {
    mapRef.current = instance
    setMap(instance)
  }, [])

  // 빈 곳을 누르면 고른 휴게소를 푼다
  const clearSelection = useEffectEvent(onClearSelection)
  useEffect(() => {
    if (!map) return
    const listener = naver.maps.Event.addListener(map, 'click', () =>
      clearSelection(),
    )

    return () => naver.maps.Event.removeListener(listener)
  }, [map])

  // 장소를 고르면 그 자리로 옮긴다 (경로가 없을 때만)
  const hasRoute = routes.length > 0
  const panToPlace = useEffectEvent((place: Place | null | undefined) => {
    if (!place || hasRoute) return
    mapRef.current?.panTo(
      new navermaps.LatLng(Number(place.lat), Number(place.lng)),
      { duration: reduceMotion() ? 0 : 400, easing: 'easeOutCubic' },
    )
  })
  useEffect(() => panToPlace(start), [start])
  useEffect(() => panToPlace(goal), [goal])

  // 경로마다 좌표가 수천 개라 LatLng 객체를 한 번만 만든다
  const routePaths = useMemo(
    () =>
      routes.map(route => ({
        routeId: route.routeId!,
        latLngs: route.path.map(
          point => new navermaps.LatLng(point.lat, point.lng),
        ),
      })),
    [routes, navermaps],
  )
  const selectedPath = routePaths.find(path => path.routeId === selectedRouteId)

  // 고른 경로 전체가 보이게 맞춘다. 상세 카드 자리는 빼고 맞춘다
  const selectedRoute = routes.find(route => route.routeId === selectedRouteId)
  const fitRoute = useEffectEvent(() => {
    const bounds = selectedRoute && boundsOf(selectedRoute.path)
    if (!bounds || !mapRef.current) return
    const { width } = mapRef.current.getSize()
    const right = Math.min(insets.right, Math.max(0, width - 240))

    mapRef.current.fitBounds(
      new navermaps.LatLngBounds(
        new navermaps.LatLng(bounds.south, bounds.west),
        new navermaps.LatLng(bounds.north, bounds.east),
      ),
      {
        top: insets.top,
        right: right + 40,
        bottom: insets.bottom,
        left: insets.left + 40,
      },
    )
  })
  useEffect(() => fitRoute(), [selectedRouteId, fitSignal, map])

  // 휴게소를 고르면 지도를 400ms 동안 그 자리로 옮긴다
  const selectedStop = useMemo(() => {
    if (!selectedKey) return null
    const [kind, id] = selectedKey.split('-')
    if (kind === 'rest') {
      const spot = restSpots.find(s => s.restAreaId === Number(id))

      return spot && { name: spot.name, lat: spot.lat, lng: spot.lng, sub: '' }
    }
    const spot = sleepSpots.find(s => s.sleepAreaId === Number(id))

    return (
      spot && {
        name: `${spot.name} 졸음쉼터`,
        lat: spot.latitude,
        lng: spot.longitude,
        sub: [
          spot.parkingSpaceCount > 0 && `주차 ${spot.parkingSpaceCount}면`,
          spot.hasRestroom && '화장실',
        ]
          .filter(Boolean)
          .join(' · '),
      }
    )
  }, [selectedKey, restSpots, sleepSpots])

  useEffect(() => {
    if (!selectedStop || !mapRef.current) return
    mapRef.current.panTo(
      new navermaps.LatLng(selectedStop.lat, selectedStop.lng),
      { duration: reduceMotion() ? 0 : 400, easing: 'easeOutCubic' },
    )
    // 같은 휴게소면 다시 옮기지 않는다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedKey])

  // 마우스를 올린 곳, 없으면 고른 곳 위에 이름 말풍선을 띄운다
  const hoveredStop = useMemo(() => {
    if (!hoveredKey || hoveredKey === selectedKey) return null
    const [kind, id] = hoveredKey.split('-')
    if (kind === 'rest') {
      const spot = restSpots.find(s => s.restAreaId === Number(id))

      return spot && { name: spot.name, lat: spot.lat, lng: spot.lng, sub: '' }
    }
    const spot = sleepSpots.find(s => s.sleepAreaId === Number(id))

    return (
      spot && {
        name: `${spot.name} 졸음쉼터`,
        lat: spot.latitude,
        lng: spot.longitude,
        sub: '',
      }
    )
  }, [hoveredKey, selectedKey, restSpots, sleepSpots])
  const bubble = hoveredStop ?? selectedStop

  useEffect(() => {
    if (!map || !bubble) return
    const infoWindow = new navermaps.InfoWindow({
      content: `<div class="map-bubble">${escapeHtml(bubble.name)}${
        bubble.sub ? `<small>${escapeHtml(bubble.sub)}</small>` : ''
      }</div>`,
      position: new navermaps.LatLng(bubble.lat, bubble.lng),
      pixelOffset: new navermaps.Point(0, -22),
      backgroundColor: 'transparent',
      borderColor: 'transparent',
      borderWidth: 0,
      disableAnchor: true,
      disableAutoPan: true,
    })
    infoWindow.open(map, new navermaps.LatLng(bubble.lat, bubble.lng))

    return () => infoWindow.close()
  }, [map, bubble, navermaps])

  return (
    <MapDiv style={{ width: '100%', height: '100%' }}>
      <NaverMap
        defaultCenter={new navermaps.LatLng(36.5, 127.8)}
        defaultZoom={7}
        scaleControl={false}
        logoControlOptions={{ position: navermaps.Position.BOTTOM_LEFT }}
        mapDataControl={false}
        ref={handleMapRef}
      >
        {routePaths
          .filter(path => path.routeId !== selectedRouteId)
          .map(path => (
            <Polyline
              key={path.routeId}
              path={path.latLngs}
              strokeColor={
                hoveredRouteId === path.routeId ? '#9aa0a8' : '#c9ccd1'
              }
              strokeWeight={7}
              strokeLineCap="round"
              strokeLineJoin="round"
              clickable
              onClick={() => onSelectRoute(path.routeId)}
              onMouseover={() => setHoveredRouteId(path.routeId)}
              onMouseout={() => setHoveredRouteId(null)}
              zIndex={0}
            />
          ))}
        {selectedPath && (
          <Polyline
            key={`outline-${selectedPath.routeId}`}
            path={selectedPath.latLngs}
            strokeColor="#075C38"
            strokeWeight={11}
            strokeLineCap="round"
            strokeLineJoin="round"
            zIndex={1}
          />
        )}
        {selectedPath && (
          <Polyline
            key={`line-${selectedPath.routeId}`}
            path={selectedPath.latLngs}
            strokeColor="#14A866"
            strokeWeight={7}
            strokeLineCap="round"
            strokeLineJoin="round"
            zIndex={2}
          />
        )}

        {start && (
          <Marker
            position={
              new navermaps.LatLng(Number(start.lat), Number(start.lng))
            }
            icon={{ content: START_HTML }}
            zIndex={50}
          />
        )}
        {goal && (
          <Marker
            position={new navermaps.LatLng(Number(goal.lat), Number(goal.lng))}
            icon={{ content: GOAL_HTML }}
            zIndex={50}
          />
        )}

        {sleepSpots.map(spot => {
          const key = `sleep-${spot.sleepAreaId}`

          return (
            <Marker
              key={key}
              position={new navermaps.LatLng(spot.latitude, spot.longitude)}
              title={`${spot.name} 졸음쉼터`}
              icon={{
                content: `<div class="map-dot" data-selected="${key === selectedKey}" data-hover="${key === highlightKey}"></div>`,
              }}
              zIndex={key === selectedKey ? 90 : 10}
              onClick={() => onSelectStop(key)}
              onMouseover={() => onHoverStop(key)}
              onMouseout={() => onHoverStop(null)}
            />
          )
        })}
        {restSpots.map(spot => {
          const key = `rest-${spot.restAreaId}`

          return (
            <Marker
              key={key}
              position={new navermaps.LatLng(spot.lat, spot.lng)}
              title={spot.name}
              icon={{
                content: `<div class="map-pin" data-selected="${key === selectedKey}" data-hover="${key === highlightKey}">P</div>`,
              }}
              zIndex={key === selectedKey ? 100 : 20}
              onClick={() => onSelectStop(key)}
              onMouseover={() => onHoverStop(key)}
              onMouseout={() => onHoverStop(null)}
            />
          )
        })}
      </NaverMap>
    </MapDiv>
  )
}

export default Naver
