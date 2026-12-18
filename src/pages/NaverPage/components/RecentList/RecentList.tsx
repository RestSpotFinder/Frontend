import { RecentItem, recentKeyOf } from '@/lib/routeView'
import Icon from '@/components/Icon/Icon'

interface RecentListProps {
  items: RecentItem[]
  onPick: (item: RecentItem) => void
  onRemove: (item: RecentItem) => void
}

const titleOf = (item: RecentItem) =>
  item.type === 'route'
    ? `${item.route.startPlace.name ?? '출발지'} → ${item.route.goalPlace.name ?? '도착지'}`
    : (item.place.name ?? '')

/** 결과가 나오기 전 패널: 경로와 장소를 한 목록에 최근 순으로 */
const RecentList = ({ items, onPick, onRemove }: RecentListProps) => (
  <section
    aria-labelledby="recent-title"
    className="flex min-h-0 flex-1 flex-col"
  >
    <div className="bg-bg-weak h-2 shrink-0" />
    <h2
      id="recent-title"
      className="shrink-0 px-4 pt-5 pb-2 text-lg leading-6 font-bold tracking-[-0.3px]"
    >
      최근 검색
    </h2>
    {items.length === 0 ? (
      <p className="text-fg-muted px-4 py-6 text-sm leading-5">
        아직 찾아본 경로가 없어요. 출발지와 도착지를 고르면 바로 찾아요
      </p>
    ) : (
      <ul className="min-h-0 flex-1 overflow-y-auto pb-4">
        {items.map(item => (
          <li
            key={recentKeyOf(item)}
            className="group hover:bg-bg-pressed flex items-center"
          >
            <button
              type="button"
              onClick={() => onPick(item)}
              className="flex min-w-0 flex-1 items-center gap-3 py-3 pl-4 text-left"
            >
              <span className="bg-bg-weak text-fg-muted flex size-9 shrink-0 items-center justify-center rounded-full">
                <Icon name={item.type === 'route' ? 'road' : 'pin'} size={18} />
              </span>
              <span className="min-w-0 flex-1 truncate text-[15px] leading-5 font-medium">
                {titleOf(item)}
              </span>
            </button>
            <button
              type="button"
              aria-label={`${titleOf(item)} 지우기`}
              onClick={() => onRemove(item)}
              className="pressable text-fg-placeholder group-hover:text-fg-subtle hover:!text-fg mr-2 flex size-10 shrink-0 items-center justify-center rounded-full"
            >
              <Icon name="close" size={16} />
            </button>
          </li>
        ))}
      </ul>
    )}
  </section>
)

export default RecentList
