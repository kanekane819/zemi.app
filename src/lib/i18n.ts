import type { Spot } from './backup'
import type { FacilityKey, FacilityStatus } from './facilities'
import type { TravelPace, TransportMode } from './itinerary'
import { addressesMatch } from './address'

export type Language = 'ja' | 'en'

const messages = {
  ja: {
    home: 'ホーム', spots: 'スポット', favorites: 'お気に入り', mypage: 'マイページ', mainMenu: 'メインメニュー', pages: 'ページ', favoriteDisplayMode: '表示形式', favoriteCardView: 'カード', favoriteListView: 'リスト', favoriteSettings: '表示設定', favoriteSort: '並べ替え', favoriteSortNewest: '登録が新しい順', favoriteSortOldest: '登録が古い順', favoriteSortName: '名前順', favoriteSettingsDone: '閉じる',
    homeTitle: '山口の旅に、もう1か所。', homeIntro: 'あなたにぴったりの寄り道を。', imageDisclaimer: '写真はイメージです', homePhotoActual: '実際の観光地の写真', photoInfo: '写真情報',
    photoPreparing: '写真準備中', onSitePhoto: '現地写真', registeredPhoto: '登録写真', photoCreditBy: '写真：', photoSourceLabel: '出典：', photoCreditChanges: '必要に応じ縮小・再圧縮、元のEXIF情報を除去',
    tripConditions: 'お出かけ条件', tripPlannerHeading: '旅のプランを探す', origin: '出発地', destination: '最終目的地', swapLocations: '出発地と最終目的地を入れ替え',
    airportSettings: '空港利用時の時間設定', optionalDemo: '任意・試作用', arrivalPreparation: '到着後の準備時間', addArrivalPreparation: '到着後の準備時間を加算',
    boardingPreparation: '搭乗準備時間', addBoardingPreparation: '搭乗準備時間を加算', rentalCarReturn: 'レンタカー返却', addRentalCarReturn: 'レンタカー返却時間を加算', minutes: '分',
    airportDisclaimer: '初期値は公式案内に基づく確定値ではありません。実際の便・施設の案内を確認してください。',
    airportBudget: '使える時間は空港関連時間を含む全体の時間枠です。設定した空港時間を行程に一度加算して候補を判定します。',
    availableTime: '使える時間', reserveTime: '予備時間', recommended: '（推奨）', supportConditions: '旅のサポート', supportConditionHint: '必要な設備や避けたい障壁を選択', optional: '任意', selected: '件選択中',
    supportNote: '選んだ条件はすべて満たす必要があります。未確認の情報は条件に適合しません。設備情報は実際の利用可否を保証するものではありません。',
    requiredFacilities: '必要な設備', avoidBarriers: '避けたい障壁', avoid: 'を避ける', selectedCount: '選択中：', clearAll: 'すべて解除',
    pace: '旅行ペース', demoSetting: '試作版・暫定設定', standardProvisional: '標準・暫定', stayReserveNote: '滞在時間と予備時間は試作用の暫定設定です。予備時間は変更できます。',
    transport: '移動手段', transportSelectionHint: '複数選択可', transportSelectedCount: '{n}種類選択中', selectAllTransportModes: 'すべて選択', deselectTransportModes: '解除', transportRequired: '移動手段を1つ以上選択してください。', planTransport: '利用する移動手段：', transportDataUnavailable: '経路データ未登録の移動手段：', estimateNote: '移動時間と空港関連時間は試作用の仮値です。実際の手続き時間を確認してください。搭乗に間に合うことは保証しません。',
    findRecommendations: 'おすすめスポットを探す', filterByTime: '移動・滞在・予備時間で絞り込みます',
    back: '戻る', searchResults: '検索結果', routeNotSet: '最終目的地', paceSummary: '旅行ペース：',
    conditionChange: '条件変更', stopoverCandidates: '立ち寄り候補', estimateDisclaimer: '旅行ペース・予備時間・空港関連時間は試作用の暫定設定です。移動時間は未実測の仮登録値（公式経路未確認）です。空港時間は公式案内に基づく確定値ではなく、航空便への搭乗に間に合うことを保証しません。',
    routeMissing: '経路未登録', overTime: '時間超過', facilityMismatch: '設備条件不一致', facilityUnknown: '設備情報未確認',
    routeMissingDetail: '件は地点・移動手段の組み合わせに経路時間がありません（未確認）。', overTimeDetail: '件は利用可能時間を超えています。', facilityMismatchDetail: '件は選択条件を満たしません。', facilityUnknownDetail: '件は必要な設備・障壁の状態を確認できていません。',
    noRoute: 'この経路の移動時間は未登録です', noSpots: '観光スポットがありません', noSupportMatch: '選択したサポート条件に合う候補がありません', noTimeMatch: '使える時間内の候補がありません',
    noRouteDetail: 'は現在、選択した経路の移動時間データがありません。別の地点・移動手段を選んでください。', addSpotsHint: 'スポット情報を追加すると、ここに候補が表示されます。',
    supportMatchDetail: '必要な設備は「あり」、避けたい障壁は「なし」と確認されたスポットだけが適合します。条件は自動で緩和しません。',
    overTimeHint: '登録済み経路の候補はありますが、移動・滞在・予備時間の合計が使える時間を超えています。時間や地点を変更してください。',
    excludedReasons: '候補を除外した理由', conditionResultsReasons: '候補にならなかったスポットの理由',
    spotSearch: 'スポット検索', findSpot: '行きたいスポットを探す', spotDiscoveryIntro: '山口の魅力を、もっと見つけよう。', keywordSearch: 'キーワード検索', keywordPlaceholder: '例：ドライブ, カフェ, 温泉, 海鮮', area: 'エリア', allAreas: 'すべてのエリア',
    addSearchCondition: '検索条件を追加', genreInterest: '興味のあるジャンル', any: 'おまかせ', searchFootnote: '検索条件を選ぶと一覧が更新されます。営業時間・料金はお出かけ前に公式情報をご確認ください。',
    savedSpots: '保存したスポット', spotDetail: 'スポット詳細', sightseeingSpots: '観光スポット', recommendations: 'おすすめ', count: '件', listBack: '一覧に戻る', backToMyPage: 'マイページに戻る',
    previousPhoto: '前の写真', nextPhoto: '次の写真', photoList: '写真一覧', showPhoto: '写真 {n} を表示', favoriteAdd: 'お気に入りに追加', favoriteRemove: 'お気に入りを解除',
    imageLabel: 'イメージ写真', stayApprox: '約{n}分', openingHours: '営業時間', closedDays: '休業日', price: '料金・予算', address: '住所',
    facilityInfo: '設備・バリアフリー情報', checkingFacilities: '設備・バリアフリー情報は現在確認中です', noConfirmedFacility: '「あり」と確認された設備はありません。',
    mobilityCaution: '移動上の注意：', hasBarrier: 'があります。', safetyNote: '安全・利用上の補足：', unconfirmedItems: '未確認の項目があります。詳細で状態をご確認ください。',
    facilityDetails: '詳しい設備情報を見る（13項目）', unconfirmedMeaning: '「未確認」は情報が確認できていない状態です。段差・階段・急な坂道は障壁の有無を示します。',
    facilitiesAndSupport: '設備・対応', mobilityBarriers: '移動上の障壁', source: '情報源：', checkedDate: '確認日：', notes: '補足事項：',
    spotSourceInfo: '情報源・確認日', spotSourceLinks: '情報源・出典URL', spotSourceNotes: '適用期間・注意事項など',
    sourceInfo: '情報元: ', sourceDisclaimer: '資料記載の情報です。営業時間・料金・所在地は変更される場合があるため、訪問前に公式情報をご確認ください。',
    visitRemove: '訪問記録を取り消す', markVisited: '訪問済みにする', directions: '行き方を地図で確認', moreNearby: 'もう1か所の候補', relatedHint: '組み合わせ候補です。移動手段・所要時間は経路検索でご確認ください。',
    preparingCandidates: '候補を準備中です。', close: '閉じる', showMore: 'もっと見る', resultCaption: '条件に合う場所から、立ち寄り先を選びましょう。',
    noFavorites: 'お気に入りはまだありません', noMatchingSpots: '条件に合うスポットがありません', favoriteHint: '気になるスポットのハートを押して保存できます。', changeSearch: '検索条件を変更して、もう一度探してみてください。', findSpots: 'スポットを探す', clearSearch: '検索条件をクリア',
    appTagline: '移動のきっかけを、もうひとつ。',
    guest: 'ゲスト', localRecords: 'この端末で旅行記録を保存中', savedCount: '保存件数', visitCount: '訪問記録', favoriteSpots: 'お気に入りスポット', viewSavedPlaces: '保存した場所を一覧で見る', spotManagement: 'スポット管理', spotManagementHint: 'スポットの追加・編集・削除',
    yourYamaguchiTrip: 'あなたの山口旅', travelMemoriesTagline: '旅の思い出を、ひとつずつ。', visitedSpots: '訪問スポット', favoriteCountLabel: 'お気に入り{n}件を開く', visitedSpotsCountLabel: '訪問スポット{n}件の記録を見る', other: 'その他', dataManagement: 'データの管理', backupRestoreHint: 'バックアップ・復元',
    travelRecords: '旅行記録', myPageTravelRecords: '旅の記録', noTravelRecords: 'まだ旅行記録はありません。スポット詳細で「訪問済みにする」と記録できます。', supportSettingsTitle: '旅のサポート設定', supportSettingsHint: '保存した条件はおすすめ検索の初期条件になります。', supportNotSet: '未設定', supportItemsSaved: '{n}項目設定済み', supportSavedConditions: '保存済みのサポート条件', saveSupportSettings: '設定を保存', removeSupportSettings: '保存した設定を解除', supportSettingsSaved: 'サポート条件を保存しました。', supportSettingsCleared: '保存したサポート条件を解除しました。', supportPreferencesStorageError: '設定を保存できませんでした。この端末の保存領域を確認してください。', currentConditions: '現在の検索条件', unset: '未設定', visitArea: '訪問エリア', genre: 'ジャンル',
    localStorageNote: '旅行記録とお気に入りはこのブラウザー内に保存されます。アカウント登録や端末間の同期には対応していません。', japaneseAddress: '日本語住所：',
    originalLanguageNote: '利用者が登録した情報は原文で表示しています。', languageSelect: '言語を選択 / Select language', japanese: '日本語', english: 'English',
  },
  en: {
    home: 'Home', spots: 'Places', favorites: 'Favorites', mypage: 'My page', mainMenu: 'Main menu', pages: 'Pages', favoriteDisplayMode: 'Display mode', favoriteCardView: 'Card', favoriteListView: 'List', favoriteSettings: 'Display settings', favoriteSort: 'Sort by', favoriteSortNewest: 'Recently added', favoriteSortOldest: 'Oldest added', favoriteSortName: 'Name', favoriteSettingsDone: 'Close',
    homeTitle: 'Add one more stop to your Yamaguchi trip.', homeIntro: 'Find a stop that fits your journey.', imageDisclaimer: 'Illustrative image', homePhotoActual: 'Photo of an actual destination', photoInfo: 'Photo information',
    photoPreparing: 'Photo coming soon', onSitePhoto: 'On-site photo', registeredPhoto: 'Registered photo', photoCreditBy: 'Photo: ', photoSourceLabel: 'Source: ', photoCreditChanges: 'resized/re-encoded as needed; source EXIF removed',
    tripConditions: 'Trip details', tripPlannerHeading: 'Plan your trip', origin: 'Starting point', destination: 'Final destination', swapLocations: 'Swap starting point and final destination',
    airportSettings: 'Airport time settings', optionalDemo: 'Optional · Demo', arrivalPreparation: 'Arrival preparation', addArrivalPreparation: 'Add arrival preparation time',
    boardingPreparation: 'Pre-boarding preparation', addBoardingPreparation: 'Add pre-boarding preparation time', rentalCarReturn: 'Rental car return', addRentalCarReturn: 'Add rental car return time', minutes: 'min',
    airportDisclaimer: 'These default values are estimates, not official guidance. Check your flight and facility information.',
    airportBudget: 'Available time is the full time window, including airport-related time. Selected airport time is counted once in each itinerary.',
    availableTime: 'Available time', reserveTime: 'Buffer time', recommended: ' (recommended)', supportConditions: 'Travel Support', supportConditionHint: 'Choose needed facilities and barriers to avoid', optional: 'Optional', selected: ' selected',
    supportNote: 'All selected needs must be met. Unconfirmed information does not qualify. Facility details do not guarantee actual accessibility.',
    requiredFacilities: 'Facilities needed', avoidBarriers: 'Barriers to avoid', avoid: ' — avoid', selectedCount: 'Selected: ', clearAll: 'Clear all',
    pace: 'Travel pace', demoSetting: 'Demo estimate', standardProvisional: 'standard · provisional', stayReserveNote: 'Stay and buffer times are provisional demo values. You can change the buffer time.',
    transport: 'Transport', transportSelectionHint: 'Multiple allowed', transportSelectedCount: '{n} selected', selectAllTransportModes: 'Select all', deselectTransportModes: 'Clear', transportRequired: 'Select at least one transport mode.', planTransport: 'Transport mode: ', transportDataUnavailable: 'No route data for: ', estimateNote: 'Travel and airport times are demo estimates. Check actual procedures. This app cannot guarantee that you will make your flight.',
    findRecommendations: 'Find recommended places', filterByTime: 'Filtered by travel, stay, and buffer time',
    back: 'Back', searchResults: 'Search results', routeNotSet: 'Final destination', paceSummary: 'Travel pace: ',
    conditionChange: 'Change details', stopoverCandidates: 'Suggested stops', estimateDisclaimer: 'Travel pace, buffer, and airport times are provisional demo settings. Travel times are unmeasured placeholders and routes have not been verified. Airport times are not official guidance and cannot guarantee that you will make your flight.',
    routeMissing: 'Route unavailable', overTime: 'Over time limit', facilityMismatch: 'Facility needs not met', facilityUnknown: 'Facility information unconfirmed',
    routeMissingDetail: ' place/transport combinations have no travel-time data (unconfirmed).', overTimeDetail: ' place(s) exceed the available time.', facilityMismatchDetail: ' place(s) do not meet the selected needs.', facilityUnknownDetail: ' place(s) have unconfirmed facility or barrier information.',
    noRoute: 'No travel time is registered for this route', noSpots: 'No places are available', noSupportMatch: 'No places match the selected support needs', noTimeMatch: 'No places fit within the available time',
    noRouteDetail: ' currently has no travel-time data for the selected route. Choose another location or transport mode.', addSpotsHint: 'Places will appear here when information is added.',
    supportMatchDetail: 'A place qualifies only when each needed facility is confirmed present and each barrier to avoid is confirmed absent. Needs are never relaxed automatically.',
    overTimeHint: 'Routes are registered, but travel, stay, and buffer time exceed the available time. Change the time or locations.',
    excludedReasons: 'Why places were excluded', conditionResultsReasons: 'Why other places were excluded',
    spotSearch: 'Search places', findSpot: 'Find a place to visit', spotDiscoveryIntro: 'Discover more of Yamaguchi.', keywordSearch: 'Search by keyword', keywordPlaceholder: 'e.g. drive, cafe, hot spring, seafood', area: 'Area', allAreas: 'All areas',
    addSearchCondition: 'More filters', genreInterest: 'Interests', any: 'Any', searchFootnote: 'The list updates when you choose filters. Check official sources for current hours and prices before visiting.',
    savedSpots: 'Saved places', spotDetail: 'Place details', sightseeingSpots: 'Places to visit', recommendations: 'Recommendations', count: 'places', listBack: 'Back to list', backToMyPage: 'Back to My Page',
    previousPhoto: 'Previous photo', nextPhoto: 'Next photo', photoList: 'Photo gallery', showPhoto: 'Show photo {n}', favoriteAdd: 'Add to favorites', favoriteRemove: 'Remove from favorites',
    imageLabel: 'Illustrative photo', stayApprox: 'About {n} min', openingHours: 'Hours', closedDays: 'Closed', price: 'Price', address: 'Address',
    facilityInfo: 'Facilities & accessibility', checkingFacilities: 'Facility and accessibility information has not yet been verified.', noConfirmedFacility: 'No facilities are confirmed as available.',
    mobilityCaution: 'Access note: ', hasBarrier: ' present.', safetyNote: 'Safety and access notes: ', unconfirmedItems: 'Some items are unconfirmed. Open details to check each status.',
    facilityDetails: 'View all facility details (13)', unconfirmedMeaning: '“Unconfirmed” means the information has not been verified. Steps, stairs, and steep slopes describe barriers.',
    facilitiesAndSupport: 'Facilities & support', mobilityBarriers: 'Access barriers', source: 'Source: ', checkedDate: 'Checked: ', notes: 'Notes: ',
    spotSourceInfo: 'Sources and checked date', spotSourceLinks: 'Sources and links', spotSourceNotes: 'Applicable period and notes',
    sourceInfo: 'Source: ', sourceDisclaimer: 'Information is from listed materials. Hours, prices, and addresses may change; check official sources before visiting.',
    visitRemove: 'Remove visit record', markVisited: 'Mark as visited', directions: 'View directions on map', moreNearby: 'Another place nearby', relatedHint: 'Suggested pairing. Check a route planner for transport options and travel times.',
    preparingCandidates: 'More places are being prepared.', close: 'Close', showMore: 'Show more', resultCaption: 'Choose a stop from places matching your filters.',
    noFavorites: 'No favorites yet', noMatchingSpots: 'No places match your filters', favoriteHint: 'Tap the heart on a place to save it here.', changeSearch: 'Change your filters and try again.', findSpots: 'Browse places', clearSearch: 'Clear filters',
    appTagline: 'Find one more reason to explore.',
    guest: 'Guest', localRecords: 'Trip records are saved on this device', savedCount: 'Saved items', visitCount: 'Visits', favoriteSpots: 'Favorite places', viewSavedPlaces: 'View your saved places', spotManagement: 'Place management', spotManagementHint: 'Add, edit, or remove places',
    yourYamaguchiTrip: 'Your Yamaguchi trip', travelMemoriesTagline: 'One memory at a time.', visitedSpots: 'Visited places', favoriteCountLabel: 'Open {n} favorites', visitedSpotsCountLabel: 'View {n} visited places', other: 'Other', dataManagement: 'Data management', backupRestoreHint: 'Backup and restore',
    travelRecords: 'Trip records', myPageTravelRecords: 'Travel log', noTravelRecords: 'No trip records yet. Open a place and choose “Mark as visited” to add one.', supportSettingsTitle: 'Travel support settings', supportSettingsHint: 'Saved conditions are used as the initial filters for recommendations.', supportNotSet: 'Not set', supportItemsSaved: '{n} items saved', supportSavedConditions: 'Saved support conditions', saveSupportSettings: 'Save settings', removeSupportSettings: 'Clear saved settings', supportSettingsSaved: 'Travel support settings saved.', supportSettingsCleared: 'Saved travel support settings cleared.', supportPreferencesStorageError: 'Could not save settings. Check this device’s available storage.', currentConditions: 'Current search settings', unset: 'Not set', visitArea: 'Visit area', genre: 'Category',
    localStorageNote: 'Trip records and favorites are saved in this browser. Accounts and syncing across devices are not supported.', japaneseAddress: 'Japanese address: ',
    originalLanguageNote: 'Information added by users is shown in its original language.', languageSelect: 'Select language / 言語を選択', japanese: '日本語', english: 'English',
  },
} as const

