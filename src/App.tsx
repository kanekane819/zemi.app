import { type ChangeEvent, type FormEvent, type KeyboardEvent as ReactKeyboardEvent, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowDownUp, ArrowLeft, ArrowRight, ArrowUp, Baby, Bike, BusFront, CarFront, CarTaxiFront, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Circle, CircleHelp, Compass, Coffee, ExternalLink, Footprints, Globe, Heart, House, ImagePlus, Info, Landmark, LayoutGrid, Leaf, List, ListPlus, MapPin, ParkingCircle, Pencil, Plane, Plus, Save, Search, SlidersHorizontal, Sparkles, Timer, TrainFront, Trash2, TriangleAlert, UserRound, UtensilsCrossed, Waves, X, Zap } from 'lucide-react'
import { createBackup, parseBackupJson, restoreBackup, type BackupPreview, type CityId, type Genre, type Spot, type VisitRecord } from './lib/backup'
import { emptyFacilityInfo, facilityDefinitions, facilityStatusLabels, normalizeFacilityInfo, type FacilityEntry, type FacilityInfo, type FacilityKey, type FacilityStatus } from './lib/facilities'
import { readSupportPreferences, saveSupportPreferences } from './lib/supportPreferences'
import { migrateStoredSpotAddresses } from './lib/spotAddressMigration'
import { migrateStoredSpotBasicInfo } from './lib/spotBasicInfoMigration'
import { initialSpotFacilityInfo, migrateStoredSpotFacilityInfo } from './lib/spotFacilityInfoMigration'
import { migrateStoredSpotPhotos } from './lib/spotPhotoMigration'
import { getDefaultSpotPhoto, getPhotoAttribution } from './lib/photoAttributions'
import { calculateItinerariesForModes, defaultAirportTimeMinutes, defaultReserveMinutes, defaultTravelPace, registeredLocations, reserveMinuteChoices, reserveMinutesByPace, stayAdjustmentPercentByPace, travelPaceLabels, type ItineraryCalculation, type ItinerarySuggestion, type TransportMode, type TravelPace } from './lib/itinerary'
import { cityLabel, countLabel, facilityLabel, facilityStatusLabel, formatMessage, genreLabel, localizeFacilityNotes, localizeSpot, localizeText, paceLabel, readLanguage, t, transportLabel, type Language } from './lib/i18n'
import './App.css'

type View = 'home' | 'spots' | 'favorites' | 'mypage' | 'visits' | 'manage'
type FavoriteDisplayMode = 'cards' | 'list'
type FavoriteSortMode = 'newest' | 'oldest' | 'name'
type DetailDisclosureKey = 'photo' | 'facility' | 'source' | 'homePhoto' | 'airport' | 'support'
type DetailDisclosureState = Record<DetailDisclosureKey, boolean>
const closedDetailDisclosureState: DetailDisclosureState = { photo: false, facility: false, source: false, homePhoto: false, airport: false, support: false }
type SearchConditions = {
  originLocationId: string
  destinationLocationId: string
  city: CityId
  transportModes: TransportMode[]
  spotArea: CityId | 'all'
  duration: number
  reserveMinutes: number
  travelPace: TravelPace
  facilityRequirements: FacilityKey[]
  includeArrivalPreparation: boolean
  arrivalPreparationMinutes: number
  includeBoardingPreparation: boolean
  boardingPreparationMinutes: number
  includeRentalCarReturn: boolean
  rentalCarReturnMinutes: number
  genre: Genre | '指定なし'
  keywordQuery: string
}
type AppScreen = {
  view: View
  searchSubmitted: boolean
  selectedId: string | null
  itinerarySearchOpen: boolean
  scrollY: number
  detailDisclosures: DetailDisclosureState
  searchConditions?: SearchConditions
  selectedPhotoIndex?: number
  showMorePairs?: boolean
  visitsReturnScrollY?: number
  favoritesReturnScrollY?: number
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readSearchConditions(value: unknown): SearchConditions | undefined {
  if (!isRecord(value)) return undefined
  const validCity = (candidate: unknown): candidate is CityId => typeof candidate === 'string' && candidate in cityNames
  const validLocation = (candidate: unknown): candidate is string => typeof candidate === 'string' && registeredLocations.some((location) => location.id === candidate)
  const safeMinutes = (candidate: unknown, fallback: number) => typeof candidate === 'number' && Number.isInteger(candidate) && candidate >= 0 && candidate <= 1440 ? candidate : fallback
  const modes: TransportMode[] = ['car', 'bus', 'train', 'taxi', 'walk', 'bicycle']
  const areas: Array<CityId | 'all'> = ['all', 'yamaguchi', 'mine', 'nagato', 'shimonoseki']
  const paces: TravelPace[] = ['relaxed', 'standard', 'brisk']
  const facilityKeys = facilityDefinitions.map(({ key }) => key)
  const defaultOrigin = 'yamaguchi-ube-airport'
  const defaultDestination = 'shin-yamaguchi-station'

  return {
    originLocationId: validLocation(value.originLocationId) ? value.originLocationId : defaultOrigin,
    destinationLocationId: validLocation(value.destinationLocationId) ? value.destinationLocationId : defaultDestination,
    city: validCity(value.city) ? value.city : 'yamaguchi',
    transportModes: Array.isArray(value.transportModes) ? value.transportModes.filter((mode): mode is TransportMode => modes.includes(mode as TransportMode)) : ['car'],
    spotArea: areas.includes(value.spotArea as CityId | 'all') ? value.spotArea as CityId | 'all' : 'all',
    duration: [15, 30, 60, 120, 240].includes(value.duration as number) ? value.duration as number : 120,
    reserveMinutes: reserveMinuteChoices.some((minutes) => minutes === value.reserveMinutes) ? value.reserveMinutes as number : defaultReserveMinutes,
    travelPace: paces.includes(value.travelPace as TravelPace) ? value.travelPace as TravelPace : defaultTravelPace,
    facilityRequirements: Array.isArray(value.facilityRequirements) ? [...new Set(value.facilityRequirements.filter((key): key is FacilityKey => facilityKeys.includes(key as FacilityKey)))] : [],
    includeArrivalPreparation: value.includeArrivalPreparation === true,
    arrivalPreparationMinutes: safeMinutes(value.arrivalPreparationMinutes, defaultAirportTimeMinutes.arrivalPreparation),
    includeBoardingPreparation: value.includeBoardingPreparation === true,
    boardingPreparationMinutes: safeMinutes(value.boardingPreparationMinutes, defaultAirportTimeMinutes.boardingPreparation),
    includeRentalCarReturn: value.includeRentalCarReturn === true,
    rentalCarReturnMinutes: safeMinutes(value.rentalCarReturnMinutes, defaultAirportTimeMinutes.rentalCarReturn),
    genre: genres.includes(value.genre as Genre | '指定なし') ? value.genre as Genre | '指定なし' : '指定なし',
    keywordQuery: typeof value.keywordQuery === 'string' && value.keywordQuery.length <= 10000 ? value.keywordQuery : '',
  }
}

function isReloadNavigation(): boolean {
  const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
  return navigation?.type === 'reload'
}

function calculateItinerariesForConditions(spots: Spot[], conditions: SearchConditions, language: Language): ItineraryCalculation {
  return calculateItinerariesForModes({
    spots,
    originId: conditions.originLocationId,
    destinationId: conditions.destinationLocationId,
    availableMinutes: conditions.duration,
    reserveMinutes: conditions.reserveMinutes,
    modes: conditions.transportModes,
    pace: conditions.travelPace,
    airportTimes: {
      arrivalPreparationMinutes: conditions.includeArrivalPreparation ? conditions.arrivalPreparationMinutes : 0,
      boardingPreparationMinutes: conditions.includeBoardingPreparation ? conditions.boardingPreparationMinutes : 0,
      rentalCarReturnMinutes: conditions.includeRentalCarReturn ? conditions.rentalCarReturnMinutes : 0,
    },
    facilityRequirements: conditions.facilityRequirements,
    language,
  })
}

function readAppScreen(value: unknown): AppScreen | null {
  if (typeof value !== 'object' || value === null || !('yamaguchiPlusOne' in value)) return null

  const screen = value.yamaguchiPlusOne
  if (typeof screen !== 'object' || screen === null || !('view' in screen) || !('searchSubmitted' in screen) || !('selectedId' in screen)) return null
  if (screen.view !== 'home' && screen.view !== 'spots' && screen.view !== 'discover' && screen.view !== 'favorites' && screen.view !== 'mypage' && screen.view !== 'visits' && screen.view !== 'manage') return null
  if (typeof screen.searchSubmitted !== 'boolean') return null
  if (screen.selectedId !== null && typeof screen.selectedId !== 'string') return null

  return {
    view: screen.view === 'discover' ? 'spots' : screen.view,
    searchSubmitted: screen.searchSubmitted,
    selectedId: typeof screen.selectedId === 'string' && screen.selectedId.length > 0 ? screen.selectedId : null,
    itinerarySearchOpen: screen.view === 'home' && 'itinerarySearchOpen' in screen && screen.itinerarySearchOpen === true,
    scrollY: 'scrollY' in screen && typeof screen.scrollY === 'number' && Number.isFinite(screen.scrollY) && screen.scrollY >= 0 ? screen.scrollY : 0,
    detailDisclosures: 'detailDisclosures' in screen && typeof screen.detailDisclosures === 'object' && screen.detailDisclosures !== null
      ? {
          photo: 'photo' in screen.detailDisclosures && screen.detailDisclosures.photo === true,
          facility: 'facility' in screen.detailDisclosures && screen.detailDisclosures.facility === true,
          source: 'source' in screen.detailDisclosures && screen.detailDisclosures.source === true,
          homePhoto: 'homePhoto' in screen.detailDisclosures && screen.detailDisclosures.homePhoto === true,
          airport: 'airport' in screen.detailDisclosures && screen.detailDisclosures.airport === true,
          support: 'support' in screen.detailDisclosures && screen.detailDisclosures.support === true,
        }
      : { ...closedDetailDisclosureState },
    searchConditions: readSearchConditions('searchConditions' in screen ? screen.searchConditions : undefined),
    selectedPhotoIndex: 'selectedPhotoIndex' in screen && typeof screen.selectedPhotoIndex === 'number' && Number.isInteger(screen.selectedPhotoIndex) && screen.selectedPhotoIndex >= 0 ? screen.selectedPhotoIndex : 0,
    showMorePairs: 'showMorePairs' in screen && screen.showMorePairs === true,
    visitsReturnScrollY: 'visitsReturnScrollY' in screen && typeof screen.visitsReturnScrollY === 'number' && Number.isFinite(screen.visitsReturnScrollY) && screen.visitsReturnScrollY >= 0 ? screen.visitsReturnScrollY : undefined,
    favoritesReturnScrollY: 'favoritesReturnScrollY' in screen && typeof screen.favoritesReturnScrollY === 'number' && Number.isFinite(screen.favoritesReturnScrollY) && screen.favoritesReturnScrollY >= 0 ? screen.favoritesReturnScrollY : undefined,
  }
}

function readReloadAppScreen(spots: Spot[]): AppScreen | null {
  if (!isReloadNavigation()) return null
  const screen = readAppScreen(window.history.state)
  if (!screen || screen.view === 'manage') return null
  if (screen.selectedId && !spots.some((spot) => spot.id === screen.selectedId)) {
    return { ...screen, selectedId: null, detailDisclosures: { ...closedDetailDisclosureState }, selectedPhotoIndex: 0, scrollY: 0 }
  }
  return { ...screen, scrollY: 0 }
}

function appScreenKey(screen: AppScreen) {
  return `${screen.view}:${screen.searchSubmitted}:${screen.selectedId ?? ''}:${screen.itinerarySearchOpen}`
}

const cityNames: Record<CityId, string> = {
  yamaguchi: '山口市',
  mine: '美祢市',
  nagato: '長門市',
  shimonoseki: '下関市',
}

const defaultSpots: Spot[] = [
  {
    id: 'rurikoji', name: '瑠璃光寺五重塔', city: 'yamaguchi', cityName: '山口市', genre: '歴史・文化', stayMinutes: 60,
    summary: '香山公園に佇む、山口を代表する歴史的な風景。静かな境内をゆっくり歩くひとときを。', keywords: ['寺院', '歴史', '景色', 'ドライブ', '散歩'],
    openingHours: '香山公園・五重塔外観: 24時間見学可。塔内部は通常非公開。', closedDays: '香山公園は年中無休。', price: '香山公園・五重塔外観は無料。特別拝観は別途日程・料金。', address: '〒753-0081 山口県山口市香山町7-1', infoSource: '住所・見学時間・料金・休園日: https://www.yamaguchi-city.jp/kozantop/topjp.html ／ https://yamaguchi-tourism.jp/dc/detail_15401.html ／ https://bunkazai.pref.yamaguchi.lg.jp/bunkazai/summary.asp?mid=20001&pid=bl 。確認日: 2026-12-25。通常の塔内部拝観は公開情報で確認できず、特別拝観は別企画。', localPick: true, pairIds: ['yuda', 'kitsune', 'vansan'],
    image: getDefaultSpotPhoto('rurikoji'), imageTone: 'sage', facilityInfo: initialSpotFacilityInfo('rurikoji'),
  },
  {
    id: 'yuda', name: '湯田温泉街', city: 'yamaguchi', cityName: '山口市', genre: '温泉', stayMinutes: 30,
    summary: '足湯や温泉街の散策を楽しめる、山口市中心部の立ち寄りスポット。', keywords: ['温泉', '露天風呂', 'リラックス', '日帰り', 'ドライブ', 'カフェ'], localPick: true, pairIds: ['rurikoji', 'kitsune', 'vansan'],
    image: getDefaultSpotPhoto('yuda'), imageTone: 'coral', facilityInfo: initialSpotFacilityInfo('yuda'),
  },
  {
    id: 'akiyoshido', name: '秋芳洞', city: 'mine', cityName: '美祢市', genre: '自然', stayMinutes: 90,
    summary: '秋吉台の地下に広がる鍾乳洞。洞内を歩きながら、自然がつくった景観を楽しめます。', keywords: ['鍾乳洞', '洞窟', '秋吉台', '自然', 'ドライブ', '観光'],
    openingHours: '通常期: 9:00〜受付終了16:30。繁忙期は受付延長あり。黒谷入口・エレベーター入口は16:30まで。GW・お盆等は当年の公式営業案内を確認。', closedDays: '年中無休（臨時のコース閉鎖等は公式営業情報を確認）。', price: '個人料金（2026-04-01〜）高校生以上: 通常1,600円 / 繁忙期1,900円 / 閑散期1,350円。中学生: 通常・繁忙期1,300円 / 閑散期1,050円。小学生: 通常・繁忙期850円 / 閑散期700円。繁忙期: GW（4/27〜5/7）・夏季（7/1〜8/31）。閑散期: 12/1〜2月末。', address: '〒754-0511 山口県美祢市秋芳町秋吉3506-2', infoSource: '営業時間・料金・休業日: https://karusuto.com/spot-information/akiyoshido/ ／ 2026年度改定 https://karusuto.com/information/20260401akiyoshidouryoukin/ ／ https://www2.city.mine.lg.jp/material/files/group/1/pl_20260303_01.pdf 。確認日: 2026-12-25。公式資料に秋吉町内の複数住所表記（3506-2、3449-1）があるため住所は既存値を維持し代表点の確認事項とする。季節・特定日の営業延長やコース閉鎖は公式告知を参照。', localPick: false, pairIds: [],
    image: getDefaultSpotPhoto('akiyoshido'), imageTone: 'green', facilityInfo: initialSpotFacilityInfo('akiyoshido'),
  },
  {
    id: 'kitsune', name: '狐の足あと', city: 'yamaguchi', cityName: '山口市', genre: '温泉', stayMinutes: 90,
    summary: '湯田温泉の足湯と喫茶を楽しめる施設。散策の途中の休憩にもおすすめです。', keywords: ['足湯', '喫茶', 'カフェ', '温泉', 'ドライブ', '休憩'],
    openingHours: '施設全体: 9:00〜21:30（カフェL.O. 21:00）。足湯: 9:00〜21:30（県公式観光情報）。', closedDays: '毎月第1・第3水曜日。', price: '入館無料。足湯: 高校生以上200円 / 小・中学生100円 / 未就学児無料（公式案内）。', address: '〒753-0056 山口県山口市湯田温泉2丁目1-3', infoSource: '施設営業時間・休館日（2026-01-01適用）: https://www.yuda-onsen.jp/kitsune/ ／ https://www.yuda-onsen.jp/qa/ 。足湯時間・料金: https://yamaguchi-tourism.jp/blog/detail_374.html ／ https://www.city.yamaguchi.lg.jp/site/nanashimachi/152278.html 。住所郵便番号は施設公式が753-0053、市公式等が753-0056と不一致。既存の市公式確認値を維持し、郵便番号は要確認。確認日: 2026-12-25。', localPick: false, pairIds: ['yuda', 'rurikoji', 'vansan'],
    image: getDefaultSpotPhoto('kitsune'), imageTone: 'coral', facilityInfo: initialSpotFacilityInfo('kitsune'),
  },
  {
    id: 'vansan', name: 'Italian Kitchen VANSAN 山口湯田店', city: 'yamaguchi', cityName: '山口市', genre: 'グルメ', stayMinutes: 90,
    summary: '湯田温泉エリアにあるイタリアンレストラン。食事やカフェ利用の候補です。', keywords: ['イタリアン', 'レストラン', 'カフェ', 'ランチ', 'グルメ', 'ドライブ'],
    openingHours: '11:00〜23:00。最終入店・ラストオーダーは未確認。', closedDays: '年末年始休業あり（具体的な日付は年ごとの公式告知を確認）。', price: undefined, address: '〒753-0056 山口県山口市湯田温泉6丁目8-3', infoSource: '店舗名・住所・営業時間・休業日: https://vansan-ltd.jp/vansan/yamaguchi-yuda/ 。公式開店告知の価格帯: https://vansan-ltd.jp/vansan-yamaguchi-yuda/ 。確認日: 2026-12-25。価格は商品・店舗で異なり、単一の目安額を公式確定値として記録しない。', localPick: false, pairIds: ['yuda', 'kitsune', 'rurikoji'],
    image: getDefaultSpotPhoto('vansan'), imageTone: 'yellow', facilityInfo: initialSpotFacilityInfo('vansan'),
  },
  {
    id: 'motonosumi', name: '元乃隅神社', city: 'nagato', cityName: '長門市', genre: '歴史・文化', stayMinutes: 60,
    summary: '日本海を望む景色と鳥居の連なりで知られる、長門の海辺の神社。', keywords: ['神社', '海', '景色', 'ドライブ', '写真'], localPick: true, pairIds: ['senjojiki'],
    address: '〒759-4712 山口県長門市油谷津黄498', openingHours: '通常参拝時間: 9:30〜16:30。2026年12月〜2027年2月は土日祝を含め参拝可。2026年3月〜11月は指定日の参拝休止あり。2027年3月以降の運用は未定。', closedDays: '参拝休止日あり。対象日は長門市観光サイトの最新告知を確認。', price: '参拝無料。駐車場は普通車1時間300円、以後1時間ごと100円、上限500円（公式観光案内）。', infoSource: '住所・参拝時間・駐車場料金: https://yamaguchi-tourism.jp/spot/detail_17060.html 。季節ごとの参拝可否・工事状況: https://nanavi.jp/news/32692/ ／ https://www.city.nagato.yamaguchi.jp/soshiki/16/37098.html 。確認日: 2026-12-25。2026-12〜2027-02は参拝可、鳥居修繕工事は2027年春以降までの見通し。工事中は鳥居をくぐれず、賽銭箱は撤去済み。2027-03以降は未定。',
    image: getDefaultSpotPhoto('motonosumi'), imageTone: 'blue', facilityInfo: initialSpotFacilityInfo('motonosumi'),
  },
  {
    id: 'senjojiki', name: '千畳敷', city: 'nagato', cityName: '長門市', genre: '自然', stayMinutes: 45,
    summary: '高台から日本海を見渡す景勝地。天候や現地状況を確認してお出かけください。', keywords: ['展望', '海', 'ドライブ', '自然', '景色'], localPick: false, pairIds: ['motonosumi'],
    address: '〒759-4402 山口県長門市日置中1138-1', infoSource: '住所・景勝地情報: https://yamaguchi-tourism.jp/spot/detail_13373.html ／ https://nanavi.jp/sightseeing/senjoujiki/ 。確認日: 2026-12-25。景勝地全体の営業時間・休業日・入場料金は公式ページで確認できず未設定。キャンプ場は別施設で、利用料・受付方法・車両乗入不可等の条件は https://yamaguchi-tourism.jp/spot/detail_13388.html を参照。',
    image: getDefaultSpotPhoto('senjojiki'), imageTone: 'green', facilityInfo: initialSpotFacilityInfo('senjojiki'),
  },
  {
    id: 'karato', name: '唐戸市場', city: 'shimonoseki', cityName: '下関市', genre: 'グルメ', stayMinutes: 60,
    summary: '関門海峡のそばで、海の幸や市場のにぎわいに出会えるスポット。', keywords: ['市場', 'グルメ', '海鮮', 'カフェ', 'ランチ', 'ドライブ'], localPick: true, pairIds: ['akamagu'],
    address: '〒750-0005 山口県下関市唐戸町5-50', openingHours: '市場内の各店舗で異なる。活きいき馬関街は金・土9:00〜15:00、日・祝8:00〜15:00（2026-05-15以降の公式告知）。店舗により売切れ等で終了時刻が異なる。', closedDays: '市場カレンダーによる休場日あり。店舗・イベントごとに営業日が異なるため、公式カレンダーを確認。', price: '市場入場無料。商品・飲食料金は店舗、品目、仕入れ等により異なる。', infoSource: '住所・市場情報: https://www.karatoichiba.com/access/ ／ https://www.city.shimonoseki.lg.jp/soshiki/62/124285.html 。イベント営業日・時間: https://www.karatoichiba.com/news/8050/ ／ https://www.karatoichiba.com/calendars/ 。確認日: 2026-12-25。市場全体に一律の営業時間・料金は設定せず、店舗・イベント単位の最新情報を確認。',
    image: getDefaultSpotPhoto('karato'), imageTone: 'yellow', facilityInfo: initialSpotFacilityInfo('karato'),
  },
  {
    id: 'akamagu', name: '赤間神宮', city: 'shimonoseki', cityName: '下関市', genre: '歴史・文化', stayMinutes: 40,
    summary: '関門海峡を望む場所に建つ、下関の歴史にゆかりの深い神宮。', keywords: ['神社', '歴史', '寺院', '散歩', 'ドライブ'], localPick: false, pairIds: ['karato'],
    address: '〒750-0003 山口県下関市阿弥陀寺町4-1', openingHours: '境内の通常参拝時間は公式ページで未確認。宝物殿: 9:00〜16:30（県公式観光情報）。最終入館時刻は未確認。', closedDays: '境内は無休との県公式観光情報あり。宝物殿の休館条件は要確認。', price: '境内参拝無料。宝物殿の入館料は公式情報で確認できず未設定。', infoSource: '住所・宝物殿時間・境内休業情報: https://yamaguchi-tourism.jp/spot/detail_10467.html 。公式神宮サイト: https://akama-jingu.com/precinct-information/ 。確認日: 2026-12-25。宝物殿料金・境内の時間帯は公式情報で確定できず未設定。二次資料の料金・開門時刻は採用していない。',
    image: getDefaultSpotPhoto('akamagu'), imageTone: 'coral', facilityInfo: initialSpotFacilityInfo('akamagu'),
  },
]

const genres: Array<Genre | '指定なし'> = ['指定なし', '歴史・文化', '自然', '温泉', 'グルメ']
const durationOptions = [15, 30, 60, 120, 240]
const transportModeOptions = [
  { value: 'car', label: '車・レンタカー', Icon: CarFront },
  { value: 'bus', label: 'バス', Icon: BusFront },
  { value: 'train', label: '電車', Icon: TrainFront },
  { value: 'taxi', label: 'タクシー', Icon: CarTaxiFront },
  { value: 'walk', label: '徒歩', Icon: Footprints },
  { value: 'bicycle', label: '自転車', Icon: Bike },
] as const
const travelPaceOptions = [
  { value: 'relaxed', label: travelPaceLabels.relaxed, Icon: Coffee },
  { value: 'standard', label: travelPaceLabels.standard, Icon: Compass },
  { value: 'brisk', label: travelPaceLabels.brisk, Icon: Zap },
] as const
const spotStorageKey = 'yamaguchi-plus-one:spots'
const favoriteStorageKey = 'yamaguchi-plus-one:favorites'
const favoriteDisplayStorageKey = 'yamaguchi-plus-one:favorites-display-mode'
const favoriteSortStorageKey = 'yamaguchi-plus-one:favorites-sort-mode'
const visitStorageKey = 'yamaguchi-plus-one:visits'
const languageStorageKey = 'yamaguchi-plus-one:language'
const addressMigrationBackupKey = 'yamaguchi-plus-one:address-migration-v1:spots-backup'
const addressMigrationMarkerKey = 'yamaguchi-plus-one:address-migration-v1:done'
const photoMigrationBackupKey = 'yamaguchi-plus-one:photo-migration-v1:spots-backup'
const photoMigrationMarkerKey = 'yamaguchi-plus-one:photo-migration-v1:done'
const basicInfoMigrationBackupKey = 'yamaguchi-plus-one:basic-info-migration-v1:spots-backup'
const basicInfoMigrationMarkerKey = 'yamaguchi-plus-one:basic-info-migration-v1:done'
const facilityInfoMigrationBackupKey = 'yamaguchi-plus-one:facility-info-migration-v1:spots-backup'
const facilityInfoMigrationMarkerKey = 'yamaguchi-plus-one:facility-info-migration-v1:done'

function PhotoCredit({ spotId, image, language, compact = false, showSourceLink = false }: { spotId: string; image: string; language: Language; compact?: boolean; showSourceLink?: boolean }) {
  const attribution = getPhotoAttribution(spotId, image)
  if (!attribution) return null
  return (
    <div className={compact ? 'photo-credit photo-credit-compact' : 'photo-credit'}>
      <span>{t(language, 'photoCreditBy')} <a href={attribution.filePageUrl} target="_blank" rel="noreferrer">{attribution.author}</a></span>
      {showSourceLink && <span>{t(language, 'photoSourceLabel')} <a href={attribution.filePageUrl} target="_blank" rel="noreferrer">Wikimedia Commons</a></span>}
      <span> · <a href={attribution.licenseUrl} target="_blank" rel="noreferrer">{attribution.license}</a></span>
      <span> · {language === 'en' ? attribution.changes : t(language, 'photoCreditChanges')}</span>
      {attribution.requiredCredit && <span className="photo-required-credit">{attribution.requiredCredit}</span>}
      {attribution.showFilePageUrl && <a className="photo-credit-url" href={attribution.filePageUrl} target="_blank" rel="noreferrer">{attribution.filePageUrl}</a>}
    </div>
  )
}

function SpotSourceDetails({ infoSource, language, open, onOpenChange }: { infoSource?: string; language: Language; open: boolean; onOpenChange: (open: boolean) => void }) {
  const checkedDateMatch = infoSource?.match(/確認日\s*[:：]\s*(\d{4}-\d{2}-\d{2})|Checked\s*:\s*(\d{4}-\d{2}-\d{2})/i)
  const checkedDate = checkedDateMatch?.[1] ?? checkedDateMatch?.[2] ?? (language === 'en' ? 'Unconfirmed' : '未確認')
  const urls = infoSource?.match(/https?:\/\/[^\s　、。／]+/g) ?? []
  const sourceNotes = infoSource
    ?.replace(/確認日\s*[:：]\s*\d{4}-\d{2}-\d{2}|Checked\s*:\s*\d{4}-\d{2}-\d{2}/i, '')
    .replace(/https?:\/\/[^\s　、。／]+/g, '')
    .trim()

  return (
    <details className="spot-source-details" open={open} onToggle={(event) => onOpenChange(event.currentTarget.open)}>
      <summary>
        <span className="spot-source-summary-title"><Info size={18} aria-hidden="true" /><span>{t(language, 'spotSourceInfo')}</span></span>
        <span className="spot-source-summary-end"><small>{t(language, 'checkedDate')} {checkedDate}</small><ChevronDown className="spot-source-chevron-closed" size={18} aria-hidden="true" /><ChevronUp className="spot-source-chevron-open" size={18} aria-hidden="true" /></span>
      </summary>
      <div className="spot-source-content">
        <div className="spot-source-checked"><strong>{t(language, 'checkedDate')}</strong> {checkedDate}</div>
        {urls.length > 0 && <div className="spot-source-links"><strong>{t(language, 'spotSourceLinks')}</strong><ul>{urls.map((url, index) => {
          try {
            const parsed = new URL(url)
            if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null
            return <li key={`${parsed.href}-${index}`}><a href={parsed.href} target="_blank" rel="noreferrer">{parsed.hostname}<ExternalLink size={13} aria-hidden="true" /></a></li>
          } catch {
            return null
          }
        })}</ul></div>}
        {sourceNotes && <div className="spot-source-notes"><strong>{t(language, 'spotSourceNotes')}</strong><p>{sourceNotes}</p></div>}
      </div>
    </details>
  )
}

function PhotoPlaceholder({ language }: { language: Language }) {
  return <div className="photo-preparing" role="img" aria-label={t(language, 'photoPreparing')}><ImagePlus size={21} aria-hidden="true" /><span>{t(language, 'photoPreparing')}</span></div>
}

function PhotoInfoDisclosure({ spotId, image, language, open, onOpenChange, detail = false }: { spotId: string; image: string; language: Language; open?: boolean; onOpenChange?: (open: boolean) => void; detail?: boolean }) {
  const attribution = getPhotoAttribution(spotId, image)
  if (!attribution) return null
  return (
    <div className={`photo-info-disclosure-wrap${detail ? ' is-detail-photo-info' : ''}`}>
      <details className="photo-info-disclosure" open={open} onToggle={onOpenChange ? (event) => onOpenChange(event.currentTarget.open) : undefined}>
        <summary aria-label={t(language, 'photoInfo')}>
          {detail ? <><Info size={15} aria-hidden="true" /><span>{t(language, 'photoInfo')}</span><ChevronDown className="photo-info-chevron" size={15} aria-hidden="true" /></> : t(language, 'photoInfo')}
        </summary>
        <PhotoCredit spotId={spotId} image={image} language={language} compact showSourceLink />
      </details>
      {attribution.requiredCredit && <span className="photo-required-credit-visible">{attribution.requiredCredit}</span>}
    </div>
  )
}

function LanguageSwitcher({ language, onChange, open, onOpenChange }: { language: Language; onChange: (language: Language) => void; open: boolean; onOpenChange: (open: boolean) => void }) {
  const menuRef = useRef<HTMLDivElement | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    if (!open) return
    function closeOnOutside(event: MouseEvent) {
      if (event.target instanceof Node && !menuRef.current?.contains(event.target)) onOpenChange(false)
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onOpenChange(false)
        triggerRef.current?.focus({ preventScroll: true })
      }
    }
    document.addEventListener('mousedown', closeOnOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('mousedown', closeOnOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open, onOpenChange])

  function moveMenuFocus(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const items = [...(event.currentTarget.querySelectorAll<HTMLButtonElement>('.language-menu-item'))]
    if (!items.length) return
    const currentIndex = items.indexOf(document.activeElement as HTMLButtonElement)
    const nextIndex = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : event.key === 'ArrowDown' ? (currentIndex + 1) % items.length : (currentIndex <= 0 ? items.length : currentIndex) - 1
    items[nextIndex]?.focus()
  }

  return (
    <div className="language-switcher" ref={menuRef}>
      <button ref={triggerRef} className="language-trigger" type="button" aria-label={t(language, 'languageSelect')} aria-haspopup="menu" aria-expanded={open} onClick={() => onOpenChange(!open)}>
        <Globe size={24} aria-hidden="true" />
      </button>
      {open && <div className="language-menu" role="menu" aria-label={t(language, 'languageSelect')} onKeyDown={moveMenuFocus}>
        {(['ja', 'en'] as const).map((option) => <button key={option} className="language-menu-item" type="button" role="menuitemradio" aria-checked={language === option} onClick={() => { onChange(option); onOpenChange(false); window.requestAnimationFrame(() => triggerRef.current?.focus({ preventScroll: true })) }}>
          <span>{option === 'ja' ? '日本語' : 'English'}</span>{language === option && <Check size={17} aria-hidden="true" />}
        </button>)}
      </div>}
    </div>
  )
}

