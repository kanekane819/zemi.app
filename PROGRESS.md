# 開発進捗 — やまぐち＋1（仮称）

## Git履歴に基づく開発履歴

以下は`main`の履歴に記録された主な項目です（2026-12-10調査時点）。

| 日付 | コミット | 内容 |
| --- | --- | --- |
| 2026-10-22 | `799c2ad` | モバイルMVPを初期化 |
| 2026-10-29 | `fb01506` | ゼミ資料のスポットを追加 |
| 2026-10-29 | `466ab69` | ホーム画面へのインストールに対応 |
| 2026-10-29 | `cb9d41f` | アプリ画面からNetlifyバッジを非表示化 |
| 2026-10-29 | `e3bafe6` | 端末の戻る操作に対応 |
| 2026-10-29 | `f688ab5` | 選択中のモバイルタブのみ強調 |
| 2026-10-29 | `58c443a` | 空をイメージした背景を追加 |
| 2026-10-29 | `a2d0129` | アプリ名表示を背景に合わせて調整 |
| 2026-10-29 | `053dcc2` | ヘッダー余白調整 |
| 2026-10-29 | `7a909e7` | マイページ各セクションをカード化 |
| 2026-10-29 | `c4b922d` | ブラウザー履歴を使った一覧復帰 |
| 2026-10-29 | `eb847d1` | マイページ見出し位置を調整 |
| 2026-10-30 | `a2e2417` | マイページタイトル位置を調整 |
| 2026-10-30 | `2006e9d` | 画面の雲レイヤー位置を調整 |
| 2026-10-30 | `433fe36` | 雲アートワーク位置を調整 |
| 2026-11-05 | `674a6a2` | ドーナツUI配色を変更 |
| 2026-11-06 | `cc6d204` | ローカルスポット管理を追加 |
| 2026-11-06 | `57d18b4` | スポット複数写真ギャラリーを追加 |

## フェーズ状況

### Phase 00 — 開発環境の復旧（完了）

2026-12-10、対象リポジトリとGitHub接続先を確認。Node.js `v24.13.1`、npm `11.8.0`で`npm ci`、lint、buildを実行し成功。開発サーバーが`http://127.0.0.1:5173/`でHTTP 200を返し、利用者から初期画面表示の確認報告あり。作業時にソース・依存定義の変更なし。

### Phase 01 — 既存アプリの確認・文書整備（完了）

2026-12-10、README、現行実装に基づく仕様、進捗記録をBOMなしUTF-8で整備。機能・デザイン変更なし。

### Phase 02 — 全44問の仕様決定（完了）

ChatGPT側で全44問の仕様決定が完了した旨、利用者から報告あり。決定内容は最終仕様書とロードマップに反映する。

### Phase 03 — 最終仕様書・開発計画の反映（完了）

README、SPECIFICATION、PROGRESSの更新とROADMAP、AGENTSの作成を行う。追加方針として、アプリ名は「やまぐち＋1（仮称）」と記し、正式名を未確定事項として扱う。名称一元管理と名称変更時の表示・ページタイトル・PWAマニフェスト・ロゴ・アイコン確認は将来設計事項。GitHub名・公開URLは維持する。

README、SPECIFICATION、PROGRESSを更新し、ROADMAP、AGENTSを作成。アプリ本体、依存関係、Supabase環境・DBは変更していない。文書承認後、`33c8a02`としてコミット・push済み。

### Phase 04 — Supabase環境構築・DB設計（文書更新完了・GitHub保存待ち）

Supabaseプロジェクト`zemi-app`（Free、東京、Healthy）の作成完了を利用者より確認。8テーブル構成、3状態の公開管理、Auth管理者、RLS・明示GRANT、Storage写真管理を設計し、承認を得た。

2026-12-11、`supabase/migrations/20261211141823_phase04_core_schema_and_storage_security.sql`を作成。8テーブル、制約・索引・外部キー、`updated_at`トリガー、管理者判定関数、RLS・GRANT、非公開Storageバケットとポリシーを記載。SPECIFICATION.mdに確定事項と設計を追記。