export type MessageKey = keyof typeof messages.ja

export function readLanguage(value: string | null): Language {
  return value === 'en' ? 'en' : 'ja'
}

export function t(language: Language, key: MessageKey): string {
  return messages[language][key] ?? messages.ja[key]
}

export function formatMessage(language: Language, key: MessageKey, values: Record<string, string | number> = {}): string {
  return t(language, key).replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? ''))
}

export function cityLabel(language: Language, city: string): string {
  if (language === 'ja') return ({ yamaguchi: '山口市', mine: '美祢市', nagato: '長門市', shimonoseki: '下関市' } as Record<string, string>)[city] ?? city
  return ({ yamaguchi: 'Yamaguchi City', mine: 'Mine City', nagato: 'Nagato City', shimonoseki: 'Shimonoseki City' } as Record<string, string>)[city] ?? city
}

export function genreLabel(language: Language, genre: string): string {
  if (language === 'ja') return genre
  return ({ '指定なし': 'Any', 'おまかせ': 'Any category', '歴史・文化': 'History & culture', '自然': 'Nature', '温泉': 'Hot springs', 'グルメ': 'Food & dining' } as Record<string, string>)[genre] ?? genre
}

export function countLabel(language: Language, count: number): string {
  if (language === 'ja') return '件'
  return count === 1 ? 'place' : 'places'
}

