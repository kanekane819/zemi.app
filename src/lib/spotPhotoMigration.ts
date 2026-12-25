import type { Spot } from './backup'

const legacyDefaultPhotosBySpotId: Record<string, string> = {
  rurikoji: 'https://images.unsplash.com/photo-1478436127897-769e1b3f0f36?auto=format&fit=crop&w=1000&q=80',
  yuda: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1000&q=80',
  akiyoshido: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1000&q=80',
  kitsune: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1000&q=80',
  vansan: 'https://images.unsplash.com/photo-1498654896293-37a604a6c782?auto=format&fit=crop&w=1000&q=80',
  motonosumi: 'https://images.unsplash.com/photo-1528360983277-13d401cdc186?auto=format&fit=crop&w=1000&q=80',
  senjojiki: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1000&q=80',
  karato: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=1000&q=80',
  akamagu: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1000&q=80',
}

export type SpotPhotoMigration = {
  spots: Spot[]
  changedIds: string[]
}

type MigrationStorage = Pick<Storage, 'getItem' | 'setItem'>
type MigrationKeys = { spots: string; backup: string; marker: string }

export function migrateKnownLegacySpotPhotos(spots: Spot[], defaults: Spot[]): SpotPhotoMigration {
  const currentPhotosBySpotId = new Map(defaults.map((spot) => [spot.id, spot.image]))
  const changedIds: string[] = []
  const migrated = spots.map((spot) => {
    if (spot.image !== legacyDefaultPhotosBySpotId[spot.id]) return spot
    const currentImage = currentPhotosBySpotId.get(spot.id)
    if (currentImage === undefined || spot.image === currentImage) return spot
    changedIds.push(spot.id)
    return { ...spot, image: currentImage }
  })
  return { spots: migrated, changedIds }
}

export function migrateStoredSpotPhotos(
  storage: MigrationStorage,
  keys: MigrationKeys,
  originalJson: string,
  spots: Spot[],
  defaults: Spot[],
): Spot[] {
  if (storage.getItem(keys.marker) === 'done') return spots

  const migration = migrateKnownLegacySpotPhotos(spots, defaults)
  if (migration.changedIds.length) {
    try {
      if (storage.getItem(keys.backup) === null) storage.setItem(keys.backup, originalJson)
      const updatedImagesById = new Map(migration.spots.filter((spot) => migration.changedIds.includes(spot.id)).map((spot) => [spot.id, spot.image]))
      const originalRecords: unknown = JSON.parse(originalJson)
      if (!Array.isArray(originalRecords)) return spots
      const updatedRecords = originalRecords.map((record) => {
        if (typeof record !== 'object' || record === null || !('id' in record) || typeof record.id !== 'string') return record
        const image = updatedImagesById.get(record.id)
        return image === undefined ? record : { ...record, image }
      })
      storage.setItem(keys.spots, JSON.stringify(updatedRecords))
    } catch {
      return spots
    }
  }
  try {
    storage.setItem(keys.marker, 'done')
  } catch {
    // The exact-match migration is idempotent, so the next startup can safely retry.
  }
  return migration.spots
}
