import { isFacilityInfo, normalizeFacilityInfo, type FacilityInfo } from './facilities'

export type CityId = 'yamaguchi' | 'mine' | 'nagato' | 'shimonoseki'
export type Genre = '歴史・文化' | '自然' | '温泉' | 'グルメ'

export type Spot = {
  id: string
  name: string
  city: CityId
  cityName: string
  genre: Genre
  stayMinutes: number
  minimumStayMinutes?: number
  summary: string
  keywords: string[]
  openingHours?: string
  closedDays?: string
  price?: string
  address?: string
  infoSource?: string
  localPick: boolean
  pairIds: string[]
  image: string
  gallery?: string[]
  imageTone: string
  facilityInfo?: FacilityInfo
}

export type VisitRecord = {
  spotId: string
  visitedAt: string
  memo?: string
}

export type AppBackup = {
  format: 'yamaguchi-plus-one-backup'
  version: 1
  exportedAt: string
  spots: {
    origin: 'defaults' | 'localStorage'
    records: Spot[]
  }
  favorites: string[]
  visits: VisitRecord[]
}

export type BackupPreview = {
  backup: AppBackup
  byteLength: number
}

export type RestoreResult = {
  ok: boolean
  rollbackSucceeded: boolean
}

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
type BackupKeys = { spots: string; favorites: string; visits: string }

const validCities: CityId[] = ['yamaguchi', 'mine', 'nagato', 'shimonoseki']
const validGenres: Genre[] = ['歴史・文化', '自然', '温泉', 'グルメ']
const optionalStringFields = ['openingHours', 'closedDays', 'price', 'address', 'infoSource'] as const
const imageDataPattern = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]*={0,2}$/i

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isPhotoReference(value: unknown): value is string {
  if (typeof value !== 'string') return false
  if (value === '' || imageDataPattern.test(value)) return true

  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

function validateSpot(value: unknown): value is Spot {
  if (!isRecord(value)) return false
  if (typeof value.id !== 'string' || value.id.trim() === '') return false
  if (typeof value.name !== 'string' || value.name.trim() === '') return false
  if (typeof value.city !== 'string' || !validCities.includes(value.city as CityId)) return false
  if (typeof value.cityName !== 'string') return false
  if (typeof value.genre !== 'string' || !validGenres.includes(value.genre as Genre)) return false
  if (typeof value.stayMinutes !== 'number' || !Number.isFinite(value.stayMinutes) || value.stayMinutes < 0) return false
  if (value.minimumStayMinutes !== undefined && (typeof value.minimumStayMinutes !== 'number' || !Number.isFinite(value.minimumStayMinutes) || value.minimumStayMinutes < 0)) return false
  if (typeof value.summary !== 'string') return false
  if (!Array.isArray(value.keywords) || !value.keywords.every((keyword) => typeof keyword === 'string')) return false
  if (typeof value.localPick !== 'boolean') return false
  if (!Array.isArray(value.pairIds) || !value.pairIds.every((id) => typeof id === 'string' && id.trim() !== '')) return false
  if (new Set(value.pairIds).size !== value.pairIds.length || value.pairIds.includes(value.id)) return false
  if (!isPhotoReference(value.image)) return false
  if (value.gallery !== undefined && (!Array.isArray(value.gallery) || !value.gallery.every(isPhotoReference))) return false
  if (typeof value.imageTone !== 'string') return false

  return optionalStringFields.every((field) => value[field] === undefined || typeof value[field] === 'string')
    && (value.facilityInfo === undefined || isFacilityInfo(value.facilityInfo))
}

function validateBackup(value: unknown): value is AppBackup {
  if (!isRecord(value) || value.format !== 'yamaguchi-plus-one-backup' || value.version !== 1) return false
  if (typeof value.exportedAt !== 'string' || Number.isNaN(Date.parse(value.exportedAt))) return false
  if (!isRecord(value.spots) || (value.spots.origin !== 'defaults' && value.spots.origin !== 'localStorage')) return false
  if (!Array.isArray(value.spots.records) || !value.spots.records.every(validateSpot)) return false

  const spotIds = value.spots.records.map((spot) => spot.id)
  if (new Set(spotIds).size !== spotIds.length) return false
  const knownSpotIds = new Set(spotIds)
  if (value.spots.records.some((spot) => spot.pairIds.some((id) => !knownSpotIds.has(id)))) return false

  if (!Array.isArray(value.favorites) || !value.favorites.every((id) => typeof id === 'string' && id.trim() !== '')) return false
  if (new Set(value.favorites).size !== value.favorites.length) return false
  if (!Array.isArray(value.visits)) return false

  const visitedIds = new Set<string>()
  for (const visit of value.visits) {
    if (!isRecord(visit) || typeof visit.spotId !== 'string' || visit.spotId.trim() === '') return false
    if (typeof visit.visitedAt !== 'string' || Number.isNaN(Date.parse(visit.visitedAt))) return false
    if (visitedIds.has(visit.spotId)) return false
    visitedIds.add(visit.spotId)
  }

  return true
}

export function createBackup(input: Omit<AppBackup, 'format' | 'version' | 'exportedAt'> & { exportedAt?: string }): AppBackup {
  return {
    format: 'yamaguchi-plus-one-backup',
    version: 1,
    exportedAt: input.exportedAt ?? new Date().toISOString(),
    spots: {
      origin: input.spots.origin,
      records: input.spots.records.map((spot) => ({ ...spot, keywords: [...spot.keywords], pairIds: [...spot.pairIds], gallery: spot.gallery ? [...spot.gallery] : undefined, facilityInfo: normalizeFacilityInfo(spot.facilityInfo) })),
    },
    favorites: [...input.favorites],
    visits: input.visits.map((visit) => ({ ...visit })),
  }
}

export function parseBackupJson(json: string): BackupPreview {
  let parsed: unknown
  try {
    parsed = JSON.parse(json)
  } catch {
    throw new Error('JSONを読み取れません。バックアップファイルを確認してください。')
  }

  if (!validateBackup(parsed)) {
    throw new Error('形式バージョン、必須項目、ID、写真、関連データのいずれかが不正です。')
  }

  const compatibleBackup: AppBackup = {
    ...parsed,
    spots: { ...parsed.spots, records: parsed.spots.records.map((spot) => ({ ...spot, facilityInfo: normalizeFacilityInfo(spot.facilityInfo) })) },
  }
  return { backup: compatibleBackup, byteLength: new TextEncoder().encode(json).byteLength }
}

export function restoreBackup(backup: AppBackup, storage: StorageLike, keys: BackupKeys): RestoreResult {
  const changes: Array<[string, string]> = [
    [keys.spots, JSON.stringify(backup.spots.records)],
    [keys.favorites, JSON.stringify(backup.favorites)],
    [keys.visits, JSON.stringify(backup.visits)],
  ]
  let previous: ReadonlyArray<readonly [string, string | null]>
  try {
    previous = changes.map(([key]) => [key, storage.getItem(key)] as const)
  } catch {
    return { ok: false, rollbackSucceeded: true }
  }

  try {
    for (const [key, value] of changes) storage.setItem(key, value)
    return { ok: true, rollbackSucceeded: true }
  } catch {
    try {
      for (const [key, oldValue] of previous) {
        if (oldValue === null) storage.removeItem(key)
        else storage.setItem(key, oldValue)
      }
      return { ok: false, rollbackSucceeded: true }
    } catch {
      return { ok: false, rollbackSucceeded: false }
    }
  }
}