2026-12-12、npx経由のSupabase CLI `3.6.0`でProject Ref `grwrfncyncijqowzivnk`（`zemi-app`）へのリンクを確認。dry-runは指定マイグレーション1件のみを表示。`--skip-vault`を指定して承認済みマイグレーションを適用し、成功を確認。適用後の履歴でローカル・リモートのversion `20261211141823`が一致。

読み取り専用カタログ照会で8テーブルすべてのRLS有効を確認。外部キー、制約、索引、18ポリシーを確認。`private.is_admin()`はowner `postgres`、SECURITY DEFINER、`search_path=""`、`row_security=off`。anon/authenticatedにEXECUTE可、service_role不可。`admins`はRLS有効、ポリシーなし、anon/authenticated/service_roleのテーブル権限なし。一般データ表はanon SELECTのみ、authenticated CRUD権限。`spot-photos`バケットは非公開、DB上の容量上限・MIME制限はNULL。

**修正マイグレーション：** 適用済みStorage SELECTポリシーの`photo.storage_path = name`は、カタログ上`photo.storage_path = spot.name`に解決されていた。Storage objectとの相関がなく、公開済み写真行の値次第でバケット内全オブジェクトを許可し得る一方、通常の公開画像も取得できない可能性がある。2026-12-12、旧マイグレーションを変更せず`supabase/migrations/20261211154824_phase04_fix_storage_photo_read_policy.sql`を新規作成。既知の旧SELECTポリシーだけをdrop/createし、条件を`photo.storage_path = storage.objects.name`へ修正。対象バケット、`photo_source='storage'`、親スポット`published`、完全一致パスをすべて確認し、管理者判定分岐を維持。StorageのINSERT/UPDATE/DELETEポリシーは変更しない。

**ポリシー重複確認：** 適用済みDBの`storage.objects`にはポリシーが4本（SELECT 1、INSERT/UPDATE/DELETE各1）だけ存在し、別の広いSELECTポリシーはなかった。4本はいずれもPERMISSIVE。公開データ8表では各1本の公開用SELECTと管理者用ALLポリシーを確認。`admins`にポリシーはない。匿名アクセスはRLSとテーブル権限で制御される。

**修正式の読み取り検証：** 対象Refに対し、修正条件を含む`EXPLAIN (VERBOSE, COSTS OFF)`を`db query --read-only`で実行。実行計画に`Join Filter: (photo.storage_path = objects.name)`が出て、比較がStorage objectの`name`に相関することを確認。SQL適用・db pushはしていない。

**適用・構成確認（2026-12-12）：** Project Refを明示して接続先`zemi-app`を再確認。`db push --dry-run`は`20261211154824_phase04_fix_storage_photo_read_policy.sql`の1件だけを表示し、同マイグレーションを適用。ローカル・リモートの履歴は`20261211141823`と`20261211154824`で一致。読み取り専用カタログでStorage SELECTポリシーが1本であること、条件が`photo.storage_path = objects.name`に相関し、対象バケット・`photo_source='storage'`・公開親スポットを判定することを確認。Storageの管理者限定INSERT/UPDATE/DELETEポリシーも維持。`storage.objects`に他のSELECTポリシーなし。8公開データ表のRLS・GRANT、`admins`の権限なし、`private.is_admin()`の所有者・SECURITY DEFINER・空search_path・row_security=off・anon/authenticated EXECUTE権限を再確認。バケットは非公開、容量上限・MIME制限は未設定。

**セキュリティ実動作検証（2026-12-12）：** 作成前に既存スポット、写真、管理者、対象バケット画像、Authユーザーが各0件であることを確認。一時Authユーザー2件（一般・管理者）、公開/下書き/非公開のスポットと写真3件、Storage画像4件（孤立画像1件）を作成し、service keyはテストアカウント作成・削除に限って使用。一般利用者の試験はanon keyまたは各ユーザーのAuthセッションで行った。

匿名・一般認証ユーザーでは、公開スポット/写真メタデータのみ取得可能、下書き・非公開は0行、未登録画像の直接取得はHTTP 400。公開画像はHTTP 200、下書き・非公開画像はHTTP 400。公開画像の署名付きURL発行は可能、下書き・非公開・孤立画像の発行はHTTP 400。`admins`直接参照は匿名HTTP 401、認証ユーザーHTTP 403。DB INSERTは匿名401、一般認証403。Storageアップロード・更新は両者ともHTTP 400。Storage削除APIはHTTP 200を返したが、管理者セッションで対象画像が残存することを確認し、削除は実行されていないと判定。