export function facilityLabel(language: Language, key: FacilityKey, japanese: string): string {
  if (language === 'ja') return japanese
  return ({ wheelchairAccess: 'Wheelchair access', ramp: 'Ramp', elevator: 'Elevator', multipurposeToilet: 'Accessible toilet', ostomateSupport: 'Ostomy facilities', wheelchairParking: 'Accessible parking', nursingRoom: 'Nursing room', diaperChanging: 'Diaper changing table', strollerAccess: 'Stroller access', restSpace: 'Rest area', steps: 'Steps', stairs: 'Stairs', steepSlope: 'Steep slope' } as Record<FacilityKey, string>)[key]
}

export function facilityStatusLabel(language: Language, status: FacilityStatus): string {
  if (language === 'ja') return ({ present: 'あり', absent: 'なし', unconfirmed: '未確認' } as const)[status]
  return ({ present: 'Available', absent: 'Not available', unconfirmed: 'Unconfirmed' } as const)[status]
}

export function transportLabel(language: Language, mode: TransportMode): string {
  return (language === 'ja'
    ? { car: '車・レンタカー', bus: 'バス', train: '電車', taxi: 'タクシー', walk: '徒歩', bicycle: '自転車' }
    : { car: 'Car / rental car', bus: 'Bus', train: 'Train', taxi: 'Taxi', walk: 'Walk', bicycle: 'Bicycle' })[mode]
}

