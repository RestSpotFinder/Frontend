// eslint-disable-next-line import/export
export interface Place {
  name?: string
  lat: string
  lng: string
  category?: string
  address?: string
}

export interface LatLng {
  lat: number
  lng: number
}

export interface Route {
  /** 경로 좌표. 서버 응답(polyline 또는 coordinates)을 숫자 좌표로 풀어 둔 값 */
  path: LatLng[]
  createdDate: string
  distance: string
  duration: string
  fuelPrice: string
  optionText: string
  routeId?: number
  routeOption: string
  searchId: number
  tollFare: string
}

export type PathInfoType = Omit<
  Route,
  'path' | 'createdDate' | 'searchId' | 'routeOption'
>

export type RestAreaInfoType = {
  type: string
  restaurant: boolean
  gasStation: boolean
  chargingStation: boolean
  pharmacy: boolean
  toilet: boolean
  name: string
  routeName: string
  naverMapUrl: string
  hoveredRestSpot: string
}

export interface RestSpot {
  restAreaId: number
  name: string
  routeName: string
  routeDirection: '상행' | '하행' | '양방향'
  lat: number
  lng: number
  type: string
  operatingStartTime: string
  operatingEndTime: string
  parkingSpaceCount: number
  isMaintenanceAvailable: boolean
  hasGasStation: boolean
  hasLpgChargingStation: boolean
  hasElectricChargingStation: boolean
  hasRestroom: boolean
  hasPharmacy: boolean
  hasNursingRoom: boolean
  hasStore: boolean
  hasRestaurant: boolean
  otherFacilities: string
  representativeFood: string
  phoneNumber: string
  naverMapUrl: string
  nextRestAreaDistance: number
  /** 출발지부터의 거리(km). 구버전 서버 응답에는 없다 */
  distanceFromStart?: number
  /** 출발지부터 예상 소요 시간(분) */
  minutesFromStart?: number | null
}

export interface SleepSpot {
  sleepAreaId: number
  name: string
  routeName: string
  routeDirection: string
  latitude: number
  longitude: number
  parkingSpaceCount: number
  hasRestroom: boolean
  distanceFromStart?: number
  minutesFromStart?: number | null
}

/** 경로 위의 쉴 곳: 휴게소 또는 졸음쉼터 */
export type RouteStop =
  | { kind: 'rest'; spot: RestSpot }
  | { kind: 'sleep'; spot: SleepSpot }

export interface DetailRestSpot {
  mainPngUrl: string
  name: string
  category: string
  addresss: string
  phoneNumber: string
  naverMapUrl: string
}

export interface RestAreaDetail {
  restAreaId: number
  name: string
  routeName: string
  routeDirection: string
  lat: number
  lng: number
  type: string
  operatingStartTime: string
  operatingEndTime: string
  parkingSpaceCount: number
  isMaintenanceAvailable: boolean
  hasGasStation: boolean
  hasLpgChargingStation: boolean
  hasElectricChargingStation: boolean
  hasRestroom: boolean
  hasPharmacy: boolean
  hasNursingRoom: boolean
  hasStore: boolean
  hasRestaurant: boolean
  otherFacilities: string
  representativeFood: string
  phoneNumber: string
  naverMapUrl: string
  mainImage: string
  hasFuelData: boolean
  lastFuelUpdateDate?: string
  gasolinePrice: string
  dieselPrice: string
  lpgPrice: string
}

export type RouteHistory = {
  name: string
  searchId: number
  startPlace: Place
  goalPlace: Place
}
