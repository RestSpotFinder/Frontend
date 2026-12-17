import { SleepSpot } from '@/types'
import { formatMinutes } from '@/lib/route'

interface SleepAreaInfoContentProps {
  sleepSpot: SleepSpot
}

/** 휴게소 목록 사이에 끼워 보여주는 졸음쉼터 한 줄 */
const SleepAreaInfoContent = ({ sleepSpot }: SleepAreaInfoContentProps) => {
  const {
    name,
    routeName,
    distanceFromStart,
    minutesFromStart,
    parkingSpaceCount,
    hasRestroom,
  } = sleepSpot

  return (
    <div className="flex items-center gap-3 bg-indigo-50/40 px-4 py-2">
      <header className="relative mr-8 flex h-10 w-12 items-center justify-center pb-3">
        <span className="text-xl">🌙</span>
        <span className="absolute top-[70%] left-1/2 w-full -translate-x-1/2 text-center text-[0.525rem] font-bold text-indigo-900">
          졸음쉼터
        </span>
      </header>
      <section className="-ml-4 flex w-full flex-1 flex-row items-center justify-between">
        <div className="flex flex-col gap-0.5 text-[0.85rem] font-bold text-black/70">
          <span>
            {name} - {routeName}
          </span>
          <span className="text-[0.8rem] font-semibold text-[#666]">
            {distanceFromStart != null && `출발 후 ${distanceFromStart}km`}
            {minutesFromStart != null &&
              ` · ${formatMinutes(minutesFromStart)}`}
            {parkingSpaceCount > 0 && ` · 주차 ${parkingSpaceCount}면`}
          </span>
        </div>
        {hasRestroom && (
          <span className="relative ml-2 flex h-6 w-6 items-center justify-center rounded-full border border-black/20 text-[0.75rem]">
            🚻
          </span>
        )}
      </section>
    </div>
  )
}

export default SleepAreaInfoContent