有効なテスト管理者は公開・下書き・非公開のスポット/画像と孤立画像を取得でき、DB登録・更新とStorageアップロードも成功。管理者レコードを無効にした後はDBの下書きが0行となったが、同じJWTで下書き画像の直接取得がHTTP 200となる不一致を検出したため、原因調査へ移行。

**原因調査・再現試験（2026-12-12）：** 対象Ref`grwrfncyncijqowzivnk`のみで一時Auth管理者、下書きスポット、画像2枚を作成。1枚は管理者有効中に取得してCDNを温め、もう1枚は未取得の比較用とした。実アクセスにはanon keyとAuthの利用者JWTを使用し、secret keyはAuthテストアカウント作成/削除と後片付けだけに使用。

直接取得は従来形式`/storage/v1/object/spot-photos/{path}`と、現行ドキュメントの認証付き形式`/storage/v1/object/authenticated/spot-photos/{path}`を比較。管理者有効時、最初の取得はHTTP 200・PNG本体68 byte・`cf-cache-status: MISS`、同一画像の次の取得はHTTP 200・68 byte・`HIT`。管理者レコード無効化後、同じJWT・同じURLでは両形式とも`HIT`でHTTP 200となり、返却68 byteはテスト画像と完全一致。応答は`Cache-Control: private, no-cache`、同一ETag、`Age`ヘッダーなしだった。

同じJWTでも`Cache-Control: no-cache, no-store, max-age=0`と`Pragma: no-cache`を付け、固有クエリを加えた取得はHTTP 400・`cf-cache-status: BYPASS`となり画像本体は返らなかった。管理者有効中に一度も取得しなかった画像も無効化後はHTTP 400/BYPASS。匿名利用者と無効化後に再ログインした新JWTもHTTP 400/BYPASS。同一ユーザーのJWTはrole=`authenticated`とsubjectが同じで、再ログイン後のJWT文字列だけが変わった。スポットDB APIは有効中1行、同一JWTの無効化後・新JWTとも0行。

JWT subjectを設定した読み取り用関数照会では`private.is_admin()`が有効中`true`、無効化後`false`。Storage SELECTポリシー定義は`bucket_id`、写真登録パスと`objects.name`の一致、親スポットの公開状態、管理者判定を保っており変更なし。キャッシュ回避でHTTP 400になることも、オリジン側ポリシーが無効化後のアクセスを拒否することと整合する。よって原因はRLS関数の判定不良ではなく、同一JWTで既に許可された応答がStorage CDNのキャッシュHITとして返り、DBの管理者状態が再評価されないこと。

署名付きURLは直接取得とは別の`/storage/v1/object/sign/...`経路。管理者有効中に発行したURLは無効化後もHTTP 200で画像68 byteを返し、新しい署名URLの発行は同一/新JWTともHTTP 400。発行済み署名URLは期限までのBearer URLとして扱う。

**推奨対応（未実施）：** 管理者無効化や公開停止を即時反映する必要がある画像を、キャッシュされるStorage直接URLだけで配信しない。毎回権限を再確認するサーバー側配信経路とキャッシュ禁止を検討し、状態変更時のCDN purgeやAuthセッション失効も組み合わせる。署名付きURLは短い有効期限にし、即時取消できる前提にしない。Cache-Controlだけでは今回のHITを防げなかったため、運用設計では実APIのキャッシュヘッダーを再検証する。

署名付きURLは公開状態で発行後にスポットを下書きへ変更しても、期限内の取得がHTTP 200となることを確認。公開停止後の新規匿名署名はHTTP 400。発行済みURLは期限まで残存するため、利用時の有効期限管理が必要。

**後片付け：** 今回作成したスポット・写真・Storage object・管理者行・Authユーザーを削除。読み取り専用照会で対象データとテスト用Authユーザーがすべて0件であることを確認。既存のマイグレーション履歴・Storage SELECTポリシー・非公開バケットは維持。

**当時の未検証事項（後続試験で更新）：** 署名付きURLの期限切れ後の挙動と管理者によるStorage既存画像の更新/削除は、以下の追加試験で確認済み。CDN purgeの効果・伝播時間、あらゆる配信経路での即時失効は未検証。