function nonNegativeMinutesFromInput(value: string) {
  const minutes = Number(value)
  return Number.isFinite(minutes) ? Math.max(0, Math.floor(minutes)) : 0
}

function readSpots(): Spot[] {
  try {
    const stored = window.localStorage.getItem(spotStorageKey)
    if (!stored) return defaultSpots.map((spot) => ({ ...spot, facilityInfo: normalizeFacilityInfo(spot.facilityInfo) }))

    const parsed: unknown = JSON.parse(stored)
    if (!Array.isArray(parsed)) return defaultSpots

    const validatedSpots = parsed.filter((value): value is Spot => {
      if (typeof value !== 'object' || value === null) return false
      const spot = value as Record<string, unknown>
      return typeof spot.id === 'string'
        && typeof spot.name === 'string'
        && typeof spot.city === 'string' && spot.city in cityNames
        && typeof spot.cityName === 'string'
        && typeof spot.genre === 'string' && genres.includes(spot.genre as Genre)
        && typeof spot.stayMinutes === 'number'
        && (spot.minimumStayMinutes === undefined || (typeof spot.minimumStayMinutes === 'number' && Number.isFinite(spot.minimumStayMinutes) && spot.minimumStayMinutes >= 0))
        && typeof spot.summary === 'string'
        && Array.isArray(spot.keywords) && spot.keywords.every((keyword) => typeof keyword === 'string')
        && typeof spot.localPick === 'boolean'
        && Array.isArray(spot.pairIds) && spot.pairIds.every((id) => typeof id === 'string')
        && typeof spot.image === 'string'
        && (spot.gallery === undefined || (Array.isArray(spot.gallery) && spot.gallery.every((photo) => typeof photo === 'string')))
        && typeof spot.imageTone === 'string'
    }).map((spot) => ({ ...spot, facilityInfo: normalizeFacilityInfo(spot.facilityInfo) }))

    const addressMigratedSpots = migrateStoredSpotAddresses(window.localStorage, {
      spots: spotStorageKey,
      backup: addressMigrationBackupKey,
      marker: addressMigrationMarkerKey,
    }, stored, validatedSpots, defaultSpots)
    const photoMigrationInputJson = window.localStorage.getItem(spotStorageKey) ?? stored
    const photoMigratedSpots = migrateStoredSpotPhotos(window.localStorage, {
      spots: spotStorageKey,
      backup: photoMigrationBackupKey,
      marker: photoMigrationMarkerKey,
    }, photoMigrationInputJson, addressMigratedSpots, defaultSpots)
    const basicInfoMigrationInputJson = window.localStorage.getItem(spotStorageKey) ?? photoMigrationInputJson
    const basicInfoMigratedSpots = migrateStoredSpotBasicInfo(window.localStorage, {
      spots: spotStorageKey,
      backup: basicInfoMigrationBackupKey,
      marker: basicInfoMigrationMarkerKey,
    }, basicInfoMigrationInputJson, photoMigratedSpots, defaultSpots)
    const facilityInfoMigrationInputJson = window.localStorage.getItem(spotStorageKey) ?? basicInfoMigrationInputJson
    return migrateStoredSpotFacilityInfo(window.localStorage, {
      spots: spotStorageKey,
      backup: facilityInfoMigrationBackupKey,
      marker: facilityInfoMigrationMarkerKey,
    }, facilityInfoMigrationInputJson, basicInfoMigratedSpots, defaultSpots)
  } catch {
    return defaultSpots
  }
}

function readFavorites(): string[] {
  try {
    const stored = window.localStorage.getItem(favoriteStorageKey)
    const parsed: unknown = stored ? JSON.parse(stored) : []
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : []
  } catch {
    return []
  }
}

function readFavoriteDisplayMode(): FavoriteDisplayMode {
  try {
    return window.localStorage.getItem(favoriteDisplayStorageKey) === 'list' ? 'list' : 'cards'
  } catch {
    return 'cards'
  }
}

function readFavoriteSortMode(): FavoriteSortMode {
  try {
    const stored = window.localStorage.getItem(favoriteSortStorageKey)
    return stored === 'oldest' || stored === 'name' ? stored : 'newest'
  } catch {
    return 'newest'
  }
}

// These presentation-only readings are used only while the stored Japanese name
// exactly matches. They are never written to spot records or backup data.
// Reference checks: Yamaguchi Prefecture cultural assets, Yamaguchi City tourism,
// National Film Archive location data, VANSAN official store page, Nagato Nanavi,
// Yamaguchi Prefecture's welfare map, and the Shimonoseki visitor guide.
const verifiedFavoriteNameReadings: Record<string, { name: string; reading: string }> = {
  rurikoji: { name: '瑠璃光寺 五重塔', reading: 'るりこうじごじゅうのとう' },
  yuda: { name: '湯田温泉街', reading: 'ゆだおんせんがい' },
  akiyoshido: { name: '秋芳洞', reading: 'あきよしどう' },
  kitsune: { name: '狐の足あと', reading: 'きつねのあしあと' },
  vansan: { name: 'Italian Kitchen VANSAN 湯田店', reading: 'いたりあんきっちんばんさんゆだてん' },
  motonosumi: { name: '元乃隅神社', reading: 'もとのすみじんじゃ' },
  senjojiki: { name: '千畳敷', reading: 'せんじょうじき' },
  karato: { name: '唐戸市場', reading: 'からといちば' },
  akamagu: { name: '赤間神宮', reading: 'あかまじんぐう' },
}

function readVisitRecords(): VisitRecord[] {
  try {
    const stored = window.localStorage.getItem(visitStorageKey)
    const parsed: unknown = stored ? JSON.parse(stored) : []
    if (!Array.isArray(parsed)) return []

    return parsed.filter((record): record is VisitRecord => (
      typeof record === 'object' && record !== null
      && 'spotId' in record && typeof record.spotId === 'string'
      && 'visitedAt' in record && typeof record.visitedAt === 'string'
      && !Number.isNaN(Date.parse(record.visitedAt))
    ))
  } catch {
    return []
  }
}

function formatVisitDate(value: string, language: Language = 'ja') {
  return new Intl.DateTimeFormat(language === 'en' ? 'en-US' : 'ja-JP', { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(value))
}

function mapUrl(spot: Spot) {
  const query = encodeURIComponent(`${spot.name} ${spot.cityName} 山口県`)
  return `https://www.google.com/maps/dir/?api=1&destination=${query}`
}

type SpotDraft = {
  name: string
  city: CityId
  genre: Genre
  stayMinutes: number
  summary: string
  keywords: string
  openingHours: string
  closedDays: string
  price: string
  address: string
  infoSource: string
  image: string
  gallery: string[]
  galleryUrl: string
  facilityInfo: FacilityInfo
}

async function compressSpotPhoto(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const context = canvas.getContext('2d')
  if (!context) throw new Error('画像を読み込めませんでした')
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.78))
  if (!blob) throw new Error('画像を変換できませんでした')

  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('画像を読み込めませんでした'))
    reader.onerror = () => reject(reader.error ?? new Error('画像を読み込めませんでした'))
    reader.readAsDataURL(blob)
  })
}

