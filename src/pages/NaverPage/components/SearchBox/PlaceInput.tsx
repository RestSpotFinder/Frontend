import { KeyboardEvent, RefObject, useId, useState } from 'react'
import { useDebounce } from '@/hooks'
import { Place } from '@/types'
import { useGetSearchSpot, useGetSearchSportsByAddress } from '@/apis/hooks'
import cx from 'clsx'

const isAddress = (input: string) =>
  /[가-힣]{2,}(로|길|읍|면|동|리|가|구|시)/.test(input)

/** 'ㄷ' 처럼 자음·모음 한 글자뿐이면 찾지 않는다 */
const isSingleJamo = (input: string) => /^[ㄱ-ㅣ]$/.test(input)

interface PlaceInputProps {
  type: 'start' | 'goal'
  place: Place | null
  onSelect: (place: Place) => void
  /** 고른 장소가 있는 칸을 고치기 시작하면 부른다 */
  onEdit: () => void
  inputRef?: RefObject<HTMLInputElement | null>
  /** 바꾸기 버튼을 누른 순간 이름이 미끄러지는 방향(px) */
  shiftY?: number
}

const LABEL = { start: '출발지', goal: '도착지' }
const PLACEHOLDER = {
  start: '출발지를 검색해 주세요',
  goal: '도착지를 검색해 주세요',
}

const PlaceInput = ({
  type,
  place,
  onSelect,
  onEdit,
  inputRef,
  shiftY = 0,
}: PlaceInputProps) => {
  const listId = useId()
  const [keyword, setKeyword] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const debounced = useDebounce(keyword.trim(), 300)
  const canSearch = debounced !== '' && !isSingleJamo(debounced)
  const byAddress = canSearch && isAddress(debounced)

  const keywordQuery = useGetSearchSpot({
    searchTerm: canSearch && !byAddress ? debounced : undefined,
  })
  const addressQuery = useGetSearchSportsByAddress({
    addressSearchTerm: byAddress ? debounced : undefined,
  })
  const query = byAddress ? addressQuery : keywordQuery
  const results = canSearch ? (query.data ?? []) : []
  const showList = open && !place && keyword !== '' && results.length > 0

  const choose = (choice: Place) => {
    onSelect(choice)
    setKeyword('')
    setOpen(false)
    setActive(0)
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!showList) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive(index => (index + 1) % results.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive(index => (index - 1 + results.length) % results.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      choose(results[Math.min(active, results.length - 1)])
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div className="relative flex h-11 items-center gap-3">
      {type === 'start' ? (
        <span
          aria-hidden
          className="border-brand size-2.5 shrink-0 rounded-full border-[3px] bg-white"
        />
      ) : (
        <span
          aria-hidden
          className="bg-ink ml-0.5 size-3 shrink-0 rounded-[3px]"
        />
      )}
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-label={LABEL[type]}
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList ? `${listId}-${active}` : undefined}
        autoComplete="off"
        value={place?.name ?? keyword}
        placeholder={PLACEHOLDER[type]}
        onChange={e => {
          if (place) onEdit()
          setKeyword(e.target.value)
          setOpen(true)
          setActive(0)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={handleKeyDown}
        style={{ transform: `translateY(${shiftY}px)` }}
        className={cx(
          'text-fg placeholder:text-fg-placeholder min-w-0 flex-1 bg-transparent text-base font-medium outline-none placeholder:font-normal',
          shiftY !== 0 &&
            'transition-transform duration-200 ease-(--ease-standard)',
        )}
      />
      {canSearch && query.isFetching && !place && (
        <span
          aria-label="찾는 중"
          className="animate-spin-slow border-track border-t-fg-subtle mr-1 size-4 shrink-0 rounded-full border-2"
        />
      )}

      {showList && (
        <ul
          id={listId}
          role="listbox"
          aria-label={`${LABEL[type]} 검색 결과`}
          className="animate-drop absolute top-full right-[-52px] left-[-14px] z-30 mt-1 max-h-80 origin-top overflow-y-auto rounded-xl bg-white py-1.5 shadow-[0_4px_16px_rgba(0,0,0,0.12)]"
        >
          {results.map((result, index) => (
            <li
              key={`${result.name}-${result.lat}-${result.lng}`}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              // 입력칸 blur 보다 먼저 고르도록 mousedown 에서 처리한다
              onMouseDown={e => {
                e.preventDefault()
                choose(result)
              }}
              onMouseEnter={() => setActive(index)}
              className={cx(
                'cursor-pointer px-4 py-2.5',
                index === active && 'bg-bg-pressed',
              )}
            >
              <div className="truncate text-[15px] leading-5 font-bold">
                {result.name}
              </div>
              <div className="text-fg-muted mt-0.5 truncate text-[13px] leading-[18px]">
                {[result.category, result.address].filter(Boolean).join(' · ')}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default PlaceInput
