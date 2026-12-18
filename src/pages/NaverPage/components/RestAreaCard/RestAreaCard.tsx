import { useEffect } from 'react'
import cx from 'clsx'
import useGetDetailRestSpots from '@/apis/hooks/useGetDetailRestSpots'
import Icon, { IconName } from '@/components/Icon/Icon'
import { track } from '@/lib/analytics'
import { RestSpot } from '@/types'

const FACILITIES: {
  key: keyof RestSpot
  icon: IconName
  label: string
}[] = [
  { key: 'hasGasStation', icon: 'fuel', label: '주유' },
  { key: 'hasElectricChargingStation', icon: 'ev', label: '전기 충전' },
  { key: 'hasLpgChargingStation', icon: 'fuel', label: 'LPG' },
  { key: 'hasRestaurant', icon: 'food', label: '식당' },
  { key: 'hasStore', icon: 'store', label: '편의점' },
  { key: 'hasPharmacy', icon: 'pharmacy', label: '약국' },
  { key: 'hasRestroom', icon: 'restroom', label: '화장실' },
  { key: 'hasNursingRoom', icon: 'baby', label: '수유실' },
  { key: 'isMaintenanceAvailable', icon: 'wrench', label: '경정비' },
]

const price = (value?: string) => {
  const number = Number(String(value ?? '').replace(/[^\d.]/g, ''))

  return number > 0 ? `${number.toLocaleString('ko-KR')}원` : null
}

const SectionTitle = ({ children }: { children: string }) => (
  <h3 className="text-fg-muted mt-5 mb-2 text-sm leading-[19px] font-bold">
    {children}
  </h3>
)

interface RestAreaCardProps {
  spot: RestSpot
  /** 닫히는 중: 들어온 길(아래)로 빠지며 흐려지고, 더는 누를 수 없다 */
  leaving?: boolean
  onClose: () => void
}

/**
 * 지도 오른쪽 위 상세 카드. 이름·방향·편의시설은 목록 값으로 바로 보여 주고,
 * 기름값과 메뉴는 불러오는 동안 그 자리만 반짝인다
 */
const RestAreaCard = ({
  spot,
  leaving = false,
  onClose,
}: RestAreaCardProps) => {
  const {
    data: detail,
    isLoading,
    isError,
    refetch,
  } = useGetDetailRestSpots({ restAreaId: spot.restAreaId })

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)

    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const facilities = FACILITIES.filter(facility => spot[facility.key])
  const fuels = detail?.hasFuelData
    ? [
        ['휘발유', price(detail.gasolinePrice)],
        ['경유', price(detail.dieselPrice)],
        ['LPG', price(detail.lpgPrice)],
      ].filter((row): row is [string, string] => !!row[1])
    : []
  const menu = (detail?.representativeFood ?? spot.representativeFood)?.trim()

  return (
    <section
      aria-label={`${spot.name} 상세`}
      aria-hidden={leaving || undefined}
      className={cx(
        leaving
          ? 'animate-leave pointer-events-none'
          : 'animate-appear pointer-events-auto',
        'max-h-[calc(100%-48px)] w-[360px] max-w-[calc(100vw-48px)] overflow-y-auto rounded-2xl bg-white p-5 shadow-[0_4px_16px_rgba(0,0,0,0.12)] max-lg:w-[320px]',
      )}
    >
      <div key={spot.restAreaId} className="animate-swap-in">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h2 className="truncate text-xl leading-[27px] font-bold tracking-[-0.3px]">
                {spot.name}
              </h2>
              {spot.routeDirection && (
                <span className="bg-bg-weak text-fg-muted shrink-0 rounded-md px-1.5 py-0.5 text-xs leading-4 font-medium">
                  {spot.routeDirection}
                </span>
              )}
            </div>
            <div className="text-fg-muted mt-0.5 text-sm leading-[19px]">
              {[spot.routeName, spot.type].filter(Boolean).join(' · ')}
            </div>
          </div>
          <button
            type="button"
            aria-label="닫기"
            onClick={onClose}
            className="pressable hover:bg-bg-pressed -mt-2 -mr-2 flex size-10 shrink-0 items-center justify-center rounded-full"
          >
            <Icon name="close" size={20} />
          </button>
        </div>

        {facilities.length > 0 && (
          <>
            <SectionTitle>편의시설</SectionTitle>
            <ul className="grid grid-cols-4 gap-2">
              {facilities.map(facility => (
                <li
                  key={facility.key}
                  className="flex flex-col items-center gap-1.5"
                >
                  <span className="bg-bg-weak flex size-11 items-center justify-center rounded-xl">
                    <Icon name={facility.icon} size={22} strokeWidth={1.9} />
                  </span>
                  <span className="text-xs leading-4">{facility.label}</span>
                </li>
              ))}
            </ul>
          </>
        )}

        <SectionTitle>기름값</SectionTitle>
        {isLoading ? (
          <div className="flex flex-col gap-3 py-1">
            <span className="skeleton h-5 w-full" />
            <span className="skeleton h-5 w-full" />
          </div>
        ) : isError ? (
          <button
            type="button"
            onClick={() => {
              track({ name: 'retry_clicked', params: { where: 'detail' } })
              refetch()
            }}
            className="pressable bg-bg-weak h-9 rounded-lg px-3 text-sm font-bold"
          >
            다시 불러오기
          </button>
        ) : fuels.length === 0 ? (
          <p className="text-fg-subtle text-[15px] leading-[22px]">
            기름값 정보가 아직 없어요
          </p>
        ) : (
          <ul>
            {fuels.map(([name, value], index) => (
              <li
                key={name}
                className={
                  'flex h-9 items-center justify-between text-[15px]' +
                  (index > 0 ? ' border-divider border-t' : '')
                }
              >
                <span>{name}</span>
                <span className="font-bold">{value}</span>
              </li>
            ))}
          </ul>
        )}

        <SectionTitle>대표 메뉴</SectionTitle>
        {isLoading && !menu ? (
          <span className="skeleton block h-5 w-40" />
        ) : (
          <p
            className={
              'text-[15px] leading-[22px]' + (menu ? '' : ' text-fg-subtle')
            }
          >
            {menu || '메뉴 정보가 아직 없어요'}
          </p>
        )}

        {spot.naverMapUrl && (
          <a
            href={spot.naverMapUrl}
            onClick={() =>
              track({
                name: 'navigation_started',
                params: { rest_area_name: spot.name, opened: true },
              })
            }
            target="_blank"
            rel="noopener noreferrer"
            className="pressable bg-bg-weak text-fg mt-5 flex h-10 items-center justify-center gap-1.5 rounded-lg text-sm font-bold hover:bg-[#e9ebee]"
          >
            네이버 지도에서 보기
            <Icon name="external" size={16} label="새 탭에서 열림" />
          </a>
        )}
      </div>
    </section>
  )
}

export default RestAreaCard
