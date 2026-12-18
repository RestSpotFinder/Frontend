import cx from 'clsx'
import { useEffect, useRef } from 'react'
import { TimelineRow, facilitiesOf } from '@/lib/routeView'
import Icon from '@/components/Icon/Icon'

interface StopTimelineProps {
  rows: TimelineRow[]
  selectedKey: string | null
  hoveredKey: string | null
  /** 지도에서 고르면 바뀌는 값. 바뀔 때 고른 줄로 스크롤한다 */
  scrollSignal: number
  onSelect: (row: Extract<TimelineRow, { kind: 'rest' | 'sleep' }>) => void
  onHover: (key: string | null) => void
}

/** 출발 → 쉴 곳 → 도착을 한 줄기 선으로 잇는 목록 */
const StopTimeline = ({
  rows,
  selectedKey,
  hoveredKey,
  scrollSignal,
  onSelect,
  onHover,
}: StopTimelineProps) => {
  const listRef = useRef<HTMLOListElement>(null)

  useEffect(() => {
    if (!scrollSignal || !selectedKey) return
    listRef.current
      ?.querySelector(`[data-key="${selectedKey}"]`)
      ?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    // 지도에서 고를 때만 스크롤한다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scrollSignal])

  return (
    <ol ref={listRef} aria-label="경로 위 쉴 곳" className="pb-4">
      {rows.map((row, index) => {
        const selected = row.key === selectedKey
        const first = index === 0
        const last = index === rows.length - 1

        return (
          <li
            key={row.key}
            data-key={row.key}
            className={cx(
              'relative flex items-center pr-4 transition-colors duration-150',
              selected
                ? 'bg-brand-weak'
                : row.key === hoveredKey && 'bg-bg-pressed',
              row.kind === 'gap'
                ? 'min-h-10'
                : row.kind === 'sleep'
                  ? 'min-h-11'
                  : 'min-h-16',
            )}
          >
            {/* 줄기 선 */}
            <span
              aria-hidden
              className="bg-track absolute left-[27px] w-0.5"
              style={{ top: first ? '50%' : 0, bottom: last ? '50%' : 0 }}
            />
            <span
              aria-hidden
              className="relative flex w-14 shrink-0 justify-center"
            >
              {row.kind === 'start' && (
                <span className="border-brand size-4 rounded-full border-4 bg-white" />
              )}
              {row.kind === 'goal' && (
                <span className="bg-ink size-3.5 rounded-[3px]" />
              )}
              {row.kind === 'rest' && (
                <span
                  className={cx(
                    'flex items-center justify-center rounded-full font-bold transition-all duration-150',
                    selected
                      ? 'bg-brand size-[26px] border-[3px] border-white text-[13px] text-white shadow-[0_0_0_1px_var(--color-brand)]'
                      : 'border-brand text-brand size-[22px] border-2 bg-white text-xs',
                  )}
                >
                  P
                </span>
              )}
              {row.kind === 'sleep' && (
                <span className="bg-info-weak flex size-[18px] items-center justify-center rounded-full border-2 border-white">
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="#1a6ae0"
                  >
                    <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" />
                  </svg>
                </span>
              )}
            </span>

            {(row.kind === 'start' || row.kind === 'goal') && (
              <div className="min-w-0 flex-1 py-3">
                <div className="text-fg-subtle text-[13px] leading-[18px]">
                  {row.meta}
                </div>
                <div className="truncate text-base leading-[22px] font-bold">
                  {row.name}
                </div>
              </div>
            )}

            {row.kind === 'gap' && (
              <div className="flex-1 py-1.5">
                <span className="bg-warn-bg text-warn-fg inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-bold">
                  <Icon name="warning" size={14} strokeWidth={2.2} />
                  {row.text}
                </span>
              </div>
            )}

            {row.kind === 'rest' && (
              <button
                type="button"
                aria-current={selected || undefined}
                onClick={() => onSelect(row)}
                onMouseEnter={() => onHover(row.key)}
                onMouseLeave={() => onHover(null)}
                onFocus={() => onHover(row.key)}
                onBlur={() => onHover(null)}
                className="flex min-w-0 flex-1 items-center gap-2 py-3.5 text-left"
              >
                <div className="min-w-0 flex-1">
                  <div
                    className={cx(
                      'truncate text-base leading-[22px] font-bold',
                      selected ? 'text-brand-pressed' : 'text-fg',
                    )}
                  >
                    {row.spot.name}
                  </div>
                  {row.meta && (
                    <div className="text-fg-muted mt-0.5 text-[13px] leading-[18px]">
                      {row.meta}
                    </div>
                  )}
                  <div className="text-fg-subtle mt-2 flex gap-2.5">
                    {facilitiesOf(row.spot).map(facility => (
                      <Icon
                        key={facility.icon}
                        name={facility.icon}
                        size={16}
                        label={facility.label}
                      />
                    ))}
                  </div>
                </div>
                <Icon
                  name="chevron"
                  size={18}
                  className="text-fg-placeholder shrink-0"
                />
              </button>
            )}

            {row.kind === 'sleep' && (
              <button
                type="button"
                aria-current={selected || undefined}
                onClick={() => onSelect(row)}
                onMouseEnter={() => onHover(row.key)}
                onMouseLeave={() => onHover(null)}
                className="flex min-w-0 flex-1 items-baseline gap-2 py-2.5 text-left"
              >
                <span className="text-info truncate text-sm leading-[19px] font-bold">
                  {row.spot.name} 졸음쉼터
                </span>
                <span className="text-fg-muted shrink-0 text-[13px] leading-[18px]">
                  {row.meta}
                </span>
              </button>
            )}
          </li>
        )
      })}
    </ol>
  )
}

export default StopTimeline
