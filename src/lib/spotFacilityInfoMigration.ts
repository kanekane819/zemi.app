import type { Spot } from './backup'
import { emptyFacilityInfo, facilityDefinitions, type FacilityEntry, type FacilityInfo, type FacilityKey, type FacilityStatus } from './facilities'

export const initialFacilityInfoMigrationCheckedAt = '2026-12-25'

const sources = {
  rurikojiParkFacilities: 'https://www.yamaguchi-city.jp/ishin/spot004.html',
  rurikojiParkPaths: 'https://yamaguchi-city.jp/details/aa_kozan.html',
  akiyoshido: 'https://karusuto.com/spot-information/akiyoshido/',
  akiyoshidoMap: 'https://karusuto.com/wp-content/uploads/2025/10/akiyoshidai-2025.pdf#page=2',
  kitsune: 'https://www.yuda-onsen.jp/wp-content/uploads/2022/02/21823f1ef0ee7e5d3b8e0022062b2c97.pdf#page=2',
  vansan: 'https://vansan-ltd.jp/vansan/yamaguchi-yuda/',
  motonosumi: 'https://yamaguchi-tourism.jp/spot/detail_17060.html',
  senjojiki: 'https://www.fukushi-map.pref.yamaguchi.lg.jp/spot/8238',
  karato: 'https://www.fukushi-map.pref.yamaguchi.lg.jp/spot/7524',
  akama: 'https://yamaguchi-tourism.jp/spot/detail_10467.html',
  akamaAccessibilityLead: 'https://simonoseki-kanko.info/interview/akama-shrine-accessibility',
} as const

function entry(status: FacilityStatus, source: string): FacilityEntry {
  return { status, source, checkedAt: initialFacilityInfoMigrationCheckedAt }
}

function unconfirmedWithSource(source: string): FacilityEntry {
  return entry('unconfirmed', source)
}

