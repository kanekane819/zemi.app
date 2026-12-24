import type { CityId, Spot } from './backup'

export type TransportMode = 'car' | 'bus' | 'train' | 'taxi' | 'walk' | 'bicycle'
export type TravelPace = 'standard' | 'relaxed' | 'brisk'

export type TravelSegment = {
  kind: 'walk' | 'vehicle' | 'wait' | 'transfer'
  minutes: number
  label?: string
  departureAt?: string
  arrivalAt?: string
}

export const reserveMinutesByPace: Record<TravelPace, number> = {
  standard: 15,
  relaxed: 30,
  brisk: 15,
}

export const reserveMinuteChoices = [0, 15, 30, 45] as const
export const defaultReserveMinutes = reserveMinutesByPace.standard

export type RegisteredLocation = {
  id: string
  name: string
  areaCity: CityId | null
}

export type LegEstimate = {
  minutes: number
  basis: 'demo-placeholder' | 'official' | 'measured'
  source?: string
  verifiedAt?: string
  segments?: TravelSegment[]
}

export type ItinerarySuggestion = {
  spot: Spot
  outboundMinutes: number
  stayMinutes: number
  returnMinutes: number
  reserveMinutes: number
  totalMinutes: number
  remainingMinutes: number
  reason: string
  estimateBasis: 'demo-placeholder'
}

export type ItineraryCalculation = {
  suggestions: ItinerarySuggestion[]
  routesAvailable: number
  routesMissing: number
  routesOverTime: number
}

export const registeredLocations: RegisteredLocation[] = [
  { id: 'yamaguchi-ube-airport', name: '山口宇部空港', areaCity: null },
  { id: 'shin-yamaguchi-station', name: '新山口駅', areaCity: 'yamaguchi' },
  { id: 'yamaguchi-station', name: '山口駅', areaCity: 'yamaguchi' },
  { id: 'mine-station', name: '美祢駅', areaCity: 'mine' },
  { id: 'nagato-city-station', name: '長門市駅', areaCity: 'nagato' },
  { id: 'shimonoseki-station', name: '下関駅', areaCity: 'shimonoseki' },
]

const estimate = (minutes: number): LegEstimate => ({ minutes, basis: 'demo-placeholder' })

// These are demonstration placeholders, not measured or official travel times.
// A missing entry is deliberately treated as unavailable instead of estimated.
const toSpotArea: Record<string, LegEstimate> = {
  'car|yamaguchi-ube-airport|yamaguchi': estimate(50),
  'car|yamaguchi-ube-airport|mine': estimate(45),
  'car|yamaguchi-ube-airport|nagato': estimate(90),
  'car|yamaguchi-ube-airport|shimonoseki': estimate(80),
  'car|shin-yamaguchi-station|yamaguchi': estimate(25),
  'car|shin-yamaguchi-station|mine': estimate(35),
  'car|shin-yamaguchi-station|nagato': estimate(75),
  'car|shin-yamaguchi-station|shimonoseki': estimate(60),
  'car|yamaguchi-station|yamaguchi': estimate(10),
  'car|mine-station|mine': estimate(10),
  'car|nagato-city-station|nagato': estimate(10),
  'car|shimonoseki-station|shimonoseki': estimate(10),
  'walk|yamaguchi-station|yamaguchi': estimate(15),
  'walk|nagato-city-station|nagato': estimate(15),
  'walk|shimonoseki-station|shimonoseki': estimate(15),
}

const fromSpotArea: Record<string, LegEstimate> = {
  'car|yamaguchi|yamaguchi-ube-airport': estimate(50),
  'car|mine|yamaguchi-ube-airport': estimate(45),
  'car|nagato|yamaguchi-ube-airport': estimate(95),
  'car|shimonoseki|yamaguchi-ube-airport': estimate(80),
  'car|yamaguchi|shin-yamaguchi-station': estimate(25),
  'car|mine|shin-yamaguchi-station': estimate(35),
  'car|nagato|shin-yamaguchi-station': estimate(70),
  'car|shimonoseki|shin-yamaguchi-station': estimate(60),
  'car|yamaguchi|yamaguchi-station': estimate(10),
  'car|mine|mine-station': estimate(10),
  'car|nagato|nagato-city-station': estimate(10),
  'car|shimonoseki|shimonoseki-station': estimate(10),
  'walk|yamaguchi|yamaguchi-station': estimate(15),
  'walk|nagato|nagato-city-station': estimate(15),
  'walk|shimonoseki|shimonoseki-station': estimate(15),
}

function getOutboundEstimate(originId: string, cityId: CityId, mode: TransportMode) {
  return toSpotArea[`${mode}|${originId}|${cityId}`]
}

function getReturnEstimate(cityId: CityId, destinationId: string, mode: TransportMode) {
  return fromSpotArea[`${mode}|${cityId}|${destinationId}`]
}

export function calculateItineraries({
  spots,
  originId,
  destinationId,
  availableMinutes,
  reserveMinutes,
  mode,
}: {
  spots: Spot[]
  originId: string
  destinationId: string
  availableMinutes: number
  reserveMinutes: number
  mode: TransportMode
}): ItineraryCalculation {
  const suggestions: ItinerarySuggestion[] = []
  let routesAvailable = 0
  let routesMissing = 0
  let routesOverTime = 0

  for (const spot of spots) {
    const outbound = getOutboundEstimate(originId, spot.city, mode)
    const returning = getReturnEstimate(spot.city, destinationId, mode)
    if (!outbound || !returning) {
      routesMissing += 1
      continue
    }

    routesAvailable += 1
    const totalMinutes = outbound.minutes + spot.stayMinutes + returning.minutes + reserveMinutes
    const remainingMinutes = availableMinutes - totalMinutes
    if (remainingMinutes < 0) {
      routesOverTime += 1
      continue
    }

    const reason = spot.localPick
      ? `地域おすすめのスポットで、合計${totalMinutes}分の目安です。`
      : `合計${totalMinutes}分の目安で、使える時間内に収まります。`

    suggestions.push({
      spot,
      outboundMinutes: outbound.minutes,
      stayMinutes: spot.stayMinutes,
      returnMinutes: returning.minutes,
      reserveMinutes,
      totalMinutes,
      remainingMinutes,
      reason,
      estimateBasis: 'demo-placeholder',
    })
  }

  suggestions.sort((first, second) => Number(second.spot.localPick) - Number(first.spot.localPick) || first.totalMinutes - second.totalMinutes)
  return { suggestions, routesAvailable, routesMissing, routesOverTime }
}
