import type { CityId, Spot } from './backup'
import { evaluateFacilityRequirements, facilityDefinitions, type FacilityKey } from './facilities'
import { facilityLabel, type Language } from './i18n'

export type TransportMode = 'car' | 'bus' | 'train' | 'taxi' | 'walk' | 'bicycle'
export type TravelPace = 'standard' | 'relaxed' | 'brisk'

export const travelPaceLabels: Record<TravelPace, string> = {
  standard: '標準',
  relaxed: 'ゆっくり',
  brisk: '急ぎめ',
}

export const stayAdjustmentPercentByPace: Record<TravelPace, number> = {
  standard: 100,
  relaxed: 125,
  brisk: 75,
}

export const defaultTravelPace: TravelPace = 'standard'

export const defaultAirportTimeMinutes = {
  arrivalPreparation: 30,
  boardingPreparation: 60,
  rentalCarReturn: 30,
} as const

export type AirportTimeSettings = {
  arrivalPreparationMinutes?: number
  boardingPreparationMinutes?: number
  rentalCarReturnMinutes?: number
}

export type AirportTimeBreakdown = Required<AirportTimeSettings> & { totalMinutes: number }

export function resolveAirportTimeBreakdown(originId: string, destinationId: string, settings: AirportTimeSettings = {}): AirportTimeBreakdown {
  const safeMinutes = (minutes: number | undefined) => typeof minutes === 'number' && Number.isFinite(minutes) && minutes > 0 ? Math.floor(minutes) : 0
  const arrivalPreparationMinutes = originId === 'yamaguchi-ube-airport' ? safeMinutes(settings.arrivalPreparationMinutes) : 0
  const boardingPreparationMinutes = destinationId === 'yamaguchi-ube-airport' ? safeMinutes(settings.boardingPreparationMinutes) : 0
  const rentalCarReturnMinutes = destinationId === 'yamaguchi-ube-airport' ? safeMinutes(settings.rentalCarReturnMinutes) : 0
  return {
    arrivalPreparationMinutes,
    boardingPreparationMinutes,
    rentalCarReturnMinutes,
    totalMinutes: arrivalPreparationMinutes + boardingPreparationMinutes + rentalCarReturnMinutes,
  }
}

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

