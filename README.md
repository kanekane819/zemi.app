# やまぐち＋1

ANAゼミのMaaSアプリです。山口宇部空港を起点に、山口県内で「もう1か所」訪れるきっかけを作り、県内周遊を促進することを目的としています。

## 使用技術

- React 19 / React DOM 19
- TypeScript 6
- Vite 8
- lucide-react（アイコン）
- Oxlint（lint）

バージョン範囲は `package.json` を参照してください。実際にインストールされた解決バージョンは `package-lock.json` に記録されます。

## 開発環境と起動方法

Node.js と npm が必要です。Phase 00の確認環境は Node.js `v24.13.1`、npm `11.8.0` でした。`package.json` に Node.js の `engines` 指定はありません。

```bash
npm ci
npm run dev
```

Viteが表示するローカルURLをブラウザーで開きます。Phase 00では `http://127.0.0.1:5173/` でHTTP 200の応答を確認しました。

## lint・build

```bash
npm run lint
npm run build
```

`build` は `tsc -b` に続けて `vite build` を実行し、成果物を `dist/` に出力します。必要に応じ、ビルド成果物を `npm run preview` でローカル確認できます。

## リポジトリと公開先

- GitHub: <https://github.com/kanekane819/zemi.app>
- Netlify: <https://fluffy-klepon-8bdbab.netlify.app>

公開先の現在の稼働状態は、この資料の作成時には確認していません。

## 主なファイル構成

```text
src/
  App.tsx       画面、画面遷移、検索、スポット・お気に入り・訪問記録の処理
  App.css       アプリ画面のスタイル
  index.css     全体の基本スタイル
  main.tsx      Reactアプリのエントリーポイント
  assets/       画像等のアセット
public/
  site.webmanifest  PWAマニフェスト
  app-icon.svg      アプリアイコン
index.html          HTMLエントリーポイント
vite.config.ts      Vite設定
package.json        依存関係と実行スクリプト
package-lock.json   npm依存関係ロック
README.md           プロジェクト案内
SPECIFICATION.md    現行仕様と制約
PROGRESS.md         開発履歴と進捗
```

## 引き継ぎ資料

- [仕様書](SPECIFICATION.md)
- [進捗記録](PROGRESS.md)
