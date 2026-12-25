import { type ChangeEvent, type FormEvent, useEffect, useRef, useState } from 'react'
import { ArrowDownUp, ArrowLeft, ArrowRight, ArrowUp, Baby, Bike, BusFront, CarFront, CarTaxiFront, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Circle, CircleHelp, Compass, Coffee, ExternalLink, Footprints, Heart, House, ImagePlus, Landmark, Leaf, ListPlus, MapPin, ParkingCircle, Pencil, Plus, Save, Search, Sparkles, Timer, TrainFront, Trash2, TriangleAlert, UserRound, UtensilsCrossed, Waves, X, Zap } from 'lucide-react'
import { createBackup, parseBackupJson, restoreBackup, type BackupPreview, type CityId, type Genre, type Spot, type VisitRecord } from './lib/backup'
import { emptyFacilityInfo, facilityDefinitions, facilityStatusLabels, normalizeFacilityInfo, type FacilityEntry, type FacilityInfo, type FacilityKey, type FacilityStatus } from './lib/facilities'
import { calculateItineraries, defaultAirportTimeMinutes, defaultReserveMinutes, defaultTravelPace, registeredLocations, reserveMinuteChoices, reserveMinutesByPace, stayAdjustmentPercentByPace, travelPaceLabels, type ItineraryCalculation, type ItinerarySuggestion, type TransportMode, type TravelPace } from './lib/itinerary'
import './App.css'

type View = 'home' | 'spots' | 'favorites' | 'mypage' | 'manage'
type AppScreen = { view: View; searchSubmitted: boolean; selectedId: string | null; itinerarySearchOpen: boolean; scrollY: number }