export function paceLabel(language: Language, pace: TravelPace): string {
  return (language === 'ja' ? { relaxed: 'ゆっくり', standard: '標準', brisk: '急ぎめ' } : { relaxed: 'Relaxed', standard: 'Standard', brisk: 'Brisk' })[pace]
}

type SpotTranslation = Omit<Pick<Spot, 'name' | 'cityName' | 'genre' | 'summary' | 'keywords' | 'openingHours' | 'closedDays' | 'price' | 'address'>, 'genre'> & { genre: string; infoSource?: string; original: Pick<Spot, 'name' | 'cityName' | 'genre' | 'summary' | 'keywords' | 'openingHours' | 'closedDays' | 'price' | 'address'> & { infoSource?: string } }
export type LocalizedSpot = Omit<Spot, 'genre'> & { genre: string }
// English address labels are display-only and were checked against official city or venue pages.
const englishSpots: Record<string, SpotTranslation> = {
  rurikoji: { name: 'Rurikoji Temple Five-Story Pagoda', cityName: 'Yamaguchi City', genre: 'History & culture', summary: 'A historic landmark set in Kozan Park and one of Yamaguchi’s best-known views. Enjoy a peaceful walk around the temple grounds.', keywords: ['temple', 'history', 'scenery', 'drive', 'walk'], openingHours: 'Kozan Park and exterior viewing: open 24 hours. The pagoda interior is normally closed to visitors.', closedDays: 'Kozan Park is open year-round.', price: 'Kozan Park and exterior viewing are free. Special interior visits have separate dates and fees.', address: '7-1 Kozan-cho, Yamaguchi City, Yamaguchi 753-0081, Japan', infoSource: 'Address, hours, fees and park closure information: https://www.yamaguchi-city.jp/kozantop/topjp.html / https://yamaguchi-tourism.jp/dc/detail_15401.html / https://bunkazai.pref.yamaguchi.lg.jp/bunkazai/summary.asp?mid=20001&pid=bl . Checked: 2026-12-25. Regular interior access was not confirmed; special visits are separate events.', original: { name: '瑠璃光寺五重塔', cityName: '山口市', genre: '歴史・文化', summary: '香山公園に佇む、山口を代表する歴史的な風景。静かな境内をゆっくり歩くひとときを。', keywords: ['寺院', '歴史', '景色', 'ドライブ', '散歩'], openingHours: '香山公園・五重塔外観: 24時間見学可。塔内部は通常非公開。', closedDays: '香山公園は年中無休。', price: '香山公園・五重塔外観は無料。特別拝観は別途日程・料金。', address: '〒753-0081 山口県山口市香山町7-1', infoSource: '住所・見学時間・料金・休園日: https://www.yamaguchi-city.jp/kozantop/topjp.html ／ https://yamaguchi-tourism.jp/dc/detail_15401.html ／ https://bunkazai.pref.yamaguchi.lg.jp/bunkazai/summary.asp?mid=20001&pid=bl 。確認日: 2026-12-25。通常の塔内部拝観は公開情報で確認できず、特別拝観は別企画。' } },
  yuda: { name: 'Yuda Onsen District', cityName: 'Yamaguchi City', genre: 'Hot springs', summary: 'A stop in central Yamaguchi City for foot baths and a stroll through the hot spring district.', keywords: ['hot spring', 'outdoor bath', 'relax', 'day trip', 'drive', 'cafe'], original: { name: '湯田温泉街', cityName: '山口市', genre: '温泉', summary: '足湯や温泉街の散策を楽しめる、山口市中心部の立ち寄りスポット。', keywords: ['温泉', '露天風呂', 'リラックス', '日帰り', 'ドライブ', 'カフェ'] } },
  akiyoshido: { name: 'Akiyoshido Cave', cityName: 'Mine City', genre: 'Nature', summary: 'A limestone cave beneath Akiyoshidai. Walk through the cave and enjoy landscapes shaped by nature.', keywords: ['limestone cave', 'cave', 'Akiyoshidai', 'nature', 'drive', 'sightseeing'], openingHours: 'Regular period: admission desk 9:00–16:30. Hours may be extended during busy periods. Kurotani and elevator entrances accept visitors until 16:30. Check official notices for Golden Week, Obon and other dates.', closedDays: 'Open year-round. Courses may close temporarily; check official operating notices.', price: 'Individual admission (from Apr 1, 2026): high school and older ¥1,600 regular / ¥1,900 busy / ¥1,350 off-season; junior high ¥1,300 regular and busy / ¥1,050 off-season; elementary ¥850 regular and busy / ¥700 off-season. Busy: Apr 27–May 7 and Jul 1–Aug 31. Off-season: Dec 1–end of February.', address: '3506-2 Akiyoshi, Akiyoshi-cho, Mine City, Yamaguchi 754-0511', infoSource: 'Hours, fees and closure information: https://karusuto.com/spot-information/akiyoshido/ / https://karusuto.com/information/20260401akiyoshidouryoukin/ / https://www2.city.mine.lg.jp/material/files/group/1/pl_20260303_01.pdf . Checked: 2026-12-25. Official materials show multiple address forms in Akiyoshi (3506-2 and 3449-1); existing address retained pending confirmation of the representative point. Seasonal extensions and course closures are announced separately.', original: { name: '秋芳洞', cityName: '美祢市', genre: '自然', summary: '秋吉台の地下に広がる鍾乳洞。洞内を歩きながら、自然がつくった景観を楽しめます。', keywords: ['鍾乳洞', '洞窟', '秋吉台', '自然', 'ドライブ', '観光'], openingHours: '通常期: 9:00〜受付終了16:30。繁忙期は受付延長あり。黒谷入口・エレベーター入口は16:30まで。GW・お盆等は当年の公式営業案内を確認。', closedDays: '年中無休（臨時のコース閉鎖等は公式営業情報を確認）。', price: '個人料金（2026-04-01〜）高校生以上: 通常1,600円 / 繁忙期1,900円 / 閑散期1,350円。中学生: 通常・繁忙期1,300円 / 閑散期1,050円。小学生: 通常・繁忙期850円 / 閑散期700円。繁忙期: GW（4/27〜5/7）・夏季（7/1〜8/31）。閑散期: 12/1〜2月末。', address: '〒754-0511 山口県美祢市秋芳町秋吉3506-2', infoSource: '営業時間・料金・休業日: https://karusuto.com/spot-information/akiyoshido/ ／ 2026年度改定 https://karusuto.com/information/20260401akiyoshidouryoukin/ ／ https://www2.city.mine.lg.jp/material/files/group/1/pl_20260303_01.pdf 。確認日: 2026-12-25。公式資料に秋吉町内の複数住所表記（3506-2、3449-1）があるため住所は既存値を維持し代表点の確認事項とする。季節・特定日の営業延長やコース閉鎖は公式告知を参照。' } },
  kitsune: { name: 'Kitsune no Ashiato', cityName: 'Yamaguchi City', genre: 'Hot springs', summary: 'A place to enjoy foot baths and a cafe in Yuda Onsen. A good rest stop during a walk.', keywords: ['foot bath', 'tea', 'cafe', 'hot spring', 'drive', 'break'], openingHours: 'Facility: 9:00–21:30 (cafe last order 21:00). Foot baths: 9:00–21:30 (official prefectural tourism information).', closedDays: 'Closed on the first and third Wednesday of each month.', price: 'Admission is free. Foot baths: ¥200 for high school age and older; ¥100 for elementary and junior high; free for preschool children (official city information).', address: '2-1-3 Yuda Onsen, Yamaguchi City, Yamaguchi 753-0056, Japan', infoSource: 'Facility hours and closure days (effective Jan 1, 2026): https://www.yuda-onsen.jp/kitsune/ / https://www.yuda-onsen.jp/qa/ . Foot bath hours and fees: https://yamaguchi-tourism.jp/blog/detail_374.html / https://www.city.yamaguchi.lg.jp/site/nanashimachi/152278.html . Checked: 2026-12-25. The facility official site lists postal code 753-0053, while city sources list 753-0056. Existing city-confirmed postal code retained pending confirmation.', original: { name: '狐の足あと', cityName: '山口市', genre: '温泉', summary: '湯田温泉の足湯と喫茶を楽しめる施設。散策の途中の休憩にもおすすめです。', keywords: ['足湯', '喫茶', 'カフェ', '温泉', 'ドライブ', '休憩'], openingHours: '施設全体: 9:00〜21:30（カフェL.O. 21:00）。足湯: 9:00〜21:30（県公式観光情報）。', closedDays: '毎月第1・第3水曜日。', price: '入館無料。足湯: 高校生以上200円 / 小・中学生100円 / 未就学児無料（公式案内）。', address: '〒753-0056 山口県山口市湯田温泉2丁目1-3', infoSource: '施設営業時間・休館日（2026-01-01適用）: https://www.yuda-onsen.jp/kitsune/ ／ https://www.yuda-onsen.jp/qa/ 。足湯時間・料金: https://yamaguchi-tourism.jp/blog/detail_374.html ／ https://www.city.yamaguchi.lg.jp/site/nanashimachi/152278.html 。住所郵便番号は施設公式が753-0053、市公式等が753-0056と不一致。既存の市公式確認値を維持し、郵便番号は要確認。確認日: 2026-12-25。' } },
  vansan: { name: 'Italian Kitchen VANSAN Yamaguchi Yuda', cityName: 'Yamaguchi City', genre: 'Food & dining', summary: 'An Italian restaurant in the Yuda Onsen area for a meal or cafe stop.', keywords: ['Italian', 'restaurant', 'cafe', 'lunch', 'food', 'drive'], openingHours: '11:00–23:00. Last entry and last order were not confirmed.', closedDays: 'Closed during the year-end and New Year period; exact dates vary by year and should be checked in the official notice.', address: '6-8-3 Yuda Onsen, Yamaguchi City, Yamaguchi 753-0056, Japan', infoSource: 'Official name, address, hours and year-end closure: https://vansan-ltd.jp/vansan/yamaguchi-yuda/ . Official launch notice with price range: https://vansan-ltd.jp/vansan-yamaguchi-yuda/ . Checked: 2026-12-25. Prices vary by item and may vary by store; no single typical spend is recorded as a confirmed value.', original: { name: 'Italian Kitchen VANSAN 山口湯田店', cityName: '山口市', genre: 'グルメ', summary: '湯田温泉エリアにあるイタリアンレストラン。食事やカフェ利用の候補です。', keywords: ['イタリアン', 'レストラン', 'カフェ', 'ランチ', 'グルメ', 'ドライブ'], openingHours: '11:00〜23:00。最終入店・ラストオーダーは未確認。', closedDays: '年末年始休業あり（具体的な日付は年ごとの公式告知を確認）。', address: '〒753-0056 山口県山口市湯田温泉6丁目8-3', infoSource: '店舗名・住所・営業時間・休業日: https://vansan-ltd.jp/vansan/yamaguchi-yuda/ 。公式開店告知の価格帯: https://vansan-ltd.jp/vansan-yamaguchi-yuda/ 。確認日: 2026-12-25。価格は商品・店舗で異なり、単一の目安額を公式確定値として記録しない。' } },
  motonosumi: { name: 'Motonosumi Shrine', cityName: 'Nagato City', genre: 'History & culture', summary: 'A seaside shrine in Nagato known for its views of the Sea of Japan and a line of torii gates.', keywords: ['shrine', 'sea', 'scenery', 'drive', 'photo'], openingHours: 'Regular visiting hours: 9:30–16:30. Open on weekends and holidays from Dec 2026 through Feb 2027. Visiting suspensions apply on specified dates from Mar through Nov 2026. Operations from Mar 2027 are not yet confirmed.', closedDays: 'Visiting suspensions apply on specified dates. Check the latest Nagato tourism notice.', price: 'Shrine visit is free. Standard-car parking: ¥300 for the first hour, then ¥100 per additional hour, maximum ¥500 (official tourism information).', address: '498 Tsuo, Yuya, Nagato City, Yamaguchi 759-4712, Japan', infoSource: 'Address, visiting hours and parking: https://yamaguchi-tourism.jp/spot/detail_17060.html . Seasonal access and repair updates: https://nanavi.jp/news/32692/ / https://www.city.nagato.yamaguchi.jp/soshiki/16/37098.html . Checked: 2026-12-25. Visits are allowed Dec 2026–Feb 2027 including weekends and holidays. Torii repair work is expected to continue until after spring 2027; passage through the torii is unavailable during work. The offertory box has been removed. Access after Mar 2027 is unconfirmed.', original: { name: '元乃隅神社', cityName: '長門市', genre: '歴史・文化', summary: '日本海を望む景色と鳥居の連なりで知られる、長門の海辺の神社。', keywords: ['神社', '海', '景色', 'ドライブ', '写真'], openingHours: '通常参拝時間: 9:30〜16:30。2026年12月〜2027年2月は土日祝を含め参拝可。2026年3月〜11月は指定日の参拝休止あり。2027年3月以降の運用は未定。', closedDays: '参拝休止日あり。対象日は長門市観光サイトの最新告知を確認。', price: '参拝無料。駐車場は普通車1時間300円、以後1時間ごと100円、上限500円（公式観光案内）。', address: '〒759-4712 山口県長門市油谷津黄498', infoSource: '住所・参拝時間・駐車場料金: https://yamaguchi-tourism.jp/spot/detail_17060.html 。季節ごとの参拝可否・工事状況: https://nanavi.jp/news/32692/ ／ https://www.city.nagato.yamaguchi.jp/soshiki/16/37098.html 。確認日: 2026-12-25。2026-12〜2027-02は参拝可、鳥居修繕工事は2027年春以降までの見通し。工事中は鳥居をくぐれず、賽銭箱は撤去済み。2027-03以降は未定。' } },
  senjojiki: { name: 'Senjojiki', cityName: 'Nagato City', genre: 'Nature', summary: 'A scenic highland with views over the Sea of Japan. Check the weather and local conditions before you go.', keywords: ['viewpoint', 'sea', 'drive', 'nature', 'scenery'], address: '1138-1 Heki-Naka, Nagato City, Yamaguchi 759-4402, Japan', infoSource: 'Address and scenic-area information: https://yamaguchi-tourism.jp/spot/detail_13373.html / https://nanavi.jp/sightseeing/senjoujiki/ . Checked: 2026-12-25. Official pages do not establish opening hours, closure days or admission fees for the scenic area. The campground is a separate facility; see https://yamaguchi-tourism.jp/spot/detail_13388.html for its fees and use rules.', original: { name: '千畳敷', cityName: '長門市', genre: '自然', summary: '高台から日本海を見渡す景勝地。天候や現地状況を確認してお出かけください。', keywords: ['展望', '海', 'ドライブ', '自然', '景色'], address: '〒759-4402 山口県長門市日置中1138-1', infoSource: '住所・景勝地情報: https://yamaguchi-tourism.jp/spot/detail_13373.html ／ https://nanavi.jp/sightseeing/senjoujiki/ 。確認日: 2026-12-25。景勝地全体の営業時間・休業日・入場料金は公式ページで確認できず未設定。キャンプ場は別施設で、利用料・受付方法・車両乗入不可等の条件は https://yamaguchi-tourism.jp/spot/detail_13388.html を参照。' } },
  karato: { name: 'Karato Market', cityName: 'Shimonoseki City', genre: 'Food & dining', summary: 'A lively market near the Kanmon Strait, known for seafood and a bustling atmosphere.', keywords: ['market', 'food', 'seafood', 'cafe', 'lunch', 'drive'], openingHours: 'Hours vary by market vendor. Ikiiki Bakan-gai food event: Fri/Sat 9:00–15:00 and Sun/holidays 8:00–15:00 (official notice effective May 15, 2026). Vendors may close earlier when sold out.', closedDays: 'Market closure dates follow the official calendar. Individual shops and events have different operating days; check the current calendar.', price: 'Market admission is free. Food and product prices vary by vendor, item and supply.', address: '5-50 Karato-cho, Shimonoseki City, Yamaguchi 750-0005, Japan', infoSource: 'Address and market information: https://www.karatoichiba.com/access/ / https://www.city.shimonoseki.lg.jp/soshiki/62/124285.html . Event schedule: https://www.karatoichiba.com/news/8050/ / https://www.karatoichiba.com/calendars/ . Checked: 2026-12-25. No single opening time or price applies to the whole market; check current vendor and event information.', original: { name: '唐戸市場', cityName: '下関市', genre: 'グルメ', summary: '関門海峡のそばで、海の幸や市場のにぎわいに出会えるスポット。', keywords: ['市場', 'グルメ', '海鮮', 'カフェ', 'ランチ', 'ドライブ'], openingHours: '市場内の各店舗で異なる。活きいき馬関街は金・土9:00〜15:00、日・祝8:00〜15:00（2026-05-15以降の公式告知）。店舗により売切れ等で終了時刻が異なる。', closedDays: '市場カレンダーによる休場日あり。店舗・イベントごとに営業日が異なるため、公式カレンダーを確認。', price: '市場入場無料。商品・飲食料金は店舗、品目、仕入れ等により異なる。', address: '〒750-0005 山口県下関市唐戸町5-50', infoSource: '住所・市場情報: https://www.karatoichiba.com/access/ ／ https://www.city.shimonoseki.lg.jp/soshiki/62/124285.html 。イベント営業日・時間: https://www.karatoichiba.com/news/8050/ ／ https://www.karatoichiba.com/calendars/ 。確認日: 2026-12-25。市場全体に一律の営業時間・料金は設定せず、店舗・イベント単位の最新情報を確認。' } },
  akamagu: { name: 'Akama Shrine', cityName: 'Shimonoseki City', genre: 'History & culture', summary: 'A shrine overlooking the Kanmon Strait with deep ties to the history of Shimonoseki.', keywords: ['shrine', 'history', 'temple', 'walk', 'drive'], openingHours: 'Regular visiting hours for the shrine grounds were not confirmed. Treasure Hall: 9:00–16:30 (prefectural tourism information). Last admission is not listed.', closedDays: 'The prefectural tourism listing says the shrine grounds are open year-round. Treasure Hall closure conditions require confirmation.', price: 'Shrine grounds are free to visit. Treasure Hall admission fee was not confirmed from official information.', address: '4-1 Amidaiji-cho, Shimonoseki City, Yamaguchi 750-0003, Japan', infoSource: 'Address and Treasure Hall hours: https://yamaguchi-tourism.jp/spot/detail_10467.html . Shrine website: https://akama-jingu.com/precinct-information/ . Checked: 2026-12-25. Official pages did not confirm Treasure Hall admission fee or shrine grounds hours; secondary-source values were not adopted.', original: { name: '赤間神宮', cityName: '下関市', genre: '歴史・文化', summary: '関門海峡を望む場所に建つ、下関の歴史にゆかりの深い神宮。', keywords: ['神社', '歴史', '寺院', '散歩', 'ドライブ'], openingHours: '境内の通常参拝時間は公式ページで未確認。宝物殿: 9:00〜16:30（県公式観光情報）。最終入館時刻は未確認。', closedDays: '境内は無休との県公式観光情報あり。宝物殿の休館条件は要確認。', price: '境内参拝無料。宝物殿の入館料は公式情報で確認できず未設定。', address: '〒750-0003 山口県下関市阿弥陀寺町4-1', infoSource: '住所・宝物殿時間・境内休業情報: https://yamaguchi-tourism.jp/spot/detail_10467.html 。公式神宮サイト: https://akama-jingu.com/precinct-information/ 。確認日: 2026-12-25。宝物殿料金・境内の時間帯は公式情報で確定できず未設定。二次資料の料金・開門時刻は採用していない。' } },
}

