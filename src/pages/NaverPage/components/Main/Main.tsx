import { NaverMap } from '@/components'
import {
  InputSubmit,
  Title,
  PathInfo,
  RecentSearch,
  RestAreaInfo,
  Loading,
  RestAreaDetail,
} from '../'
import {
  Suspense,
  useState,
  useEffect,
  useEffectEvent,
  useMemo,
  useCallback,
} from 'react'
import { Place, Route, RouteHistory } from '@/types'
import { useGetRestSpots, useGetSleepSpots } from '@/apis/hooks'
import {
  errorMessageOf,
  fetchRoutes,
  fetchRoutesBySearchId,
} from '@/apis/routes'
import { mergeStops } from '@/lib/route'
import Notice from '../Notice/Notice'

const HISTORY_LIMIT = 5

const readHistory = <T,>(key: string): T[] => {
  try {
    return JSON.parse(localStorage.getItem(key) || '[]')
  } catch {
    return []
  }
}

const Main = () => {
  const [startPlace, setStartPlace] = useState<Place | null>(null)
  const [goalPlace, setGoalPlace] = useState<Place | null>(null)
  const [routeList, setRouteList] = useState<Route[]>()
  const [selectedRoute, setSelectedRoute] = useState<Route>()
  const [clickedRouteIndex, setClickedRouteIndex] = useState<number>(0)
  const [clickedMorePath, setClickedMorePath] = useState<boolean>(false)
  const [hasStartAndGoal, setHasStartAndGoal] = useState<boolean>(true)
  const [restSpotModalOpen, setRestSpotModalOpen] = useState<boolean>(false)
  const [showRouteList, setShowRouteList] = useState<boolean>(false)
  // 휴게소 선택은 이름이 아니라 id 로 구분한다 (같은 이름의 상·하행 휴게소가 있다)
  const [hoveredRestSpot, setHoveredRestSpot] = useState<number | null>(null)
  const [clickedRestSpot, setClickedRestSpot] = useState<number | null>(null)
  const [routeHistory, setRouteHistory] = useState(() =>
    readHistory<RouteHistory>('route'),
  )
  const [placeHistory, setPlaceHistory] = useState(() =>
    readHistory<Place>('place'),
  )
  const [clickedPlaceHistory, setClickedPlaceHistory] = useState<boolean>(false)
  const [selectedRestArea, setSelectedRestArea] = useState<number | null>(null)
  const [isSearching, setIsSearching] = useState<boolean>(false)
  const [searchError, setSearchError] = useState<string>('')
  const [mapRef, setMapRef] =
    useState<React.RefObject<naver.maps.Map | null> | null>(null)

  // navWidthPx 계산 (px 단위)
  const navWidthPx = useMemo(() => {
    if (typeof window === 'undefined') return 0
    const fontSize =
      parseFloat(getComputedStyle(document.documentElement).fontSize) || 16

    return 25.5 * fontSize
  }, [])

  // 지도 이동 함수
  const moveToLocation = (lat: number, lng: number, zoom: number = 16) => {
    if (mapRef?.current) {
      mapRef.current.setCenter(new naver.maps.LatLng(lat, lng))
      mapRef.current.setZoom(zoom)
    }
  }

  // 지도 준비 완료 시 mapRef 저장
  const handleMapReady = useCallback(
    (mapRef: React.RefObject<naver.maps.Map | null>) => {
      setMapRef(mapRef)
    },
    [],
  )

  const {
    data: restSpotList,
    isLoading: restSpotsLoading,
    isFetching: restSpotsFetching,
  } = useGetRestSpots({
    routeId: selectedRoute?.routeId,
  })
  const { data: sleepSpotList } = useGetSleepSpots({
    routeId: selectedRoute?.routeId,
  })

  const routeVisible = !!(routeList && showRouteList)
  const stopList = useMemo(
    () => mergeStops(restSpotList, sleepSpotList),
    [restSpotList, sleepSpotList],
  )

  const showRoutes = (routes: Route[]) => {
    setShowRouteList(true)
    setClickedMorePath(false)
    setRouteList(routes)
    setSelectedRoute(routes[0])
    setClickedRestSpot(null)
  }

  const saveRouteHistory = (history: RouteHistory[]) => {
    localStorage.setItem('route', JSON.stringify(history))
    setRouteHistory(history)
  }

  const addRouteHistory = (routeHistoryItem: RouteHistory) => {
    // 같은 출발·도착지 기록은 최신 것 하나만 남긴다
    const history = readHistory<RouteHistory>('route').filter(
      item => item.name !== routeHistoryItem.name,
    )

    saveRouteHistory([...history, routeHistoryItem].slice(-HISTORY_LIMIT))
  }

  const searchRoutes = async (start: Place, goal: Place) => {
    setIsSearching(true)
    setSearchError('')
    try {
      const routes = await fetchRoutes(start, goal)

      if (routes.length === 0) {
        setSearchError('경로를 찾지 못했습니다.')

        return
      }
      showRoutes(routes)
      addRouteHistory({
        name: start.name + ' -> ' + goal.name,
        searchId: routes[0].searchId,
        startPlace: start,
        goalPlace: goal,
      })
    } catch (error) {
      setSearchError(
        errorMessageOf(
          error,
          '경로를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.',
        ),
      )
    } finally {
      setIsSearching(false)
    }
  }

  const handleClickSearchRoutes = () => {
    if (startPlace && goalPlace) {
      setHasStartAndGoal(true)
      setClickedPlaceHistory(false)
      searchRoutes(startPlace, goalPlace)
    } else {
      setHasStartAndGoal(false)
    }
  }

  // 최근 검색한 경로를 다시 연다
  const handleSelectRouteHistory = async (history: RouteHistory) => {
    setStartPlace(history.startPlace)
    setGoalPlace(history.goalPlace)
    setHasStartAndGoal(true)
    setClickedPlaceHistory(false)
    setIsSearching(true)
    setSearchError('')
    try {
      showRoutes(await fetchRoutesBySearchId(history.searchId))
      setIsSearching(false)
    } catch {
      // 서버에서 보관 기한이 지나 지워진 경로다. 같은 출발·도착지로 새로 검색한다
      await searchRoutes(history.startPlace, history.goalPlace)
    }
  }

  const addPlaceHistory = (place: Place) => {
    const history = readHistory<Place>('place')
    if (history.length >= HISTORY_LIMIT) history.shift()

    history.push(place)
    localStorage.setItem('place', JSON.stringify(history))
    setPlaceHistory(history)
  }

  const clearHistory = (type: string) => {
    if (type) {
      localStorage.removeItem(type)
      if (type === 'route') setRouteHistory([])
      if (type === 'place') setPlaceHistory([])
    }
  }

  // 최근 검색한 장소 클릭 이벤트 처리
  const searchFromPlaceHistory = useEffectEvent(handleClickSearchRoutes)
  useEffect(() => {
    if (startPlace && goalPlace && clickedPlaceHistory) {
      // 최근 장소로 출발지·도착지가 채워지는 순간 길찾기를 시작한다
      // eslint-disable-next-line react-hooks/set-state-in-effect -- 검색 시작은 상태가 다 채워진 뒤에만 알 수 있다
      searchFromPlaceHistory()
    }
  }, [startPlace, goalPlace, clickedPlaceHistory])

  // PathInfo가 보일 때 항상 첫 번째 경로가 클릭되게
  const [prevRouteView, setPrevRouteView] = useState({
    routeList,
    showRouteList,
  })
  if (
    prevRouteView.routeList !== routeList ||
    prevRouteView.showRouteList !== showRouteList
  ) {
    setPrevRouteView({ routeList, showRouteList })
    if (routeList && showRouteList && routeList.length > 0) {
      setClickedRouteIndex(1)
      setSelectedRoute(routeList[0])
      setRestSpotModalOpen(true)
    }
  }

  // selectedRoute가 바뀌면 상세패널 닫기
  const [prevSelectedRoute, setPrevSelectedRoute] = useState(selectedRoute)
  if (prevSelectedRoute !== selectedRoute) {
    setPrevSelectedRoute(selectedRoute)
    setSelectedRestArea(null)
  }

  return (
    <div className="box-border flex h-screen overflow-x-hidden">
      <div className="z-10 flex w-[25.5em] min-w-[25.5em] flex-col transition-[width] duration-300">
        <div className="box-border flex h-screen w-full flex-col overflow-hidden bg-white shadow-[2px_0_15px_rgba(0,0,0,0.2)]">
          <Title />
          <InputSubmit
            startPlace={startPlace}
            setStartPlace={setStartPlace}
            goalPlace={goalPlace}
            setGoalPlace={setGoalPlace}
            setRouteList={setRouteList}
            handleClickSearchRoutes={handleClickSearchRoutes}
            setRestSpotModalOpen={setRestSpotModalOpen}
            hasStartAndGoal={hasStartAndGoal}
            setShowRouteList={setShowRouteList}
            showRouteList={showRouteList}
            addPlaceHistory={addPlaceHistory}
            moveToLocation={moveToLocation}
          />
          {searchError && (
            <p
              className="text-crimson px-6 pb-2 text-[0.8em] font-semibold"
              role="alert"
            >
              {searchError}
            </p>
          )}
          {/* 공지사항은 PathInfo가 아닐 때만 노출 */}
          {!routeVisible && <Notice />}
          {isSearching ? (
            <Loading />
          ) : (
            <>
              {routeList && showRouteList ? (
                <PathInfo
                  routeList={routeList}
                  setRouteList={setRouteList}
                  selectedRoute={selectedRoute}
                  setSelectedRoute={setSelectedRoute}
                  clickedRouteIndex={clickedRouteIndex}
                  setClickedRouteIndex={setClickedRouteIndex}
                  startPlace={startPlace}
                  goalPlace={goalPlace}
                  clickedMorePath={clickedMorePath}
                  setClickedMorePath={setClickedMorePath}
                  setRestSpotModalOpen={setRestSpotModalOpen}
                  setClickedRestSpot={setClickedRestSpot}
                />
              ) : (
                <RecentSearch
                  startPlace={startPlace}
                  goalPlace={goalPlace}
                  setStartPlace={setStartPlace}
                  setGoalPlace={setGoalPlace}
                  routeHistory={routeHistory}
                  placeHistory={placeHistory}
                  clearHistory={clearHistory}
                  onSelectRouteHistory={handleSelectRouteHistory}
                  setClickedPlaceHistory={setClickedPlaceHistory}
                />
              )}
            </>
          )}
        </div>
      </div>

      <div className="box-border h-screen grow overflow-x-hidden">
        {/* 지도 SDK 가 준비될 때까지 지도 자리만 비워 둔다 */}
        <Suspense fallback={null}>
          <NaverMap
            start={startPlace}
            goal={goalPlace}
            routeList={routeList}
            selectedRoute={selectedRoute}
            setSelectedRoute={setSelectedRoute}
            restSpotList={routeVisible ? restSpotList : undefined}
            sleepSpotList={routeVisible ? sleepSpotList : undefined}
            leftInsetPx={restSpotModalOpen ? navWidthPx * 0.95 : 0}
            setClickedRestSpot={setClickedRestSpot}
            clickedRestSpot={clickedRestSpot}
            onMapReady={handleMapReady}
          />
        </Suspense>
      </div>
      {/* RestAreaInfo와 RestAreaDetail을 flex row로 나란히 */}
      {selectedRoute && restSpotModalOpen && (
        <>
          <div
            className="fixed z-30 flex h-full w-[28em] scale-90 flex-col backdrop-blur-sm transition-[left,transform] duration-300 max-md:w-[72vw]"
            style={{ left: navWidthPx, top: 0 }}
          >
            <RestAreaInfo
              isActive={true}
              route={selectedRoute}
              restSpotModalOpen={restSpotModalOpen}
              setRestSpotModalOpen={setRestSpotModalOpen}
              hoveredRestSpot={hoveredRestSpot}
              setHoveredRestSpot={setHoveredRestSpot}
              clickedRestSpot={clickedRestSpot}
              setClickedRestSpot={setClickedRestSpot}
              clickedRouteIndex={clickedRouteIndex}
              restSpotList={restSpotList}
              stopList={stopList}
              isLoading={restSpotsLoading}
              isFetching={restSpotsFetching}
              setSelectedRestArea={setSelectedRestArea}
            />
          </div>
          {selectedRestArea && (
            <div
              className="fixed z-40 flex h-full w-[28em] scale-90 flex-col transition-[left,transform] duration-300"
              style={{ left: `calc(${navWidthPx}px + 27em)`, top: 0 }}
            >
              <RestAreaDetail
                restAreaId={selectedRestArea}
                onClose={() => setSelectedRestArea(null)}
              />
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default Main
