import { facilityDefinitions, type FacilityKey } from './facilities'

export const supportPreferencesStorageKey = 'yamaguchi-plus-one:support-preferences'

const validKeys = new Set<FacilityKey>(facilityDefinitions.map(({ key }) => key))
type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export function normalizeSupportPreferences(value: unknown): FacilityKey[] {
  if (!Array.isArray(value)) return []
  return [...new Set(value.filter((key): key is FacilityKey => typeof key === 'string' && validKeys.has(key as FacilityKey)))]
}

export function readSupportPreferences(storage: StorageLike, key = supportPreferencesStorageKey): FacilityKey[] {
  try {
    const value = storage.getItem(key)
    return value ? normalizeSupportPreferences(JSON.parse(value)) : []
  } catch {
    return []
  }
}

export function saveSupportPreferences(storage: StorageLike, value: unknown, key = supportPreferencesStorageKey): FacilityKey[] {
  const normalized = normalizeSupportPreferences(value)
  if (normalized.length === 0) storage.removeItem(key)
  else storage.setItem(key, JSON.stringify(normalized))
  return normalized
}

export function clearSupportPreferences(storage: StorageLike, key = supportPreferencesStorageKey): void {
  storage.removeItem(key)
}
