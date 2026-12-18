import { Suspense, useMemo, useRef, useState } from 'react'
import cx from 'clsx'
import { NaverMap } from '@/components'
import Icon from '@/components/Icon/Icon'
import { Place, Route } from '@/types'
import { useGetRestSpots, useGetSleepSpots } from '@/apis/hooks'
import { fetchRoutes, fetchRoutesBySearchId } from '@/apis/routes'
import { mergeStops } from '@/lib/route'
import {
  DEFAULT_FILTERS,
  ErrorKind,
  NoRouteError,
  RecentItem,
  StopFilters,
  TIMEOUT_MS,
  TimelineRow,
  applyFilters,
  buildTimeline,
  errorKindOf,
  hasFacilityFilter,
  summaryOf,
  toRouteCards,
} from '@/lib/routeView'
import { track } from '@/lib/analytics'
import { reportError } from '@/lib/monitoring'
import { useLoadingPhase, usePresence, useRecent } from '@/hooks'
import SearchBox from '../SearchBox/SearchBox'
import NoticeButton from '../NoticeButton/NoticeButton'
import RecentList from '../RecentList/RecentList'
import RouteCards from '../RouteResult/RouteCards'
import FilterChips from '../RouteResult/FilterChips'
import StopTimeline from '../RouteResult/StopTimeline'
import {
  EmptyFilter,
  ErrorState,
  RouteSkeleton,
  RowsSkeleton,
} from '../RouteResult/PanelStates'
import RestAreaCard from '../RestAreaCard/RestAreaCard'

const FILTER_NAMES: Record<keyof StopFilters, string> = {
  gas: '주유소',
  ev: '전기차 충전',
  pharmacy: '약국',
  sleep: '졸음쉼터',
}

interface SearchState {
  startedAt: number | null
  error: ErrorKind | null
}

type Hover = { key: string; from: 'list' | 'map' } | null

