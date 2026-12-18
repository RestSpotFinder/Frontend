import { useEffect, useState } from 'react'
import { finishLeave, LEAVE_MS, Presence, presenceFor } from '@/lib/presence'

/**
 * value 가 없어져도 ms 동안 마지막 값을 leaving 으로 남겨,
 * 들어올 때와 같은 길로 빠지는 움직임을 보여 줄 수 있게 한다
 */
const usePresence = <T>(value: T | undefined, ms = LEAVE_MS): Presence<T> => {
  const [state, setState] = useState<Presence<T>>({
    shown: value,
    leaving: false,
  })

  // 렌더 중에 값 변화를 바로 반영한다 (이전 값과 다를 때만 다시 그린다)
  const next = presenceFor(state, value)
  if (next !== state) setState(next)

  useEffect(() => {
    if (!next.leaving) return
    const timer = setTimeout(() => setState(finishLeave), ms)

    return () => clearTimeout(timer)
  }, [next.leaving, ms])

  return next
}

export default usePresence
