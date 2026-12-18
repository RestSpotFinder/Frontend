import { useState } from 'react'
import { Place, RouteHistory } from '@/types'
import {
  RecentItem,
  addRecent,
  migrateRecent,
  recentKeyOf,
} from '@/lib/routeView'

const KEY = 'recent'

const readJson = <T>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key)

    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

/** 처음 열 때 예전 형식('route', 'place')이 있으면 한 목록으로 옮긴다 */
const readRecent = (): RecentItem[] => {
  const saved = readJson<RecentItem[] | null>(KEY, null)
  if (saved) return saved

  const migrated = migrateRecent(
    readJson<RouteHistory[]>('route', []),
    readJson<Place[]>('place', []),
  )
  localStorage.setItem(KEY, JSON.stringify(migrated))
  localStorage.removeItem('route')
  localStorage.removeItem('place')

  return migrated
}

/** 경로와 장소를 한 목록에 최근 순으로 기억한다 */
const useRecent = () => {
  const [items, setItems] = useState<RecentItem[]>(readRecent)

  const save = (next: RecentItem[]) => {
    localStorage.setItem(KEY, JSON.stringify(next))
    setItems(next)
  }

  return {
    items,
    addRoute: (route: RouteHistory) =>
      save(addRecent(readRecent(), { type: 'route', at: Date.now(), route })),
    addPlace: (place: Place) =>
      save(addRecent(readRecent(), { type: 'place', at: Date.now(), place })),
    remove: (item: RecentItem) =>
      save(
        readRecent().filter(other => recentKeyOf(other) !== recentKeyOf(item)),
      ),
  }
}

export default useRecent
