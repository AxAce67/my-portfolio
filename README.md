# Akiz Portfolio

[aki.sh](https://aki.sh/ja) は、作ったサービスや開発中のプロジェクトを紹介する個人サイトです。自宅で運用しているサーバーの稼働状況や、アンテナで受信した航空機の位置も公開しています。

[プロジェクト一覧](https://aki.sh/ja/projects) · [サーバー稼働状況](https://aki.sh/ja/servers) · [航空機レーダー](https://aki.sh/ja/radar)

## 技術構成

- Next.js App Router / React / TypeScript
- Tailwind CSS / Framer Motion / react-i18next（8言語）
- Appwrite（認証・記事・画像） / BlockNote（記事編集）

## ローカル起動

Node.js 22 と npm を推奨します。

```sh
npm ci
cp -n .env.example .env.local
```

[.env.example](.env.example) を参考に、`.env.local` に開発用の Appwrite 接続情報とサイト URL を設定します。
`npm run dev` を実行し、[localhost:3000](http://localhost:3000/ja) を開いてください。

管理画面での編集は接続先のデータに反映されます。テスト用データでの検証手順は [GitHub Actions](.github/workflows/verify.yml) を参照してください。

## ブラウザのエラー調査

`npm run build` はブラウザ向けソースマップと対応する JavaScript を `.next/private-sourcemaps/` に保存し、公開する `.next/static/` からマップを取り除きます。元のソースを含むため、非公開のビルド成果物として扱います。配信対象のビルドで `npm run sourcemaps:check` を実行すると、各ファイルのデバッグ ID を照合できます。

本番ではデプロイ後にホスト側のタイマーが約2分間隔で新しいビルドを確認し、ブラウザ用の JavaScript とマップを GlitchTip に送信します。アプリや GitHub Actions に送信用トークンを設定する必要はありません。

手動で再送する場合は、[GlitchTip CLI](https://glitchtip.com/documentation/cli/) と `SENTRY_AUTH_TOKEN` を利用できる非公開の実行環境で、配信するビルドと同じ成果物に対して `npm run sourcemaps:upload` を実行します。送信先は errors.aki.sh の main / akis-portfolio です。トークンはビルド時や通常のテストには不要です。
