import cx from 'clsx'
import { StopFilters } from '@/lib/routeView'

const CHIPS: { key: keyof StopFilters; label: string }[] = [
  { key: 'gas', label: '주유소' },
  { key: 'ev', label: '전기차 충전' },
  { key: 'pharmacy', label: '약국' },
  { key: 'sleep', label: '졸음쉼터' },
]

interface FilterChipsProps {
  filters: StopFilters
  onToggle: (key: keyof StopFilters) => void
}

/** 켜진 칩은 짙은 회색으로 채운다. 초록은 쓰지 않는다 */
const FilterChips = ({ filters, onToggle }: FilterChipsProps) => (
  <div
    className="flex flex-wrap gap-2 px-4 pb-3"
    role="group"
    aria-label="필터"
  >
    {CHIPS.map(chip => {
      const on = filters[chip.key]

      return (
        <button
          key={chip.key}
          type="button"
          aria-pressed={on}
          onClick={() => onToggle(chip.key)}
          className={cx(
            'pressable h-8 rounded-full border px-3 text-sm font-medium',
            on
              ? 'border-ink bg-ink text-white'
              : 'border-stroke text-fg hover:bg-bg-pressed bg-white',
          )}
        >
          {chip.label}
        </button>
      )
    })}
  </div>
)

export default FilterChips