function App() {
  const [language, setLanguage] = useState<Language>(() => readLanguage(window.localStorage.getItem(languageStorageKey)))
  const [spots, setSpots] = useState<Spot[]>(readSpots)
  const [reloadScreen] = useState<AppScreen | null>(() => readReloadAppScreen(spots))
  const reloadConditions = reloadScreen?.searchConditions
  const [keyboardModality, setKeyboardModality] = useState(false)
  const [savedSupportPreferences, setSavedSupportPreferences] = useState<FacilityKey[]>(() => readSupportPreferences(window.localStorage))
  const [originLocationId, setOriginLocationId] = useState(reloadConditions?.originLocationId ?? 'yamaguchi-ube-airport')
  const [origin, setOrigin] = useState(() => registeredLocations.find((location) => location.id === (reloadConditions?.originLocationId ?? 'yamaguchi-ube-airport'))?.name ?? '山口宇部空港')
  const [city, setCity] = useState<CityId>(reloadConditions?.city ?? 'yamaguchi')
  const [destinationLocationId, setDestinationLocationId] = useState(reloadConditions?.destinationLocationId ?? 'shin-yamaguchi-station')
  const [transportModes, setTransportModes] = useState<TransportMode[]>(reloadConditions?.transportModes ?? ['car'])
  const [spotArea, setSpotArea] = useState<CityId | 'all'>(reloadConditions?.spotArea ?? 'all')
  const [duration, setDuration] = useState(reloadConditions?.duration ?? 120)
  const [reserveMinutes, setReserveMinutes] = useState(reloadConditions?.reserveMinutes ?? defaultReserveMinutes)
  const [travelPace, setTravelPace] = useState<TravelPace>(reloadConditions?.travelPace ?? defaultTravelPace)
  const [facilityRequirements, setFacilityRequirements] = useState<FacilityKey[]>(reloadConditions?.facilityRequirements ?? readSupportPreferences(window.localStorage))
  const [includeArrivalPreparation, setIncludeArrivalPreparation] = useState(reloadConditions?.includeArrivalPreparation ?? false)
  const [arrivalPreparationMinutes, setArrivalPreparationMinutes] = useState<number>(reloadConditions?.arrivalPreparationMinutes ?? defaultAirportTimeMinutes.arrivalPreparation)
  const [includeBoardingPreparation, setIncludeBoardingPreparation] = useState(reloadConditions?.includeBoardingPreparation ?? false)
  const [boardingPreparationMinutes, setBoardingPreparationMinutes] = useState<number>(reloadConditions?.boardingPreparationMinutes ?? defaultAirportTimeMinutes.boardingPreparation)
  const [includeRentalCarReturn, setIncludeRentalCarReturn] = useState(reloadConditions?.includeRentalCarReturn ?? false)
  const [rentalCarReturnMinutes, setRentalCarReturnMinutes] = useState<number>(reloadConditions?.rentalCarReturnMinutes ?? defaultAirportTimeMinutes.rentalCarReturn)
  const [genre, setGenre] = useState<Genre | '指定なし'>(reloadConditions?.genre ?? '指定なし')
  const [view, setView] = useState<View>(reloadScreen?.view ?? 'home')
  const [managerInitialSection, setManagerInitialSection] = useState<'backup' | 'spots'>('spots')
  const [searchSubmitted, setSearchSubmitted] = useState(reloadScreen?.searchSubmitted ?? false)
  const [itinerarySearchOpen, setItinerarySearchOpen] = useState(reloadScreen?.itinerarySearchOpen ?? false)
  const [focusResultsHeading, setFocusResultsHeading] = useState(false)
  const itineraryHeadingRef = useRef<HTMLHeadingElement | null>(null)
  const [keywordQuery, setKeywordQuery] = useState(reloadConditions?.keywordQuery ?? '')
  const [selectedId, setSelectedId] = useState<string | null>(reloadScreen?.selectedId ?? null)
  const initialReloadSpot = reloadScreen?.selectedId ? spots.find((spot) => spot.id === reloadScreen.selectedId) : null
  const initialReloadPhotoCount = initialReloadSpot ? [initialReloadSpot.image, ...(initialReloadSpot.gallery ?? [])].filter(Boolean).length : 0
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(reloadScreen?.selectedPhotoIndex !== undefined && reloadScreen.selectedPhotoIndex < initialReloadPhotoCount ? reloadScreen.selectedPhotoIndex : 0)
  const [detailDisclosures, setDetailDisclosures] = useState<DetailDisclosureState>(() => reloadScreen ? { ...reloadScreen.detailDisclosures } : { ...closedDetailDisclosureState })
  const swipeStartX = useRef<number | null>(null)
  const [showMorePairs, setShowMorePairs] = useState(reloadScreen?.showMorePairs ?? false)
  const [spotStorageError, setSpotStorageError] = useState(false)
  const [favorites, setFavorites] = useState<string[]>(readFavorites)
  const [favoriteDisplayMode, setFavoriteDisplayMode] = useState<FavoriteDisplayMode>(readFavoriteDisplayMode)
  const [favoriteSortMode, setFavoriteSortMode] = useState<FavoriteSortMode>(readFavoriteSortMode)
  const [favoriteSettingsOpen, setFavoriteSettingsOpen] = useState(false)
  const [languageMenuOpen, setLanguageMenuOpen] = useState(false)
  const [suppressListEntryAnimation, setSuppressListEntryAnimation] = useState(false)
  const favoriteSettingsAnchorRef = useRef<HTMLDivElement | null>(null)
  const favoriteSettingsButtonRef = useRef<HTMLButtonElement | null>(null)
  const [visitRecords, setVisitRecords] = useState<VisitRecord[]>(readVisitRecords)

  function currentSearchConditions(): SearchConditions {
    return {
      originLocationId,
      destinationLocationId,
      city,
      transportModes,
      spotArea,
      duration,
      reserveMinutes,
      travelPace,
      facilityRequirements,
      includeArrivalPreparation,
      arrivalPreparationMinutes,
      includeBoardingPreparation,
      boardingPreparationMinutes,
      includeRentalCarReturn,
      rentalCarReturnMinutes,
      genre,
      keywordQuery,
    }
  }

  function currentAppScreen(scrollY = window.scrollY): AppScreen {
    return {
      view,
      searchSubmitted,
      selectedId,
      itinerarySearchOpen,
      scrollY,
      detailDisclosures,
      searchConditions: currentSearchConditions(),
      selectedPhotoIndex,
      showMorePairs,
    }
  }

  const [itineraryResult, setItineraryResult] = useState<ItineraryCalculation | null>(() => reloadScreen?.itinerarySearchOpen
    ? calculateItinerariesForConditions(spots, currentSearchConditions(), language)
    : null)
  const [initialScreen] = useState<AppScreen>(() => reloadScreen ?? currentAppScreen(window.scrollY))
  const currentScreenSnapshotRef = useRef(initialScreen)
  const spotsSnapshotRef = useRef(spots)
  const languageSnapshotRef = useRef(language)
  const lastHistoryScreenKey = useRef(appScreenKey(initialScreen))
  const visitsReturnScrollY = useRef<number | null>(reloadScreen?.visitsReturnScrollY ?? null)
  const [favoritesReturnScrollY, setFavoritesReturnScrollY] = useState<number | null>(reloadScreen?.favoritesReturnScrollY ?? null)
  const favoritesReturnScrollYRef = useRef(favoritesReturnScrollY)
  const previousSelectedId = useRef(selectedId)
  const suppressNextDetailScroll = useRef(false)
  const pendingViewportRestore = useRef<{ element: HTMLElement | null; top: number; scrollY: number; focusTarget: HTMLElement | null } | null>(null)

  useLayoutEffect(() => {
    currentScreenSnapshotRef.current = currentAppScreen()
    spotsSnapshotRef.current = spots
    languageSnapshotRef.current = language
  })

  useEffect(() => {
    function markKeyboardInput() {
      setKeyboardModality(true)
    }
    function markPointerInput() {
      setKeyboardModality(false)
    }

    document.addEventListener('keydown', markKeyboardInput, true)
    document.addEventListener('pointerdown', markPointerInput, true)
    return () => {
      document.removeEventListener('keydown', markKeyboardInput, true)
      document.removeEventListener('pointerdown', markPointerInput, true)
    }
  }, [])

  useEffect(() => {
    const previousScrollRestoration = window.history.scrollRestoration
    window.history.scrollRestoration = 'manual'
    const currentState = window.history.state
    const preservedState = typeof currentState === 'object' && currentState !== null ? currentState : {}
    window.history.replaceState({ ...preservedState, yamaguchiPlusOne: initialScreen }, '')

    function restoreScreen(event: PopStateEvent) {
      const previousScreen = readAppScreen(event.state)
      if (!previousScreen) return
      const latestSpots = spotsSnapshotRef.current
      const restoredSpotId = previousScreen.selectedId && latestSpots.some((spot) => spot.id === previousScreen.selectedId) ? previousScreen.selectedId : null
      const restoredScreen = restoredSpotId === previousScreen.selectedId ? previousScreen : { ...previousScreen, selectedId: null, detailDisclosures: { ...closedDetailDisclosureState }, selectedPhotoIndex: 0 }

      visitsReturnScrollY.current = restoredScreen.view === 'visits' ? restoredScreen.visitsReturnScrollY ?? null : null
      const restoredFavoritesReturnScrollY = restoredScreen.view === 'favorites' ? restoredScreen.favoritesReturnScrollY ?? null : null
      favoritesReturnScrollYRef.current = restoredFavoritesReturnScrollY
      setFavoritesReturnScrollY(restoredFavoritesReturnScrollY)
      suppressNextDetailScroll.current = true
      lastHistoryScreenKey.current = appScreenKey(restoredScreen)
      setView(restoredScreen.view)
      setSearchSubmitted(restoredScreen.searchSubmitted)
      setSelectedId(restoredScreen.selectedId)
      setItinerarySearchOpen(restoredScreen.itinerarySearchOpen)
      setDetailDisclosures(restoredScreen.detailDisclosures)
      const restoredSpot = restoredSpotId ? latestSpots.find((spot) => spot.id === restoredSpotId) : null
      const restoredPhotoCount = restoredSpot ? [restoredSpot.image, ...(restoredSpot.gallery ?? [])].filter(Boolean).length : 0
      setSelectedPhotoIndex(restoredScreen.selectedPhotoIndex !== undefined && restoredScreen.selectedPhotoIndex < restoredPhotoCount ? restoredScreen.selectedPhotoIndex : 0)
      setShowMorePairs(restoredScreen.showMorePairs ?? false)
      const conditions = restoredScreen.searchConditions ?? currentScreenSnapshotRef.current.searchConditions ?? readSearchConditions({})!
      if (restoredScreen.searchConditions) {
        setOriginLocationId(conditions.originLocationId)
        setOrigin(registeredLocations.find((location) => location.id === conditions.originLocationId)?.name ?? '山口宇部空港')
        setDestinationLocationId(conditions.destinationLocationId)
        setCity(conditions.city)
        setTransportModes(conditions.transportModes)
        setSpotArea(conditions.spotArea)
        setDuration(conditions.duration)
        setReserveMinutes(conditions.reserveMinutes)
        setTravelPace(conditions.travelPace)
        setFacilityRequirements(conditions.facilityRequirements)
        setIncludeArrivalPreparation(conditions.includeArrivalPreparation)
        setArrivalPreparationMinutes(conditions.arrivalPreparationMinutes)
        setIncludeBoardingPreparation(conditions.includeBoardingPreparation)
        setBoardingPreparationMinutes(conditions.boardingPreparationMinutes)
        setIncludeRentalCarReturn(conditions.includeRentalCarReturn)
        setRentalCarReturnMinutes(conditions.rentalCarReturnMinutes)
        setGenre(conditions.genre)
        setKeywordQuery(conditions.keywordQuery)
      }
      setItineraryResult(restoredScreen.itinerarySearchOpen ? calculateItinerariesForConditions(latestSpots, conditions, languageSnapshotRef.current) : null)
      window.requestAnimationFrame(() => {
        window.scrollTo(0, restoredScreen.scrollY)
        if (restoredScreen.itinerarySearchOpen) itineraryHeadingRef.current?.focus({ preventScroll: true })
        suppressNextDetailScroll.current = false
      })
    }

    window.addEventListener('popstate', restoreScreen)
    return () => {
      window.removeEventListener('popstate', restoreScreen)
      window.history.scrollRestoration = previousScrollRestoration
    }
  }, [initialScreen])

  useLayoutEffect(() => {
    if (reloadScreen) window.scrollTo({ top: reloadScreen.scrollY, behavior: 'instant' })
  }, [reloadScreen])

  useLayoutEffect(() => {
    const didSelectDifferentSpot = selectedId !== null && selectedId !== previousSelectedId.current
    previousSelectedId.current = selectedId
    if (!didSelectDifferentSpot || suppressNextDetailScroll.current) return

    const frame = window.requestAnimationFrame(() => {
      window.scrollTo({
        top: 0,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [selectedId])

  useLayoutEffect(() => {
    const pending = pendingViewportRestore.current
    if (!pending) return
    pendingViewportRestore.current = null

    const anchor = pending.element?.isConnected ? pending.element : null
    const nextScrollY = anchor
      ? window.scrollY + anchor.getBoundingClientRect().top - pending.top
      : pending.scrollY
    window.scrollTo({ top: Math.max(0, nextScrollY), behavior: 'instant' })
    pending.focusTarget?.focus({ preventScroll: true })
  }, [language, favorites])

  useEffect(() => {
    const nextScreen = {
      ...currentScreenSnapshotRef.current,
      scrollY: window.scrollY,
      ...(view === 'visits' && visitsReturnScrollY.current !== null ? { visitsReturnScrollY: visitsReturnScrollY.current } : {}),
      ...(view === 'favorites' && favoritesReturnScrollY !== null ? { favoritesReturnScrollY } : {}),
    }
    const nextKey = appScreenKey(nextScreen)

    const currentState = window.history.state
    const preservedState = typeof currentState === 'object' && currentState !== null ? currentState : {}
    if (nextKey === lastHistoryScreenKey.current) {
      window.history.replaceState({ ...preservedState, yamaguchiPlusOne: nextScreen }, '')
      return
    }
    window.history.pushState({ ...preservedState, yamaguchiPlusOne: nextScreen }, '')
    lastHistoryScreenKey.current = nextKey
  }, [view, searchSubmitted, selectedId, itinerarySearchOpen, detailDisclosures, originLocationId, destinationLocationId, city, transportModes, spotArea, duration, reserveMinutes, travelPace, facilityRequirements, includeArrivalPreparation, arrivalPreparationMinutes, includeBoardingPreparation, boardingPreparationMinutes, includeRentalCarReturn, rentalCarReturnMinutes, genre, keywordQuery, selectedPhotoIndex, showMorePairs, favoritesReturnScrollY])

  useEffect(() => {
    function saveScreenOnPageHide() {
      const currentState = window.history.state
      const preservedState = typeof currentState === 'object' && currentState !== null ? currentState : {}
      const currentScreen = currentScreenSnapshotRef.current
      window.history.replaceState({
        ...preservedState,
        yamaguchiPlusOne: {
          ...currentScreen,
          scrollY: window.scrollY,
          ...(currentScreen.view === 'visits' && visitsReturnScrollY.current !== null ? { visitsReturnScrollY: visitsReturnScrollY.current } : {}),
          ...(currentScreen.view === 'favorites' && favoritesReturnScrollYRef.current !== null ? { favoritesReturnScrollY: favoritesReturnScrollYRef.current } : {}),
        },
      }, '')
    }
    window.addEventListener('pagehide', saveScreenOnPageHide)
    return () => window.removeEventListener('pagehide', saveScreenOnPageHide)
  }, [])

  useEffect(() => {
    if (!focusResultsHeading) return
    window.requestAnimationFrame(() => {
      window.scrollTo(0, 0)
      itineraryHeadingRef.current?.focus({ preventScroll: true })
      setFocusResultsHeading(false)
    })
  }, [focusResultsHeading])

  useEffect(() => {
    window.localStorage.setItem(favoriteStorageKey, JSON.stringify(favorites))
  }, [favorites])

  useEffect(() => {
    try {
      window.localStorage.setItem(favoriteDisplayStorageKey, favoriteDisplayMode)
    } catch {
      // Keep the current in-memory preference when browser storage is unavailable.
    }
  }, [favoriteDisplayMode])

  useEffect(() => {
    try {
      window.localStorage.setItem(favoriteSortStorageKey, favoriteSortMode)
    } catch {
      // Keep the current in-memory preference when browser storage is unavailable.
    }
  }, [favoriteSortMode])

  useEffect(() => {
    if (!favoriteSettingsOpen) return
    function handleOpenSettingsEvents(event: Event) {
      if (event instanceof KeyboardEvent && event.key === 'Escape') {
        event.preventDefault()
        setFavoriteSettingsOpen(false)
        window.requestAnimationFrame(() => favoriteSettingsButtonRef.current?.focus({ preventScroll: true }))
        return
      }
      if (event.type === 'pointerdown' || event.type === 'click') {
        const target = event.target
        if (!(target instanceof Node) || favoriteSettingsAnchorRef.current?.contains(target)) return
        if (target instanceof Element && target.closest('.favorites-settings-backdrop')) return
        setFavoriteSettingsOpen(false)
      }
    }
    document.addEventListener('keydown', handleOpenSettingsEvents)
    document.addEventListener('pointerdown', handleOpenSettingsEvents)
    document.addEventListener('click', handleOpenSettingsEvents)
    return () => {
      document.removeEventListener('keydown', handleOpenSettingsEvents)
      document.removeEventListener('pointerdown', handleOpenSettingsEvents)
      document.removeEventListener('click', handleOpenSettingsEvents)
    }
  }, [favoriteSettingsOpen])

  useEffect(() => {
    window.localStorage.setItem(visitStorageKey, JSON.stringify(visitRecords))
  }, [visitRecords])

  useEffect(() => {
    document.documentElement.lang = language
    window.localStorage.setItem(languageStorageKey, language)
  }, [language])

  const selectedSpot = spots.find((spot) => spot.id === selectedId) ?? null
  const selectedDisplaySpot = selectedSpot ? localizeSpot(selectedSpot, language) : null
  const originIsAirport = originLocationId === 'yamaguchi-ube-airport'
  const destinationIsAirport = destinationLocationId === 'yamaguchi-ube-airport'
  const selectedPhotos = selectedSpot ? [selectedSpot.image, ...(selectedSpot.gallery ?? [])].filter(Boolean) : []
  const displayedPhoto = selectedPhotos[selectedPhotoIndex] ?? selectedPhotos[0] ?? ''

  const normalizedKeywordQuery = keywordQuery.trim().toLowerCase()
  const keywordTerms = normalizedKeywordQuery ? normalizedKeywordQuery.split(/\s+/).filter(Boolean) : []

  const matchesKeyword = (spot: Spot) => {
    if (!keywordTerms.length) return true

    const haystack = [
      spot.name,
      spot.cityName,
      spot.genre,
      spot.summary,
      ...spot.keywords,
      ...(language === 'en' ? [localizeSpot(spot, language).name, localizeSpot(spot, language).cityName, localizeSpot(spot, language).genre, localizeSpot(spot, language).summary, ...localizeSpot(spot, language).keywords] : []),
    ].join(' ').toLowerCase()

    return keywordTerms.every((term) => haystack.includes(term))
  }

  const visibleSpots = spots
    .filter((spot) => {
      if (view === 'favorites') {
        return favorites.includes(spot.id) && matchesKeyword(spot)
      }

      return (spotArea === 'all' || spot.city === spotArea)
        && (genre === '指定なし' || spot.genre === genre)
        && matchesKeyword(spot)
    })
    .sort((first, second) => {
      if (view === 'favorites') {
        const firstStoredIndex = favorites.indexOf(first.id)
        const secondStoredIndex = favorites.indexOf(second.id)
        if (favoriteSortMode === 'newest') return secondStoredIndex - firstStoredIndex
        if (favoriteSortMode === 'oldest') return firstStoredIndex - secondStoredIndex

        if (language === 'en') {
          return localizeSpot(first, language).name.localeCompare(localizeSpot(second, language).name, 'en', { sensitivity: 'base', numeric: true })
            || firstStoredIndex - secondStoredIndex
        }

        const firstReading = verifiedFavoriteNameReadings[first.id]?.name === first.name ? verifiedFavoriteNameReadings[first.id].reading : null
        const secondReading = verifiedFavoriteNameReadings[second.id]?.name === second.name ? verifiedFavoriteNameReadings[second.id].reading : null
        if (firstReading && secondReading) return firstReading.localeCompare(secondReading, 'ja-JP', { sensitivity: 'base' }) || firstStoredIndex - secondStoredIndex
        if (firstReading) return -1
        if (secondReading) return 1
        return firstStoredIndex - secondStoredIndex
      }
      const firstScore = (genre !== '指定なし' && first.genre === genre ? 40 : 0) + (first.localPick ? 15 : 0)
      const secondScore = (genre !== '指定なし' && second.genre === genre ? 40 : 0) + (second.localPick ? 15 : 0)
      return secondScore - firstScore || spots.indexOf(first) - spots.indexOf(second)
    })
  const visibleVisitCount = visitRecords.filter((record) => spots.some((spot) => spot.id === record.spotId)).length

  const relatedSpots = selectedSpot
    ? selectedSpot.pairIds.map((id) => spots.find((spot) => spot.id === id)).filter((spot): spot is Spot => Boolean(spot))
    : []
  const displayedRelatedSpots = showMorePairs ? relatedSpots : relatedSpots.slice(0, 3)
  const selectedFacilityCount = facilityRequirements.length

  function toggleFacilityRequirement(key: FacilityKey) {
    setFacilityRequirements((current) => current.includes(key) ? current.filter((item) => item !== key) : [...current, key])
    setItineraryResult(null)
  }

  function toggleFavorite(spotId: string) {
    const removingFromFavorites = view === 'favorites' && favorites.includes(spotId)
    pendingViewportRestore.current = captureViewportPosition(removingFromFavorites ? spotId : undefined)
    if (view === 'favorites') setSuppressListEntryAnimation(true)
    setFavorites((current) => current.includes(spotId)
      ? current.filter((id) => id !== spotId)
      : [...current, spotId])
  }

  function captureViewportPosition(excludeSpotId?: string) {
    const main = document.querySelector<HTMLElement>('.app-main')
    const headerBottom = document.querySelector<HTMLElement>('.app-topbar')?.getBoundingClientRect().bottom ?? 0
    const anchorY = Math.min(Math.max(headerBottom + 18, window.innerHeight * 0.32), window.innerHeight - 24)
    const cards = [...(main?.querySelectorAll<HTMLElement>('.spot-card[data-spot-id]') ?? [])]
      .filter((card) => card.dataset.spotId !== excludeSpotId)
    const visibleCards = cards.filter((card) => {
      const rect = card.getBoundingClientRect()
      return rect.bottom > headerBottom && rect.top < window.innerHeight
    })
    const cardCandidates = visibleCards.length || !excludeSpotId ? visibleCards : cards
    const cardAnchor = cardCandidates.sort((first, second) =>
      Math.abs(first.getBoundingClientRect().top - anchorY) - Math.abs(second.getBoundingClientRect().top - anchorY),
    )[0]
    const pointElement = document.elementFromPoint(Math.min(window.innerWidth - 1, window.innerWidth / 2), anchorY)
    const element = cardAnchor ?? (pointElement instanceof HTMLElement && main?.contains(pointElement) ? pointElement : main)
    const focusTarget = excludeSpotId
      ? cardAnchor?.querySelector<HTMLElement>('.card-favorite') ?? null
      : null

    return {
      element,
      top: element?.getBoundingClientRect().top ?? 0,
      scrollY: window.scrollY,
      focusTarget,
    }
  }

  function closeFavoriteSettings() {
    setFavoriteSettingsOpen(false)
    window.requestAnimationFrame(() => favoriteSettingsButtonRef.current?.focus({ preventScroll: true }))
  }

  function toggleVisitRecord(spotId: string) {
    setVisitRecords((current) => current.some((record) => record.spotId === spotId)
      ? current.filter((record) => record.spotId !== spotId)
      : [{ spotId, visitedAt: new Date().toISOString() }, ...current])
  }

  function openSpot(spotId: string) {
    rememberCurrentScrollPosition()
    setSelectedId(spotId)
    setSelectedPhotoIndex(0)
    setDetailDisclosures({ ...closedDetailDisclosureState })
    setShowMorePairs(false)
  }

  function openVisitRecords() {
    rememberCurrentScrollPosition()
    visitsReturnScrollY.current = window.scrollY
    window.scrollTo({ top: 0, behavior: 'instant' })
    setSelectedId(null)
    setView('visits')
  }

  function returnToMyPage() {
    if (visitsReturnScrollY.current !== null) {
      window.history.back()
      return
    }

    const currentState = window.history.state
    const preservedState = typeof currentState === 'object' && currentState !== null ? currentState : {}
    const myPageScreen = {
      ...currentScreenSnapshotRef.current,
      view: 'mypage' as const,
      selectedId: null,
      itinerarySearchOpen: false,
      scrollY: 0,
    }
    window.history.replaceState({ ...preservedState, yamaguchiPlusOne: myPageScreen }, '')
    lastHistoryScreenKey.current = appScreenKey(myPageScreen)
    setSelectedId(null)
    setView('mypage')
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  function openFavoritesFromMyPage() {
    rememberCurrentScrollPosition()
    favoritesReturnScrollYRef.current = window.scrollY
    setFavoritesReturnScrollY(window.scrollY)
    setSelectedId(null)
    setView('favorites')
  }

  function returnFromFavoritesToMyPage() {
    if (favoritesReturnScrollYRef.current !== null) {
      window.history.back()
      return
    }

    const currentState = window.history.state
    const preservedState = typeof currentState === 'object' && currentState !== null ? currentState : {}
    const myPageScreen = {
      ...currentScreenSnapshotRef.current,
      view: 'mypage' as const,
      selectedId: null,
      itinerarySearchOpen: false,
      scrollY: 0,
    }
    window.history.replaceState({ ...preservedState, yamaguchiPlusOne: myPageScreen }, '')
    lastHistoryScreenKey.current = appScreenKey(myPageScreen)
    favoritesReturnScrollYRef.current = null
    setFavoritesReturnScrollY(null)
    setSelectedId(null)
    setView('mypage')
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  function switchTab(nextView: Exclude<View, 'manage' | 'visits'>) {
    if (view === 'visits' && !selectedId && nextView === 'mypage') {
      returnToMyPage()
      return
    }
    if (nextView === 'favorites' && view !== 'favorites') {
      favoritesReturnScrollYRef.current = null
      setFavoritesReturnScrollY(null)
    }
    window.scrollTo({ top: 0, behavior: 'instant' })
    if (nextView !== view) setSuppressListEntryAnimation(false)
    setView(nextView)
    setSelectedId(null)
    if (nextView === 'home') setItinerarySearchOpen(false)
    if (nextView === 'spots') setSearchSubmitted(false)
  }

  function rememberCurrentScrollPosition() {
    const currentState = window.history.state
    const currentScreen = readAppScreen(currentState)
    if (!currentScreen) return
    const preservedState = typeof currentState === 'object' && currentState !== null ? currentState : {}
    window.history.replaceState({
      ...preservedState,
      yamaguchiPlusOne: { ...currentScreen, scrollY: window.scrollY, detailDisclosures },
    }, '')
  }

  function updateDetailDisclosure(key: DetailDisclosureKey, open: boolean) {
    if (detailDisclosures[key] === open) return
    const nextDisclosures = { ...detailDisclosures, [key]: open }
    setDetailDisclosures(nextDisclosures)

    const currentState = window.history.state
    const currentScreen = readAppScreen(currentState)
    if (!currentScreen || currentScreen.selectedId !== selectedId) return
    const preservedState = typeof currentState === 'object' && currentState !== null ? currentState : {}
    window.history.replaceState({
      ...preservedState,
      yamaguchiPlusOne: { ...currentScreen, scrollY: window.scrollY, detailDisclosures: nextDisclosures },
    }, '')
  }

  function changeSpotPhoto(direction: number) {
    if (selectedPhotos.length < 2) return
    setSelectedPhotoIndex((current) => (current + direction + selectedPhotos.length) % selectedPhotos.length)
  }

  function changeLanguage(nextLanguage: Language) {
    if (nextLanguage === language) return
    pendingViewportRestore.current = captureViewportPosition()
    setLanguage(nextLanguage)
    if (itinerarySearchOpen && itineraryResult) {
      const recalculated = calculateCurrentItineraries(nextLanguage)
      const previousRank = new Map(itineraryResult.suggestions.map((suggestion, index) => [`${suggestion.spot.id}:${suggestion.transportMode}`, index]))
      recalculated.suggestions.sort((first, second) =>
        (previousRank.get(`${first.spot.id}:${first.transportMode}`) ?? Number.MAX_SAFE_INTEGER)
        - (previousRank.get(`${second.spot.id}:${second.transportMode}`) ?? Number.MAX_SAFE_INTEGER),
      )
      setItineraryResult(recalculated)
    }
  }

  function calculateCurrentItineraries(resultLanguage: Language = language) {
    return calculateItinerariesForModes({
      spots,
      originId: originLocationId,
      destinationId: destinationLocationId,
      availableMinutes: duration,
      reserveMinutes,
      modes: transportModes,
      pace: travelPace,
      airportTimes: {
        arrivalPreparationMinutes: includeArrivalPreparation ? arrivalPreparationMinutes : 0,
        boardingPreparationMinutes: includeBoardingPreparation ? boardingPreparationMinutes : 0,
        rentalCarReturnMinutes: includeRentalCarReturn ? rentalCarReturnMinutes : 0,
      },
      facilityRequirements,
      language: resultLanguage,
    })
  }

  function toggleTransportMode(mode: TransportMode) {
    setTransportModes((current) => current.includes(mode)
      ? current.filter((selectedMode) => selectedMode !== mode)
      : [...current, mode])
    setItineraryResult(null)
  }

  function selectAllTransportModes() {
    setTransportModes(transportModeOptions.map(({ value }) => value))
    setItineraryResult(null)
  }

  function clearTransportModes() {
    setTransportModes([])
    setItineraryResult(null)
  }

  function saveSpot(spot: Spot): boolean {
    const updatedSpots = spots.some((item) => item.id === spot.id)
      ? spots.map((item) => item.id === spot.id ? spot : item)
      : [spot, ...spots]
    try {
      window.localStorage.setItem(spotStorageKey, JSON.stringify(updatedSpots))
      setSpotStorageError(false)
      setSpots(updatedSpots)
      return true
    } catch {
      setSpotStorageError(true)
      return false
    }
  }

  function deleteSpot(spotId: string): boolean {
    const updatedSpots = spots
      .filter((spot) => spot.id !== spotId)
      .map((spot) => ({ ...spot, pairIds: spot.pairIds.filter((id) => id !== spotId) }))
    try {
      window.localStorage.setItem(spotStorageKey, JSON.stringify(updatedSpots))
      setSpotStorageError(false)
      setSpots(updatedSpots)
    } catch {
      setSpotStorageError(true)
      return false
    }
    setFavorites((current) => current.filter((id) => id !== spotId))
    setVisitRecords((current) => current.filter((record) => record.spotId !== spotId))
    setSelectedId((current) => current === spotId ? null : current)
    return true
  }

  const homePhotoSpot = spots[0] ? localizeSpot(spots[0], language) : null

  return (
    <div className={`app-shell${keyboardModality ? ' keyboard-modality' : ''}`}>
      <header className={view === 'manage' ? 'topbar' : 'topbar app-topbar'}>
        <a className="topbar-brand" href="#top" onClick={(event) => { event.preventDefault(); switchTab('home') }}>
          やまぐち<span className="brand-plus">＋</span>1<small>（仮称）</small>
        </a>
        <nav className="main-nav" aria-label={t(language, 'mainMenu')}>
          <button className={view === 'home' ? 'nav-button active' : 'nav-button'} aria-current={view === 'home' ? 'page' : undefined} onClick={() => switchTab('home')}>
            <House size={17} /> {t(language, 'home')}
          </button>
          <button className={view === 'spots' ? 'nav-button active' : 'nav-button'} aria-current={view === 'spots' ? 'page' : undefined} onClick={() => switchTab('spots')}>
            <Search size={17} /> {t(language, 'spots')}
          </button>
          <button className={view === 'favorites' ? 'nav-button active' : 'nav-button'} aria-current={view === 'favorites' ? 'page' : undefined} onClick={() => switchTab('favorites')}>
            <Heart size={17} /> {t(language, 'favorites')} <span className="nav-count">{favorites.length}</span>
          </button>
          <button className={view === 'mypage' || view === 'manage' || view === 'visits' ? 'nav-button active' : 'nav-button'} aria-current={view === 'mypage' || view === 'manage' || view === 'visits' ? 'page' : undefined} onClick={() => switchTab('mypage')}>
            <UserRound size={17} /> {t(language, 'mypage')}
          </button>
        </nav>
        {view !== 'manage' && <LanguageSwitcher language={language} onChange={changeLanguage} open={languageMenuOpen} onOpenChange={(open) => { setLanguageMenuOpen(open); if (open) setFavoriteSettingsOpen(false) }} />}
      </header>

      <main id="top" className={view === 'manage' ? 'main-layout' : `main-layout app-main${view === 'home' && !selectedSpot ? ' home-main' : ''}${view === 'spots' && !selectedSpot ? ' spots-main' : ''}${view === 'mypage' ? ' mypage-main' : ''}${view === 'favorites' && !selectedSpot ? ' favorites-main' : ''}${view === 'visits' && !selectedSpot ? ' visits-main' : ''}`}>
        {view === 'home' && !selectedSpot && !itinerarySearchOpen && (
          <section className="home-panel" aria-labelledby="home-title">
            <div className="home-hero">
              <div className="home-heading">
                <h1 id="home-title">{t(language, 'homeTitle')}</h1>
                <p className="home-intro">{t(language, 'homeIntro')}</p>
              </div>
              <div className="home-photo">
                {spots[0]?.image ? <img src={spots[0].image} alt="" /> : <PhotoPlaceholder language={language} />}
                {homePhotoSpot && <span className="home-photo-caption"><strong>{homePhotoSpot.name}</strong><span>{homePhotoSpot.cityName}</span></span>}
              </div>
              {spots[0] && getPhotoAttribution(spots[0].id, spots[0].image) && <details className="home-photo-info" open={detailDisclosures.homePhoto} onToggle={(event) => updateDetailDisclosure('homePhoto', event.currentTarget.open)}>
                <summary>{t(language, 'photoInfo')}</summary>
                <PhotoCredit spotId={spots[0].id} image={spots[0].image} language={language} compact showSourceLink />
              </details>}
            </div>
            <div className="home-planner">
              <h2 className="home-planner-heading"><span aria-hidden="true"><Compass size={19} /></span>{t(language, 'tripPlannerHeading')}</h2>
              <div className="home-form" role="group" aria-label={t(language, 'tripConditions')}>
                <div className="route-card-with-swap">
                <div className="route-select-card" role="group" aria-label={`${t(language, 'origin')} / ${t(language, 'destination')}`}>
                  <label className="route-stop-field" htmlFor="home-origin">
                    <span className="route-stop-icon"><Circle size={21} aria-hidden="true" /></span>
                    <span className="route-stop-copy"><span className="route-stop-label">{t(language, 'origin')}</span>
                      <select id="home-origin" value={originLocationId} onChange={(event) => { const location = registeredLocations.find((item) => item.id === event.target.value); if (location) { setOriginLocationId(location.id); setOrigin(location.name); setItineraryResult(null) } }}>
                        {registeredLocations.map((location) => <option key={location.id} value={location.id}>{localizeText(language, location.name)}</option>)}
                      </select>
                    </span>
                    <ChevronDown className="route-stop-chevron" size={20} aria-hidden="true" />
                  </label>
                  <label className="route-stop-field" htmlFor="home-destination">
                    <span className="route-stop-icon"><MapPin size={21} aria-hidden="true" /></span>
                    <span className="route-stop-copy"><span className="route-stop-label">{t(language, 'destination')}</span>
                      <select id="home-destination" value={destinationLocationId} onChange={(event) => { const location = registeredLocations.find((item) => item.id === event.target.value); if (location) { setDestinationLocationId(location.id); if (location.areaCity) setCity(location.areaCity); setItineraryResult(null) } }}>
                        {registeredLocations.map((location) => <option key={location.id} value={location.id}>{localizeText(language, location.name)}</option>)}
                      </select>
                    </span>
                    <ChevronDown className="route-stop-chevron" size={20} aria-hidden="true" />
                  </label>
                </div>
                <button className="route-swap-button" type="button" aria-label={t(language, 'swapLocations')} title={t(language, 'swapLocations')} onClick={() => {
                    const nextOriginId = destinationLocationId
                    const nextDestinationId = originLocationId
                    const nextOrigin = registeredLocations.find((location) => location.id === nextOriginId)
                    const nextDestination = registeredLocations.find((location) => location.id === nextDestinationId)
                    setOriginLocationId(nextOriginId)
                    setDestinationLocationId(nextDestinationId)
                    if (nextOrigin) setOrigin(nextOrigin.name)
                    if (nextDestination?.areaCity) setCity(nextDestination.areaCity)
                    setItineraryResult(null)
                }}><ArrowDownUp size={21} aria-hidden="true" /></button>
                </div>
                {(originIsAirport || destinationIsAirport) && (
                  <div className="airport-time-section">
                    <details className="airport-time-settings" open={detailDisclosures.airport} onToggle={(event) => updateDetailDisclosure('airport', event.currentTarget.open)}>
                      <summary><span className="airport-time-title"><Plane size={18} aria-hidden="true" />{t(language, 'airportSettings')}</span><span className="airport-time-summary-end"><small>{t(language, 'optionalDemo')}</small><ChevronDown className="airport-time-chevron airport-time-chevron-closed" size={18} aria-hidden="true" /><ChevronUp className="airport-time-chevron airport-time-chevron-open" size={18} aria-hidden="true" /></span></summary>
                      <div className="airport-time-options">
                        {originIsAirport && (
                          <div className="airport-time-option">
                            <label className="airport-time-toggle"><input type="checkbox" checked={includeArrivalPreparation} onChange={(event) => { setIncludeArrivalPreparation(event.target.checked); setItineraryResult(null) }} /><span>{t(language, 'addArrivalPreparation')}</span></label>
                            {includeArrivalPreparation && <label className="airport-time-input" htmlFor="arrival-preparation-minutes">{t(language, 'arrivalPreparation')} ({t(language, 'minutes')})<input id="arrival-preparation-minutes" type="number" min="0" step="1" value={arrivalPreparationMinutes} onChange={(event) => { setArrivalPreparationMinutes(nonNegativeMinutesFromInput(event.target.value)); setItineraryResult(null) }} /></label>}
                          </div>
                        )}
                        {destinationIsAirport && (
                          <>
                            <div className="airport-time-option">
                              <label className="airport-time-toggle"><input type="checkbox" checked={includeBoardingPreparation} onChange={(event) => { setIncludeBoardingPreparation(event.target.checked); setItineraryResult(null) }} /><span>{t(language, 'addBoardingPreparation')}</span></label>
                              {includeBoardingPreparation && <label className="airport-time-input" htmlFor="boarding-preparation-minutes">{t(language, 'boardingPreparation')} ({t(language, 'minutes')})<input id="boarding-preparation-minutes" type="number" min="0" step="1" value={boardingPreparationMinutes} onChange={(event) => { setBoardingPreparationMinutes(nonNegativeMinutesFromInput(event.target.value)); setItineraryResult(null) }} /></label>}
                            </div>
                            <div className="airport-time-option">
                              <label className="airport-time-toggle"><input type="checkbox" checked={includeRentalCarReturn} onChange={(event) => { setIncludeRentalCarReturn(event.target.checked); setItineraryResult(null) }} /><span>{t(language, 'addRentalCarReturn')}</span></label>
                              {includeRentalCarReturn && <label className="airport-time-input" htmlFor="rental-return-minutes">{t(language, 'rentalCarReturn')} ({t(language, 'minutes')})<input id="rental-return-minutes" type="number" min="0" step="1" value={rentalCarReturnMinutes} onChange={(event) => { setRentalCarReturnMinutes(nonNegativeMinutesFromInput(event.target.value)); setItineraryResult(null) }} /></label>}
                            </div>
                          </>
                        )}
                        <p className="airport-time-disclaimer">{t(language, 'airportDisclaimer')}</p>
                      </div>
                    </details>
                    <p className="airport-budget-hint">{t(language, 'airportBudget')}</p>
                  </div>
                )}
                <div className="home-settings-row">
                    <label className="home-field home-setting-field" htmlFor="home-duration"><span><Timer size={18} /> {t(language, 'availableTime')}</span>
                  <select id="home-duration" value={duration} onChange={(event) => { setDuration(Number(event.target.value)); setItineraryResult(null) }}>
                    {durationOptions.map((minutes) => <option key={minutes} value={minutes}>{minutes < 60 ? `${minutes} ${t(language, 'minutes')}` : `${minutes / 60} ${language === 'en' ? minutes === 60 ? 'hour' : 'hours' : '時間ほど'}`}</option>)}
                  </select>
                  </label>
                  <label className="home-field home-setting-field" htmlFor="home-reserve"><span><Timer size={18} /> {t(language, 'reserveTime')}</span>
                    <select id="home-reserve" value={reserveMinutes} onChange={(event) => { setReserveMinutes(Number(event.target.value)); setItineraryResult(null) }}>
                      {reserveMinuteChoices.map((minutes) => <option key={minutes} value={minutes}>{`${minutes}${language === 'en' ? ' ' : ''}${t(language, 'minutes')}${minutes === reserveMinutesByPace[travelPace] ? t(language, 'recommended') : ''}`}</option>)}
                    </select>
                  </label>
                </div>
                <details className="support-condition-settings" open={detailDisclosures.support} onToggle={(event) => updateDetailDisclosure('support', event.currentTarget.open)}>
                  <summary>
                    <span className="support-condition-summary-icon" aria-hidden="true"><Compass size={18} /></span>
                    <span className="support-condition-summary-label"><span>{t(language, 'supportConditions')}</span><small>{t(language, 'supportConditionHint')}</small></span>
                    <span className="support-condition-summary-end">{selectedFacilityCount > 0 ? `${selectedFacilityCount}${t(language, 'selected')}` : t(language, 'optional')}<ChevronDown className="support-condition-chevron-closed" size={18} aria-hidden="true" /><ChevronUp className="support-condition-chevron-open" size={18} aria-hidden="true" /></span>
                  </summary>
                  <p className="support-condition-note">{t(language, 'supportNote')}</p>
                  {(['support', 'barrier'] as const).map((group) => (
                    <fieldset className="support-condition-group" key={group}>
                      <legend>{group === 'support' ? t(language, 'requiredFacilities') : t(language, 'avoidBarriers')}</legend>
                      <div className="support-condition-options">
                        {facilityDefinitions.filter((item) => item.group === group).map(({ key, label }) => {
                          const selected = facilityRequirements.includes(key)
                          const optionLabel = group === 'barrier' ? `${facilityLabel(language, key, label)}${t(language, 'avoid')}` : facilityLabel(language, key, label)
                          return <button className={selected ? 'support-condition-choice selected' : 'support-condition-choice'} key={key} type="button" aria-pressed={selected} onClick={() => toggleFacilityRequirement(key)}><span className="support-condition-check"><Check size={14} aria-hidden="true" /></span>{optionLabel}</button>
                        })}
                      </div>
                    </fieldset>
                  ))}
                  <div className="support-condition-footer"><span>{t(language, 'selectedCount')}{selectedFacilityCount}</span><button type="button" className="support-condition-clear" disabled={selectedFacilityCount === 0} onClick={() => { setFacilityRequirements([]); setItineraryResult(null) }}>{t(language, 'clearAll')}</button></div>
                </details>
                <div className="home-pace-field">
                  <div className="home-pace-heading"><span><Compass size={17} aria-hidden="true" /> {t(language, 'pace')}</span><small>{t(language, 'demoSetting')}</small></div>
                  <div className="travel-pace-options" role="group" aria-label={t(language, 'pace')}>
                    {travelPaceOptions.map(({ value, Icon }) => {
                      const label = paceLabel(language, value)
                      return (
                      <button
                        key={value}
                        className={travelPace === value ? 'travel-pace-choice selected' : 'travel-pace-choice'}
                        type="button"
                        aria-pressed={travelPace === value}
                        aria-label={language === 'en' ? `${label}, stay ${stayAdjustmentPercentByPace[value]} percent, buffer ${reserveMinutesByPace[value]} minutes` : `${label}、推奨滞在時間${stayAdjustmentPercentByPace[value]}パーセント、予備時間${reserveMinutesByPace[value]}分`}
                        onClick={() => { if (travelPace !== value) setReserveMinutes(reserveMinutesByPace[value]); setTravelPace(value as TravelPace); setItineraryResult(null) }}
                      >
                        <Icon size={19} aria-hidden="true" />
                        <span>{label}</span>
                      </button>
                    )})}
                  </div>
                  <p className="home-pace-note">{t(language, 'stayReserveNote')}</p>
                </div>
                <div className="home-field transport-field">
                  <div className="transport-field-heading">
                    <span id="home-transport-label"><Compass size={18} /> {t(language, 'transport')}</span>
                    <small className="transport-selection-hint">{t(language, 'transportSelectionHint')}</small>
                  </div>
                  <div className="transport-options" role="group" aria-labelledby="home-transport-label">
                    {transportModeOptions.map(({ value, Icon }) => (
                      <button
                        key={value}
                        className={transportModes.includes(value) ? 'transport-choice selected' : 'transport-choice'}
                        type="button"
                        aria-pressed={transportModes.includes(value)}
                        onClick={() => toggleTransportMode(value)}
                      >
                        <Icon size={23} aria-hidden="true" />
                        <span>{transportLabel(language, value)}</span>
                      </button>
                    ))}
                  </div>
                  <div className="transport-selection-footer">
                    <span className="transport-selection-count" aria-live="polite">{formatMessage(language, 'transportSelectedCount', { n: transportModes.length })}</span>
                    <div className="transport-selection-actions">
                      <button type="button" onClick={selectAllTransportModes} disabled={transportModes.length === transportModeOptions.length}>{t(language, 'selectAllTransportModes')}</button>
                      <span aria-hidden="true">|</span>
                      <button type="button" onClick={clearTransportModes} disabled={transportModes.length === 0}>{t(language, 'deselectTransportModes')}</button>
                    </div>
                  </div>
                  {transportModes.length === 0 && <p className="transport-required-note" role="status">{t(language, 'transportRequired')}</p>}
                </div>
                <p className="home-planner-note">{t(language, 'estimateNote')}</p>
                <button className="home-search-card" type="button" disabled={transportModes.length === 0} onClick={() => { setItineraryResult(calculateCurrentItineraries()); setSearchSubmitted(true); setFocusResultsHeading(true); setItinerarySearchOpen(true) }}>
                  <span className="home-search-icon"><Search size={21} /></span>
                  <span><strong>{t(language, 'findRecommendations')}</strong><small>{t(language, 'filterByTime')}</small></span>
                  <ArrowRight size={19} />
                </button>
              </div>
            </div>
          </section>
        )}
        {view === 'home' && itinerarySearchOpen && itineraryResult && (
          <section className="home-results-panel itinerary-screen" aria-live="polite" aria-labelledby="itinerary-results-title">
            <div className="itinerary-screen-header">
              <button className="itinerary-back-button" type="button" onClick={() => window.history.back()}><ArrowLeft size={19} aria-hidden="true" />{t(language, 'back')}</button>
              <h1 id="itinerary-results-title" ref={itineraryHeadingRef} tabIndex={-1}>{t(language, 'searchResults')}</h1>
            </div>
            <div className="itinerary-summary">
              <p className="itinerary-route">{localizeText(language, origin)} → {localizeText(language, registeredLocations.find((location) => location.id === destinationLocationId)?.name ?? t(language, 'routeNotSet'))} ・ {t(language, 'planTransport')}{transportModes.map((mode) => transportLabel(language, mode)).join(' / ')} ・ {duration} {t(language, 'minutes')}</p>
              <p className="itinerary-summary-time">{t(language, 'paceSummary')}{paceLabel(language, travelPace)} <span aria-hidden="true">・</span> {t(language, 'availableTime')} {duration} {t(language, 'minutes')} <span aria-hidden="true">・</span> {t(language, 'reserveTime')} {reserveMinutes} {t(language, 'minutes')}</p>
              {facilityRequirements.length > 0 && <div className="itinerary-facility-summary"><strong>{t(language, 'supportConditions')}</strong><div>{facilityRequirements.map((key) => { const definition = facilityDefinitions.find((item) => item.key === key); return definition ? <span key={key}>{definition.group === 'barrier' ? `${facilityLabel(language, key, definition.label)}${t(language, 'avoid')}` : facilityLabel(language, key, definition.label)}</span> : null })}</div><small>{t(language, 'supportNote')}</small></div>}
              {itineraryResult.airportTimeBreakdown.totalMinutes > 0 && (
                <div className="airport-result-breakdown" aria-label={`${t(language, 'airportSettings')} total ${itineraryResult.airportTimeBreakdown.totalMinutes} ${t(language, 'minutes')}`}>
                  {itineraryResult.airportTimeBreakdown.arrivalPreparationMinutes > 0 && <span>{t(language, 'arrivalPreparation')} {itineraryResult.airportTimeBreakdown.arrivalPreparationMinutes} {t(language, 'minutes')}</span>}
                  {itineraryResult.airportTimeBreakdown.boardingPreparationMinutes > 0 && <span>{t(language, 'boardingPreparation')} {itineraryResult.airportTimeBreakdown.boardingPreparationMinutes} {t(language, 'minutes')}</span>}
                  {itineraryResult.airportTimeBreakdown.rentalCarReturnMinutes > 0 && <span>{t(language, 'rentalCarReturn')} {itineraryResult.airportTimeBreakdown.rentalCarReturnMinutes} {t(language, 'minutes')}</span>}
                  <strong>{t(language, 'airportSettings')} total {itineraryResult.airportTimeBreakdown.totalMinutes} {t(language, 'minutes')}</strong>
                </div>
              )}
              <button className="itinerary-change-button" type="button" onClick={() => window.history.back()}>{t(language, 'conditionChange')}</button>
            </div>
            <div className="home-results-heading">
              <h2>{t(language, 'stopoverCandidates')}</h2>
              <span aria-label={`${itineraryResult.suggestions.length} ${countLabel(language, itineraryResult.suggestions.length)}`}>{itineraryResult.suggestions.length} {countLabel(language, itineraryResult.suggestions.length)}</span>
            </div>
            <p className="estimate-disclaimer">{t(language, 'estimateDisclaimer')}</p>
            {itineraryResult.transportModesWithoutRoutes.length > 0 && <p className="transport-unavailable-note" role="status"><strong>{t(language, 'transportDataUnavailable')}</strong>{itineraryResult.transportModesWithoutRoutes.map((mode) => transportLabel(language, mode)).join(' / ')}</p>}
            {itineraryResult.suggestions.length ? (
              <>
                  {(itineraryResult.routesMissing > 0 || (facilityRequirements.length > 0 && (itineraryResult.routesOverTime > 0 || itineraryResult.facilityMismatch > 0 || itineraryResult.facilityUnconfirmed > 0))) && <div className="itinerary-filter-diagnostics" aria-label={t(language, 'conditionResultsReasons')}>
                  {itineraryResult.routesMissing > 0 && <p><strong>{t(language, 'routeMissing')}:</strong>{itineraryResult.routesMissing}{t(language, 'routeMissingDetail')}</p>}
                  {itineraryResult.routesOverTime > 0 && <p><strong>{t(language, 'overTime')}:</strong>{itineraryResult.routesOverTime}{t(language, 'overTimeDetail')}</p>}
                  {itineraryResult.facilityMismatch > 0 && <p><strong>{t(language, 'facilityMismatch')}:</strong>{itineraryResult.facilityMismatch}{t(language, 'facilityMismatchDetail')}</p>}
                  {itineraryResult.facilityUnconfirmed > 0 && <p><strong>{t(language, 'facilityUnknown')}:</strong>{itineraryResult.facilityUnconfirmed}{t(language, 'facilityUnknownDetail')}</p>}
                </div>}
                <div className="spot-grid spot-grid-enter itinerary-grid">
                  {itineraryResult.suggestions.map((suggestion) => (
                    <SpotCard
                      key={`${suggestion.spot.id}-${suggestion.transportMode}`}
                      spot={suggestion.spot}
                      favorite={favorites.includes(suggestion.spot.id)}
                      genre="指定なし"
                      itinerary={suggestion}
                      language={language}
                      onFavorite={toggleFavorite}
                      onOpen={(spotId) => { setView('spots'); setSearchSubmitted(true); openSpot(spotId) }}
                    />
                  ))}
                </div>
              </>
            ) : (
              <div className="itinerary-empty">
                <h3>{itineraryResult.routesAvailable === 0
                  ? itineraryResult.routesMissing > 0 ? t(language, 'noRoute') : t(language, 'noSpots')
                  : facilityRequirements.length > 0 && (itineraryResult.facilityMismatch > 0 || itineraryResult.facilityUnconfirmed > 0) ? t(language, 'noSupportMatch')
                  : t(language, 'noTimeMatch')}</h3>
                <p>{itineraryResult.routesAvailable === 0
                  ? itineraryResult.routesMissing > 0
                    ? `${t(language, 'transportDataUnavailable')}${itineraryResult.transportModesWithoutRoutes.map((mode) => transportLabel(language, mode)).join(' / ')}. ${t(language, 'noRouteDetail')}`
                    : t(language, 'addSpotsHint')
                  : facilityRequirements.length > 0 && (itineraryResult.facilityMismatch > 0 || itineraryResult.facilityUnconfirmed > 0)
                    ? t(language, 'supportMatchDetail')
                    : t(language, 'overTimeHint')}</p>
                <div className="itinerary-filter-diagnostics" aria-label={t(language, 'excludedReasons')}>
                  {itineraryResult.routesMissing > 0 && <p><strong>{t(language, 'routeMissing')}:</strong>{itineraryResult.routesMissing}{t(language, 'routeMissingDetail')}</p>}
                  {itineraryResult.routesOverTime > 0 && <p><strong>{t(language, 'overTime')}:</strong>{itineraryResult.routesOverTime}{t(language, 'overTimeDetail')}</p>}
                  {facilityRequirements.length > 0 && itineraryResult.facilityMismatch > 0 && <p><strong>{t(language, 'facilityMismatch')}:</strong>{itineraryResult.facilityMismatch}{t(language, 'facilityMismatchDetail')}</p>}
                  {facilityRequirements.length > 0 && itineraryResult.facilityUnconfirmed > 0 && <p><strong>{t(language, 'facilityUnknown')}:</strong>{itineraryResult.facilityUnconfirmed}{t(language, 'facilityUnknownDetail')}</p>}
                </div>
              </div>
            )}
          </section>
        )}
        {view === 'spots' && !selectedSpot && (
        <section className="filter-panel spot-discovery-panel" aria-labelledby="search-title">
          <div className="search-panel-heading">
            <div>
              <h1 id="search-title">{t(language, 'findSpot')}</h1>
              <p className="search-panel-intro">{t(language, 'spotDiscoveryIntro')}</p>
            </div>
            <span className="planner-mark" aria-hidden="true"><Search size={23} /></span>
          </div>

          <div className="keyword-field">
            <label htmlFor="keyword-input"><Search size={16} /> {t(language, 'keywordSearch')}</label>
            <input id="keyword-input" value={keywordQuery} onChange={(event) => setKeywordQuery(event.target.value)} placeholder={t(language, 'keywordPlaceholder')} />
          </div>

          <div className="spot-filter-options-card">
            <label className="spot-area-filter" htmlFor="spot-area-select"><span><MapPin size={17} /> {t(language, 'area')}</span>
              <select id="spot-area-select" value={spotArea} onChange={(event) => setSpotArea(event.target.value as CityId | 'all')}>
                <option value="all">{t(language, 'allAreas')}</option>
                {Object.keys(cityNames).map((id) => <option key={id} value={id}>{cityLabel(language, id)}</option>)}
              </select>
            </label>

            <fieldset className="genre-fieldset">
              <legend>{t(language, 'addSearchCondition')} <span>{t(language, 'genreInterest')}</span></legend>
              <div className="genre-options">
                {genres.map((item) => {
                  const Icon = item === '歴史・文化' ? Landmark : item === '自然' ? Leaf : item === '温泉' ? Waves : item === 'グルメ' ? UtensilsCrossed : Compass
                  return (
                    <button key={item} type="button" className={genre === item ? 'genre-choice selected' : 'genre-choice'} onClick={() => setGenre(item)} aria-pressed={genre === item}>
                      <span className="genre-icon"><Icon size={19} /></span>
                      <span>{genreLabel(language, item === '指定なし' ? 'おまかせ' : item)}</span>
                    </button>
                  )
                })}
              </div>
            </fieldset>
          </div>

          <p className="search-footnote">{t(language, 'searchFootnote')}</p>
        </section>
        )}

        {view !== 'home' && (
        <section className={`content-panel${selectedSpot ? ' detail-panel' : ''}${view === 'spots' && !selectedSpot ? ' spots-panel' : ''}${view === 'mypage' ? ' mypage-panel' : ''}${view === 'favorites' && !selectedSpot ? ' favorites-panel' : ''}${view === 'visits' && !selectedSpot ? ' visits-panel' : ''}`} aria-live="polite">
          {!selectedSpot && <div className={`${view === 'mypage' ? 'section-heading my-page-heading' : view === 'spots' ? 'section-heading spot-list-heading' : view === 'visits' ? 'section-heading visits-heading' : 'section-heading'}${view === 'favorites' && favoritesReturnScrollY !== null ? ' favorites-heading-from-mypage' : ''}`}>
            {view === 'visits' && <button className="visits-back-button" type="button" aria-label={t(language, 'backToMyPage')} onClick={returnToMyPage}><ArrowLeft size={21} aria-hidden="true" /></button>}
            {view === 'favorites' && favoritesReturnScrollY !== null && <button className="visits-back-button" type="button" aria-label={t(language, 'backToMyPage')} onClick={returnFromFavoritesToMyPage}><ArrowLeft size={21} aria-hidden="true" /></button>}
            <div>
              {view !== 'favorites' && <p className="eyebrow muted-eyebrow">{view === 'spots' ? t(language, 'spotSearch') : view === 'mypage' ? t(language, 'mypage') : view === 'visits' ? t(language, 'myPageTravelRecords') : view === 'manage' ? 'スポット管理' : t(language, 'recommendations')}</p>}
              <h2>{view === 'favorites' && favoritesReturnScrollY === null && <Heart className="favorites-heading-heart" size={20} aria-hidden="true" />}{view === 'spots' ? t(language, 'sightseeingSpots') : view === 'favorites' ? t(language, 'favorites') : view === 'mypage' ? t(language, 'mypage') : view === 'visits' ? t(language, 'visitedSpots') : view === 'manage' ? 'スポット管理' : `${cityLabel(language, city)} ${t(language, 'recommendations')}`}</h2>
            </div>
            {view === 'favorites' ? (
              <div className="favorites-heading-tools">
                <span className="result-count">{favorites.length}<span> {countLabel(language, favorites.length)}</span></span>
                <div className="favorites-settings-anchor" ref={favoriteSettingsAnchorRef}>
                  <button
                    className="favorites-settings-trigger"
                    type="button"
                    ref={favoriteSettingsButtonRef}
                    aria-haspopup="dialog"
                    aria-expanded={favoriteSettingsOpen}
                    aria-controls="favorites-settings-popover"
                    onClick={() => setFavoriteSettingsOpen((open) => { const nextOpen = !open; if (nextOpen) setLanguageMenuOpen(false); return nextOpen })}
                  >
                    <SlidersHorizontal size={17} aria-hidden="true" />
                    <span>{t(language, 'favoriteSettings')}</span>
                    <ChevronDown className={favoriteSettingsOpen ? 'is-open' : ''} size={16} aria-hidden="true" />
                  </button>
                  {favoriteSettingsOpen && <>
                    <div className="favorites-settings-backdrop" role="presentation" onClick={closeFavoriteSettings} />
                    <div className="favorites-settings-popover" id="favorites-settings-popover" role="dialog" aria-label={t(language, 'favoriteSettings')}>
                      <section className="favorites-settings-section favorites-view-settings" aria-labelledby="favorite-view-title">
                        <h3 id="favorite-view-title">{t(language, 'favoriteDisplayMode')}</h3>
                        <div className="favorites-settings-options" role="group" aria-label={t(language, 'favoriteDisplayMode')}>
                          <button type="button" className={favoriteDisplayMode === 'cards' ? 'is-selected' : ''} aria-pressed={favoriteDisplayMode === 'cards'} onClick={() => setFavoriteDisplayMode('cards')}>
                            <LayoutGrid size={19} aria-hidden="true" /><span>{t(language, 'favoriteCardView')}</span>
                          </button>
                          <button type="button" className={favoriteDisplayMode === 'list' ? 'is-selected' : ''} aria-pressed={favoriteDisplayMode === 'list'} onClick={() => setFavoriteDisplayMode('list')}>
                            <List size={19} aria-hidden="true" /><span>{t(language, 'favoriteListView')}</span>
                          </button>
                        </div>
                      </section>
                      <section className="favorites-settings-section favorites-sort-settings" aria-labelledby="favorite-sort-title">
                        <h3 id="favorite-sort-title">{t(language, 'favoriteSort')}</h3>
                        <div className="favorites-settings-options" role="group" aria-label={t(language, 'favoriteSort')}>
                          {(['newest', 'oldest', 'name'] as const).map((sortMode) => {
                            const labelKey = sortMode === 'newest' ? 'favoriteSortNewest' : sortMode === 'oldest' ? 'favoriteSortOldest' : 'favoriteSortName'
                            return <button key={sortMode} type="button" className={favoriteSortMode === sortMode ? 'is-selected' : ''} aria-pressed={favoriteSortMode === sortMode} onClick={() => setFavoriteSortMode(sortMode)}>
                              <span>{t(language, labelKey)}</span>
                            </button>
                          })}
                        </div>
                      </section>
                      <div className="favorites-settings-footer">
                        <button className="favorites-settings-done" type="button" onClick={closeFavoriteSettings}><X size={17} aria-hidden="true" />{t(language, 'favoriteSettingsDone')}</button>
                      </div>
                    </div>
                  </>}
                </div>
              </div>
            ) : view !== 'mypage' && view !== 'manage' && (
              <span className="result-count">{view === 'visits' ? visibleVisitCount : visibleSpots.length}<span> {countLabel(language, view === 'visits' ? visibleVisitCount : visibleSpots.length)}</span></span>
            )}
          </div>}

          {view === 'manage' ? (
            <SpotManager
              spots={spots}
              favorites={favorites}
              visits={visitRecords}
              storageError={spotStorageError}
              onSaveSpot={saveSpot}
              onDeleteSpot={deleteSpot}
              initialSection={managerInitialSection}
              onRestoreData={(backup) => {
                const result = restoreBackup(backup, window.localStorage, {
                  spots: spotStorageKey,
                  favorites: favoriteStorageKey,
                  visits: visitStorageKey,
                })
                if (!result.ok) return result
                setSpots(backup.spots.records)
                setFavorites(backup.favorites)
                setVisitRecords(backup.visits)
                setSelectedId(null)
                return result
              }}
              onBack={() => setView('mypage')}
            />
          ) : view === 'mypage' ? (
            <MyPageView
              origin={origin}
              cityName={cityNames[city]}
              duration={duration}
              genre={genre}
              favoriteCount={favorites.length}
              visitCount={visibleVisitCount}
              onOpenFavorites={openFavoritesFromMyPage}
              onOpenVisits={openVisitRecords}
              onOpenDataManagement={() => { setManagerInitialSection('backup'); setView('manage'); setSelectedId(null) }}
              onOpenSpotManager={() => { setManagerInitialSection('spots'); setView('manage'); setSelectedId(null) }}
              spots={spots}
              language={language}
              savedSupportPreferences={savedSupportPreferences}
              onSaveSupportPreferences={(preferences) => {
                try {
                  const saved = saveSupportPreferences(window.localStorage, preferences)
                  setSavedSupportPreferences(saved)
                  setFacilityRequirements(saved)
                  return true
                } catch {
                  return false
                }
              }}
            />
          ) : view === 'visits' && !selectedSpot ? (
            <VisitRecordsView visitRecords={visitRecords} favorites={favorites} spots={spots} language={language} onOpenSpot={openSpot} onRemoveVisit={toggleVisitRecord} onToggleFavorite={toggleFavorite} />
          ) : selectedSpot ? (
            <article className="detail-view">
              <div className="detail-back-row">
                <button className="text-button back-button" onClick={() => window.history.back()}><ArrowLeft size={16} /> {t(language, 'listBack')}</button>
              </div>
              <div
                className={`detail-image image-tone-${selectedSpot.imageTone}`}
                onTouchStart={(event) => { swipeStartX.current = event.changedTouches[0]?.clientX ?? null }}
                onTouchEnd={(event) => {
                  const endX = event.changedTouches[0]?.clientX
                  if (swipeStartX.current !== null && endX !== undefined) {
                    const distance = endX - swipeStartX.current
                    if (Math.abs(distance) > 40) changeSpotPhoto(distance < 0 ? 1 : -1)
                  }
                  swipeStartX.current = null
                }}
              >
                {displayedPhoto ? <img src={displayedPhoto} alt={language === 'en' ? `${selectedDisplaySpot?.name} photo ${selectedPhotoIndex + 1}` : `${selectedSpot.name}の写真 ${selectedPhotoIndex + 1}`} onError={(event) => { event.currentTarget.style.visibility = 'hidden' }} /> : <PhotoPlaceholder language={language} />}
                {displayedPhoto && <span className="image-label">{t(language, getPhotoAttribution(selectedSpot.id, displayedPhoto) ? 'onSitePhoto' : 'registeredPhoto')}</span>}
                {selectedPhotos.length > 1 && (
                  <>
                    <button className="gallery-arrow gallery-previous" type="button" aria-label={t(language, 'previousPhoto')} onClick={() => changeSpotPhoto(-1)}><ChevronLeft size={20} /></button>
                    <button className="gallery-arrow gallery-next" type="button" aria-label={t(language, 'nextPhoto')} onClick={() => changeSpotPhoto(1)}><ChevronRight size={20} /></button>
                    <span className="gallery-count">{selectedPhotoIndex + 1} / {selectedPhotos.length}</span>
                  </>
                )}
                <button className={favorites.includes(selectedSpot.id) ? 'favorite-button is-favorite' : 'favorite-button'} aria-label={favorites.includes(selectedSpot.id) ? t(language, 'favoriteRemove') : t(language, 'favoriteAdd')} title={favorites.includes(selectedSpot.id) ? t(language, 'favoriteRemove') : t(language, 'favoriteAdd')} onClick={() => toggleFavorite(selectedSpot.id)}>
                  <Heart size={19} fill={favorites.includes(selectedSpot.id) ? 'currentColor' : 'none'} />
                </button>
              </div>
              {displayedPhoto && <PhotoInfoDisclosure spotId={selectedSpot.id} image={displayedPhoto} language={language} open={detailDisclosures.photo} onOpenChange={(open) => updateDetailDisclosure('photo', open)} detail />}
              {selectedPhotos.length > 1 && (
                <div className="detail-gallery-thumbnails" aria-label={t(language, 'photoList')}>
                  {selectedPhotos.map((photo, index) => (
                    <button className={index === selectedPhotoIndex ? 'gallery-thumbnail active' : 'gallery-thumbnail'} type="button" key={`${selectedSpot.id}-photo-${index}`} aria-label={formatMessage(language, 'showPhoto', { n: index + 1 })} aria-pressed={index === selectedPhotoIndex} onClick={() => setSelectedPhotoIndex(index)}>
                      <img src={photo} alt="" onError={(event) => { event.currentTarget.style.visibility = 'hidden' }} />
                    </button>
                  ))}
                </div>
              )}
              <div className="detail-copy">
                <div className="spot-meta"><span>{selectedDisplaySpot?.cityName}</span><span>{selectedDisplaySpot?.genre}</span><span><Timer size={14} /> {formatMessage(language, 'stayApprox', { n: selectedSpot.stayMinutes })}</span></div>
                <h1 className="detail-title">{selectedDisplaySpot?.name}</h1>
                <p className="detail-description">{selectedDisplaySpot?.summary}</p>
                {(selectedDisplaySpot?.openingHours || selectedDisplaySpot?.closedDays || selectedDisplaySpot?.price || selectedDisplaySpot?.address) && (
                  <dl className="spot-info">
                    {[
                      [t(language, 'openingHours'), selectedDisplaySpot?.openingHours],
                      [t(language, 'closedDays'), selectedDisplaySpot?.closedDays],
                      [t(language, 'price'), selectedDisplaySpot?.price],
                      [t(language, 'address'), selectedDisplaySpot?.address],
                    ].filter((item): item is [string, string] => Boolean(item[1])).map(([label, value]) => (
                      <div key={label}><dt>{label}</dt><dd>{value}{language === 'en' && label === t(language, 'address') && selectedSpot.address && value !== selectedSpot.address && <small className="original-address">{t(language, 'japaneseAddress')}{selectedSpot.address}</small>}</dd></div>
                    ))}
                  </dl>
                )}
                {(() => {
                  const facilityInfo = normalizeFacilityInfo(selectedSpot.facilityInfo)
                  const present = facilityDefinitions.filter(({ key, group }) => group === 'support' && facilityInfo[key].status === 'present')
                  const barriers = facilityDefinitions.filter(({ key, group }) => group === 'barrier' && facilityInfo[key].status === 'present')
                  const unconfirmedCount = facilityDefinitions.filter(({ key }) => facilityInfo[key].status === 'unconfirmed').length
                  const allUnconfirmed = unconfirmedCount === facilityDefinitions.length
                  const facilityNotes = localizeFacilityNotes(language, facilityInfo.notes)
                  return (
                    <section className="facility-detail" aria-labelledby="facility-detail-title">
                      <h4 id="facility-detail-title">{t(language, 'facilityInfo')}</h4>
                      {allUnconfirmed ? (
                        <p className="facility-unconfirmed-message"><CircleHelp size={17} aria-hidden="true" />{t(language, 'checkingFacilities')}</p>
                      ) : present.length ? (
                          <div className="facility-positive-grid" aria-label={language === 'en' ? 'Facilities confirmed available' : 'ありと確認された設備'}>
                          {present.map(({ key, label }) => {
                            const Icon = key === 'nursingRoom' || key === 'diaperChanging' || key === 'strollerAccess' ? Baby : key === 'wheelchairParking' ? ParkingCircle : Check
                            return <div className="facility-positive-item" key={key}><Icon size={18} aria-hidden="true" /><span>{facilityLabel(language, key, label)}</span></div>
                          })}
                        </div>
                      ) : <p className="facility-none-positive">{t(language, 'noConfirmedFacility')}</p>}
                      {barriers.length > 0 && <p className="facility-barrier-warning"><TriangleAlert size={18} aria-hidden="true" /><span><strong>{t(language, 'mobilityCaution')}</strong>{barriers.map(({ key, label }) => facilityLabel(language, key, label)).join(language === 'en' ? ', ' : '・')}{t(language, 'hasBarrier')}</span></p>}
                      {facilityNotes.trim() && <p className="facility-notes"><TriangleAlert size={17} aria-hidden="true" /><span><strong>{t(language, 'safetyNote')}</strong>{facilityNotes}</span></p>}
                      {unconfirmedCount > 0 && !allUnconfirmed && <p className="facility-unknown-note"><CircleHelp size={15} aria-hidden="true" />{t(language, 'unconfirmedItems')}</p>}
                      <details className="facility-more-details" open={detailDisclosures.facility} onToggle={(event) => updateDetailDisclosure('facility', event.currentTarget.open)}>
                        <summary><span>{t(language, 'facilityDetails')}</span><ChevronDown className="facility-chevron-closed" size={18} aria-hidden="true" /><ChevronUp className="facility-chevron-open" size={18} aria-hidden="true" /></summary>
                        <p className="facility-detail-note">{t(language, 'unconfirmedMeaning')}</p>
                        {(['support', 'barrier'] as const).map((group) => (
                          <div className="facility-detail-group" key={group}>
                            <h5>{group === 'support' ? t(language, 'facilitiesAndSupport') : t(language, 'mobilityBarriers')}</h5>
                            <div className="facility-detail-list">
                              {facilityDefinitions.filter((definition) => definition.group === group).map(({ key, label }) => {
                                const entry = facilityInfo[key]
                                const Icon = entry.status === 'present' ? Check : entry.status === 'absent' ? X : CircleHelp
                                return <div className="facility-detail-item" key={key}><span className="facility-detail-label">{facilityLabel(language, key, label)}</span><span className={`facility-status is-${entry.status}`}><Icon size={15} aria-hidden="true" />{facilityStatusLabel(language, entry.status)}</span>{(entry.source || entry.checkedAt) && <small className="facility-source">{entry.source && `${t(language, 'source')}${entry.source}`}{entry.source && entry.checkedAt ? ' ・ ' : ''}{entry.checkedAt && `${t(language, 'checkedDate')}${entry.checkedAt}`}</small>}</div>
                              })}
                            </div>
                          </div>
                        ))}
                        {facilityNotes.trim() && <p className="facility-notes facility-notes-expanded">{t(language, 'notes')}{facilityNotes}</p>}
                      </details>
                    </section>
                  )
                })()}
                <SpotSourceDetails infoSource={selectedDisplaySpot?.infoSource} language={language} open={detailDisclosures.source} onOpenChange={(open) => updateDetailDisclosure('source', open)} />
                <p className="verification-note">
                  {t(language, 'sourceDisclaimer')}{language === 'en' && <><br />{t(language, 'originalLanguageNote')}</>}
                </p>
                <button className={visitRecords.some((record) => record.spotId === selectedSpot.id) ? 'visit-button is-visited' : 'visit-button'} onClick={() => toggleVisitRecord(selectedSpot.id)}>
                  <Check size={16} />
                  {visitRecords.some((record) => record.spotId === selectedSpot.id) ? t(language, 'visitRemove') : t(language, 'markVisited')}
                </button>
                <a className="map-link" href={mapUrl(selectedSpot)} target="_blank" rel="noreferrer">
                  <MapPin size={17} /> {t(language, 'directions')} <ExternalLink size={15} />
                </a>
              </div>

              <div className="related-section">
                <div className="related-heading">
                  <div><h3>{t(language, 'moreNearby')}</h3></div>
                  <Sparkles size={20} className="sparkle-icon" />
                </div>
                <p className="related-note">{t(language, 'relatedHint')}</p>
                {displayedRelatedSpots.length ? (
                  <div className="related-list">
                    {displayedRelatedSpots.map((spot) => <SpotRow key={spot.id} spot={spot} language={language} onOpen={openSpot} />)}
                  </div>
                ) : <p className="empty-related">{t(language, 'preparingCandidates')}</p>}
                {relatedSpots.length > 3 && <button className="text-button more-button" onClick={() => setShowMorePairs((current) => !current)}>{showMorePairs ? t(language, 'close') : t(language, 'showMore')} <ArrowRight size={15} /></button>}
              </div>
            </article>
          ) : visibleSpots.length ? (
            <>
              {view !== 'favorites' && <p className="results-caption">{t(language, 'resultCaption')}</p>}
              <div key={view} className={`spot-grid${suppressListEntryAnimation ? ' spot-grid-no-enter' : ' spot-grid-enter'}${view === 'favorites' ? ` favorites-grid favorites-grid-${favoriteDisplayMode}` : ''}`}>
                {visibleSpots.map((spot) => (
                  <SpotCard key={spot.id} spot={spot} favorite={favorites.includes(spot.id)} genre={genre} language={language} isFavoriteView={view === 'favorites'} onFavorite={toggleFavorite} onOpen={openSpot} />
                ))}
              </div>
            </>
          ) : (
            <div className="empty-state">
              <div className="empty-icon"><Compass size={25} /></div>
              <h3>{view === 'favorites' ? t(language, 'noFavorites') : t(language, 'noMatchingSpots')}</h3>
              <p>{view === 'favorites' ? t(language, 'favoriteHint') : t(language, 'changeSearch')}</p>
              {view === 'favorites' ? (
                <button className="text-button" onClick={() => { setView('spots'); setSearchSubmitted(false) }}>{t(language, 'findSpots')} <ArrowRight size={16} /></button>
              ) : <button className="text-button" onClick={() => { setSpotArea('all'); setGenre('指定なし'); setKeywordQuery('') }}>{t(language, 'clearSearch')}</button>}
            </div>
          )}

          {(view !== 'favorites' && view !== 'visits' || selectedSpot) && <footer className="content-footer"><span>やまぐち＋1</span><span>{t(language, 'appTagline')}</span></footer>}
        </section>
        )}
      </main>
      <nav className="mobile-tabbar" aria-label={t(language, 'pages')}>
        <button className={view === 'home' ? 'mobile-tab active' : 'mobile-tab'} aria-current={view === 'home' ? 'page' : undefined} onClick={() => switchTab('home')}>
          <House size={19} /> {t(language, 'home')}
        </button>
        <button className={view === 'spots' ? 'mobile-tab active' : 'mobile-tab'} aria-current={view === 'spots' ? 'page' : undefined} onClick={() => switchTab('spots')}>
          <Search size={19} /> {t(language, 'spots')}
        </button>
        <button className={view === 'favorites' ? 'mobile-tab active' : 'mobile-tab'} aria-current={view === 'favorites' ? 'page' : undefined} onClick={() => switchTab('favorites')}>
          <Heart size={19} /> <span className="mobile-tab-label">{t(language, 'favorites')} <span className="tab-badge">{favorites.length}</span></span>
        </button>
        <button className={view === 'mypage' || view === 'manage' || view === 'visits' ? 'mobile-tab active' : 'mobile-tab'} aria-current={view === 'mypage' || view === 'manage' || view === 'visits' ? 'page' : undefined} onClick={() => switchTab('mypage')}>
          <UserRound size={19} /> {t(language, 'mypage')}
        </button>
      </nav>
    </div>
  )
}

function SupportPreferencesSettings({ language, savedPreferences, onSave }: { language: Language; savedPreferences: FacilityKey[]; onSave: (preferences: FacilityKey[]) => boolean }) {
  const [draft, setDraft] = useState<FacilityKey[]>(savedPreferences)
  const [messageKey, setMessageKey] = useState<'supportSettingsSaved' | 'supportSettingsCleared' | 'supportPreferencesStorageError' | ''>('')
  const [expanded, setExpanded] = useState(false)
  const [scrollAfterSave, setScrollAfterSave] = useState(false)
  const sectionRef = useRef<HTMLElement | null>(null)
  const selected = (key: FacilityKey) => draft.includes(key)
  const toggle = (key: FacilityKey) => {
    setMessageKey('')
    setDraft((current) => current.includes(key) ? current.filter((item) => item !== key) : [...current, key])
  }
  const save = (next: FacilityKey[]) => {
    if (onSave(next)) {
      setDraft(next)
      setMessageKey(next.length ? 'supportSettingsSaved' : 'supportSettingsCleared')
      setExpanded(false)
      setScrollAfterSave(true)
    } else {
      setMessageKey('supportPreferencesStorageError')
    }
  }

  useLayoutEffect(() => {
    if (!scrollAfterSave || expanded) return
    const frame = window.requestAnimationFrame(() => {
      sectionRef.current?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        block: 'start',
      })
      setScrollAfterSave(false)
    })
    return () => window.cancelAnimationFrame(frame)
  }, [expanded, scrollAfterSave])

  return (
    <section className="travel-support-settings" ref={sectionRef}>
      <button className="travel-support-settings-toggle" type="button" aria-expanded={expanded} aria-controls="travel-support-settings-panel" onClick={() => setExpanded((current) => !current)}>
        <span className="travel-support-settings-toggle-content">
          <span className="travel-support-settings-toggle-top">
            <span className="travel-support-settings-heading"><span className="travel-support-settings-icon"><Compass size={19} aria-hidden="true" /></span><span className="travel-support-settings-heading-copy"><strong>{t(language, 'supportSettingsTitle')}</strong><small>{t(language, 'supportSettingsHint')}</small></span></span>
            <span className="travel-support-settings-summary">{savedPreferences.length ? formatMessage(language, 'supportItemsSaved', { n: savedPreferences.length }) : t(language, 'supportNotSet')}</span>
          </span>
          {savedPreferences.length > 0 && <span className="travel-support-saved-tags" aria-label={t(language, 'supportSavedConditions')}>
            {savedPreferences.map((key) => {
              const definition = facilityDefinitions.find((item) => item.key === key)
              return definition ? <span className="travel-support-saved-tag" key={key}>{facilityLabel(language, key, definition.label)}{definition.group === 'barrier' ? t(language, 'avoid') : ''}</span> : null
            })}
          </span>}
          {!expanded && messageKey && <span className="travel-support-collapsed-message" role="status">{t(language, messageKey)}</span>}
        </span>
        {expanded ? <ChevronUp size={19} aria-hidden="true" /> : <ChevronDown size={19} aria-hidden="true" />}
      </button>
      {expanded && <div className="travel-support-settings-panel" id="travel-support-settings-panel">
        {(['support', 'barrier'] as const).map((group) => (
          <fieldset className="facility-editor-group support-preference-group" key={group}>
            <legend>{group === 'support' ? t(language, 'requiredFacilities') : t(language, 'avoidBarriers')}</legend>
            <div className="support-condition-options">
              {facilityDefinitions.filter((definition) => definition.group === group).map(({ key, label }) => (
                <button key={key} type="button" className={`support-condition-choice${selected(key) ? ' selected' : ''}`} aria-pressed={selected(key)} onClick={() => toggle(key)}>
                  <span className="support-condition-check" aria-hidden="true">{selected(key) && <Check size={14} />}</span>
                  <span>{facilityLabel(language, key, label)}{group === 'barrier' ? t(language, 'avoid') : ''}</span>
                </button>
              ))}
            </div>
          </fieldset>
        ))}
        <div className="support-preference-actions">
          <span aria-live="polite">{messageKey ? t(language, messageKey) : `${t(language, 'selectedCount')}${draft.length}`}</span>
          <div>
            <button className="support-condition-clear" type="button" disabled={draft.length === 0} onClick={() => { setDraft([]); setMessageKey('') }}>{t(language, 'clearAll')}</button>
            <button className="support-preference-save" type="button" onClick={() => save(draft)}><Save size={16} aria-hidden="true" />{t(language, 'saveSupportSettings')}</button>
          </div>
        </div>
        {savedPreferences.length > 0 && <button className="support-preference-remove" type="button" onClick={() => { setDraft([]); save([]) }}>{t(language, 'removeSupportSettings')}</button>}
      </div>}
    </section>
  )
}

function VisitRecordsView({ visitRecords, favorites, spots, language, onOpenSpot, onRemoveVisit, onToggleFavorite }: { visitRecords: VisitRecord[]; favorites: string[]; spots: Spot[]; language: Language; onOpenSpot: (spotId: string) => void; onRemoveVisit: (spotId: string) => void; onToggleFavorite: (spotId: string) => void }) {
  const records = visitRecords
    .filter((record) => spots.some((spot) => spot.id === record.spotId))
    .slice()
    .sort((first, second) => Date.parse(second.visitedAt) - Date.parse(first.visitedAt))

  return (
    <section className="visit-records-page" aria-label={t(language, 'visitedSpots')}>
      {records.length ? (
        <div className="travel-record-list">
          {records.map((record) => {
            const spot = spots.find((item) => item.id === record.spotId)
            if (!spot) return null
            const displaySpot = localizeSpot(spot, language)
            const isFavorite = favorites.includes(spot.id)
            return (
              <article className="travel-record" key={record.spotId}>
                <button className="travel-record-open" type="button" onClick={() => onOpenSpot(spot.id)}>
                  <span className="record-pin"><MapPin size={17} aria-hidden="true" /></span>
                  <span className="travel-record-copy"><strong>{displaySpot.name}</strong><small>{displaySpot.cityName} · {displaySpot.genre}</small>{typeof record.memo === 'string' && record.memo.trim() && <span className="travel-record-memo">{record.memo}</span>}</span>
                  <span className="travel-record-date">{formatVisitDate(record.visitedAt, language)}</span>
                </button>
                <button className={isFavorite ? 'visit-favorite-button is-favorite' : 'visit-favorite-button'} type="button" aria-label={`${t(language, isFavorite ? 'favoriteRemove' : 'favoriteAdd')}: ${displaySpot.name}`} aria-pressed={isFavorite} title={t(language, isFavorite ? 'favoriteRemove' : 'favoriteAdd')} onClick={() => onToggleFavorite(spot.id)}>
                  <Heart size={18} fill={isFavorite ? 'currentColor' : 'none'} aria-hidden="true" />
                </button>
                <button className="remove-record" type="button" aria-label={language === 'en' ? `Delete visit record for ${displaySpot.name}` : `${spot.name}の旅行記録を削除`} title={language === 'en' ? 'Delete visit record' : '旅行記録を削除'} onClick={() => onRemoveVisit(spot.id)}>
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="visit-records-empty-card"><p className="travel-record-empty">{t(language, 'noTravelRecords')}</p></div>
      )}
    </section>
  )
}

function MyPageView({ origin, cityName, duration, genre, favoriteCount, visitCount, onOpenFavorites, onOpenVisits, onOpenDataManagement, onOpenSpotManager, spots, language, savedSupportPreferences, onSaveSupportPreferences }: { origin: string; cityName: string; duration: number; genre: Genre | '指定なし'; favoriteCount: number; visitCount: number; onOpenFavorites: () => void; onOpenVisits: () => void; onOpenDataManagement: () => void; onOpenSpotManager: () => void; spots: Spot[]; language: Language; savedSupportPreferences: FacilityKey[]; onSaveSupportPreferences: (preferences: FacilityKey[]) => boolean }) {
  const durationLabel = duration < 60 ? language === 'en' ? `${duration} min` : `${duration}分ほど` : language === 'en' ? `${duration / 60} ${duration === 60 ? 'hour' : 'hours'}` : `${duration / 60}時間ほど`

  return (
    <div className="my-page">
      <section className="my-profile">
        <span className="profile-avatar"><UserRound size={24} /></span>
        <div className="my-profile-intro">
          <h3>{t(language, 'yourYamaguchiTrip')}</h3>
          <p>{t(language, 'travelMemoriesTagline')}</p>
        </div>
        <div className="my-profile-stats" aria-label={t(language, 'savedCount')}>
          <button type="button" onClick={onOpenFavorites} aria-label={formatMessage(language, 'favoriteCountLabel', { n: favoriteCount })}>
            <Heart size={18} aria-hidden="true" /><strong>{favoriteCount}</strong><span>{t(language, 'favorites')}</span>
          </button>
          <button type="button" onClick={onOpenVisits} aria-label={formatMessage(language, 'visitedSpotsCountLabel', { n: visitCount })}>
            <MapPin size={18} aria-hidden="true" /><strong>{visitCount}</strong><span>{t(language, 'visitedSpots')}</span>
          </button>
        </div>
      </section>

      <SupportPreferencesSettings language={language} savedPreferences={savedSupportPreferences} onSave={onSaveSupportPreferences} />

      <section className="travel-records">
        <div className="my-page-section-heading">
          <h3>{t(language, 'myPageTravelRecords')}</h3>
        </div>
        <div className="my-page-action-list">
          <button className="my-page-action-row" type="button" onClick={onOpenFavorites}>
            <span className="my-page-action-icon"><Heart size={19} aria-hidden="true" /></span>
            <span className="my-page-action-copy"><strong>{t(language, 'favoriteSpots')}</strong><small>{t(language, 'viewSavedPlaces')}</small></span>
            <span className="my-page-action-count">{favoriteCount}</span><ArrowRight size={18} aria-hidden="true" />
          </button>
          <button className="my-page-action-row" type="button" onClick={onOpenVisits}>
            <span className="my-page-action-icon"><MapPin size={19} aria-hidden="true" /></span>
            <span className="my-page-action-copy"><strong>{t(language, 'visitedSpots')}</strong><small>{t(language, 'travelRecords')}</small></span>
            <span className="my-page-action-count">{visitCount}</span><ArrowRight size={18} aria-hidden="true" />
          </button>
        </div>
      </section>

      <section className="travel-settings">
        <div className="settings-heading">
          <div><h3>{t(language, 'currentConditions')}</h3></div>
          <Compass size={20} />
        </div>
        <dl>
          <div><dt>{t(language, 'origin')}</dt><dd>{localizeText(language, origin) || t(language, 'unset')}</dd></div>
          <div><dt>{t(language, 'visitArea')}</dt><dd>{localizeText(language, cityName)}</dd></div>
          <div><dt>{t(language, 'availableTime')}</dt><dd>{durationLabel}</dd></div>
          <div><dt>{t(language, 'genre')}</dt><dd>{genreLabel(language, genre === '指定なし' ? 'おまかせ' : genre)}</dd></div>
        </dl>
      </section>

      <section className="my-page-other" aria-labelledby="my-page-other-title">
        <div className="my-page-section-heading"><h3 id="my-page-other-title">{t(language, 'other')}</h3></div>
        <div className="my-page-other-card">
          <button className="my-page-action-row" type="button" onClick={onOpenDataManagement}>
            <span className="my-page-action-icon"><Save size={19} aria-hidden="true" /></span>
            <span className="my-page-action-copy"><strong>{t(language, 'dataManagement')}</strong><small>{t(language, 'backupRestoreHint')}</small></span>
            <ArrowRight size={18} aria-hidden="true" />
          </button>
          <button className="my-page-action-row" type="button" onClick={onOpenSpotManager}>
            <span className="my-page-action-icon"><ListPlus size={19} aria-hidden="true" /></span>
            <span className="my-page-action-copy"><strong>{t(language, 'spotManagement')}</strong><small>{t(language, 'spotManagementHint')}</small></span>
            <span className="my-page-action-count">{spots.length}</span><ArrowRight size={18} aria-hidden="true" />
          </button>
        </div>
      </section>

      <p className="my-page-note">{t(language, 'localStorageNote')}</p>
    </div>
  )
}

function emptySpotDraft(): SpotDraft {
  return {
    name: '',
    city: 'yamaguchi',
    genre: 'グルメ',
    stayMinutes: 60,
    summary: '',
    keywords: '',
    openingHours: '',
    closedDays: '',
    price: '',
    address: '',
    infoSource: '',
    image: '',
    gallery: [],
    galleryUrl: '',
    facilityInfo: emptyFacilityInfo(),
  }
}

function spotToDraft(spot: Spot): SpotDraft {
  return {
    name: spot.name,
    city: spot.city,
    genre: spot.genre,
    stayMinutes: spot.stayMinutes,
    summary: spot.summary,
    keywords: spot.keywords.join(', '),
    openingHours: spot.openingHours ?? '',
    closedDays: spot.closedDays ?? '',
    price: spot.price ?? '',
    address: spot.address ?? '',
    infoSource: spot.infoSource ?? '',
    image: spot.image,
    gallery: spot.gallery ?? [],
    galleryUrl: '',
    facilityInfo: normalizeFacilityInfo(spot.facilityInfo),
  }
}

function SpotManager({ spots, favorites, visits, storageError, initialSection, onSaveSpot, onDeleteSpot, onRestoreData, onBack }: { spots: Spot[]; favorites: string[]; visits: VisitRecord[]; storageError: boolean; initialSection: 'backup' | 'spots'; onSaveSpot: (spot: Spot) => boolean; onDeleteSpot: (spotId: string) => boolean; onRestoreData: (backup: BackupPreview['backup']) => { ok: boolean; rollbackSucceeded: boolean }; onBack: () => void }) {
  const [form, setForm] = useState<{ id: string | null; draft: SpotDraft } | null>(null)
  const [notice, setNotice] = useState('')
  const [restorePreview, setRestorePreview] = useState<BackupPreview | null>(null)
  const didInitialScroll = useRef(false)

  useLayoutEffect(() => {
    if (didInitialScroll.current) return
    didInitialScroll.current = true
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(initialSection === 'backup' ? 'manager-backup' : 'managed-spots-list')?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        block: 'start',
      })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [initialSection])

  function exportBackup() {
    try {
      const backup = createBackup({
        spots: {
          origin: window.localStorage.getItem(spotStorageKey) === null ? 'defaults' : 'localStorage',
          records: spots,
        },
        favorites,
        visits,
      })
      const json = JSON.stringify(backup, null, 2)
      parseBackupJson(json)
      const blob = new Blob([json], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      const timestamp = backup.exportedAt.replace(/[:.]/g, '-')
      link.href = url
      link.download = `yamaguchi-plus-one-backup-${timestamp}.json`
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 0)
      setNotice(`バックアップを保存しました（スポット${spots.length}件、写真を含むJSON）。`)
    } catch {
      setNotice('バックアップを作成できませんでした。ブラウザーの状態を確認してください。')
    }
  }

  async function inspectBackup(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const file = input.files?.[0]
    input.value = ''
    if (!file) return

    try {
      const preview = parseBackupJson(await file.text())
      setRestorePreview(preview)
      setNotice('バックアップ内容を検証しました。内容を確認してから復元してください。')
    } catch (error) {
      setRestorePreview(null)
      setNotice(error instanceof Error ? error.message : 'バックアップを検証できませんでした。')
    }
  }

  function applyRestore() {
    if (!restorePreview) return
    const { backup } = restorePreview
    const confirmed = window.confirm(
      `現在のスポット・お気に入り・訪問記録をバックアップ内容で置き換えます。\n\n` +
      `バックアップ日時: ${new Date(backup.exportedAt).toLocaleString('ja-JP')}\n` +
      `スポット: ${backup.spots.records.length}件 / お気に入り: ${backup.favorites.length}件 / 訪問記録: ${backup.visits.length}件\n\n` +
      '復元を実行しますか？',
    )
    if (!confirmed) return

    const result = onRestoreData(backup)
    if (!result.ok) {
      setNotice(result.rollbackSucceeded
        ? '復元に失敗しました。復元前のデータに戻しました。空き容量を確認してください。'
        : '復元と復旧の両方で問題が発生しました。ページを閉じず、現在のデータを確認してください。')
      return
    }

    setRestorePreview(null)
    setForm(null)
    setNotice('バックアップを復元しました。')
  }

  function updateDraft<Key extends keyof SpotDraft>(key: Key, value: SpotDraft[Key]) {
    setForm((current) => current ? { ...current, draft: { ...current.draft, [key]: value } } : current)
  }

  function updateFacilityEntry<Key extends keyof FacilityEntry>(key: FacilityKey, field: Key, value: FacilityEntry[Key]) {
    setForm((current) => current ? {
      ...current,
      draft: {
        ...current.draft,
        facilityInfo: {
          ...current.draft.facilityInfo,
          [key]: { ...current.draft.facilityInfo[key], [field]: value },
        },
      },
    } : current)
  }

  function startNew() {
    setNotice('')
    setForm({ id: null, draft: emptySpotDraft() })
  }

  function startEdit(spot: Spot) {
    setNotice('')
    setForm({ id: spot.id, draft: spotToDraft(spot) })
  }

  function saveDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!form) return

    const { draft, id } = form
    const image = draft.image.trim()
    if (image && !/^https?:\/\//i.test(image) && !/^data:image\/(jpeg|png|webp);base64,/i.test(image)) {
      setNotice('写真URLはhttps://またはhttp://から始まるURLを入力してください。')
      return
    }
      if (draft.gallery.some((photo) => !/^https?:\/\//i.test(photo) && !/^data:image\/(jpeg|png|webp);base64,/i.test(photo))) {
        setNotice('追加写真は有効な画像URLを確認してください。')
        return
      }

    const existing = id ? spots.find((spot) => spot.id === id) : undefined
    const imageTone = draft.genre === 'グルメ' ? 'yellow' : draft.genre === '温泉' ? 'coral' : draft.genre === '自然' ? 'green' : 'blue'
    const saved = onSaveSpot({
      id: id ?? `custom-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: draft.name.trim(),
      city: draft.city,
      cityName: cityNames[draft.city],
      genre: draft.genre,
      stayMinutes: draft.stayMinutes,
      minimumStayMinutes: existing?.minimumStayMinutes,
      summary: draft.summary.trim(),
      keywords: draft.keywords.split(/[\n,、]/).map((keyword) => keyword.trim()).filter(Boolean),
      openingHours: draft.openingHours.trim() || undefined,
      closedDays: draft.closedDays.trim() || undefined,
      price: draft.price.trim() || undefined,
      address: draft.address.trim() || undefined,
      infoSource: draft.infoSource.trim() || undefined,
      localPick: existing?.localPick ?? false,
      pairIds: existing?.pairIds ?? [],
      image,
      gallery: [...new Set(draft.gallery.filter((photo) => photo && photo !== image))],
      imageTone: existing?.imageTone ?? imageTone,
      facilityInfo: normalizeFacilityInfo(draft.facilityInfo),
    })
    if (!saved) {
      setNotice('保存できませんでした。写真を小さくするか、ブラウザーの空き容量を確保してください。')
      return
    }
    setNotice('スポットを保存しました。')
    setForm(null)
  }

  async function handlePhotoUpload(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const file = input.files?.[0]
    if (!file) return

    try {
      updateDraft('image', await compressSpotPhoto(file))
      setNotice('写真を読み込みました。保存するとこのブラウザーに保存されます。')
    } catch {
      setNotice('写真を読み込めませんでした。JPG・PNG・WebP形式をお試しください。')
    } finally {
      input.value = ''
    }
  }

  async function handleGalleryUpload(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const files = Array.from(input.files ?? [])
    if (!files.length) return

    try {
      const photos = await Promise.all(files.map(compressSpotPhoto))
      setForm((current) => current ? { ...current, draft: { ...current.draft, gallery: [...new Set([...current.draft.gallery, ...photos])] } } : current)
      setNotice(`${photos.length}枚の写真を追加しました。保存するとこのブラウザーに保存されます。`)
    } catch {
      setNotice('写真を読み込めませんでした。JPG・PNG・WebP形式をお試しください。')
    } finally {
      input.value = ''
    }
  }

  function addGalleryUrl() {
    if (!form) return
    const url = form.draft.galleryUrl.trim()
    if (!url) return
    if (!/^https?:\/\//i.test(url)) {
      setNotice('追加写真URLはhttps://またはhttp://から始まるURLを入力してください。')
      return
    }
    setForm((current) => current ? { ...current, draft: { ...current.draft, gallery: [...new Set([...current.draft.gallery, url])], galleryUrl: '' } } : current)
    setNotice('追加写真を登録しました。保存すると反映されます。')
  }

  function makeGalleryPhotoPrimary(index: number) {
    setForm((current) => {
      if (!current) return current
      const nextGallery = [...current.draft.gallery]
      const [promoted] = nextGallery.splice(index, 1)
      if (current.draft.image && current.draft.image !== promoted) nextGallery.unshift(current.draft.image)
      return { ...current, draft: { ...current.draft, image: promoted, gallery: nextGallery } }
    })
  }

  function removeGalleryPhoto(index: number) {
    setForm((current) => current ? { ...current, draft: { ...current.draft, gallery: current.draft.gallery.filter((_, photoIndex) => photoIndex !== index) } } : current)
  }

  function removeSpot(spot: Spot) {
    if (!window.confirm(`「${spot.name}」を削除しますか？このブラウザーのスポット一覧から削除されます。`)) return
    if (!onDeleteSpot(spot.id)) {
      setNotice('削除を保存できませんでした。ブラウザーの空き容量を確認してください。')
      return
    }
    setNotice('スポットを削除しました。')
    if (form?.id === spot.id) setForm(null)
  }

  return (
    <div className="spot-manager">
      <div className="manager-toolbar">
        <p>{spots.length}件のスポット <span>このブラウザーで管理</span></p>
        <div className="manager-toolbar-actions">
          <button className="manager-back-button" type="button" onClick={onBack}><ArrowLeft size={16} /> マイページ</button>
          <button className="manager-add-button" type="button" onClick={startNew}><Plus size={17} /> 追加</button>
        </div>
      </div>
      {storageError && <p className="manager-notice is-error" role="alert">保存容量が不足しているため変更を保存できません。写真を小さくするか、不要なスポットを削除してください。</p>}
      {notice && <p className="manager-notice" role="status">{notice}</p>}

      <section className="manager-backup" id="manager-backup" aria-labelledby="manager-backup-title">
        <div>
          <h3 id="manager-backup-title">バックアップ</h3>
          <p>スポット・写真・お気に入り・訪問記録をこの端末へJSON保存します。クラウドには保存しません。</p>
        </div>
        <div className="manager-backup-actions">
          <button className="manager-cancel-button" type="button" onClick={exportBackup}>JSONを書き出す</button>
          <label className="manager-cancel-button manager-backup-file">
            JSONを選択
            <input type="file" accept="application/json,.json" onChange={inspectBackup} />
          </label>
        </div>
        {restorePreview && (
          <div className="manager-backup-preview">
            <p>
              検証済み: {new Date(restorePreview.backup.exportedAt).toLocaleString('ja-JP')} ・
              {restorePreview.backup.spots.origin === 'defaults' ? '初期データ由来' : 'localStorage保存状態'} ・
              スポット{restorePreview.backup.spots.records.length}件 ・
              お気に入り{restorePreview.backup.favorites.length}件 ・
              訪問記録{restorePreview.backup.visits.length}件 ・
              {(restorePreview.byteLength / 1024).toFixed(1)}KB
            </p>
            <p>
              対象スポット: {restorePreview.backup.spots.records.slice(0, 5).map((spot) => spot.name).join('、') || 'なし'}
              {restorePreview.backup.spots.records.length > 5 && `、ほか${restorePreview.backup.spots.records.length - 5}件`}
            </p>
            <div className="manager-backup-actions">
              <button className="manager-cancel-button" type="button" onClick={() => setRestorePreview(null)}>取り消す</button>
              <button className="manager-add-button" type="button" onClick={applyRestore}>確認して復元</button>
            </div>
          </div>
        )}
      </section>

      {form && (
        <form className="spot-editor" onSubmit={saveDraft}>
          <div className="spot-editor-heading">
            <h3>{form.id ? 'スポットを編集' : 'スポットを追加'}</h3>
            <button className="manager-icon-button" type="button" aria-label="編集を閉じる" title="閉じる" onClick={() => setForm(null)}><X size={18} /></button>
          </div>
          <div className="spot-editor-fields">
            <label className="spot-editor-field">
              <span>スポット名</span>
              <input required maxLength={80} value={form.draft.name} onChange={(event) => updateDraft('name', event.target.value)} />
            </label>
            <label className="spot-editor-field">
              <span>エリア</span>
              <select value={form.draft.city} onChange={(event) => updateDraft('city', event.target.value as CityId)}>
                {Object.entries(cityNames).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
              </select>
            </label>
            <label className="spot-editor-field">
              <span>ジャンル</span>
              <select value={form.draft.genre} onChange={(event) => updateDraft('genre', event.target.value as Genre)}>
                {genres.filter((genre): genre is Genre => genre !== '指定なし').map((genre) => <option key={genre} value={genre}>{genre}</option>)}
              </select>
            </label>
            <label className="spot-editor-field">
              <span>滞在目安（分）</span>
              <input type="number" min="1" max="1440" required value={form.draft.stayMinutes} onChange={(event) => updateDraft('stayMinutes', Number(event.target.value))} />
            </label>
            <label className="spot-editor-field is-wide">
              <span>紹介文</span>
              <textarea required rows={3} maxLength={300} value={form.draft.summary} onChange={(event) => updateDraft('summary', event.target.value)} />
            </label>
            <label className="spot-editor-field is-wide">
              <span>検索キーワード <small>カンマ区切り</small></span>
              <input value={form.draft.keywords} onChange={(event) => updateDraft('keywords', event.target.value)} placeholder="例：カフェ、海、ドライブ" />
            </label>
            <label className="spot-editor-field">
              <span>営業時間</span>
              <input value={form.draft.openingHours} onChange={(event) => updateDraft('openingHours', event.target.value)} />
            </label>
            <label className="spot-editor-field">
              <span>休業日</span>
              <input value={form.draft.closedDays} onChange={(event) => updateDraft('closedDays', event.target.value)} />
            </label>
            <label className="spot-editor-field">
              <span>料金・予算</span>
              <input value={form.draft.price} onChange={(event) => updateDraft('price', event.target.value)} />
            </label>
            <label className="spot-editor-field">
              <span>情報元</span>
              <input value={form.draft.infoSource} onChange={(event) => updateDraft('infoSource', event.target.value)} />
            </label>
            <label className="spot-editor-field is-wide">
              <span>住所</span>
              <input value={form.draft.address} onChange={(event) => updateDraft('address', event.target.value)} />
            </label>
            <div className="spot-editor-field is-wide facility-editor">
              <span>設備・バリアフリー情報</span>
              <p>確認していない内容は「未確認」のままにしてください。段差・階段・急な坂道は障壁の有無を登録します。</p>
              {(['support', 'barrier'] as const).map((group) => (
                <fieldset className="facility-editor-group" key={group}>
                  <legend>{group === 'support' ? '設備・対応' : '移動上の障壁'}</legend>
                  {facilityDefinitions.filter((definition) => definition.group === group).map(({ key, label }) => {
                    const entry = form.draft.facilityInfo[key]
                    return (
                      <div className="facility-editor-row" key={key}>
                        <label className="facility-editor-status"><span>{label}</span><select aria-label={`${label}の状態`} value={entry.status} onChange={(event) => updateFacilityEntry(key, 'status', event.target.value as FacilityStatus)}>
                          {Object.entries(facilityStatusLabels).map(([value, statusLabel]) => <option key={value} value={value}>{statusLabel}</option>)}
                        </select></label>
                        <label><span>情報源</span><input value={entry.source} onChange={(event) => updateFacilityEntry(key, 'source', event.target.value)} placeholder="例：施設公式サイト" /></label>
                        <label><span>確認日</span><input type="date" value={entry.checkedAt} onChange={(event) => updateFacilityEntry(key, 'checkedAt', event.target.value)} /></label>
                      </div>
                    )
                  })}
                </fieldset>
              ))}
              <label className="facility-editor-notes"><span>補足事項</span><textarea rows={3} maxLength={500} value={form.draft.facilityInfo.notes} onChange={(event) => updateDraft('facilityInfo', { ...form.draft.facilityInfo, notes: event.target.value })} /></label>
            </div>
            <div className="spot-editor-field is-wide">
              <span>メイン画像 <small>おすすめ・検索結果に表示</small></span>
              <input id="spot-image-url" type="text" inputMode="url" value={form.draft.image.startsWith('data:image/') ? '' : form.draft.image} onChange={(event) => updateDraft('image', event.target.value)} placeholder="https://..." />
              <label className="spot-upload-button">
                <ImagePlus size={17} /> メイン画像を選択
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoUpload} />
              </label>
              {form.draft.image ? (
                <img className="spot-editor-preview" src={form.draft.image} alt="メイン画像のプレビュー" onError={(event) => { event.currentTarget.style.visibility = 'hidden' }} />
              ) : (
                <div className="spot-editor-placeholder"><ImagePlus size={22} /> メイン画像を追加</div>
              )}
              {form.id && <PhotoCredit spotId={form.id} image={form.draft.image} language="ja" />}
            </div>
            <div className="spot-editor-field is-wide">
              <span>追加写真 <small>{form.draft.gallery.length}枚</small></span>
              <div className="gallery-url-entry">
                <input aria-label="追加写真URL" type="url" inputMode="url" value={form.draft.galleryUrl} onChange={(event) => updateDraft('galleryUrl', event.target.value)} placeholder="https://..." />
                <button className="manager-cancel-button" type="button" onClick={addGalleryUrl}>URLを追加</button>
              </div>
              <label className="spot-upload-button">
                <ImagePlus size={17} /> 写真を複数選択
                <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={handleGalleryUpload} />
              </label>
              {form.draft.gallery.length > 0 && (
                <div className="spot-gallery-editor-list">
                  {form.draft.gallery.map((photo, index) => (
                    <div className="spot-gallery-editor-item" key={`${photo.slice(0, 40)}-${index}`}>
                      <img src={photo} alt={`追加写真 ${index + 1}`} onError={(event) => { event.currentTarget.style.visibility = 'hidden' }} />
                      <span>追加写真 {index + 1}</span>
                      <button className="gallery-promote-button" type="button" onClick={() => makeGalleryPhotoPrimary(index)}><ArrowUp size={14} /> メインにする</button>
                      <button className="gallery-remove-button" type="button" onClick={() => removeGalleryPhoto(index)}><X size={14} /> 削除</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="spot-editor-actions">
            <button className="manager-cancel-button" type="button" onClick={() => setForm(null)}>キャンセル</button>
            <button className="manager-save-button" type="submit"><Save size={16} /> 保存</button>
          </div>
        </form>
      )}

      <div className="managed-spots-list" id="managed-spots-list">
        {spots.length ? spots.map((spot) => (
          <article className="managed-spot" key={spot.id}>
            {spot.image ? (
              <img className={`managed-spot-image image-tone-${spot.imageTone}`} src={spot.image} alt="" onError={(event) => { event.currentTarget.style.visibility = 'hidden' }} />
            ) : (
              <span className={`managed-spot-image image-tone-${spot.imageTone}`}><ImagePlus size={20} /></span>
            )}
            <div className="managed-spot-copy">
              <strong>{spot.name}</strong>
              <small>{spot.cityName} ・ {spot.genre} ・ 約{spot.stayMinutes}分</small>
              <span>{spot.summary}</span>
              <PhotoCredit spotId={spot.id} image={spot.image} language="ja" />
            </div>
            <div className="managed-spot-actions">
              <button className="manager-icon-button" type="button" aria-label={`${spot.name}を編集`} title="編集" onClick={() => startEdit(spot)}><Pencil size={17} /></button>
              <button className="manager-icon-button is-delete" type="button" aria-label={`${spot.name}を削除`} title="削除" onClick={() => removeSpot(spot)}><Trash2 size={17} /></button>
            </div>
          </article>
        )) : (
          <p className="manager-empty">スポットはまだありません。「追加」から登録できます。</p>
        )}
      </div>
      <p className="manager-storage-note">スポット情報と写真はこのブラウザー内に保存されます。ほかの端末には同期されません。</p>
    </div>
  )
}

function SpotCard({ spot, favorite, genre, itinerary, language, isFavoriteView = false, onFavorite, onOpen }: { spot: Spot; favorite: boolean; genre: Genre | '指定なし'; itinerary?: ItinerarySuggestion; language: Language; isFavoriteView?: boolean; onFavorite: (id: string) => void; onOpen: (id: string) => void }) {
  const displaySpot = localizeSpot(spot, language)
  const reason = language === 'en'
    ? genre !== '指定なし' && spot.genre === genre ? 'Matches category' : spot.localPick ? 'Local pick (demo)' : 'In this area'
    : genre !== '指定なし' && spot.genre === genre ? '選択ジャンルと一致' : spot.localPick ? '地域おすすめ（試作）' : 'エリア内の候補'

  return (
    <article className={`spot-card${isFavoriteView ? ' favorite-card' : ''}`} data-spot-id={spot.id}>
      <div className="spot-card-main-content">
        <div className="spot-card-photo">
          <span className={`spot-image image-tone-${spot.imageTone}`}>
            {spot.image ? <img src={spot.image} alt="" loading="lazy" onError={(event) => { event.currentTarget.style.visibility = 'hidden' }} /> : <PhotoPlaceholder language={language} />}
            {spot.image && <span className="image-label">{t(language, getPhotoAttribution(spot.id, spot.image) ? 'onSitePhoto' : 'registeredPhoto')}</span>}
            {!isFavoriteView && <span className="image-city">{displaySpot.cityName}</span>}
          </span>
        </div>
        <div className="card-copy">
          {isFavoriteView ? (
            <>
              <div className="card-title-row"><strong className="spot-title">{displaySpot.name}</strong></div>
              <div className="favorite-card-meta"><span>{displaySpot.cityName}</span><span>{displaySpot.genre}</span></div>
              <PhotoInfoDisclosure spotId={spot.id} image={spot.image} language={language} />
            </>
          ) : (
            <>
              <div className="spot-meta"><span>{displaySpot.genre}</span><span><Timer size={13} aria-hidden="true" /> {formatMessage(language, 'stayApprox', { n: itinerary?.stayMinutes ?? spot.stayMinutes })}</span></div>
              <p className="recommendation-reason"><Sparkles size={12} aria-hidden="true" /> {reason}</p>
              <div className="card-title-row"><strong className="spot-title">{displaySpot.name}</strong></div>
              <PhotoInfoDisclosure spotId={spot.id} image={spot.image} language={language} />
            </>
          )}
          {itinerary && (
            <div className="itinerary-details">
              <div className="itinerary-transport-used"><span>{t(language, 'planTransport')}</span><strong>{transportLabel(language, itinerary.transportMode)}</strong></div>
              <div><span>{language === 'en' ? 'From start' : '出発地から'}</span><strong>{itinerary.outboundMinutes} {t(language, 'minutes')}</strong></div>
              <div><span>{language === 'en' ? `Stay (${paceLabel(language, itinerary.pace)})` : `滞在（${paceLabel(language, itinerary.pace)}）`}</span><strong>{itinerary.stayMinutes} {t(language, 'minutes')}</strong></div>
              <div><span>{language === 'en' ? 'To destination' : '目的地まで'}</span><strong>{itinerary.returnMinutes} {t(language, 'minutes')}</strong></div>
              <div><span>{t(language, 'reserveTime')}</span><strong>{itinerary.reserveMinutes} {t(language, 'minutes')}</strong></div>
              {itinerary.airportTimeBreakdown.arrivalPreparationMinutes > 0 && <div><span>{t(language, 'arrivalPreparation')}</span><strong>{itinerary.airportTimeBreakdown.arrivalPreparationMinutes} {t(language, 'minutes')}</strong></div>}
              {itinerary.airportTimeBreakdown.boardingPreparationMinutes > 0 && <div><span>{t(language, 'boardingPreparation')}</span><strong>{itinerary.airportTimeBreakdown.boardingPreparationMinutes} {t(language, 'minutes')}</strong></div>}
              {itinerary.airportTimeBreakdown.rentalCarReturnMinutes > 0 && <div><span>{t(language, 'rentalCarReturn')}</span><strong>{itinerary.airportTimeBreakdown.rentalCarReturnMinutes} {t(language, 'minutes')}</strong></div>}
              {itinerary.airportTimeBreakdown.totalMinutes > 0 && <div><span>{t(language, 'airportSettings')} total</span><strong>{itinerary.airportTimeBreakdown.totalMinutes} {t(language, 'minutes')}</strong></div>}
              <div className="itinerary-total"><span>{language === 'en' ? 'Total' : '合計'}</span><strong>{itinerary.totalMinutes} {t(language, 'minutes')}</strong></div>
              <div className="itinerary-remaining"><span>{language === 'en' ? 'Remaining' : '残り'}</span><strong>{itinerary.remainingMinutes} {t(language, 'minutes')}</strong></div>
              <p>{itinerary.reason} {language === 'en' ? `The recommended ${itinerary.recommendedStayMinutes} min stay is adjusted for a ${paceLabel(language, itinerary.pace).toLowerCase()} pace.` : `推奨${itinerary.recommendedStayMinutes}分を${paceLabel(language, itinerary.pace)}の設定で調整しています。`}</p>
            </div>
          )}
          {!isFavoriteView && <p className="card-summary">{displaySpot.summary}</p>}
          {!isFavoriteView && <span className="card-open">{language === 'en' ? 'View details' : '詳細を見る'} <ArrowRight size={15} aria-hidden="true" /></span>}
        </div>
      </div>
      <button className="spot-card-open-overlay" type="button" aria-label={language === 'en' ? `View details for ${displaySpot.name}` : `${spot.name}の詳細を見る`} onClick={() => onOpen(spot.id)} />
      <button className={favorite ? 'card-favorite is-favorite' : 'card-favorite'} type="button" onClick={() => onFavorite(spot.id)} aria-label={favorite ? t(language, 'favoriteRemove') : t(language, 'favoriteAdd')} aria-pressed={favorite} title={favorite ? t(language, 'favoriteRemove') : t(language, 'favoriteAdd')}>
        <Heart size={18} aria-hidden="true" fill={favorite ? 'currentColor' : 'none'} />
      </button>
    </article>
  )
}

function SpotRow({ spot, language, onOpen }: { spot: Spot; language: Language; onOpen: (id: string) => void }) {
  const displaySpot = localizeSpot(spot, language)
  return (
    <div className="related-row-wrap">
      <button className="related-row" onClick={() => onOpen(spot.id)}>
        <span className={`related-thumb image-tone-${spot.imageTone}`}>{spot.image ? <img src={spot.image} alt="" loading="lazy" onError={(event) => { event.currentTarget.style.visibility = 'hidden' }} /> : <PhotoPlaceholder language={language} />}</span>
        <span className="related-row-copy"><strong>{displaySpot.name}</strong><small>{displaySpot.cityName} ・ {displaySpot.genre} ・ {formatMessage(language, 'stayApprox', { n: spot.stayMinutes })}</small></span>
        <ArrowRight size={17} />
      </button>
      <PhotoInfoDisclosure spotId={spot.id} image={spot.image} language={language} />
    </div>
  )
}

export default App
