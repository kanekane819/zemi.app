# やまぐち＋1（仮称）

ANAゼミで開発している、山口宇部空港を利用する到着・出発双方の観光客向けMaaS型観光提案アプリです。旅行中の空き時間や移動経路を活用し、山口県内でもう1か所観光する機会を提供することを目指します。正式なアプリ名は未確定です。

現時点のアプリはReact・TypeScript・Viteで構成され、検索、スポット詳細、写真ギャラリー、お気に入り、訪問記録、ブラウザー内のスポット管理を備えます。高齢者、障がいのある方、外国人観光客、子ども連れなどが使いやすいユニバーサルMaaSを目指します。成果報告会向けMaaS試作では、出発地・最終目的地・利用時間・予備時間・6種類の移動手段と旅行ペースを設定し、移動・滞在・予備時間・選択した空港準備時間を合算した観光候補を専用の検索結果画面に表示します。到着後準備、搭乗準備、レンタカー返却は該当地点の場合だけ任意で加算します。旅行ペース、空港時間設定、出発地・最終目的地の入れ替えをPCのスマートフォン表示で確認済みです。空港設定は初期状態で折りたたみ、見出し右端のアイコンで開閉できます。地点入れ替えボタンはクリック領域の重なりを修正後に動作確認済みです。スマートフォン実機確認は未完了です。経路時間はすべて未実測の試作用仮値で、現在は車・レンタカーと一部徒歩経路のみを登録しています。観光データの読込・保存はlocalStorageのままです。Supabase移行や写真配信基盤は一時保留し、既存ロードマップはROADMAP.mdに保持しています。

## 技術と開発

- React 19 / React DOM 19、TypeScript 6、Vite 8.3.7
- Supabase JavaScript SDK 2.120.1
- lucide-react、Oxlint
- Node.js と npm が必要です（Phase 00確認環境：Node.js `v24.13.1`、npm `11.8.0`）。Node.jsの`engines`指定はありません。

```bash
npm ci
npm run dev
npm run lint
npm run build
```

`build`は`tsc -b`と`vite build`を実行し、`dist/`に出力します。Phase 00では開発サーバーのHTTP 200応答を確認しました。

## リポジトリ・公開環境

- GitHub: <https://github.com/kanekane819/zemi.app>
- Netlify: <https://fluffy-klepon-8bdbab.netlify.app>

このリポジトリ名と公開URLは現時点では変更しません。公開環境の現在の稼働状態やデプロイ設定詳細は未確認です。

## 主なファイル

```text
src/              アプリ本体（App.tsx、スタイル、画像等）
src/lib/          Supabaseクライアント設定
public/           PWAマニフェスト、アイコン等
index.html        HTMLエントリーポイント
package.json      依存関係とスクリプト
.env.example      ローカル環境変数の設定例
supabase/         CLI設定とDBマイグレーション
README.md         プロジェクト案内
SPECIFICATION.md  現行実装と確定した目標仕様
PROGRESS.md       フェーズ進捗と作業履歴
ROADMAP.md        開発フェーズ計画
AGENTS.md         開発共通ルール
```

## 文書

- [仕様書](SPECIFICATION.md)
- [進捗記録](PROGRESS.md)
- [開発ロードマップ](ROADMAP.md)
- [開発共通ルール](AGENTS.md)

日本語文書はBOMなしUTF-8で管理します。
