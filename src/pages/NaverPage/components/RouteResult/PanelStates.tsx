import { ERROR_COPY, ErrorKind } from '@/lib/routeView'
import Icon from '@/components/Icon/Icon'

/** 경로를 찾는 동안: 경로 카드 자리에 반짝이는 카드 3개, 목록에 반짝이는 줄 */
export const RouteSkeleton = ({ slow }: { slow: boolean }) => (
  <div
    aria-busy="true"
    aria-live="polite"
    className="flex min-h-0 flex-1 flex-col"
  >
    <span className="sr-only">경로를 찾고 있어요</span>
    <div className="flex gap-2 px-4 pb-4">
      {[0, 1, 2].map(i => (
        <div
          key={i}
          className="border-stroke flex flex-1 flex-col gap-1.5 rounded-xl border p-2.5"
        >
          <span className="skeleton h-3 w-10" />
          <span className="skeleton h-5 w-20" />
          <span className="skeleton h-3.5 w-12" />
        </div>
      ))}
    </div>
    <div className="bg-bg-weak h-2 shrink-0" />
    {slow && (
      <p className="animate-appear text-fg-muted px-4 pt-4 text-sm font-medium">
        조금 더 걸리고 있어요
      </p>
    )}
    <div className="flex flex-col gap-5 px-4 pt-5">
      <span className="skeleton h-6 w-56" />
      {[0, 1, 2, 3, 4].map(i => (
        <div key={i} className="flex items-center gap-4">
          <span className="skeleton size-[22px] shrink-0 rounded-full" />
          <div className="flex flex-1 flex-col gap-1.5">
            <span className="skeleton h-4 w-32" />
            <span className="skeleton h-3.5 w-20" />
          </div>
        </div>
      ))}
    </div>
  </div>
)

/** 경로는 나왔고 휴게소 목록만 불러오는 동안 */
export const RowsSkeleton = () => (
  <div aria-busy="true" className="flex flex-col gap-5 px-4 pt-4">
    <span className="sr-only">휴게소를 불러오고 있어요</span>
    {[0, 1, 2, 3].map(i => (
      <div key={i} className="flex items-center gap-4">
        <span className="skeleton size-[22px] shrink-0 rounded-full" />
        <div className="flex flex-1 flex-col gap-1.5">
          <span className="skeleton h-4 w-32" />
          <span className="skeleton h-3.5 w-20" />
        </div>
      </div>
    ))}
  </div>
)

/** 원인별 문구와 [다시 시도]. 오류 코드는 보여 주지 않는다 */
export const ErrorState = ({
  kind,
  onRetry,
}: {
  kind: ErrorKind
  onRetry: () => void
}) => {
  const copy = ERROR_COPY[kind]

  return (
    <div
      role="alert"
      className="animate-appear flex flex-col items-center px-8 py-12 text-center"
    >
      <span className="bg-bg-weak text-fg-muted flex size-12 items-center justify-center rounded-full">
        <Icon name={kind === 'network' ? 'wifiOff' : 'warning'} size={24} />
      </span>
      <h2 className="mt-4 text-lg leading-6 font-bold">{copy.title}</h2>
      <p className="text-fg-muted mt-1 text-sm leading-5">{copy.body}</p>
      {kind !== 'noRoute' && (
        <button
          type="button"
          onClick={onRetry}
          className="pressable bg-bg-weak mt-5 h-10 rounded-lg px-4 text-sm font-bold hover:bg-[#e9ebee]"
        >
          다시 시도
        </button>
      )}
    </div>
  )
}

/** 필터에 맞는 휴게소가 없을 때 */
export const EmptyFilter = ({
  label,
  onReset,
}: {
  label: string
  onReset: () => void
}) => (
  <div className="animate-appear flex flex-col items-center px-8 py-12 text-center">
    <span className="bg-bg-weak text-fg-muted flex size-12 items-center justify-center rounded-full">
      <Icon name="filter" size={24} />
    </span>
    <h2 className="mt-4 text-lg leading-6 font-bold">
      {label} 휴게소가 없어요
    </h2>
    <p className="text-fg-muted mt-1 text-sm leading-5">
      조건을 하나씩 꺼 보세요
    </p>
    <button
      type="button"
      onClick={onReset}
      className="pressable bg-bg-weak mt-5 h-10 rounded-lg px-4 text-sm font-bold hover:bg-[#e9ebee]"
    >
      필터 모두 끄기
    </button>
  </div>
)
