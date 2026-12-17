import { Marker } from 'react-naver-maps'

interface SleepSpotMarkerProps {
  position: { lat: number; lng: number }
  onMouseEnter: () => void
  onMouseLeave: () => void
}

/** 졸음쉼터 마커. 휴게소 마커보다 작고 남색이다 */
const SleepSpotMarker = ({
  position,
  onMouseEnter,
  onMouseLeave,
}: SleepSpotMarkerProps) => {
  return (
    <Marker
      onMouseover={onMouseEnter}
      onMouseout={onMouseLeave}
      defaultPosition={position}
      icon={{
        content: `<div class="flex h-4 w-4 -translate-x-1/2 -translate-y-1/2 transform cursor-pointer items-center justify-center rounded-full border-2 border-white bg-indigo-500 shadow-sm transition-all duration-200 hover:h-5 hover:w-5"></div>`,
      }}
    />
  )
}

export default SleepSpotMarker