export function adjustedStayMinutes(recommendedMinutes: number, minimumMinutes: number | undefined, pace: TravelPace) {
  const adjustedToPace = Math.ceil((recommendedMinutes * stayAdjustmentPercentByPace[pace] / 100) / 5) * 5
  const minimumRoundedUp = minimumMinutes === undefined ? 0 : Math.ceil(minimumMinutes / 5) * 5
  return Math.max(adjustedToPace, minimumRoundedUp)
}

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
  transportMode: TransportMode
  pace: TravelPace
  recommendedStayMinutes: number
  outboundMinutes: number
  stayMinutes: number
  returnMinutes: number
  reserveMinutes: number
  airportTimeBreakdown: AirportTimeBreakdown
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
  facilityMismatch: number
  facilityUnconfirmed: number
  transportModesWithoutRoutes: TransportMode[]
  airportTimeBreakdown: AirportTimeBreakdown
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
  pace = defaultTravelPace,
  airportTimes = {},
  facilityRequirements = [],
  language = 'ja',
}: {
  spots: Spot[]
  originId: string
  destinationId: string
  availableMinutes: number
  reserveMinutes: number
  mode: TransportMode
  pace?: TravelPace
  airportTimes?: AirportTimeSettings
  facilityRequirements?: FacilityKey[]
  language?: Language
}): ItineraryCalculation {
  const suggestions: ItinerarySuggestion[] = []
  let routesAvailable = 0
  let routesMissing = 0
  let routesOverTime = 0
  let facilityMismatch = 0
  let facilityUnconfirmed = 0
  const activeFacilityRequirements = [...new Set(facilityRequirements)]
  const airportTimeBreakdown = resolveAirportTimeBreakdown(originId, destinationId, airportTimes)

  for (const spot of spots) {
    const outbound = getOutboundEstimate(originId, spot.city, mode)
    const returning = getReturnEstimate(spot.city, destinationId, mode)
    if (!outbound || !returning) {
      routesMissing += 1
      continue
    }

    routesAvailable += 1
    const stayMinutes = adjustedStayMinutes(spot.stayMinutes, spot.minimumStayMinutes, pace)
    const totalMinutes = outbound.minutes + stayMinutes + returning.minutes + reserveMinutes + airportTimeBreakdown.totalMinutes
    const remainingMinutes = availableMinutes - totalMinutes
    if (remainingMinutes < 0) {
      routesOverTime += 1
      continue
    }

    const facilityMatch = evaluateFacilityRequirements(spot.facilityInfo, activeFacilityRequirements)
    if (facilityMatch === 'mismatch') {
      facilityMismatch += 1
      continue
    }
    if (facilityMatch === 'unconfirmed') {
      facilityUnconfirmed += 1
      continue
    }

    const baseReason = spot.localPick
      ? language === 'en' ? `A local pick, with an estimated total of ${totalMinutes} min.` : `地域おすすめのスポットで、合計${totalMinutes}分の目安です。`
      : language === 'en' ? `Estimated total: ${totalMinutes} min, within your available time.` : `合計${totalMinutes}分の目安で、使える時間内に収まります。`
    const facilityReason = activeFacilityRequirements.length > 0
      ? language === 'en'
        ? `Confirmed information matches your selected support needs (${activeFacilityRequirements.map((key) => facilityLabel(language, key, facilityDefinitions.find((item) => item.key === key)?.label ?? key)).join(', ')}).`
        : `選択したサポート条件（${activeFacilityRequirements.map((key) => facilityDefinitions.find((item) => item.key === key)?.label ?? key).join('・')}）に適合する情報があります。`
      : ''

    suggestions.push({
      spot,
      transportMode: mode,
      pace,
      recommendedStayMinutes: spot.stayMinutes,
      outboundMinutes: outbound.minutes,
      stayMinutes,
      returnMinutes: returning.minutes,
      reserveMinutes,
      airportTimeBreakdown,
      totalMinutes,
      remainingMinutes,
      reason: [baseReason, facilityReason].filter(Boolean).join(' '),
      estimateBasis: 'demo-placeholder',
    })
  }

  suggestions.sort((first, second) => Number(second.spot.localPick) - Number(first.spot.localPick) || first.totalMinutes - second.totalMinutes)
  return {
    suggestions,
    routesAvailable,
    routesMissing,
    routesOverTime,
    facilityMismatch,
    facilityUnconfirmed,
    transportModesWithoutRoutes: routesAvailable === 0 && routesMissing > 0 ? [mode] : [],
    airportTimeBreakdown,
  }
}

export function calculateItinerariesForModes({ modes, ...settings }: Omit<Parameters<typeof calculateItineraries>[0], 'mode'> & { modes: TransportMode[] }): ItineraryCalculation {
  const selectedModes = [...new Set(modes)]
  const calculations = selectedModes.map((mode) => calculateItineraries({ ...settings, mode }))
  const suggestions = calculations.flatMap((calculation) => calculation.suggestions)
  const fastestPlanBySpot = new Map<string, number>()
  for (const suggestion of suggestions) {
    const fastestPlan = fastestPlanBySpot.get(suggestion.spot.id)
    if (fastestPlan === undefined || suggestion.totalMinutes < fastestPlan) fastestPlanBySpot.set(suggestion.spot.id, suggestion.totalMinutes)
  }
  suggestions.sort((first, second) => Number(second.spot.localPick) - Number(first.spot.localPick)
    || (fastestPlanBySpot.get(first.spot.id) ?? Infinity) - (fastestPlanBySpot.get(second.spot.id) ?? Infinity)
    || first.spot.id.localeCompare(second.spot.id)
    || first.totalMinutes - second.totalMinutes)

  return {
    suggestions,
    routesAvailable: calculations.reduce((total, calculation) => total + calculation.routesAvailable, 0),
    routesMissing: calculations.reduce((total, calculation) => total + calculation.routesMissing, 0),
    routesOverTime: calculations.reduce((total, calculation) => total + calculation.routesOverTime, 0),
    facilityMismatch: calculations.reduce((total, calculation) => total + calculation.facilityMismatch, 0),
    facilityUnconfirmed: calculations.reduce((total, calculation) => total + calculation.facilityUnconfirmed, 0),
    transportModesWithoutRoutes: calculations.flatMap((calculation) => calculation.transportModesWithoutRoutes),
    airportTimeBreakdown: resolveAirportTimeBreakdown(settings.originId, settings.destinationId, settings.airportTimes),
  }
}
