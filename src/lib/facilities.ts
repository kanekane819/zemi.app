export type FacilityStatus = 'present' | 'absent' | 'unconfirmed'

export type FacilityEntry = {
  status: FacilityStatus
  source: string
  checkedAt: string
}

export type FacilityKey =
  | 'wheelchairAccess'
  | 'ramp'
  | 'elevator'
  | 'multipurposeToilet'
  | 'ostomateSupport'
  | 'wheelchairParking'
  | 'nursingRoom'
  | 'diaperChanging'
  | 'strollerAccess'
  | 'restSpace'
  | 'steps'
  | 'stairs'
  | 'steepSlope'

export type FacilityInfo = Record<FacilityKey, FacilityEntry> & { notes: string }
export type FacilityRequirementResult = 'match' | 'mismatch' | 'unconfirmed'

export const facilityDefinitions: ReadonlyArray<{ key: FacilityKey; label: string; group: 'support' | 'barrier' }> = [
  { key: 'wheelchairAccess', label: '車いす対応', group: 'support' },
  { key: 'ramp', label: 'スロープ', group: 'support' },
  { key: 'elevator', label: 'エレベーター', group: 'support' },
  { key: 'multipurposeToilet', label: '多機能トイレ', group: 'support' },
  { key: 'ostomateSupport', label: 'オストメイト対応', group: 'support' },
  { key: 'wheelchairParking', label: '車いす使用者用駐車場', group: 'support' },
  { key: 'nursingRoom', label: '授乳室', group: 'support' },
  { key: 'diaperChanging', label: 'おむつ交換台', group: 'support' },
  { key: 'strollerAccess', label: 'ベビーカー対応', group: 'support' },
  { key: 'restSpace', label: '休憩スペース', group: 'support' },
  { key: 'steps', label: '段差', group: 'barrier' },
  { key: 'stairs', label: '階段', group: 'barrier' },
  { key: 'steepSlope', label: '急な坂道', group: 'barrier' },
]

export const facilityStatusLabels: Record<FacilityStatus, string> = {
  present: 'あり',
  absent: 'なし',
  unconfirmed: '未確認',
}

const facilityKeys = facilityDefinitions.map(({ key }) => key)

export function emptyFacilityInfo(): FacilityInfo {
  return {
    ...Object.fromEntries(facilityKeys.map((key) => [key, { status: 'unconfirmed', source: '', checkedAt: '' }])) as Record<FacilityKey, FacilityEntry>,
    notes: '',
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function normalizeEntry(value: unknown): FacilityEntry {
  if (!isRecord(value)) return { status: 'unconfirmed', source: '', checkedAt: '' }
  const status: FacilityStatus = value.status === 'present' || value.status === 'absent' || value.status === 'unconfirmed' ? value.status : 'unconfirmed'
  return {
    status,
    source: typeof value.source === 'string' ? value.source : '',
    checkedAt: typeof value.checkedAt === 'string' ? value.checkedAt : '',
  }
}

export function normalizeFacilityInfo(value: unknown): FacilityInfo {
  const defaults = emptyFacilityInfo()
  if (!isRecord(value)) return defaults
  const entries = Object.fromEntries(facilityKeys.map((key) => [key, normalizeEntry(value[key])])) as Record<FacilityKey, FacilityEntry>
  return { ...entries, notes: typeof value.notes === 'string' ? value.notes : '' }
}

export function isFacilityInfo(value: unknown): value is FacilityInfo {
  if (!isRecord(value) || typeof value.notes !== 'string') return false
  return facilityKeys.every((key) => {
    const entry = value[key]
    return isRecord(entry)
      && (entry.status === 'present' || entry.status === 'absent' || entry.status === 'unconfirmed')
      && typeof entry.source === 'string'
      && typeof entry.checkedAt === 'string'
  })
}

export function evaluateFacilityRequirements(value: unknown, requirements: readonly FacilityKey[]): FacilityRequirementResult {
  if (requirements.length === 0) return 'match'
  const info = normalizeFacilityInfo(value)
  let hasUnconfirmed = false
  for (const key of requirements) {
    const definition = facilityDefinitions.find((item) => item.key === key)
    if (!definition) return 'mismatch'
    const status = info[key].status
    if (status === 'unconfirmed') hasUnconfirmed = true
    else if (definition.group === 'support' ? status !== 'present' : status !== 'absent') return 'mismatch'
  }
  return hasUnconfirmed ? 'unconfirmed' : 'match'
}