export function localizeSpot(spot: Spot, language: Language): LocalizedSpot {
  if (language === 'ja') return spot
  const translation = englishSpots[spot.id]
  if (!translation) return spot
  const isDefaultKeywords = spot.keywords.length === translation.original.keywords.length && spot.keywords.every((keyword, index) => keyword === translation.original.keywords[index])
  return {
    ...spot,
    name: spot.name === translation.original.name ? translation.name : spot.name,
    cityName: spot.cityName === translation.original.cityName ? translation.cityName : spot.cityName,
    genre: spot.genre === translation.original.genre ? translation.genre : spot.genre,
    summary: spot.summary === translation.original.summary ? translation.summary : spot.summary,
    keywords: isDefaultKeywords ? translation.keywords : spot.keywords,
    openingHours: spot.openingHours === translation.original.openingHours ? translation.openingHours : spot.openingHours,
    closedDays: spot.closedDays === translation.original.closedDays ? translation.closedDays : spot.closedDays,
    price: spot.price === translation.original.price ? translation.price : spot.price,
    address: spot.address && translation.original.address && addressesMatch(spot.address, translation.original.address) ? translation.address : spot.address,
    infoSource: translation.original.infoSource && spot.infoSource === translation.original.infoSource ? translation.infoSource : spot.infoSource,
  }
}

export function localizeText(language: Language, value: string): string {
  if (language === 'ja') return value
  const translated = ({
    '山口宇部空港': 'Yamaguchi Ube Airport', '新山口駅': 'Shin-Yamaguchi Station', '山口駅': 'Yamaguchi Station', '美祢駅': 'Mine Station', '長門市駅': 'Nagatoshi Station', '下関駅': 'Shimonoseki Station',
    '山口市': 'Yamaguchi City', '美祢市': 'Mine City', '長門市': 'Nagato City', '下関市': 'Shimonoseki City',
  } as Record<string, string>)[value]
  return translated ?? value
}

export function localizeFacilityNotes(language: Language, value: string): string {
  const bilingualNote = value.match(/^【日本語】([\s\S]*?)\r?\n【English】([\s\S]*)$/)
  if (!bilingualNote) return value.replace(/(^|\r?\n)【(?:日本語|English)】[ \t]*/g, '$1')
  const localized = language === 'en' ? bilingualNote[2] : bilingualNote[1]
  return localized.trim() || value.replace(/(^|\r?\n)【(?:日本語|English)】[ \t]*/g, '$1')
}
