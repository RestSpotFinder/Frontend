import {
  Container as MapDiv,
  NaverMap,
  useNavermaps,
  Polyline,
} from 'react-naver-maps'
import {
  useEffect,
  useMemo,
  Dispatch,
  SetStateAction,
  useRef,
  useState,
} from 'react'
import { CustomMarker, RestSpotMarker, SleepSpotMarker } from '@/components'
import { Place, Route, RestSpot, SleepSpot } from '@/types'
import { boundsOf } from '@/lib/route'
import InfoWindow from './InfoWindow'
import ReactDOMServer from 'react-dom/server'

interface NaverProps {
  start?: Place | null
  goal?: Place | null
  waypoints?: Place[]
  routeList?: Route[]
  selectedRoute?: Route
  setSelectedRoute: Dispatch<SetStateAction<Route | undefined>>
  restSpotList?: RestSpot[]
  sleepSpotList?: SleepSpot[]
  /** 지도 왼쪽을 덮고 있는 패널 폭(px). 경로를 화면에 맞출 때 이만큼 비워 둔다 */
  leftInsetPx?: number
  setClickedRestSpot: Dispatch<SetStateAction<number | null>>
  clickedRestSpot: number | null
  onMapReady?: (mapRef: React.RefObject<naver.maps.Map>) => void
}