一時Authユーザーと試験データ/画像は作成後に削除し、残存0件を確認。アプリ本体・パッケージ・スキーマ・ポリシーは変更していない。正式観光データ移行・正式管理者作成・コミット・pushは未実施。

2026-12-12、既存マイグレーションを保持したまま`supabase init`を実行し、`supabase/config.jsonc`、`supabase/.gitignore`、`supabase/README.md`を新規作成。CLI設定の`project_id`はローカル識別子で、リモートリンク先は`.temp`に記録。ローカルStorageのCLI既定`file_size_limit: 50MiB`は本番設定ではない。許可MIMEタイプは未設定。ローカルDBバージョンはリモート照合前の既定値。


**追加セキュリティ検証（2026-12-12）：** 作成前に対象プロジェクトのスポット、写真、管理者、spot-photos内Storage object、Auth userが各0件であることを再確認。zemi-appだけに一時管理者・一般ユーザー各1件、下書きスポット1件、画像3件を作成し、実APIで確認後すべて削除した。

既存Storage画像の更新は匿名・一般認証ともHTTP 400で拒否、有効な管理者はHTTP 200。異なる画像内容への置換後、管理者が発行した一時署名付きURLのGETでHTTP 200・13057 byteを取得し、SHA-256が更新画像と一致することを確認。認証付き直接GETはこの読戻し試験でHTTP 400となり、当該経路での確認は未了。匿名削除はHTTP 400で拒否。一般ユーザーの削除APIはHTTP 200を返したが、管理者で再取得すると画像が残存し、実削除されていないことを確認。管理者削除はHTTP 200で、削除後の取得は拒否された。したがってHTTP 200単独では削除成功の根拠とせず、対象オブジェクトの存否も確認する。

有効期限3秒の署名付きURLは発行直後HTTP 200・画像68 byteを返し、6秒後はHTTP 400で画像を返さなかった。別画像を管理者有効中にキャッシュへ載せた後、管理者を無効化し、Cache-Control: no-cache, no-store, max-age=0、Pragma: no-cacheと固有クエリを付けて取得。cf-cache-status: BYPASS、HTTP 400となり、画像本体は返らなかった。キャッシュを回避しない場合の権限取消後アクセスが残る既知のリスクは解消したとみなさず、Phase 05に引き継ぐ。

後片付け後、今回作成したスポット、写真行、管理者行、Storage object、Auth userはすべて残存0件。スキーマ・ポリシー・アプリ本体は変更していない。Phase 04のDB/Storage構築および実動作検証は完了。画像のキャッシュ失効・配信設計は未確定であり、機密性の高い画像の登録を停止し、Phase 05で検討・検証する。

**第7工程 — Supabase接続・アプリ動作確認（2026-12-17）：** 既存Vite/React構成とlocalStorage保存を維持したまま、@supabase/supabase-js 2.120.1を固定バージョンで導入。src/lib/supabase.tsに共通クライアントを追加し、VITE_SUPABASE_URLとVITE_SUPABASE_PUBLISHABLE_KEYを優先、VITE_SUPABASE_ANON_KEYを互換用に使用。環境変数が未設定または不足する場合はクライアントをnullにし、既存アプリの起動を妨げない。

.env.exampleに設定例を用意し、.gitignoreで.env*を除外、.env.exampleのみ追跡対象とした。ローカルの.env.localにはzemi-app（Project Ref grwrfncyncijqowzivnk）のURLとpublishable keyのみを設定し、Git除外を確認。secret key、service_role key、DBパスワードは使用していない。

SDKで公開済みspotsの件数を読み取り専用照会し、zemi-appへの接続成功・0件を確認（まだ公開スポットなし）。更新後のnpm auditは脆弱性0件、npm run lintとnpm run buildも成功。Vite開発サーバーでは環境変数あり/なしの双方でindex、main、App、SupabaseクライアントモジュールがHTTP 200。ブラウザー実行ファイルが環境にないため視覚・操作確認は未実施。App.tsx、UI、既存localStorage処理は変更していない。観光データ移行、DB/Storage変更、管理者画面実装は行っていない。

