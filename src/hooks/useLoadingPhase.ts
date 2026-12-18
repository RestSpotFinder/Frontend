import { useEffect, useState } from 'react'
import {
  LoadingPhase,
  SKELETON_DELAY_MS,
  SLOW_MS,
  TIMEOUT_MS,
  loadingPhaseOf,
} from '@/lib/routeView'

/**
 * 불러오는 동안 지난 시간에 따라 'quiet' → 'skeleton'(0.2초) → 'slow'(8초) → 'timeout'(15초) 로 바꾼다.
 * startedAt 이 null 이면 불러오는 중이 아니다
 */
const useLoadingPhase = (startedAt: number | null): LoadingPhase | null => {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (startedAt == null) return
    const timers = [SKELETON_DELAY_MS, SLOW_MS, TIMEOUT_MS].map(ms =>
      setTimeout(
        () => setNow(Date.now()),
        Math.max(0, startedAt + ms - Date.now()),
      ),
    )

    return () => timers.forEach(clearTimeout)
  }, [startedAt])

  if (startedAt == null) return null

  return loadingPhaseOf(Math.max(0, now - startedAt))
}

export default useLoadingPhase
