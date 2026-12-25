import type { Spot } from './backup'

type BasicInfoField = 'name' | 'openingHours' | 'closedDays' | 'price' | 'address' | 'infoSource'

// Values from the initial spot list before the 2026-12-25 official-info update.
const previousInitialValues: Record<string, Partial<Record<BasicInfoField, string | undefined>>> = {
  rurikoji: { name: '瑠璃光寺 五重塔', openingHours: '24時間営業', closedDays: '休業日なし', price: '無料', address: '〒753-0081 山口県山口市香山町7-1', infoSource: '山口県観光サイト・山口市公式（2026-12-25確認）' },
  yuda: { name: '湯田温泉街' },
  akiyoshido: { name: '秋芳洞', openingHours: '9:00〜17:30', closedDays: '休業日なし', price: '大人1,600円 / 中学生1,300円 / 小学生850円', address: '〒754-0511 山口県美祢市秋芳町秋吉3506-2', infoSource: 'Google、ChatGPT（資料記載）' },
  kitsune: { name: '狐の足あと', openingHours: '9:00〜21:30', closedDays: '休業日なし', price: '足湯: 大人200円 / 小中学生100円', address: '〒753-0056 山口県山口市湯田温泉2丁目1-3', infoSource: '山口市公式・狐の足あと公式資料（2026-12-25確認）' },
  vansan: { name: 'Italian Kitchen VANSAN 湯田店', openingHours: '11:00〜23:00', closedDays: '休業日なし', price: '予算目安 2,000円', address: '〒753-0056 山口県山口市湯田温泉6丁目8-3', infoSource: 'Google（資料記載）' },
  motonosumi: { name: '元乃隅神社', address: undefined },
  senjojiki: { name: '千畳敷', address: undefined },
  karato: { name: '唐戸市場', address: undefined },
  akamagu: { name: '赤間神宮', address: undefined },
}

const basicInfoFields: BasicInfoField[] = ['name', 'openingHours', 'closedDays', 'price', 'address', 'infoSource']

export type SpotBasicInfoMigration = { spots: Spot[]; changedIds: string[] }

export function migrateKnownInitialSpotBasicInfo(spots: Spot[], defaults: Spot[]): SpotBasicInfoMigration {
  const currentDefaults = new Map(defaults.map((spot) => [spot.id, spot]))
  const changedIds: string[] = []
  const migrated = spots.map((spot) => {
    const oldValues = previousInitialValues[spot.id]
    const currentDefault = currentDefaults.get(spot.id)
    if (!oldValues || !currentDefault) return spot
    let changed = false
    const updated = { ...spot }
    for (const field of basicInfoFields) {
      if (spot[field] !== oldValues[field] || !Object.prototype.hasOwnProperty.call(currentDefault, field)) continue
      if (spot[field] === currentDefault[field]) continue
      updated[field] = currentDefault[field] as never
      changed = true
    }
    if (changed) changedIds.push(spot.id)
    return updated
  })
  return { spots: migrated, changedIds }
}

type MigrationStorage = Pick<Storage, 'getItem' | 'setItem'>
type MigrationKeys = { spots: string; backup: string; marker: string }

export function migrateStoredSpotBasicInfo(storage: MigrationStorage, keys: MigrationKeys, originalJson: string, spots: Spot[], defaults: Spot[]): Spot[] {
  if (storage.getItem(keys.marker) === 'done') return spots
  const migration = migrateKnownInitialSpotBasicInfo(spots, defaults)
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
    // Field-by-field equality checks make a later retry safe.
  }
  return migration.spots
}