const initialFacilityInfoBySpotId: Record<string, FacilityInfo> = {
  rurikoji: {
    ...emptyFacilityInfo(),
    wheelchairAccess: unconfirmedWithSource(sources.rurikojiParkFacilities),
    ramp: entry('present', sources.rurikojiParkFacilities),
    wheelchairParking: entry('present', sources.rurikojiParkFacilities),
    stairs: entry('present', sources.rurikojiParkPaths),
    notes: '【日本語】車いす用スロープと優先駐車場は瑠璃光寺五重塔そのものではなく、香山公園内の設備です。塔内部や園内全ルートの車いす利用可否は確認できていません。石段は園内の特定箇所にあります。\n【English】The wheelchair ramp and priority parking are facilities within Kozan Park, not inside the pagoda. Wheelchair access inside the pagoda and across all park routes has not been confirmed. Stone steps are present at a specific location in the park.',
  },
  akiyoshido: {
    ...emptyFacilityInfo(),
    wheelchairAccess: unconfirmedWithSource(sources.akiyoshido),
    ramp: entry('present', sources.akiyoshidoMap),
    elevator: entry('present', sources.akiyoshido),
    steepSlope: entry('present', sources.akiyoshidoMap),
    notes: '【日本語】公式案内図では、介助者同行で正面入口から百枚皿まで約300m観覧可能とされています。入口スロープは急勾配です。区間・介助条件付きの情報のため、秋芳洞全体を車いす対応とは判定していません。\n【English】The official map says visitors accompanied by an attendant can travel about 300 m from the main entrance to Hyakumaisara. The entrance ramp is steep. Because access is limited and conditional, the cave as a whole is not marked wheelchair-accessible.',
  },
  kitsune: {
    ...emptyFacilityInfo(),
    wheelchairAccess: unconfirmedWithSource(sources.kitsune),
    restSpace: unconfirmedWithSource(sources.kitsune),
    notes: '【日本語】施設パンフレット（URLの掲載先は2022年2月）には、特定の足湯「言音の湯」の車いす利用とカフェ・休憩利用の記載があります。2026-12-25に資料を確認しましたが、現在の設備・利用状況は再確認できていないため、車いす対応・休憩スペースは未確認のままです。\n【English】A facility brochure located under a February 2022 URL describes wheelchair use at one specific foot bath, Koto-no-Yu, and cafe/rest use. The brochure was reviewed on 2026-12-25, but current availability has not been reconfirmed, so wheelchair access and rest space remain unconfirmed.',
  },
  vansan: {
    ...emptyFacilityInfo(),
    wheelchairAccess: unconfirmedWithSource(sources.vansan),
    strollerAccess: entry('present', sources.vansan),
    notes: '【日本語】店舗公式ページに「ベビーカー入店OK」とあります。これはベビーカーの入店情報であり、車いすでの店内利用や他の設備を確認したものではありません。\n【English】The official store page says stroller entry is allowed. This confirms stroller entry only; it does not confirm wheelchair access inside or other amenities.',
  },
  motonosumi: {
    ...emptyFacilityInfo(),
    wheelchairAccess: unconfirmedWithSource(sources.motonosumi),
    wheelchairParking: entry('present', sources.motonosumi),
    notes: '【日本語】身障者用駐車場はバス駐車場の一角を利用します。駐車場の情報であり、駐車場から参拝場所までの経路や神社境内の車いす対応を確認したものではありません。\n【English】The designated parking space for visitors with disabilities is in part of the bus parking area. This confirms parking only, not the route from the parking area to the shrine or wheelchair access within the grounds.',
  },
  senjojiki: {
    ...emptyFacilityInfo(),
    wheelchairAccess: unconfirmedWithSource(sources.senjojiki),
    multipurposeToilet: entry('present', sources.senjojiki),
    wheelchairParking: entry('present', sources.senjojiki),
    diaperChanging: unconfirmedWithSource(sources.senjojiki),
    notes: '【日本語】県福祉マップに障害者駐車場と「多目的トイレ（乳児シート）」が掲載されています。乳児シートの記載だけでは、おむつ交換台の設置は確認できません。駐車場・トイレ情報から園地全体の車いす移動可否も判断していません。\n【English】The prefectural welfare map lists accessible parking and a multipurpose toilet with an infant seat. The infant-seat listing does not confirm a diaper-changing table. Parking and toilet information alone does not establish wheelchair access throughout the park.',
  },
  karato: {
    ...emptyFacilityInfo(),
    wheelchairAccess: unconfirmedWithSource(sources.karato),
    ramp: entry('present', sources.karato),
    elevator: entry('present', sources.karato),
    multipurposeToilet: entry('present', sources.karato),
    stairs: entry('present', sources.karato),
    diaperChanging: unconfirmedWithSource(sources.karato),
    notes: '【日本語】県福祉マップには市場棟・駐車場棟の出入口スロープ、エレベーター、多目的トイレ、出入口の階段が掲載されています。乳児シートの表示はおむつ交換台の確認とは扱っていません。これらの設備情報だけで市場内の全経路の車いす利用可否は確定していません。\n【English】The prefectural welfare map lists entrance ramps for the market and parking buildings, elevators, a multipurpose toilet, and entrance stairs. An infant-seat listing is not treated as confirmation of a diaper-changing table. These amenities alone do not establish wheelchair access on every route through the market.',
  },
  akamagu: {
    ...emptyFacilityInfo(),
    ramp: unconfirmedWithSource(sources.akamaAccessibilityLead),
    stairs: unconfirmedWithSource(sources.akamaAccessibilityLead),
    notes: '【日本語】公式観光情報には設備情報がありません。個人運営の参考情報には階段が多くスロープ等がないとの記載がありますが、公式確認・現況確認ができていないため、該当設備は未確認のままです。\n【English】Official tourism information does not describe accessibility facilities. An independently operated reference reports many stairs and no ramp, but this has not been confirmed by the shrine or checked against current conditions, so the relevant items remain unconfirmed.',
  },
}

