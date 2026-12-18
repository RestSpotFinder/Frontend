import cx from 'clsx'
import { RouteCard } from '@/lib/routeView'

interface RouteCardsProps {
  cards: RouteCard[]
  selectedId?: number
  onSelect: (card: RouteCard) => void
}

/** 경로 고르기. 고른 카드만 초록 테두리 2px */
const RouteCards = ({ cards, selectedId, onSelect }: RouteCardsProps) => (
  <div
    role="radiogroup"
    aria-label="경로"
    className="flex scrollbar-none gap-2 overflow-x-auto px-4 pb-4"
  >
    {cards.map(card => {
      const selected = card.route.routeId === selectedId

      return (
        <button
          key={card.route.routeId ?? card.label}
          type="button"
          role="radio"
          aria-checked={selected}
          onClick={() => onSelect(card)}
          className={cx(
            'pressable flex min-w-[112px] flex-1 flex-col items-start gap-0.5 rounded-xl bg-white text-left',
            selected
              ? 'border-brand border-2 px-[9px] py-[9px]'
              : 'border-stroke hover:border-fg-subtle border px-2.5 py-2.5',
          )}
        >
          <span
            className={cx(
              'max-w-full truncate text-xs leading-4 font-bold',
              selected ? 'text-brand' : 'text-fg-muted',
            )}
          >
            {card.label}
          </span>
          <span className="text-base leading-[22px] font-bold tracking-[-0.3px] whitespace-nowrap">
            {card.time}
          </span>
          <span className="text-fg-muted text-[13px] leading-[18px]">
            {card.distance}
          </span>
        </button>
      )
    })}
  </div>
)

export default RouteCards