function readAppScreen(value: unknown): AppScreen | null {
  if (typeof value !== 'object' || value === null || !('yamaguchiPlusOne' in value)) return null

  const screen = value.yamaguchiPlusOne
  if (typeof screen !== 'object' || screen === null || !('view' in screen) || !('searchSubmitted' in screen) || !('selectedId' in screen)) return null
  if (screen.view !== 'home' && screen.view !== 'spots' && screen.view !== 'discover' && screen.view !== 'favorites' && screen.view !== 'mypage' && screen.view !== 'manage') return null
  if (typeof screen.searchSubmitted !== 'boolean') return null
  if (screen.selectedId !== null && typeof screen.selectedId !== 'string') return null

  return {
    view: screen.view === 'discover' ? 'spots' : screen.view,
    searchSubmitted: screen.searchSubmitted,
    selectedId: screen.selectedId,
    itinerarySearchOpen: 'itinerarySearchOpen' in screen && screen.itinerarySearchOpen === true,
    scrollY: 'scrollY' in screen && typeof screen.scrollY === 'number' ? screen.scrollY : 0,
  }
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
    id: 'rurikoji', name: '瑠璃光寺 五重塔', city: 'yamaguchi', cityName: '山口市', genre: '歴史・文化', stayMinutes: 60,
    summary: '香山公園に佇む、山口を代表する歴史的な風景。静かな境内をゆっくり歩くひとときを。', keywords: ['寺院', '歴史', '景色', 'ドライブ', '散歩'],
    openingHours: '24時間営業', closedDays: '休業日なし', price: '無料', address: '〒753-0095 山口県山口市木町 1-2 8', infoSource: 'Google（資料記載）', localPick: true, pairIds: ['yuda', 'kitsune', 'vansan'],
    image: 'https://images.unsplash.com/photo-1478436127897-769e1b3f0f36?auto=format&fit=crop&w=1000&q=80', imageTone: 'sage',
  },
  {
    id: 'yuda', name: '湯田温泉街', city: 'yamaguchi', cityName: '山口市', genre: '温泉', stayMinutes: 30,
    summary: '足湯や温泉街の散策を楽しめる、山口市中心部の立ち寄りスポット。', keywords: ['温泉', '露天風呂', 'リラックス', '日帰り', 'ドライブ', 'カフェ'], localPick: true, pairIds: ['rurikoji', 'kitsune', 'vansan'],
    image: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1000&q=80', imageTone: 'coral',
  },
  {
    id: 'akiyoshido', name: '秋芳洞', city: 'mine', cityName: '美祢市', genre: '自然', stayMinutes: 90,
    summary: '秋吉台の地下に広がる鍾乳洞。洞内を歩きながら、自然がつくった景観を楽しめます。', keywords: ['鍾乳洞', '洞窟', '秋吉台', '自然', 'ドライブ', '観光'],
    openingHours: '9:00〜17:30', closedDays: '休業日なし', price: '大人1,600円 / 中学生1,300円 / 小学生850円', address: '〒754-0511 山口県美祢市秋芳町秋吉3506-2', infoSource: 'Google、ChatGPT（資料記載）', localPick: false, pairIds: [],
    image: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1000&q=80', imageTone: 'green',
  },
  {
    id: 'kitsune', name: '狐の足あと', city: 'yamaguchi', cityName: '山口市', genre: '温泉', stayMinutes: 90,
    summary: '湯田温泉の足湯と喫茶を楽しめる施設。散策の途中の休憩にもおすすめです。', keywords: ['足湯', '喫茶', 'カフェ', '温泉', 'ドライブ', '休憩'],
    openingHours: '9:00〜21:30', closedDays: '休業日なし', price: '足湯: 大人200円 / 小中学生100円', address: '〒753-0056 山口県山口市湯田温泉2丁目1-3', infoSource: 'Google（資料記載）', localPick: false, pairIds: ['yuda', 'rurikoji', 'vansan'],
    image: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1000&q=80', imageTone: 'coral',
  },
  {
    id: 'vansan', name: 'Italian Kitchen VANSAN 湯田店', city: 'yamaguchi', cityName: '山口市', genre: 'グルメ', stayMinutes: 90,
    summary: '湯田温泉エリアにあるイタリアンレストラン。食事やカフェ利用の候補です。', keywords: ['イタリアン', 'レストラン', 'カフェ', 'ランチ', 'グルメ', 'ドライブ'],
    openingHours: '11:00〜23:00', closedDays: '休業日なし', price: '予算目安 2,000円', address: '〒753-0056 山口県山口市湯田温泉6丁目8-3', infoSource: 'Google（資料記載）', localPick: false, pairIds: ['yuda', 'kitsune', 'rurikoji'],
    image: 'https://images.unsplash.com/photo-1498654896293-37a604a6c782?auto=format&fit=crop&w=1000&q=80', imageTone: 'yellow',
  },
  {
    id: 'motonosumi', name: '元乃隅神社', city: 'nagato', cityName: '長門市', genre: '歴史・文化', stayMinutes: 60,
    summary: '日本海を望む景色と鳥居の連なりで知られる、長門の海辺の神社。', keywords: ['神社', '海', '景色', 'ドライブ', '写真'], localPick: true, pairIds: ['senjojiki'],
    image: 'https://images.unsplash.com/photo-1528360983277-13d401cdc186?auto=format&fit=crop&w=1000&q=80', imageTone: 'blue',
  },
  {
    id: 'senjojiki', name: '千畳敷', city: 'nagato', cityName: '長門市', genre: '自然', stayMinutes: 45,
    summary: '高台から日本海を見渡す景勝地。天候や現地状況を確認してお出かけください。', keywords: ['展望', '海', 'ドライブ', '自然', '景色'], localPick: false, pairIds: ['motonosumi'],
    image: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1000&q=80', imageTone: 'green',
  },
  {
    id: 'karato', name: '唐戸市場', city: 'shimonoseki', cityName: '下関市', genre: 'グルメ', stayMinutes: 60,
    summary: '関門海峡のそばで、海の幸や市場のにぎわいに出会えるスポット。', keywords: ['市場', 'グルメ', '海鮮', 'カフェ', 'ランチ', 'ドライブ'], localPick: true, pairIds: ['akamagu'],
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=1000&q=80', imageTone: 'yellow',
  },
  {
    id: 'akamagu', name: '赤間神宮', city: 'shimonoseki', cityName: '下関市', genre: '歴史・文化', stayMinutes: 40,
    summary: '関門海峡を望む場所に建つ、下関の歴史にゆかりの深い神宮。', keywords: ['神社', '歴史', '寺院', '散歩', 'ドライブ'], localPick: false, pairIds: ['karato'],
    image: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1000&q=80', imageTone: 'coral',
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
const visitStorageKey = 'yamaguchi-plus-one:visits'

function nonNegativeMinutesFromInput(value: string) {
  const minutes = Number(value)
  return Number.isFinite(minutes) ? Math.max(0, Math.floor(minutes)) : 0
}

function readSpots(): Spot[] {
  try {
    const stored = window.localStorage.getItem(spotStorageKey)
    if (!stored) return defaultSpots.map((spot) => ({ ...spot, facilityInfo: emptyFacilityInfo() }))

    const parsed: unknown = JSON.parse(stored)
    if (!Array.isArray(parsed)) return defaultSpots

    return parsed.filter((value): value is Spot => {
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

function formatVisitDate(value: string) {
  return new Intl.DateTimeFormat('ja-JP', { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(value))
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
  const [origin, setOrigin] = useState('山口宇部空港')
  const [originLocationId, setOriginLocationId] = useState('yamaguchi-ube-airport')
  const [city, setCity] = useState<CityId>('yamaguchi')
  const [destinationLocationId, setDestinationLocationId] = useState('shin-yamaguchi-station')
  const [transportMode, setTransportMode] = useState<TransportMode>('car')
  const [spotArea, setSpotArea] = useState<CityId | 'all'>('all')
  const [duration, setDuration] = useState(120)
  const [reserveMinutes, setReserveMinutes] = useState(defaultReserveMinutes)
  const [travelPace, setTravelPace] = useState<TravelPace>(defaultTravelPace)
  const [facilityRequirements, setFacilityRequirements] = useState<FacilityKey[]>([])
  const [includeArrivalPreparation, setIncludeArrivalPreparation] = useState(false)
  const [arrivalPreparationMinutes, setArrivalPreparationMinutes] = useState<number>(defaultAirportTimeMinutes.arrivalPreparation)
  const [includeBoardingPreparation, setIncludeBoardingPreparation] = useState(false)
  const [boardingPreparationMinutes, setBoardingPreparationMinutes] = useState<number>(defaultAirportTimeMinutes.boardingPreparation)
  const [includeRentalCarReturn, setIncludeRentalCarReturn] = useState(false)
  const [rentalCarReturnMinutes, setRentalCarReturnMinutes] = useState<number>(defaultAirportTimeMinutes.rentalCarReturn)
  const [genre, setGenre] = useState<Genre | '指定なし'>('指定なし')
  const [view, setView] = useState<View>('home')
  const [searchSubmitted, setSearchSubmitted] = useState(false)
  const [itinerarySearchOpen, setItinerarySearchOpen] = useState(false)
  const [focusResultsHeading, setFocusResultsHeading] = useState(false)
  const itineraryHeadingRef = useRef<HTMLHeadingElement | null>(null)
  const [keywordQuery, setKeywordQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(0)
  const swipeStartX = useRef<number | null>(null)
  const [showMorePairs, setShowMorePairs] = useState(false)
  const [spots, setSpots] = useState<Spot[]>(readSpots)
  const [spotStorageError, setSpotStorageError] = useState(false)
  const [favorites, setFavorites] = useState<string[]>(readFavorites)
  const [visitRecords, setVisitRecords] = useState<VisitRecord[]>(readVisitRecords)
  const [itineraryResult, setItineraryResult] = useState<ItineraryCalculation | null>(null)
  const [initialScreen] = useState<AppScreen>(() => ({ view, searchSubmitted, selectedId, itinerarySearchOpen, scrollY: window.scrollY }))
  const lastHistoryScreenKey = useRef(appScreenKey(initialScreen))

  useEffect(() => {
    const currentState = window.history.state
    const preservedState = typeof currentState === 'object' && currentState !== null ? currentState : {}
    window.history.replaceState({ ...preservedState, yamaguchiPlusOne: initialScreen }, '')

    function restoreScreen(event: PopStateEvent) {
      const previousScreen = readAppScreen(event.state)
      if (!previousScreen) return

      lastHistoryScreenKey.current = appScreenKey(previousScreen)
      setView(previousScreen.view)
      setSearchSubmitted(previousScreen.searchSubmitted)
      setSelectedId(previousScreen.selectedId)
      setItinerarySearchOpen(previousScreen.itinerarySearchOpen)
      setSelectedPhotoIndex(0)
      setShowMorePairs(false)
      window.requestAnimationFrame(() => {
        window.scrollTo(0, previousScreen.scrollY)
        if (previousScreen.itinerarySearchOpen) itineraryHeadingRef.current?.focus({ preventScroll: true })
      })
    }

    window.addEventListener('popstate', restoreScreen)
    return () => window.removeEventListener('popstate', restoreScreen)
  }, [initialScreen])

  useEffect(() => {
    const nextScreen: AppScreen = { view, searchSubmitted, selectedId, itinerarySearchOpen, scrollY: window.scrollY }
    const nextKey = appScreenKey(nextScreen)
    if (nextKey === lastHistoryScreenKey.current) return

    const currentState = window.history.state
    const preservedState = typeof currentState === 'object' && currentState !== null ? currentState : {}
    window.history.pushState({ ...preservedState, yamaguchiPlusOne: nextScreen }, '')
    lastHistoryScreenKey.current = nextKey
  }, [view, searchSubmitted, selectedId, itinerarySearchOpen])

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
    window.localStorage.setItem(visitStorageKey, JSON.stringify(visitRecords))
  }, [visitRecords])

  const selectedSpot = spots.find((spot) => spot.id === selectedId) ?? null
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
      const firstScore = (genre !== '指定なし' && first.genre === genre ? 40 : 0) + (first.localPick ? 15 : 0)
      const secondScore = (genre !== '指定なし' && second.genre === genre ? 40 : 0) + (second.localPick ? 15 : 0)
      return secondScore - firstScore || first.name.localeCompare(second.name, 'ja')
    })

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
    setFavorites((current) => current.includes(spotId)
      ? current.filter((id) => id !== spotId)
      : [...current, spotId])
  }

  function toggleVisitRecord(spotId: string) {
    setVisitRecords((current) => current.some((record) => record.spotId === spotId)
      ? current.filter((record) => record.spotId !== spotId)
      : [{ spotId, visitedAt: new Date().toISOString() }, ...current])
  }

  function openSpot(spotId: string) {
    setSelectedId(spotId)
    setSelectedPhotoIndex(0)
    setShowMorePairs(false)
  }

  function rememberCurrentScrollPosition() {
    const currentState = window.history.state
    const currentScreen = readAppScreen(currentState)
    if (!currentScreen) return
    const preservedState = typeof currentState === 'object' && currentState !== null ? currentState : {}
    window.history.replaceState({
      ...preservedState,
      yamaguchiPlusOne: { ...currentScreen, scrollY: window.scrollY },
    }, '')
  }

  function changeSpotPhoto(direction: number) {
    if (selectedPhotos.length < 2) return
    setSelectedPhotoIndex((current) => (current + direction + selectedPhotos.length) % selectedPhotos.length)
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

  return (
    <div className="app-shell">
      <header className={view === 'home' && !selectedSpot ? 'topbar home-topbar' : 'topbar'}>
        <a className="topbar-brand" href="#top" onClick={(event) => { event.preventDefault(); setView('home'); setItinerarySearchOpen(false); setSelectedId(null) }}>
          やまぐち<span className="brand-plus">＋</span>1<small>（仮称）</small>
        </a>
        <nav className="main-nav" aria-label="メインメニュー">
          <button className={view === 'home' ? 'nav-button active' : 'nav-button'} aria-current={view === 'home' ? 'page' : undefined} onClick={() => { setView('home'); setItinerarySearchOpen(false); setSelectedId(null) }}>
            <House size={17} /> ホーム
          </button>
          <button className={view === 'spots' ? 'nav-button active' : 'nav-button'} aria-current={view === 'spots' ? 'page' : undefined} onClick={() => { setView('spots'); setSearchSubmitted(false); setSelectedId(null) }}>
            <Search size={17} /> スポット
          </button>
          <button className={view === 'favorites' ? 'nav-button active' : 'nav-button'} aria-current={view === 'favorites' ? 'page' : undefined} onClick={() => { setView('favorites'); setSelectedId(null) }}>
            <Heart size={17} /> お気に入り <span className="nav-count">{favorites.length}</span>
          </button>
          <button className={view === 'mypage' || view === 'manage' ? 'nav-button active' : 'nav-button'} aria-current={view === 'mypage' || view === 'manage' ? 'page' : undefined} onClick={() => { setView('mypage'); setSelectedId(null) }}>
            <UserRound size={17} /> マイページ
          </button>
        </nav>
      </header>

      <main id="top" className={view === 'home' && !selectedSpot ? 'main-layout home-main' : 'main-layout'}>
        {view === 'home' && !selectedSpot && !itinerarySearchOpen && (
          <section className="home-panel" aria-labelledby="home-title">
            <div className="home-heading">
              <h1 id="home-title">山口の旅に、もう1か所。</h1>
              <p className="home-intro">あなたにぴったりの寄り道を。</p>
            </div>
            <div className="home-photo">
              {spots[0]?.image && <img src={spots[0].image} alt="" />}
              <span>写真はイメージです</span>
            </div>
            <div className="home-planner">
              <div className="home-form" aria-label="お出かけ条件">
                <div className="route-card-with-swap">
                <div className="route-select-card" role="group" aria-label="出発地と最終目的地">
                  <label className="route-stop-field" htmlFor="home-origin">
                    <span className="route-stop-icon"><Circle size={21} aria-hidden="true" /></span>
                    <span className="route-stop-copy"><span className="route-stop-label">出発地</span>
                      <select id="home-origin" value={originLocationId} onChange={(event) => { const location = registeredLocations.find((item) => item.id === event.target.value); if (location) { setOriginLocationId(location.id); setOrigin(location.name); setItineraryResult(null) } }}>
                        {registeredLocations.map((location) => <option key={location.id} value={location.id}>{location.name}</option>)}
                      </select>
                    </span>
                    <ChevronDown className="route-stop-chevron" size={20} aria-hidden="true" />
                  </label>
                  <label className="route-stop-field" htmlFor="home-destination">
                    <span className="route-stop-icon"><MapPin size={21} aria-hidden="true" /></span>
                    <span className="route-stop-copy"><span className="route-stop-label">最終目的地</span>
                      <select id="home-destination" value={destinationLocationId} onChange={(event) => { const location = registeredLocations.find((item) => item.id === event.target.value); if (location) { setDestinationLocationId(location.id); if (location.areaCity) setCity(location.areaCity); setItineraryResult(null) } }}>
                        {registeredLocations.map((location) => <option key={location.id} value={location.id}>{location.name}</option>)}
                      </select>
                    </span>
                    <ChevronDown className="route-stop-chevron" size={20} aria-hidden="true" />
                  </label>
                </div>
                <button className="route-swap-button" type="button" aria-label="出発地と最終目的地を入れ替え" title="出発地と最終目的地を入れ替え" onClick={() => {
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
                    <details className="airport-time-settings">
                      <summary><span>空港利用時の時間設定</span><span className="airport-time-summary-end"><small>任意・試作用</small><ChevronDown className="airport-time-chevron airport-time-chevron-closed" size={18} aria-hidden="true" /><ChevronUp className="airport-time-chevron airport-time-chevron-open" size={18} aria-hidden="true" /></span></summary>
                      <div className="airport-time-options">
                        {originIsAirport && (
                          <div className="airport-time-option">
                            <label className="airport-time-toggle"><input type="checkbox" checked={includeArrivalPreparation} onChange={(event) => { setIncludeArrivalPreparation(event.target.checked); setItineraryResult(null) }} /><span>到着後の準備時間を加算</span></label>
                            {includeArrivalPreparation && <label className="airport-time-input" htmlFor="arrival-preparation-minutes">準備時間（分）<input id="arrival-preparation-minutes" type="number" min="0" step="1" value={arrivalPreparationMinutes} onChange={(event) => { setArrivalPreparationMinutes(nonNegativeMinutesFromInput(event.target.value)); setItineraryResult(null) }} /></label>}
                          </div>
                        )}
                        {destinationIsAirport && (
                          <>
                            <div className="airport-time-option">
                              <label className="airport-time-toggle"><input type="checkbox" checked={includeBoardingPreparation} onChange={(event) => { setIncludeBoardingPreparation(event.target.checked); setItineraryResult(null) }} /><span>搭乗準備時間を加算</span></label>
                              {includeBoardingPreparation && <label className="airport-time-input" htmlFor="boarding-preparation-minutes">準備時間（分）<input id="boarding-preparation-minutes" type="number" min="0" step="1" value={boardingPreparationMinutes} onChange={(event) => { setBoardingPreparationMinutes(nonNegativeMinutesFromInput(event.target.value)); setItineraryResult(null) }} /></label>}
                            </div>
                            <div className="airport-time-option">
                              <label className="airport-time-toggle"><input type="checkbox" checked={includeRentalCarReturn} onChange={(event) => { setIncludeRentalCarReturn(event.target.checked); setItineraryResult(null) }} /><span>レンタカー返却時間を加算</span></label>
                              {includeRentalCarReturn && <label className="airport-time-input" htmlFor="rental-return-minutes">返却時間（分）<input id="rental-return-minutes" type="number" min="0" step="1" value={rentalCarReturnMinutes} onChange={(event) => { setRentalCarReturnMinutes(nonNegativeMinutesFromInput(event.target.value)); setItineraryResult(null) }} /></label>}
                            </div>
                          </>
                        )}
                        <p className="airport-time-disclaimer">初期値は公式案内に基づく確定値ではありません。実際の便・施設の案内を確認してください。</p>
                      </div>
                    </details>
                    <p className="airport-budget-hint">使える時間は空港関連時間を含む全体の時間枠です。設定した空港時間を行程に一度加算して候補を判定します。</p>
                  </div>
                )}
                <div className="home-settings-row">
                  <label className="home-field home-setting-field" htmlFor="home-duration"><span><Timer size={18} /> 使える時間</span>
                  <select id="home-duration" value={duration} onChange={(event) => { setDuration(Number(event.target.value)); setItineraryResult(null) }}>
                    {durationOptions.map((minutes) => <option key={minutes} value={minutes}>{minutes < 60 ? `${minutes}分ほど` : `${minutes / 60}時間ほど`}</option>)}
                  </select>
                  </label>
                  <label className="home-field home-setting-field" htmlFor="home-reserve"><span><Timer size={18} /> 予備時間</span>
                    <select id="home-reserve" value={reserveMinutes} onChange={(event) => { setReserveMinutes(Number(event.target.value)); setItineraryResult(null) }}>
                      {reserveMinuteChoices.map((minutes) => <option key={minutes} value={minutes}>{minutes}分{minutes === defaultReserveMinutes ? '（標準・暫定）' : ''}</option>)}
                    </select>
                  </label>
                </div>
                <details className="support-condition-settings">
                  <summary>
                    <span>旅のサポート条件</span>
                    <span className="support-condition-summary-end">{selectedFacilityCount > 0 ? `${selectedFacilityCount}件選択中` : '任意'}<ChevronDown className="support-condition-chevron-closed" size={18} aria-hidden="true" /><ChevronUp className="support-condition-chevron-open" size={18} aria-hidden="true" /></span>
                  </summary>
                  <p className="support-condition-note">選んだ条件はすべて満たす必要があります。未確認の情報は条件に適合しません。設備情報は実際の利用可否を保証するものではありません。</p>
                  {(['support', 'barrier'] as const).map((group) => (
                    <fieldset className="support-condition-group" key={group}>
                      <legend>{group === 'support' ? '必要な設備' : '避けたい障壁'}</legend>
                      <div className="support-condition-options">
                        {facilityDefinitions.filter((item) => item.group === group).map(({ key, label }) => {
                          const selected = facilityRequirements.includes(key)
                          const optionLabel = group === 'barrier' ? `${label}を避ける` : label
                          return <button className={selected ? 'support-condition-choice selected' : 'support-condition-choice'} key={key} type="button" aria-pressed={selected} onClick={() => toggleFacilityRequirement(key)}><span className="support-condition-check"><Check size={14} aria-hidden="true" /></span>{optionLabel}</button>
                        })}
                      </div>
                    </fieldset>
                  ))}
                  <div className="support-condition-footer"><span>選択中：{selectedFacilityCount}件</span><button type="button" className="support-condition-clear" disabled={selectedFacilityCount === 0} onClick={() => { setFacilityRequirements([]); setItineraryResult(null) }}>すべて解除</button></div>
                </details>
                <div className="home-pace-field">
                  <div className="home-pace-heading"><span><Compass size={17} aria-hidden="true" /> 旅行ペース</span><small>試作版・暫定設定</small></div>
                  <div className="travel-pace-options" role="group" aria-label="旅行ペース">
                    {travelPaceOptions.map(({ value, label, Icon }) => (
                      <button
                        key={value}
                        className={travelPace === value ? 'travel-pace-choice selected' : 'travel-pace-choice'}
                        type="button"
                        aria-pressed={travelPace === value}
                        aria-label={`${label}、推奨滞在時間${stayAdjustmentPercentByPace[value]}パーセント、予備時間${reserveMinutesByPace[value]}分`}
                        onClick={() => { if (travelPace !== value) setReserveMinutes(reserveMinutesByPace[value]); setTravelPace(value as TravelPace); setItineraryResult(null) }}
                      >
                        <Icon size={19} aria-hidden="true" />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>
                  <p className="home-pace-note">滞在時間と予備時間は試作用の暫定設定です。予備時間は変更できます。</p>
                </div>
                <div className="home-field transport-field">
                  <span id="home-transport-label"><Compass size={18} /> 移動手段</span>
                  <div className="transport-options" role="radiogroup" aria-labelledby="home-transport-label">
                    {transportModeOptions.map(({ value, label, Icon }) => (
                      <button
                        key={value}
                        className={transportMode === value ? 'transport-choice selected' : 'transport-choice'}
                        type="button"
                        role="radio"
                        aria-checked={transportMode === value}
                        onClick={() => { setTransportMode(value as TransportMode); setItineraryResult(null) }}
                      >
                        <Icon size={23} aria-hidden="true" />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <p className="home-planner-note">移動時間と空港関連時間は試作用の仮値です。実際の手続き時間を確認してください。搭乗に間に合うことは保証しません。</p>
                <button className="home-search-card" type="button" onClick={() => { setItineraryResult(calculateItineraries({ spots, originId: originLocationId, destinationId: destinationLocationId, availableMinutes: duration, reserveMinutes, mode: transportMode, pace: travelPace, airportTimes: { arrivalPreparationMinutes: includeArrivalPreparation ? arrivalPreparationMinutes : 0, boardingPreparationMinutes: includeBoardingPreparation ? boardingPreparationMinutes : 0, rentalCarReturnMinutes: includeRentalCarReturn ? rentalCarReturnMinutes : 0 }, facilityRequirements })); setSearchSubmitted(true); setFocusResultsHeading(true); setItinerarySearchOpen(true) }}>
                  <span className="home-search-icon"><Search size={21} /></span>
                  <span><strong>おすすめスポットを探す</strong><small>移動・滞在・予備時間で絞り込みます</small></span>
                  <ArrowRight size={19} />
                </button>
              </div>
            </div>
          </section>
        )}
        {view === 'home' && itinerarySearchOpen && itineraryResult && (
          <section className="home-results-panel itinerary-screen" aria-live="polite" aria-labelledby="itinerary-results-title">
            <div className="itinerary-screen-header">
              <button className="itinerary-back-button" type="button" onClick={() => window.history.back()}><ArrowLeft size={19} />戻る</button>
              <h1 id="itinerary-results-title" ref={itineraryHeadingRef} tabIndex={-1}>検索結果</h1>
            </div>
            <div className="itinerary-summary">
              <p className="itinerary-route">{origin} → {registeredLocations.find((location) => location.id === destinationLocationId)?.name ?? '最終目的地'} ・ {transportModeOptions.find((option) => option.value === transportMode)?.label} ・ {duration}分</p>
              <p className="itinerary-summary-time">旅行ペース：{travelPaceLabels[travelPace]} <span aria-hidden="true">・</span> 使える時間 {duration}分 <span aria-hidden="true">・</span> 予備時間 {reserveMinutes}分</p>
              {facilityRequirements.length > 0 && <div className="itinerary-facility-summary"><strong>旅のサポート条件</strong><div>{facilityRequirements.map((key) => { const definition = facilityDefinitions.find((item) => item.key === key); return definition ? <span key={key}>{definition.group === 'barrier' ? `${definition.label}を避ける` : definition.label}</span> : null })}</div><small>選択条件はすべて必須です。設備情報は実際の利用可否を保証するものではありません。</small></div>}
              {itineraryResult.airportTimeBreakdown.totalMinutes > 0 && (
                <div className="airport-result-breakdown" aria-label={`空港関連時間の合計${itineraryResult.airportTimeBreakdown.totalMinutes}分`}>
                  {itineraryResult.airportTimeBreakdown.arrivalPreparationMinutes > 0 && <span>到着後の準備 {itineraryResult.airportTimeBreakdown.arrivalPreparationMinutes}分</span>}
                  {itineraryResult.airportTimeBreakdown.boardingPreparationMinutes > 0 && <span>搭乗準備 {itineraryResult.airportTimeBreakdown.boardingPreparationMinutes}分</span>}
                  {itineraryResult.airportTimeBreakdown.rentalCarReturnMinutes > 0 && <span>レンタカー返却 {itineraryResult.airportTimeBreakdown.rentalCarReturnMinutes}分</span>}
                  <strong>空港関連 合計 {itineraryResult.airportTimeBreakdown.totalMinutes}分</strong>
                </div>
              )}
              <button className="itinerary-change-button" type="button" onClick={() => window.history.back()}>条件変更</button>
            </div>
            <div className="home-results-heading">
              <h2>立ち寄り候補</h2>
              <span aria-label={`候補${itineraryResult.suggestions.length}件`}>{itineraryResult.suggestions.length}件</span>
            </div>
            <p className="estimate-disclaimer">旅行ペース・予備時間・空港関連時間は試作用の暫定設定です。移動時間は未実測の仮登録値（公式経路未確認）です。空港時間は公式案内に基づく確定値ではなく、航空便への搭乗に間に合うことを保証しません。</p>
            {itineraryResult.suggestions.length ? (
              <>
                {facilityRequirements.length > 0 && <div className="itinerary-filter-diagnostics" aria-label="候補にならなかったスポットの理由">
                  {itineraryResult.routesMissing > 0 && <p><strong>経路未登録：</strong>{itineraryResult.routesMissing}件は選択した経路の移動時間がありません。</p>}
                  {itineraryResult.routesOverTime > 0 && <p><strong>時間超過：</strong>{itineraryResult.routesOverTime}件は利用可能時間を超えています。</p>}
                  {itineraryResult.facilityMismatch > 0 && <p><strong>設備条件不一致：</strong>{itineraryResult.facilityMismatch}件は選択条件を満たしません。</p>}
                  {itineraryResult.facilityUnconfirmed > 0 && <p><strong>設備情報未確認：</strong>{itineraryResult.facilityUnconfirmed}件は必要な設備・障壁の状態を確認できていません。</p>}
                </div>}
                <div className="spot-grid itinerary-grid">
                  {itineraryResult.suggestions.map((suggestion, index) => (
                    <SpotCard
                      key={suggestion.spot.id}
                      spot={suggestion.spot}
                      index={index}
                      favorite={favorites.includes(suggestion.spot.id)}
                      genre="指定なし"
                      itinerary={suggestion}
                      onFavorite={toggleFavorite}
                      onOpen={(spotId) => { rememberCurrentScrollPosition(); setView('spots'); setSearchSubmitted(true); openSpot(spotId) }}
                    />
                  ))}
                </div>
              </>
            ) : (
              <div className="itinerary-empty">
                <h3>{itineraryResult.routesAvailable === 0
                  ? itineraryResult.routesMissing > 0 ? 'この経路の移動時間は未登録です' : '観光スポットがありません'
                  : facilityRequirements.length > 0 && (itineraryResult.facilityMismatch > 0 || itineraryResult.facilityUnconfirmed > 0) ? '選択したサポート条件に合う候補がありません'
                  : '使える時間内の候補がありません'}</h3>
                <p>{itineraryResult.routesAvailable === 0
                  ? itineraryResult.routesMissing > 0
                    ? `「${transportModeOptions.find((option) => option.value === transportMode)?.label}」は現在、選択した経路の移動時間データがありません。別の地点・移動手段を選んでください。`
                    : 'スポット情報を追加すると、ここに候補が表示されます。'
                  : facilityRequirements.length > 0 && (itineraryResult.facilityMismatch > 0 || itineraryResult.facilityUnconfirmed > 0)
                    ? '必要な設備は「あり」、避けたい障壁は「なし」と確認されたスポットだけが適合します。条件は自動で緩和しません。'
                    : '登録済み経路の候補はありますが、移動・滞在・予備時間の合計が使える時間を超えています。時間や地点を変更してください。'}</p>
                <div className="itinerary-filter-diagnostics" aria-label="候補を除外した理由">
                  {itineraryResult.routesMissing > 0 && <p><strong>経路未登録：</strong>{itineraryResult.routesMissing}件は選択した経路の移動時間がありません。</p>}
                  {itineraryResult.routesOverTime > 0 && <p><strong>時間超過：</strong>{itineraryResult.routesOverTime}件は利用可能時間を超えています。</p>}
                  {facilityRequirements.length > 0 && itineraryResult.facilityMismatch > 0 && <p><strong>設備条件不一致：</strong>{itineraryResult.facilityMismatch}件は選択条件を満たしません。</p>}
                  {facilityRequirements.length > 0 && itineraryResult.facilityUnconfirmed > 0 && <p><strong>設備情報未確認：</strong>{itineraryResult.facilityUnconfirmed}件は必要な設備・障壁の状態を確認できていません。</p>}
                </div>
              </div>
            )}
          </section>
        )}
        {view === 'spots' && !selectedSpot && (
        <section className="filter-panel" aria-labelledby="search-title">
          <div className="search-panel-heading">
            <div>
              <p className="eyebrow muted-eyebrow">スポット検索</p>
              <h1 id="search-title">行きたいスポットを探す</h1>
            </div>
            <span className="planner-mark" aria-hidden="true"><Search size={23} /></span>
          </div>

          <div className="keyword-field">
            <label htmlFor="keyword-input"><Search size={16} /> キーワード検索</label>
            <input id="keyword-input" value={keywordQuery} onChange={(event) => setKeywordQuery(event.target.value)} placeholder="例：ドライブ, カフェ, 温泉, 海鮮" />
          </div>

          <label className="spot-area-filter" htmlFor="spot-area-select"><span><MapPin size={17} /> エリア</span>
            <select id="spot-area-select" value={spotArea} onChange={(event) => setSpotArea(event.target.value as CityId | 'all')}>
              <option value="all">すべてのエリア</option>
              {Object.entries(cityNames).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>

          <fieldset className="genre-fieldset">
            <legend>検索条件を追加 <span>興味のあるジャンル</span></legend>
            <div className="genre-options">
              {genres.map((item) => {
                const Icon = item === '歴史・文化' ? Landmark : item === '自然' ? Leaf : item === '温泉' ? Waves : item === 'グルメ' ? UtensilsCrossed : Compass
                return (
                  <button key={item} type="button" className={genre === item ? 'genre-choice selected' : 'genre-choice'} onClick={() => setGenre(item)} aria-pressed={genre === item}>
                    <span className="genre-icon"><Icon size={19} /></span>
                    <span>{item === '指定なし' ? 'おまかせ' : item}</span>
                  </button>
                )
              })}
            </div>
          </fieldset>

          <p className="search-footnote">検索条件を選ぶと一覧が更新されます。営業時間・料金はお出かけ前に公式情報をご確認ください。</p>
        </section>
        )}

        {view !== 'home' && (
        <section className="content-panel" aria-live="polite">
          <div className={view === 'mypage' ? 'section-heading my-page-heading' : 'section-heading'}>
            <div>
              <p className="eyebrow muted-eyebrow">{view === 'spots' ? 'スポット検索' : view === 'favorites' ? '保存したスポット' : view === 'mypage' ? 'マイページ' : view === 'manage' ? 'スポット管理' : 'おすすめ'}</p>
              <h2>{selectedSpot ? 'スポット詳細' : view === 'spots' ? '観光スポット' : view === 'favorites' ? 'お気に入り' : view === 'mypage' ? 'マイページ' : view === 'manage' ? 'スポット管理' : `${cityNames[city]}のおすすめ`}</h2>
            </div>
            {selectedSpot ? (
              <button className="text-button back-button" onClick={() => window.history.back()}><ArrowLeft size={16} /> 一覧に戻る</button>
            ) : view !== 'mypage' && view !== 'manage' && (
              <span className="result-count">{visibleSpots.length}<span> 件</span></span>
            )}
          </div>

          {view === 'manage' ? (
            <SpotManager
              spots={spots}
              favorites={favorites}
              visits={visitRecords}
              storageError={spotStorageError}
              onSaveSpot={saveSpot}
              onDeleteSpot={deleteSpot}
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
              onOpenFavorites={() => setView('favorites')}
              onOpenSpotManager={() => { setView('manage'); setSelectedId(null) }}
              spots={spots}
              visitRecords={visitRecords}
              onOpenSpot={(spotId) => { setView('spots'); setSearchSubmitted(true); openSpot(spotId) }}
              onRemoveVisit={toggleVisitRecord}
            />
          ) : selectedSpot ? (
            <article className="detail-view">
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
                <img src={displayedPhoto} alt={`${selectedSpot.name}の写真 ${selectedPhotoIndex + 1}`} onError={(event) => { event.currentTarget.style.visibility = 'hidden' }} />
                <span className="image-label">イメージ写真</span>
                {selectedPhotos.length > 1 && (
                  <>
                    <button className="gallery-arrow gallery-previous" type="button" aria-label="前の写真" onClick={() => changeSpotPhoto(-1)}><ChevronLeft size={20} /></button>
                    <button className="gallery-arrow gallery-next" type="button" aria-label="次の写真" onClick={() => changeSpotPhoto(1)}><ChevronRight size={20} /></button>
                    <span className="gallery-count">{selectedPhotoIndex + 1} / {selectedPhotos.length}</span>
                  </>
                )}
                <button className={favorites.includes(selectedSpot.id) ? 'favorite-button is-favorite' : 'favorite-button'} aria-label={favorites.includes(selectedSpot.id) ? 'お気に入りを解除' : 'お気に入りに追加'} title={favorites.includes(selectedSpot.id) ? 'お気に入りを解除' : 'お気に入りに追加'} onClick={() => toggleFavorite(selectedSpot.id)}>
                  <Heart size={19} fill={favorites.includes(selectedSpot.id) ? 'currentColor' : 'none'} />
                </button>
              </div>
              {selectedPhotos.length > 1 && (
                <div className="detail-gallery-thumbnails" aria-label="写真一覧">
                  {selectedPhotos.map((photo, index) => (
                    <button className={index === selectedPhotoIndex ? 'gallery-thumbnail active' : 'gallery-thumbnail'} type="button" key={`${selectedSpot.id}-photo-${index}`} aria-label={`写真 ${index + 1} を表示`} aria-pressed={index === selectedPhotoIndex} onClick={() => setSelectedPhotoIndex(index)}>
                      <img src={photo} alt="" onError={(event) => { event.currentTarget.style.visibility = 'hidden' }} />
                    </button>
                  ))}
                </div>
              )}
              <div className="detail-copy">
                <div className="spot-meta"><span>{selectedSpot.cityName}</span><span>{selectedSpot.genre}</span><span><Timer size={14} /> 約{selectedSpot.stayMinutes}分</span></div>
                <h3>{selectedSpot.name}</h3>
                <p className="detail-description">{selectedSpot.summary}</p>
                {(selectedSpot.openingHours || selectedSpot.closedDays || selectedSpot.price || selectedSpot.address) && (
                  <dl className="spot-info">
                    {[
                      ['営業時間', selectedSpot.openingHours],
                      ['休業日', selectedSpot.closedDays],
                      ['料金・予算', selectedSpot.price],
                      ['住所', selectedSpot.address],
                    ].filter((item): item is [string, string] => Boolean(item[1])).map(([label, value]) => (
                      <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
                    ))}
                  </dl>
                )}
                {(() => {
                  const facilityInfo = normalizeFacilityInfo(selectedSpot.facilityInfo)
                  const present = facilityDefinitions.filter(({ key, group }) => group === 'support' && facilityInfo[key].status === 'present')
                  const barriers = facilityDefinitions.filter(({ key, group }) => group === 'barrier' && facilityInfo[key].status === 'present')
                  const unconfirmedCount = facilityDefinitions.filter(({ key }) => facilityInfo[key].status === 'unconfirmed').length
                  const allUnconfirmed = unconfirmedCount === facilityDefinitions.length
                  return (
                    <section className="facility-detail" aria-labelledby="facility-detail-title">
                      <h4 id="facility-detail-title">設備・バリアフリー情報</h4>
                      {allUnconfirmed ? (
                        <p className="facility-unconfirmed-message"><CircleHelp size={17} aria-hidden="true" />設備・バリアフリー情報は現在確認中です</p>
                      ) : present.length ? (
                        <div className="facility-positive-grid" aria-label="ありと確認された設備">
                          {present.map(({ key, label }) => {
                            const Icon = key === 'nursingRoom' || key === 'diaperChanging' || key === 'strollerAccess' ? Baby : key === 'wheelchairParking' ? ParkingCircle : Check
                            return <div className="facility-positive-item" key={key}><Icon size={18} aria-hidden="true" /><span>{label}</span></div>
                          })}
                        </div>
                      ) : <p className="facility-none-positive">「あり」と確認された設備はありません。</p>}
                      {barriers.length > 0 && <p className="facility-barrier-warning"><TriangleAlert size={18} aria-hidden="true" /><span><strong>移動上の注意：</strong>{barriers.map(({ label }) => label).join('・')}があります。</span></p>}
                      {facilityInfo.notes.trim() && <p className="facility-notes"><TriangleAlert size={17} aria-hidden="true" /><span><strong>安全・利用上の補足：</strong>{facilityInfo.notes}</span></p>}
                      {unconfirmedCount > 0 && !allUnconfirmed && <p className="facility-unknown-note"><CircleHelp size={15} aria-hidden="true" />未確認の項目があります。詳細で状態をご確認ください。</p>}
                      <details className="facility-more-details">
                        <summary><span>詳しい設備情報を見る（13項目）</span><ChevronDown className="facility-chevron-closed" size={18} aria-hidden="true" /><ChevronUp className="facility-chevron-open" size={18} aria-hidden="true" /></summary>
                        <p className="facility-detail-note">「未確認」は情報が確認できていない状態です。段差・階段・急な坂道は障壁の有無を示します。</p>
                        {(['support', 'barrier'] as const).map((group) => (
                          <div className="facility-detail-group" key={group}>
                            <h5>{group === 'support' ? '設備・対応' : '移動上の障壁'}</h5>
                            <div className="facility-detail-list">
                              {facilityDefinitions.filter((definition) => definition.group === group).map(({ key, label }) => {
                                const entry = facilityInfo[key]
                                const Icon = entry.status === 'present' ? Check : entry.status === 'absent' ? X : CircleHelp
                                return <div className="facility-detail-item" key={key}><span className="facility-detail-label">{label}</span><span className={`facility-status is-${entry.status}`}><Icon size={15} aria-hidden="true" />{facilityStatusLabels[entry.status]}</span>{(entry.source || entry.checkedAt) && <small className="facility-source">{entry.source && `情報源：${entry.source}`}{entry.source && entry.checkedAt ? ' ・ ' : ''}{entry.checkedAt && `確認日：${entry.checkedAt}`}</small>}</div>
                              })}
                            </div>
                          </div>
                        ))}
                        {facilityInfo.notes.trim() && <p className="facility-notes facility-notes-expanded">補足事項：{facilityInfo.notes}</p>}
                      </details>
                    </section>
                  )
                })()}
                <p className="verification-note">
                  {selectedSpot.infoSource ? `情報元: ${selectedSpot.infoSource}。` : ''}
                  資料記載の情報です。営業時間・料金・所在地は変更される場合があるため、訪問前に公式情報をご確認ください。
                </p>
                <button className={visitRecords.some((record) => record.spotId === selectedSpot.id) ? 'visit-button is-visited' : 'visit-button'} onClick={() => toggleVisitRecord(selectedSpot.id)}>
                  <Check size={16} />
                  {visitRecords.some((record) => record.spotId === selectedSpot.id) ? '訪問記録を取り消す' : '訪問済みにする'}
                </button>
                <a className="map-link" href={mapUrl(selectedSpot)} target="_blank" rel="noreferrer">
                  <MapPin size={17} /> 行き方を地図で確認 <ExternalLink size={15} />
                </a>
              </div>

              <div className="related-section">
                <div className="related-heading">
                  <div><h3>もう1か所の候補</h3></div>
                  <Sparkles size={20} className="sparkle-icon" />
                </div>
                <p className="related-note">組み合わせ候補です。移動手段・所要時間は経路検索でご確認ください。</p>
                {displayedRelatedSpots.length ? (
                  <div className="related-list">
                    {displayedRelatedSpots.map((spot) => <SpotRow key={spot.id} spot={spot} onOpen={openSpot} />)}
                  </div>
                ) : <p className="empty-related">候補を準備中です。</p>}
                {relatedSpots.length > 3 && <button className="text-button more-button" onClick={() => setShowMorePairs((current) => !current)}>{showMorePairs ? '閉じる' : 'もっと見る'} <ArrowRight size={15} /></button>}
              </div>
            </article>
          ) : visibleSpots.length ? (
            <>
              <p className="results-caption">条件に合う場所から、立ち寄り先を選びましょう。</p>
              <div className="spot-grid">
                {visibleSpots.map((spot, index) => (
                  <SpotCard key={spot.id} spot={spot} index={index} favorite={favorites.includes(spot.id)} genre={genre} onFavorite={toggleFavorite} onOpen={openSpot} />
                ))}
              </div>
            </>
          ) : (
            <div className="empty-state">
              <div className="empty-icon"><Compass size={25} /></div>
              <h3>{view === 'favorites' ? 'お気に入りはまだありません' : '条件に合うスポットがありません'}</h3>
              <p>{view === 'favorites' ? '気になるスポットのハートを押して保存できます。' : '検索条件を変更して、もう一度探してみてください。'}</p>
              {view === 'favorites' ? (
                <button className="text-button" onClick={() => { setView('spots'); setSearchSubmitted(false) }}>スポットを探す <ArrowRight size={16} /></button>
              ) : <button className="text-button" onClick={() => { setSpotArea('all'); setGenre('指定なし'); setKeywordQuery('') }}>検索条件をクリア</button>}
            </div>
          )}

          <footer className="content-footer"><span>やまぐち＋1</span><span>移動のきっかけを、もうひとつ。</span></footer>
        </section>
        )}
      </main>
      <nav className="mobile-tabbar" aria-label="ページ">
        <button className={view === 'home' ? 'mobile-tab active' : 'mobile-tab'} aria-current={view === 'home' ? 'page' : undefined} onClick={() => { setView('home'); setItinerarySearchOpen(false); setSelectedId(null) }}>
          <House size={19} /> ホーム
        </button>
        <button className={view === 'spots' ? 'mobile-tab active' : 'mobile-tab'} aria-current={view === 'spots' ? 'page' : undefined} onClick={() => { setView('spots'); setSearchSubmitted(false); setSelectedId(null) }}>
          <Search size={19} /> スポット
        </button>
        <button className={view === 'favorites' ? 'mobile-tab active' : 'mobile-tab'} aria-current={view === 'favorites' ? 'page' : undefined} onClick={() => { setView('favorites'); setSelectedId(null) }}>
          <Heart size={19} /> <span className="mobile-tab-label">お気に入り <span className="tab-badge">{favorites.length}</span></span>
        </button>
        <button className={view === 'mypage' || view === 'manage' ? 'mobile-tab active' : 'mobile-tab'} aria-current={view === 'mypage' || view === 'manage' ? 'page' : undefined} onClick={() => { setView('mypage'); setSelectedId(null) }}>
          <UserRound size={19} /> マイページ
        </button>
      </nav>
    </div>
  )
}

function MyPageView({ origin, cityName, duration, genre, favoriteCount, onOpenFavorites, onOpenSpotManager, spots, visitRecords, onOpenSpot, onRemoveVisit }: { origin: string; cityName: string; duration: number; genre: Genre | '指定なし'; favoriteCount: number; onOpenFavorites: () => void; onOpenSpotManager: () => void; spots: Spot[]; visitRecords: VisitRecord[]; onOpenSpot: (spotId: string) => void; onRemoveVisit: (spotId: string) => void }) {
  const durationLabel = duration < 60 ? `${duration}分ほど` : `${duration / 60}時間ほど`

  return (
    <div className="my-page">
      <section className="my-profile">
        <span className="profile-avatar"><UserRound size={24} /></span>
        <div>
          <h3>ゲスト</h3>
          <p>この端末で旅行記録を保存中</p>
        </div>
        <div className="my-profile-stats" aria-label="保存件数">
          <span><strong>{favoriteCount}</strong>お気に入り</span>
          <span><strong>{visitRecords.length}</strong>訪問記録</span>
        </div>
      </section>

      <button className="my-page-link" onClick={onOpenFavorites}>
        <span className="my-page-link-icon"><Heart size={19} /></span>
        <span className="my-page-link-copy"><strong>お気に入りスポット</strong><small>保存した場所を一覧で見る</small></span>
        <span className="my-page-favorite-count">{favoriteCount}</span>
        <ArrowRight size={17} />
      </button>

      <button className="my-page-link" onClick={onOpenSpotManager}>
        <span className="my-page-link-icon"><ListPlus size={19} /></span>
        <span className="my-page-link-copy"><strong>スポット管理</strong><small>スポットの追加・編集・削除</small></span>
        <span className="my-page-favorite-count">{spots.length}</span>
        <ArrowRight size={17} />
      </button>

      <section className="travel-records">
        <div className="settings-heading">
          <div><h3>旅行記録</h3></div>
          <span className="record-count">{visitRecords.length}</span>
        </div>
        {visitRecords.length ? (
          <div className="travel-record-list">
            {visitRecords.map((record) => {
              const spot = spots.find((item) => item.id === record.spotId)
              if (!spot) return null

              return (
                <article className="travel-record" key={record.spotId}>
                  <button className="travel-record-open" onClick={() => onOpenSpot(spot.id)}>
                    <span className="record-pin"><MapPin size={17} /></span>
                    <span className="travel-record-copy"><strong>{spot.name}</strong><small>{spot.cityName} ・ {spot.genre}</small></span>
                    <span className="travel-record-date">{formatVisitDate(record.visitedAt)}</span>
                  </button>
                  <button className="remove-record" aria-label={`${spot.name}の旅行記録を削除`} title="旅行記録を削除" onClick={() => onRemoveVisit(spot.id)}>
                    <Trash2 size={16} />
                  </button>
                </article>
              )
            })}
          </div>
        ) : (
          <p className="travel-record-empty">まだ旅行記録はありません。スポット詳細で「訪問済みにする」と記録できます。</p>
        )}
      </section>

      <section className="travel-settings">
        <div className="settings-heading">
          <div><h3>現在の検索条件</h3></div>
          <Compass size={20} />
        </div>
        <dl>
          <div><dt>出発地</dt><dd>{origin || '未設定'}</dd></div>
          <div><dt>訪問エリア</dt><dd>{cityName}</dd></div>
          <div><dt>使える時間</dt><dd>{durationLabel}</dd></div>
          <div><dt>ジャンル</dt><dd>{genre === '指定なし' ? 'おまかせ' : genre}</dd></div>
        </dl>
      </section>

      <p className="my-page-note">旅行記録とお気に入りはこのブラウザー内に保存されます。アカウント登録や端末間の同期には対応していません。</p>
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

function SpotManager({ spots, favorites, visits, storageError, onSaveSpot, onDeleteSpot, onRestoreData, onBack }: { spots: Spot[]; favorites: string[]; visits: VisitRecord[]; storageError: boolean; onSaveSpot: (spot: Spot) => boolean; onDeleteSpot: (spotId: string) => boolean; onRestoreData: (backup: BackupPreview['backup']) => { ok: boolean; rollbackSucceeded: boolean }; onBack: () => void }) {
  const [form, setForm] = useState<{ id: string | null; draft: SpotDraft } | null>(null)
  const [notice, setNotice] = useState('')
  const [restorePreview, setRestorePreview] = useState<BackupPreview | null>(null)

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

      <section className="manager-backup" aria-labelledby="manager-backup-title">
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

      <div className="managed-spots-list">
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

function SpotCard({ spot, index, favorite, genre, itinerary, onFavorite, onOpen }: { spot: Spot; index: number; favorite: boolean; genre: Genre | '指定なし'; itinerary?: ItinerarySuggestion; onFavorite: (id: string) => void; onOpen: (id: string) => void }) {
  const reason = genre !== '指定なし' && spot.genre === genre
    ? '選択ジャンルと一致'
    : spot.localPick ? '地域おすすめ（試作）' : 'エリア内の候補'

  return (
    <article className="spot-card" style={{ animationDelay: `${index * 70}ms` }}>
      <div className="spot-card-photo">
        <button className={`spot-image image-tone-${spot.imageTone}`} onClick={() => onOpen(spot.id)} aria-label={`${spot.name}の詳細を見る`}>
          <img src={spot.image} alt="" loading="lazy" onError={(event) => { event.currentTarget.style.visibility = 'hidden' }} />
          <span className="image-label">イメージ写真</span>
          <span className="image-city">{spot.cityName}</span>
        </button>
        <button className={favorite ? 'card-favorite is-favorite' : 'card-favorite'} onClick={() => onFavorite(spot.id)} aria-label={favorite ? 'お気に入りを解除' : 'お気に入りに追加'} title={favorite ? 'お気に入りを解除' : 'お気に入りに追加'}>
          <Heart size={18} fill={favorite ? 'currentColor' : 'none'} />
        </button>
      </div>
      <div className="card-copy">
        <div className="spot-meta"><span>{spot.genre}</span><span><Timer size={13} /> 約{itinerary?.stayMinutes ?? spot.stayMinutes}分</span></div>
        <p className="recommendation-reason"><Sparkles size={12} /> {reason}</p>
        <div className="card-title-row">
          <button className="spot-title" onClick={() => onOpen(spot.id)}>{spot.name}</button>
        </div>
        {itinerary && (
          <div className="itinerary-details">
            <div><span>出発地から</span><strong>{itinerary.outboundMinutes}分</strong></div>
            <div><span>滞在（{travelPaceLabels[itinerary.pace]}）</span><strong>{itinerary.stayMinutes}分</strong></div>
            <div><span>目的地まで</span><strong>{itinerary.returnMinutes}分</strong></div>
            <div><span>予備時間</span><strong>{itinerary.reserveMinutes}分</strong></div>
            {itinerary.airportTimeBreakdown.arrivalPreparationMinutes > 0 && <div><span>到着後の準備</span><strong>{itinerary.airportTimeBreakdown.arrivalPreparationMinutes}分</strong></div>}
            {itinerary.airportTimeBreakdown.boardingPreparationMinutes > 0 && <div><span>搭乗準備</span><strong>{itinerary.airportTimeBreakdown.boardingPreparationMinutes}分</strong></div>}
            {itinerary.airportTimeBreakdown.rentalCarReturnMinutes > 0 && <div><span>レンタカー返却</span><strong>{itinerary.airportTimeBreakdown.rentalCarReturnMinutes}分</strong></div>}
            {itinerary.airportTimeBreakdown.totalMinutes > 0 && <div><span>空港関連合計</span><strong>{itinerary.airportTimeBreakdown.totalMinutes}分</strong></div>}
            <div className="itinerary-total"><span>合計</span><strong>{itinerary.totalMinutes}分</strong></div>
            <div className="itinerary-remaining"><span>残り</span><strong>{itinerary.remainingMinutes}分</strong></div>
            <p>{itinerary.reason} 推奨{itinerary.recommendedStayMinutes}分を{travelPaceLabels[itinerary.pace]}の設定で調整しています。</p>
          </div>
        )}
        <p className="card-summary">{spot.summary}</p>
        <button className="card-open" onClick={() => onOpen(spot.id)}>詳細を見る <ArrowRight size={15} /></button>
      </div>
    </article>
  )
}

function SpotRow({ spot, onOpen }: { spot: Spot; onOpen: (id: string) => void }) {
  return (
    <button className="related-row" onClick={() => onOpen(spot.id)}>
      <span className={`related-thumb image-tone-${spot.imageTone}`}><img src={spot.image} alt="" loading="lazy" onError={(event) => { event.currentTarget.style.visibility = 'hidden' }} /></span>
      <span className="related-row-copy"><strong>{spot.name}</strong><small>{spot.cityName} ・ {spot.genre} ・ 約{spot.stayMinutes}分</small></span>
      <ArrowRight size={17} />
    </button>
  )
}

export default App