export function initialSpotFacilityInfo(spotId: string): FacilityInfo {
  const info = initialFacilityInfoBySpotId[spotId]
  if (!info) return emptyFacilityInfo()
  return {
    ...info,
    ...Object.fromEntries(facilityDefinitions.map(({ key }) => [key, { ...info[key] }])) as Record<FacilityKey, FacilityEntry>,
  }
}

export type SpotFacilityInfoMigration = { spots: Spot[]; changedIds: string[] }
export type SpotFacilityInfoMigrationUpdates = {
  entries: Partial<Record<FacilityKey, FacilityEntry>>
  notes?: string
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)

function isUneditedInitialEntry(value: FacilityEntry): boolean {
  return value.status === 'unconfirmed' && value.source === '' && value.checkedAt === ''
}

export function migrateKnownInitialSpotFacilityInfo(spots: Spot[], defaults: Spot[]): SpotFacilityInfoMigration & { updatesBySpotId: Map<string, SpotFacilityInfoMigrationUpdates> } {
  const currentDefaults = new Map(defaults.map((spot) => [spot.id, spot]))
  const changedIds: string[] = []
  const updatesBySpotId = new Map<string, SpotFacilityInfoMigrationUpdates>()
  const migrated = spots.map((spot) => {
    const currentDefault = currentDefaults.get(spot.id)
    if (!currentDefault) return spot
    const currentInfo = spot.facilityInfo ?? emptyFacilityInfo()
    const defaultInfo = currentDefault.facilityInfo ?? emptyFacilityInfo()
    const updates: SpotFacilityInfoMigrationUpdates = { entries: {} }
    const nextInfo: FacilityInfo = { ...currentInfo }

    for (const { key } of facilityDefinitions) {
      const currentEntry = currentInfo[key]
      const defaultEntry = defaultInfo[key]
      if (!isUneditedInitialEntry(currentEntry) || isUneditedInitialEntry(defaultEntry)) continue
      updates.entries[key] = { ...defaultEntry }
      nextInfo[key] = { ...defaultEntry }
    }

    if (currentInfo.notes === '' && defaultInfo.notes !== '') {
      updates.notes = defaultInfo.notes
      nextInfo.notes = defaultInfo.notes
    }

    if (Object.keys(updates.entries).length === 0 && updates.notes === undefined) return spot
    changedIds.push(spot.id)
    updatesBySpotId.set(spot.id, updates)
    return { ...spot, facilityInfo: nextInfo }
  })

  return { spots: migrated, changedIds, updatesBySpotId }
}

type MigrationStorage = Pick<Storage, 'getItem' | 'setItem'>
type MigrationKeys = { spots: string; backup: string; marker: string }

export function migrateStoredSpotFacilityInfo(storage: MigrationStorage, keys: MigrationKeys, originalJson: string, spots: Spot[], defaults: Spot[]): Spot[] {
  if (storage.getItem(keys.marker) === 'done') return spots

  const migration = migrateKnownInitialSpotFacilityInfo(spots, defaults)
  if (migration.changedIds.length) {
    try {
      const originalRecords: unknown = JSON.parse(originalJson)
      if (!Array.isArray(originalRecords)) return spots
      const updatedRecords = originalRecords.map((record) => {
        if (!isRecord(record) || typeof record.id !== 'string') return record
        const updates = migration.updatesBySpotId.get(record.id)
        if (!updates) return record
        const originalInfo = isRecord(record.facilityInfo) ? record.facilityInfo : {}
        return {
          ...record,
          facilityInfo: {
            ...originalInfo,
            ...updates.entries,
            ...(updates.notes === undefined ? {} : { notes: updates.notes }),
          },
        }
      })
      if (storage.getItem(keys.backup) === null) storage.setItem(keys.backup, originalJson)
      storage.setItem(keys.spots, JSON.stringify(updatedRecords))
    } catch {
      return spots
    }
  }

  try {
    storage.setItem(keys.marker, 'done')
  } catch {
    // Exact initial-value checks make a retry safe if marker storage fails.
  }
  return migration.spots
}