npm auditが検出したCVE-2026-140097（GHSA-p4f5-76q4-ffq7）は、Vite開発サーバーをネットワークへ公開した場合に不正なリクエストで任意コード実行が可能となるCritical脆弱性。対象はVite 8.3.0〜8.3.6、8.2.0〜8.2.4等で、8.3系の修正版は8.3.7。現行Node.js v24.13.1は要件を満たし、@vitejs/plugin-react 6.1.2のpeer範囲vite ^8.0.0とも互換。Viteのみ8.3.4から8.3.7へ固定更新し、必要な関連依存だけlockfileを更新。npm auditは脆弱性0件。

第8工程「仕様書更新・GitHub保存」は、仕様書・ロードマップの更新と検証を完了し、GitHub保存待ちです。コミット・pushは未実施です。

**第8工程 — 仕様書更新・GitHub保存（2026-12-17）：** 利用者による画面・機能確認結果を受領。トップ画面、検索、一覧、詳細、長門市・2時間・自然の検索条件、メイン写真、Googleマップ遷移、お気に入り、訪問記録、再読み込み後の保存維持は正常。環境変数なしでのトップ画面・検索・旅行記録も正常との報告。複数写真の切替は未検証。`.env.local`は元の名前に復元済みとの報告を受けた。

既存課題としてヘッダーのアプリ名とナビゲーションの重なり、実際の観光地とイメージ写真の不一致、Googleマップの出発地が現在地になる点、Storage CDNキャッシュ・署名付きURLの権限取消対策を記録。写真内容・権利確認と配信対策はPhase 05、出発地設定はPhase 07以降、ヘッダーはPhase 09で扱う。

README、SPECIFICATION、ROADMAPを更新し、現行のSupabaseクライアント接続土台と未実装のクラウド読込・保存を区別。Phase 05の開始条件・範囲、既存改善課題を記録。AGENTS.mdの共通ルール変更は不要と判断。`.env.local`は追跡対象外で、`.env.local.backup`は作業ツリーに存在しない。`.env.example`のみ環境設定ファイルのコミット候補。CLI一時ファイルは`supabase/.temp`にあり、`supabase/.gitignore`で除外。秘密鍵・認証情報がコミット候補に含まれないことを確認。

`npm audit`（脆弱性0件）、`npm run lint`、`npm run build`、`git diff --check`に成功。5文書はBOMなしUTF-8。アプリ本体・DB・Storageは変更していない。変更内容の文書確認は完了したが、指示によりコミット・pushは未実施。
**Phase 05以降の対応事項：** スポット削除ではStorageオブジェクトが外部キーのカスケードで削除されず孤立し得る。アプリ側でStorage削除を先行し、失敗時にDB削除を中止・再試行できるようにする。削除途中で残った孤立ファイルを検出・整理する運用も検討する。

## 現在の課題・改善候補

- ヘッダーのタイトルとナビゲーションが画面幅によって重なる可能性があり、実機確認と必要時の改善が未実施。
- 現行アプリは経路・移動時間計算、クラウド保存、認証、同期、CSV、分析に未対応。
- CDNキャッシュや有効期間内の署名付きURLにより権限取消後も画像取得が残るリスクがある。Phase 05で対策が確立・検証されるまで機密性の高い画像を登録しない。
- 写真の内容と実際の観光地が一致しない例がある。写真登録・選択移行前に現物と出典・権利を確認する。
- Googleマップ連携の出発地が現在地になる。登録済み地点・任意地点・現在地の選択仕様はPhase 07以降で扱う。
- 複数写真ギャラリーの切替動作は利用者確認が未実施。
- 営業情報等の確認責任、写真の出典・利用許諾、運営体制、運用費が未確定。
- 正式なアプリ名、名称管理方式、飛行機への推奨余裕時間、おすすめ評価式、分類名、外部移動時間データ等が未確定。
- Netlifyデプロイ設定詳細は未確認。

## 次の作業

第8工程の文書更新と検証は完了。コミット・pushは未実施。GitHub保存後、Phase 05の開始前に写真配信・キャッシュ失効対策、既存9スポットのバックアップと選択移行手順、写真の内容・権利確認方法を整える。Phase 05は未着手であり、開始前の承認を得る。
