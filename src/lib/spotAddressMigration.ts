import type { Spot } from './backup'
import { addressesMatch } from './address'

const legacyAddressesBySpotId: Record<string, string[]> = {
  rurikoji: [
    '〒753-0095 山口県山口市木町 1-2 8',
    '〒753-0095 山口県山口市木町1-2-8',
    '山口県山口市木町1-2-8',
  ],
}

export type SpotAddressMigration = {
  spots: Spot[]
  changedIds: string[]
}

type MigrationStorage = Pick<Storage, 'getItem' | 'setItem'>
type MigrationKeys = { spots: string; backup: string; marker: string }

export function migrateKnownLegacySpotAddresses(spots: Spot[], defaults: Spot[]): SpotAddressMigration {
  const currentAddresses = new Map(defaults.filter((spot) => spot.address).map((spot) => [spot.id, spot.address as string]))
  const changedIds: string[] = []
  const migrated = spots.map((spot) => {
    const currentAddress = currentAddresses.get(spot.id)
    const legacyAddresses = legacyAddressesBySpotId[spot.id]
    if (!spot.address || !currentAddress || !legacyAddresses?.some((legacy) => addressesMatch(spot.address!, legacy))) return spot
    if (addressesMatch(spot.address, currentAddress)) return spot
    changedIds.push(spot.id)
    return { ...spot, address: currentAddress }
  })
  return { spots: migrated, changedIds }
}

export function migrateStoredSpotAddresses(
  storage: MigrationStorage,
  keys: MigrationKeys,
  originalJson: string,
  spots: Spot[],
  defaults: Spot[],
): Spot[] {
  if (storage.getItem(keys.marker) === 'done') return spots

  const migration = migrateKnownLegacySpotAddresses(spots, defaults)
  if (migration.changedIds.length) {
    try {
      if (storage.getItem(keys.backup) === null) storage.setItem(keys.backup, originalJson)
      storage.setItem(keys.spots, JSON.stringify(migration.spots))
    } catch {
      return spots
    }
  }
  try {
    storage.setItem(keys.marker, 'done')
  } catch {
    // Address changes are idempotent, so a later startup can safely retry.
  }
  return migration.spots
}