/** 웹 화면: 왼쪽 패널(검색 · 경로 · 휴게소 목록)과 오른쪽 지도(상세 카드) */
const Main = () => {
  const [start, setStart] = useState<Place | null>(null)
  const [goal, setGoal] = useState<Place | null>(null)
  const [routes, setRoutes] = useState<Route[]>()
  const [routeId, setRouteId] = useState<number>()
  const [search, setSearch] = useState<SearchState>({
    startedAt: null,
    error: null,
  })
  const [filters, setFilters] = useState<StopFilters>(DEFAULT_FILTERS)
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [hover, setHover] = useState<Hover>(null)
  const [scrollSignal, setScrollSignal] = useState(0)
  const [fitSignal, setFitSignal] = useState(0)
  const [listScrolled, setListScrolled] = useState(false)
  const requestRef = useRef(0)
  const recent = useRecent()

  const phase = useLoadingPhase(search.startedAt)
  const timedOut = phase === 'timeout'
  const loading = search.startedAt != null && !timedOut
  const error: ErrorKind | null = timedOut ? 'server' : search.error

  const selectedRoute = routes?.find(route => route.routeId === routeId)
  const { data: restSpots, isLoading: restLoading } = useGetRestSpots({
    routeId: selectedRoute?.routeId,
  })
  const { data: sleepSpots } = useGetSleepSpots({
    routeId: selectedRoute?.routeId,
  })

  const cards = useMemo(() => toRouteCards(routes ?? []), [routes])
  // 지도에도 카드로 합친 경로만 그린다 (같은 길을 겹쳐 그리지 않는다)
  const cardRoutes = useMemo(() => cards.map(card => card.route), [cards])
  const stops = useMemo(
    () => applyFilters(mergeStops(restSpots, sleepSpots), filters),
    [restSpots, sleepSpots, filters],
  )
  const timeline = useMemo(
    () =>
      selectedRoute ? buildTimeline(stops, start, goal, selectedRoute) : [],
    [stops, start, goal, selectedRoute],
  )
  const shownRest = stops.flatMap(stop =>
    stop.kind === 'rest' ? [stop.spot] : [],
  )
  const shownSleep = stops.flatMap(stop =>
    stop.kind === 'sleep' ? [stop.spot] : [],
  )
  // 필터로 빠진 휴게소는 고른 상태도 푼다
  const activeKey =
    selectedKey && timeline.some(row => row.key === selectedKey)
      ? selectedKey
      : null
  const selectedRest = activeKey?.startsWith('rest-')
    ? shownRest.find(spot => `rest-${spot.restAreaId}` === activeKey)
    : undefined
  // 닫을 때도 카드가 들어온 길로 빠지도록 잠시 남겨 둔다
  const card = usePresence(selectedRest)
  const noRestLeft =
    hasFacilityFilter(filters) &&
    !restLoading &&
    !!restSpots?.length &&
    shownRest.length === 0

  const resetResult = () => {
    requestRef.current += 1
    setRoutes(undefined)
    setRouteId(undefined)
    setSelectedKey(null)
    setSearch({ startedAt: null, error: null })
  }

  const runSearch = async (from: Place, to: Place, searchId?: number) => {
    const id = ++requestRef.current
    const startedAt = Date.now()
    setSearch({ startedAt, error: null })
    setSelectedKey(null)
    track({ name: 'get_directions' })

    try {
      let result: Route[]
      if (searchId != null) {
        // 서버 보관 기한이 지나 지워진 경로면 같은 출발·도착지로 새로 찾는다
        result = await fetchRoutesBySearchId(searchId).catch(() =>
          fetchRoutes(from, to),
        )
      } else {
        result = await fetchRoutes(from, to)
      }
      if (id !== requestRef.current) return
      if (Date.now() - startedAt >= TIMEOUT_MS) {
        track({
          name: 'directions_result',
          params: {
            result: 'server',
            route_count: 0,
            elapsed_ms: Date.now() - startedAt,
          },
        })
        setSearch({ startedAt: null, error: 'server' })

        return
      }
      if (result.length === 0) throw new NoRouteError()

      track({
        name: 'directions_result',
        params: {
          result: 'ok',
          route_count: toRouteCards(result).length,
          elapsed_ms: Date.now() - startedAt,
        },
      })
      setRoutes(result)
      // 처음에는 맨 앞 카드(추천)를 고른다
      setRouteId(toRouteCards(result)[0].route.routeId)
      setFilters(DEFAULT_FILTERS)
      setSearch({ startedAt: null, error: null })
      recent.addRoute({
        name: `${from.name} -> ${to.name}`,
        searchId: result[0].searchId,
        startPlace: from,
        goalPlace: to,
      })
    } catch (e) {
      if (id !== requestRef.current) return
      track({
        name: 'directions_result',
        params: {
          result: errorKindOf(e),
          route_count: 0,
          elapsed_ms: Date.now() - startedAt,
        },
      })
      reportError(e, 'route')
      setSearch({ startedAt: null, error: errorKindOf(e) })
    }
  }

  const handleSelectPlace = (type: 'start' | 'goal', place: Place) => {
    track({
      name: 'place_selected',
      params: { target: type, source: 'search' },
    })
    recent.addPlace(place)
    if (type === 'start') setStart(place)
    else setGoal(place)

    const from = type === 'start' ? place : start
    const to = type === 'goal' ? place : goal
    if (from && to) runSearch(from, to)
  }

  const handleEdit = (type: 'start' | 'goal') => {
    if (type === 'start') setStart(null)
    else setGoal(null)
    resetResult()
  }

  const handleSwap = () => {
    track({ name: 'places_swapped' })
    setStart(goal)
    setGoal(start)
    if (start && goal) runSearch(goal, start)
    else resetResult()
  }

  const handlePickRecent = (item: RecentItem) => {
    if (item.type === 'route') {
      track({ name: 'recent_route_selected' })
      const { startPlace, goalPlace, searchId } = item.route
      setStart(startPlace)
      setGoal(goalPlace)
      runSearch(startPlace, goalPlace, searchId)

      return
    }
    if (!start || (start && goal)) {
      track({
        name: 'place_selected',
        params: { target: 'start', source: 'recent' },
      })
      setStart(item.place)
      if (goal && !start) runSearch(item.place, goal)
    } else {
      track({
        name: 'place_selected',
        params: { target: 'goal', source: 'recent' },
      })
      setGoal(item.place)
      runSearch(start, item.place)
    }
  }

  const handleSelectRoute = (id: number) => {
    setRouteId(id)
    setSelectedKey(null)
    track({
      name: 'route_selected',
      params: {
        route_index: cards.findIndex(card => card.route.routeId === id),
        route_count: cards.length,
      },
    })
  }

  const handleSelectRow = (
    row: Extract<TimelineRow, { kind: 'rest' | 'sleep' }>,
  ) => {
    setSelectedKey(row.key)
    if (row.kind === 'rest') {
      track({
        name: 'rest_spot_area_clicked',
        params: { rest_area_name: row.spot.name, from: 'list' },
      })
    }
  }

  const handleSelectFromMap = (key: string) => {
    const row = timeline.find(item => item.key === key)
    if (row?.kind === 'rest') {
      track({
        name: 'rest_spot_area_clicked',
        params: { rest_area_name: row.spot.name, from: 'map' },
      })
    }
    setSelectedKey(key)
    setScrollSignal(n => n + 1)
  }

  const toggleFilter = (key: keyof StopFilters) => {
    track({
      name: 'filter_toggled',
      params: { filter: key, on: !filters[key] },
    })
    setFilters(value => ({ ...value, [key]: !value[key] }))
  }

  const resetFilters = () => {
    track({ name: 'filters_cleared' })
    setFilters(DEFAULT_FILTERS)
  }

  const retrySearch = () => {
    if (!start || !goal) return
    track({ name: 'retry_clicked', params: { where: 'routes' } })
    runSearch(start, goal)
  }

  const removeRecent = (item: RecentItem) => {
    if (item.type === 'route') {
      track({ name: 'recent_route_removed', params: { all: false } })
    }
    recent.remove(item)
  }

  const activeFilterNames = (['gas', 'ev', 'pharmacy'] as const)
    .filter(key => filters[key])
    .map(key => FILTER_NAMES[key])
    .join('·')

  const hasResult = !!routes && !loading && !error

  return (
    <div className="bg-bg-weak flex h-dvh w-full overflow-hidden max-md:flex-col">
      <aside className="border-divider z-10 flex h-full w-[400px] shrink-0 flex-col border-r bg-white max-lg:w-[360px] max-md:h-[58dvh] max-md:w-full max-md:border-r-0 max-md:border-b">
        <header className="flex h-15 shrink-0 items-center gap-2.5 px-4">
          <span className="bg-brand flex size-8 items-center justify-center rounded-[10px] text-white">
            <Icon name="road" size={20} strokeWidth={2.2} />
          </span>
          <h1 className="text-lg leading-6 font-bold tracking-[-0.3px]">
            RestSpotFinder
          </h1>
          <NoticeButton />
        </header>

        <div className="shrink-0 px-4 pt-1 pb-4">
          <SearchBox
            start={start}
            goal={goal}
            onSelect={handleSelectPlace}
            onEdit={handleEdit}
            onSwap={handleSwap}
          />
        </div>

        {loading && phase !== 'quiet' && (
          <RouteSkeleton slow={phase === 'slow'} />
        )}

        {error && (
          <>
            <div className="bg-bg-weak h-2 shrink-0" />
            <ErrorState kind={error} onRetry={retrySearch} />
          </>
        )}

        {!routes && !loading && !error && (
          <RecentList
            items={recent.items}
            onPick={handlePickRecent}
            onRemove={removeRecent}
          />
        )}

        {hasResult && (
          <>
            <RouteCards
              cards={cards}
              selectedId={routeId}
              onSelect={card => handleSelectRoute(card.route.routeId!)}
            />
            <div className="bg-bg-weak h-2 shrink-0" />
            <div
              className={cx(
                'shrink-0 border-b transition-colors duration-150',
                listScrolled ? 'border-divider' : 'border-transparent',
              )}
            >
              <p
                aria-live="polite"
                className="px-4 pt-4 pb-3 text-lg leading-6 font-bold tracking-[-0.3px]"
              >
                {restLoading ? '휴게소를 찾고 있어요' : summaryOf(stops)}
              </p>
              <FilterChips filters={filters} onToggle={toggleFilter} />
            </div>
            <div
              className="min-h-0 flex-1 overflow-y-auto"
              onScroll={e => setListScrolled(e.currentTarget.scrollTop > 0)}
            >
              {restLoading ? (
                <RowsSkeleton />
              ) : noRestLeft ? (
                <EmptyFilter
                  label={`${activeFilterNames} 있는`}
                  onReset={resetFilters}
                />
              ) : (
                <StopTimeline
                  rows={timeline}
                  selectedKey={activeKey}
                  hoveredKey={hover?.key ?? null}
                  scrollSignal={scrollSignal}
                  onSelect={handleSelectRow}
                  onHover={key => setHover(key ? { key, from: 'list' } : null)}
                />
              )}
            </div>
          </>
        )}
      </aside>

      <main className="relative min-h-0 min-w-0 flex-1 bg-[#eef1ee]">
        {/* 지도가 오기 전엔 회색 바탕만 두고, 오면 200ms 동안 나타난다 */}
        <Suspense fallback={null}>
          <div className="animate-fade-in h-full">
            <NaverMap
              start={start}
              goal={goal}
              routes={hasResult ? cardRoutes : undefined}
              selectedRouteId={routeId}
              onSelectRoute={handleSelectRoute}
              restSpots={hasResult ? shownRest : undefined}
              sleepSpots={hasResult ? shownSleep : undefined}
              selectedKey={activeKey}
              hoveredKey={hover?.key ?? null}
              highlightKey={hover?.from === 'list' ? hover.key : null}
              onSelectStop={handleSelectFromMap}
              onHoverStop={key => setHover(key ? { key, from: 'map' } : null)}
              onClearSelection={() => setSelectedKey(null)}
              insets={{
                top: 40,
                bottom: 40,
                left: 0,
                right: selectedRest ? 360 + 48 : 0,
              }}
              fitSignal={fitSignal}
            />
          </div>
        </Suspense>

        {card.shown && (
          <div className="pointer-events-none absolute inset-6 flex items-start justify-end max-md:inset-3 max-md:items-end max-md:justify-center">
            <RestAreaCard
              spot={card.shown}
              leaving={card.leaving}
              onClose={() => setSelectedKey(null)}
            />
          </div>
        )}

        {hasResult && (
          <button
            type="button"
            aria-label="경로 전체 보기"
            title="경로 전체 보기"
            onClick={() => setFitSignal(n => n + 1)}
            className={cx(
              'pressable hover:bg-bg-pressed absolute right-6 bottom-6 flex size-11 items-center justify-center rounded-xl bg-white shadow-[0_1px_4px_rgba(0,0,0,0.08)]',
              selectedRest && 'max-md:hidden',
            )}
          >
            <Icon name="fit" size={20} />
          </button>
        )}
      </main>
    </div>
  )
}

export default Main
