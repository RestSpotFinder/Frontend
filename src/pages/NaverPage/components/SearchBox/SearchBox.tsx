import { useRef, useState } from 'react'
import { Place } from '@/types'
import Icon from '@/components/Icon/Icon'
import PlaceInput from './PlaceInput'

interface SearchBoxProps {
  start: Place | null
  goal: Place | null
  onSelect: (type: 'start' | 'goal', place: Place) => void
  onEdit: (type: 'start' | 'goal') => void
  onSwap: () => void
}

const ROW = 44
const SWAP_MS = 200

/** 출발·도착 두 칸과 바꾸기 버튼 */
const SearchBox = ({
  start,
  goal,
  onSelect,
  onEdit,
  onSwap,
}: SearchBoxProps) => {
  const [swapping, setSwapping] = useState(false)
  const startRef = useRef<HTMLInputElement>(null)
  const goalRef = useRef<HTMLInputElement>(null)

  // 두 이름이 서로 자리로 200ms 미끄러진 뒤 실제로 바꾼다
  const handleSwap = () => {
    if ((!start && !goal) || swapping) return
    const reduce = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    ).matches
    if (reduce) return onSwap()

    setSwapping(true)
    setTimeout(() => {
      setSwapping(false)
      onSwap()
      // 빈 칸이 생기면 그 칸에 커서를 둔다
      if (!goal) startRef.current?.focus()
      else if (!start) goalRef.current?.focus()
    }, SWAP_MS)
  }

  return (
    <div className="bg-bg-weak flex items-center gap-2 rounded-xl py-1 pr-1 pl-3.5">
      <div className="flex min-w-0 flex-1 flex-col">
        <PlaceInput
          type="start"
          place={start}
          inputRef={startRef}
          onSelect={place => onSelect('start', place)}
          onEdit={() => onEdit('start')}
          shiftY={swapping ? ROW + 1 : 0}
        />
        <div className="bg-divider ml-7 h-px" />
        <PlaceInput
          type="goal"
          place={goal}
          inputRef={goalRef}
          onSelect={place => onSelect('goal', place)}
          onEdit={() => onEdit('goal')}
          shiftY={swapping ? -(ROW + 1) : 0}
        />
      </div>
      <button
        type="button"
        aria-label="출발지와 도착지 바꾸기"
        onClick={handleSwap}
        className="pressable text-fg-muted hover:text-fg flex size-10 shrink-0 items-center justify-center rounded-full bg-white shadow-[0_1px_4px_rgba(0,0,0,0.08)]"
      >
        <Icon name="swap" size={18} />
      </button>
    </div>
  )
}

export default SearchBox
