import {
  useState,
  ChangeEvent,
  useEffect,
  SetStateAction,
  Dispatch,
  MouseEvent,
} from 'react'
import { useDebounce } from '@/hooks'
import { Place } from '@/types'
import { useGetSearchSpot, useGetSearchSportsByAddress } from '@/apis/hooks'
import './inputText.css'

interface InputProps {
  place: Place | null
  setPlace: Dispatch<SetStateAction<Place | null>>
  type: 'start' | 'goal'
  /** 다시입력을 누를 때마다 바뀌는 값 */
  resetCount: number
  setShowRouteList: Dispatch<SetStateAction<boolean>>
  setRestSpotModalOpen: Dispatch<SetStateAction<boolean>>
  addPlaceHistory: (place: Place) => void
  inputRef?: React.RefObject<HTMLInputElement | null>
  moveToLocation?: (lat: number, lng: number, zoom?: number) => void
}

const isAddress = (input: string): boolean => {
  const roadAddressPattern = /[가-힣]{2,}(로|길|읍|면|동|리|가|구|시)/

  return roadAddressPattern.test(input)
}

const InputType = {
  PLACEHOLDER: {
    start: '출발지 입력',
    goal: '도착지 입력',
  },
  ON_FOCUS: {
    start: '출발지를 입력하세요.',
    goal: '도착지를 입력하세요.',
  },
}

const InputText = ({
  place,
  setPlace,
  type,
  resetCount,
  setShowRouteList,
  setRestSpotModalOpen,
  addPlaceHistory,
  inputRef,
  moveToLocation,
}: InputProps) => {
  const [placeholder, setPlaceholder] = useState<string>(
    InputType.PLACEHOLDER[type],
  )
  const [searchKeyword, setSearchKeyword] = useState<string>('')
  const [placeList, setPlaceList] = useState<Place[] | undefined>([])
  const [modalIsOpen, setModalIsOpen] = useState(false)
  const debouncedPlace = useDebounce(searchKeyword || '')
  const { refetch: refetchByKeyword } = useGetSearchSpot({
    searchTerm: debouncedPlace,
  })
  const { refetch: refetchByAddress } = useGetSearchSportsByAddress({
    addressSearchTerm: debouncedPlace,
  })

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const inputValue = e.target.value
    if (inputValue === '') setPlaceList([])
    else setModalIsOpen(true)
    setSearchKeyword(inputValue)

    // inputText 변경 시 화면 초기화
    if (inputValue !== searchKeyword) {
      setShowRouteList(false)
      setRestSpotModalOpen(false)
      setPlace(null)
    }
  }

  const handleClickPlace = ({
    e,
    place,
  }: {
    e: MouseEvent<HTMLDivElement>
    place: Place
  }) => {
    e.stopPropagation()
    setPlace(place)
    setPlaceList([])
    setModalIsOpen(false)
    addPlaceHistory(place)

    if (moveToLocation) {
      moveToLocation(parseFloat(place.lat), parseFloat(place.lng), 16)
    }
  }

  // 초성일 때는 refetch 호출 X ex) 'ㄷ', 'ㅁ'
  const isSingleConsonant = (char: string) => {
    const koreanConsonantRange = /[\u3131-\u3163]/

    return koreanConsonantRange.test(char)
  }

  // 비었거나 초성 한 글자뿐이면 검색하지 않고 목록도 보이지 않는다
  const canSearch = debouncedPlace !== '' && !isSingleConsonant(debouncedPlace)

  useEffect(() => {
    if (!canSearch) return

    if (isAddress(debouncedPlace)) {
      refetchByAddress().then(res => setPlaceList(res.data))
    } else {
      refetchByKeyword().then(res => setPlaceList(res.data))
    }
  }, [canSearch, debouncedPlace, refetchByAddress, refetchByKeyword])

  // 다시입력을 누르면 입력과 검색 결과를 비운다
  const [prevResetCount, setPrevResetCount] = useState(resetCount)
  if (resetCount !== prevResetCount) {
    setPrevResetCount(resetCount)
    setSearchKeyword('')
    setPlaceList([])
    setModalIsOpen(false)
  }

  // place가 null이 될 때 searchKeyword도 초기화
  const [prevPlace, setPrevPlace] = useState(place)
  if (place !== prevPlace) {
    setPrevPlace(place)
    if (place === null) setSearchKeyword('')
  }

  return (
    <div
      className={`inputText ${type === 'start' ? 'start' : 'goal'} ${place ? 'selected' : ''}`}
    >
      <input
        ref={inputRef}
        type="text"
        value={place?.name || searchKeyword || ''}
        placeholder={placeholder}
        onChange={handleChange}
        onFocus={() => {
          setPlaceholder(InputType.ON_FOCUS[type])
          setModalIsOpen(true)
        }}
        onBlur={() => {
          setPlaceholder(InputType.PLACEHOLDER[type])
          setModalIsOpen(false)
        }}
      />
      {canSearch &&
        placeList &&
        placeList.length > 0 &&
        searchKeyword &&
        modalIsOpen && (
          <div className="resultBox">
            {placeList?.map((place, index) => (
              <div
                key={index}
                onMouseDown={e => handleClickPlace({ e, place })}
              >
                <p>{place.name}</p>
                <p>{place.category}</p>
                <p>{place.address}</p>
              </div>
            ))}
          </div>
        )}
    </div>
  )
}

export default InputText