const Naver = ({
  start,
  goal,
  waypoints,
  routeList,
  selectedRoute,
  setSelectedRoute,
  restSpotList,
  sleepSpotList,
  leftInsetPx = 0,
  setClickedRestSpot,
  clickedRestSpot,
  onMapReady,
}: NaverProps) => {
  const navermaps = useNavermaps()
  const mapRef = useRef<naver.maps.Map>(null)
  const [hoveredSpotName, setHoveredSpotName] = useState<string>('')
  const [hoveredSpotPosition, setHoveredSpotPosition] = useState<{
    lat: number
    lng: number
  } | null>(null)
  const [infoWindow, setInfoWindow] = useState<naver.maps.InfoWindow | null>(
    null,
  )

  useEffect(() => {
    if (mapRef.current && onMapReady) {
      onMapReady(mapRef)
    }
  }, [mapRef.current, onMapReady])

  useEffect(() => {
    start &&
      mapRef.current?.setCenter(
        new naver.maps.LatLng(parseFloat(start.lat), parseFloat(start.lng)),
      )
  }, [start, mapRef])

  useEffect(() => {
    goal &&
      mapRef.current?.setCenter(
        new naver.maps.LatLng(parseFloat(goal.lat), parseFloat(goal.lng)),
      )
  }, [goal, mapRef])

  // 경로마다 좌표가 수천 개라, 렌더링할 때마다 LatLng 객체를 다시 만들지 않도록 기억해 둔다
  const routePaths = useMemo(
    () =>
      (routeList ?? []).map(route => ({
        routeId: route.routeId,
        routeOption: route.routeOption,
        latLngs: route.path.map(
          point => new navermaps.LatLng(point.lat, point.lng),
        ),
      })),
    [routeList, navermaps],
  )

  // 경로를 고르면 경로 전체가 보이도록 지도를 맞춘다
  useEffect(() => {
    const bounds = selectedRoute && boundsOf(selectedRoute.path)
    if (!bounds || !mapRef.current) return

    // 화면이 좁을 때 왼쪽 여백이 지도 폭을 넘지 않도록 제한한다
    const mapWidth = mapRef.current.getSize().width
    const left = Math.max(60, Math.min(60 + leftInsetPx, mapWidth - 240))

    mapRef.current.fitBounds(
      new navermaps.LatLngBounds(
        new navermaps.LatLng(bounds.south, bounds.west),
        new navermaps.LatLng(bounds.north, bounds.east),
      ),
      { top: 60, right: 60, bottom: 60, left },
    )
  }, [selectedRoute?.routeId])

  const handleClickRoute = (routeOption: string) => {
    setSelectedRoute(
      routeList?.find(route => route.routeOption === routeOption),
    )
  }

  const showInfoWindow = (name: string, lat: number, lng: number) => {
    setHoveredSpotName(name)
    setHoveredSpotPosition({ lat, lng })
  }

  const hideInfoWindow = () => {
    setHoveredSpotName('')
    setHoveredSpotPosition(null)
  }

  // InfoWindow 네이티브로 관리
  useEffect(() => {
    if (!mapRef.current) return
    if (hoveredSpotName && hoveredSpotPosition) {
      // 기존 InfoWindow 제거
      if (infoWindow) infoWindow.setMap(null)
      const iw = new navermaps.InfoWindow({
        content: ReactDOMServer.renderToString(
          <InfoWindow name={hoveredSpotName} />,
        ),
        position: new navermaps.LatLng(
          hoveredSpotPosition.lat,
          hoveredSpotPosition.lng,
        ),
        pixelOffset: new navermaps.Point(0, -24),
        backgroundColor: 'transparent',
        borderColor: 'transparent',
        borderWidth: 0,
        disableAnchor: true,
      })
      iw.setMap(mapRef.current)
      setInfoWindow(iw)
    } else {
      if (infoWindow) {
        infoWindow.setMap(null)
        setInfoWindow(null)
      }
    }

    return () => {
      if (infoWindow) {
        infoWindow.setMap(null)
        setInfoWindow(null)
      }
    }
  }, [hoveredSpotName, hoveredSpotPosition])

  return (
    <MapDiv style={{ width: '100%', height: '100dvh' }}>
      <NaverMap
        defaultCenter={new navermaps.LatLng(37.3595704, 127.105399)}
        defaultZoom={12}
        ref={mapRef}
      >
        {start && (
          <CustomMarker
            position={{
              lat: parseFloat(start.lat),
              lng: parseFloat(start.lng),
            }}
            type="start"
          />
        )}
        {goal && (
          <CustomMarker
            position={{
              lat: parseFloat(goal.lat),
              lng: parseFloat(goal.lng),
            }}
            type="goal"
          />
        )}
        {waypoints &&
          waypoints.map((waypoint, idx) => {
            return (
              <CustomMarker
                position={{
                  lat: parseFloat(waypoint.lat),
                  lng: parseFloat(waypoint.lng),
                }}
                type="waypoints"
                key={idx}
                waypointsIndex={idx + 1}
              />
            )
          })}
        {restSpotList &&
          restSpotList.map(spot => {
            return (
              <div key={spot.restAreaId}>
                <RestSpotMarker
                  position={{
                    lat: spot.lat,
                    lng: spot.lng,
                  }}
                  onClick={() => setClickedRestSpot(spot.restAreaId)}
                  onDoubleClick={() => window.open(spot.naverMapUrl, '_blank')}
                  onMouseEnter={() =>
                    showInfoWindow(spot.name, spot.lat, spot.lng)
                  }
                  onMouseLeave={hideInfoWindow}
                  clicked={clickedRestSpot === spot.restAreaId}
                />
              </div>
            )
          })}
        {sleepSpotList &&
          sleepSpotList.map(spot => (
            <SleepSpotMarker
              key={spot.sleepAreaId}
              position={{ lat: spot.latitude, lng: spot.longitude }}
              onMouseEnter={() =>
                showInfoWindow(
                  `${spot.name} 졸음쉼터`,
                  spot.latitude,
                  spot.longitude,
                )
              }
              onMouseLeave={hideInfoWindow}
            />
          ))}
        {start &&
          goal &&
          routePaths.map(path => (
            <Polyline
              key={path.routeId}
              path={path.latLngs}
              strokeLineCap="round"
              strokeLineJoin="round"
              strokeColor={`${path.routeOption === selectedRoute?.routeOption ? '#2DB400' : '#A9A9A9'}`}
              strokeOpacity={0.8}
              strokeWeight={6}
              clickable={true}
              onClick={() => handleClickRoute(path.routeOption)}
              zIndex={selectedRoute?.routeOption === path.routeOption ? 1 : 0}
            />
          ))}
      </NaverMap>
    </MapDiv>
  )
}

export default Naver
