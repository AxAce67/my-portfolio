# Akiz Portfolio

個人ポートフォリオサイトのソースコードです。  
Next.js App Router + React をベースに、多言語対応、記事ページ、問い合わせフォーム、管理画面を含む構成で運用しています。

公開サイト:

- https://aki.sh

## Overview

このリポジトリは、作品やプロフィールをまとめた公開用サイトです。  
単なる LP ではなく、次のような機能を持っています。

- 多言語切り替え
- プロジェクト一覧と詳細ページ
- 問い合わせフォーム
- Appwrite を使ったコンテンツ管理
- 管理画面からの公開反映

## Stack

- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- react-i18next
- Appwrite
- Framer Motion
- Cloudflare Turnstile

## Features

- プロジェクトカードから詳細への shared element transition
- 日本語 / English を含む多言語 UI
- SEO / OGP / sitemap 対応
- 公開面と管理画面を同一リポジトリで管理
- Tailscale / Beszel を使ったサーバーステータス表示
- モバイル表示と遷移体験の最適化

## Notes

- このリポジトリは主に自分用・公開用です
- 環境変数や外部サービス設定があるため、そのまま clone しても完全には動きません
- Appwrite のプロジェクト ID / エンドポイントは公開向けの値で、書き込み権限はありません

## Local Development

必要最小限のローカル実行手順です。

```bash
npm install
npm run dev
```

起動前に `.env.example` を参考に `.env.local` へ Appwrite の接続先、プロジェクトID、サイトURLを設定します。サイトマップの生成には公開記事の読み取りが必要です。管理画面は実際の Appwrite プロジェクトに接続します。

## ブラウザーテスト

初回は `npx playwright install chromium --only-shell` でブラウザーを用意します。以下を実行し、起動後に別のターミナルから `npm test` を実行します。

```bash
npm run build
npm run preview -- -H 127.0.0.1 -p 3448
```

公開ページはサーバー側で Appwrite のデータを読み込みます。ブラウザーからの管理操作、認証、監視APIはテスト用の応答に置き換え、実際の保存・削除・メール送信は行いません。

## Scripts

```bash
npm run dev
npm run build
npm run start
npm run preview
npm run lint
npm run typecheck
```

## Deployment

DokployではリポジトリルートをBuild Pathにし、Nixpacksでビルドします。`package.json`の`build`/`start`スクリプトが自動検出されるため、`nixpacks.toml`は不要です。DomainのTarget Portは`3000`、Publish Directoryは空欄にします。

公開設定は`NEXT_PUBLIC_*`、Tailscale・Beszel・GitHubの認証情報はサーバー専用環境変数としてDokployのEnvironmentへ登録してください。値はリポジトリへコミットしません。

## 継続的インテグレーション

[Verify portfolio](.github/workflows/verify.yml) は push とプルリクエストで Node.js 22 を使い、依存関係のインストール、Lint、本番ビルド、型検査、Chromium のテストを実行します。CI では [テスト用データ](tests/appwrite-fixture.mjs) をビルドと起動時の Node.js に読み込み、サイトマップにサンプル記事が含まれることを確認します。本番用の認証情報は不要です。テスト用の NODE_OPTIONS は通常の開発やデプロイには設定しないでください。

このワークフローは検証専用です。Dokploy の自動反映は独立しているため、main に直接 push すると検証完了前にデプロイが始まる場合があります。
