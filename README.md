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
