# Salesforce LWC UIテスト自動化フレームワーク

Playwright + TypeScriptによるSalesforce Lightning Web Componentsの自動UIテストフレームワーク

## 📋 目次

1. [概要](#概要)
2. [必要な環境](#必要な環境)
3. [インストール](#インストール)
4. [環境変数設定](#環境変数設定)
5. [テスト実行](#テスト実行)
6. [プロジェクト構造](#プロジェクト構造)
7. [学習ポイント](#学習ポイント)
8. [セキュリティ注意事項](#セキュリティ注意事項)
9. [トラブルシューティング](#トラブルシューティング)
10. [参考資料](#参考資料)

---

## 概要

このフレームワークは、Salesforce LWCコンポーネントのUIテストを自動化し、
スクリーンショット比較によるビジュアルリグレッションテストを実現します。

### 主な機能

- **Salesforce自動ログイン**: 認証状態を保存して再利用
- **Shadow DOM対応**: LWCコンポーネントへの確実なアクセス
- **スクリーンショット自動取得・比較**: ビジュアルリグレッションテスト
- **Page Objectパターン**: テストコードの再利用性向上
- **TypeScript**: 型安全なコードでバグを事前に防止

### テストカバレッジ

| テストカテゴリ | 説明 |
|---------------|------|
| 認証テスト | ログイン、セッション維持 |
| ナビゲーション | アプリランチャー、ページ遷移 |
| フォーム操作 | 入力、バリデーション、保存 |
| ビジュアル | スクリーンショット比較 |
| LWCコンポーネント | Shadow DOM要素の操作 |

---

## 必要な環境

| 要件 | バージョン |
|------|-----------|
| Node.js | v18以上 |
| npm | v9以上 |
| OS | macOS / Windows / Linux |
| Salesforce | Sandbox環境（推奨） |

### Salesforce要件

- Lightning Experience が有効化されていること
- テスト用ユーザーアカウント
- セキュリティトークン（IPアドレス制限がある場合）

---

## インストール

### 方法1: 自動セットアップ（推奨）

```bash
# セットアップスクリプトに実行権限を付与
chmod +x setup.sh

# セットアップを実行
./setup.sh
```

### 方法2: 手動セットアップ

```bash
# 依存関係をインストール
npm install

# Playwrightブラウザをインストール
npx playwright install

# 環境変数ファイルを作成
cp .env.example .env
```

---

## 環境変数設定

`.env`ファイルを編集して、Salesforce認証情報を設定してください。

```bash
# Salesforce組織のログインURL
# Sandbox: https://test.salesforce.com
# 本番（非推奨）: https://login.salesforce.com
SALESFORCE_INSTANCE_URL=https://test.salesforce.com

# ユーザー名
SALESFORCE_USERNAME=your-email@example.com

# パスワード
SALESFORCE_PASSWORD=YourSecurePassword123

# セキュリティトークン（必要な場合）
SALESFORCE_SECURITY_TOKEN=YourToken

# テスト環境（sandbox推奨）
SALESFORCE_ENV=sandbox
```

### ⚠️ セキュリティ警告

- `.env`ファイルは**絶対にGitにコミットしない**こと！
- 本番環境の認証情報は使用しないこと
- パスワードは定期的に変更すること

---

## テスト実行

### 基本的なコマンド

```bash
# 全E2Eテストを実行
npm run test:e2e

# 特定のテストファイルのみ実行
npm run test:e2e tests/auth/salesforce-auth.spec.ts

# 認証テストのみ実行
npm run test:e2e:auth

# LWCテストのみ実行
npm run test:e2e:lwc
```

### デバッグ用コマンド

```bash
# UIモードで実行（ステップ実行が可能）
npm run test:e2e:ui

# ヘッドフルモードで実行（ブラウザを表示）
npm run test:e2e:headed

# デバッグモードで実行
npm run test:e2e:debug
```

### レポートと結果

```bash
# HTMLレポートを表示
npm run test:e2e:report

# スクリーンショットのベースラインを更新
npm run test:e2e:update-snapshots
```

---

## プロジェクト構造

```
uitest/
├── tests/                          # テストファイル
│   ├── auth/                       # 認証関連テスト
│   │   ├── auth.setup.ts           # 認証セットアップ
│   │   └── salesforce-auth.spec.ts # 認証テスト
│   ├── lwc/                        # LWCコンポーネントテスト
│   │   └── component-tests.spec.ts # メインテストスイート
│   └── utils/                      # ユーティリティ
│       ├── helpers.ts              # ヘルパー関数
│       └── page-objects/           # Page Objectクラス
│           ├── BasePage.ts         # 基底クラス
│           └── HomePage.ts         # ホームページ
├── screenshots/                    # スクリーンショット
│   ├── baseline/                   # 比較用の基準画像
│   ├── current/                    # テスト実行時の画像
│   └── diff/                       # 差分画像
├── docs/                           # ドキュメント
│   └── learning-notes.md           # 学習ノート
├── playwright.config.ts            # Playwright設定
├── tsconfig.json                   # TypeScript設定
├── .env.example                    # 環境変数テンプレート
├── setup.sh                        # セットアップスクリプト
└── README.md                       # このファイル
```

---

## 学習ポイント

このプロジェクトを通じて習得できる技術・概念：

### JavaScript/TypeScript

| 概念 | 説明 | 使用箇所 |
|-----|------|---------|
| async/await | 非同期処理の同期的な記述 | 全テストファイル |
| Promise | 非同期処理の基礎 | helpers.ts |
| 型定義 | TypeScriptの型システム | 全ファイル |
| クラスと継承 | OOP基礎 | Page Objects |
| 分割代入 | オブジェクト操作 | helpers.ts |

### Playwright

| 機能 | 説明 | 使用箇所 |
|-----|------|---------|
| 自動待機 | 要素が準備完了するまで待機 | 全テスト |
| Shadow DOM | LWC要素へのアクセス | component-tests |
| storageState | 認証状態の保存・復元 | auth.setup.ts |
| screenshot | スクリーンショット取得 | helpers.ts |
| Page Object | テストの構造化 | page-objects/ |

### セキュリティ

| 概念 | 説明 | 実装箇所 |
|-----|------|---------|
| 環境変数 | 機密情報の安全な管理 | .env |
| 本番環境保護 | 誤実行の防止 | helpers.ts |
| .gitignore | 認証情報の漏洩防止 | .gitignore |

### Salesforce

| 概念 | 説明 | 関連ファイル |
|-----|------|-------------|
| Lightning Experience | モダンUI | 全テスト |
| LWC/Shadow DOM | コンポーネント構造 | helpers.ts |
| 認証フロー | ログインとセッション | auth/ |

---

## セキュリティ注意事項

### 必ず守ること

1. **認証情報の管理**
   - `.env`ファイルは絶対にコミットしない
   - 共有PCでは環境変数を削除する

2. **テスト環境**
   - 本番環境ではテストを実行しない
   - Sandbox環境を使用する

3. **スクリーンショット**
   - 機密情報が写り込んでいないか確認
   - 不要な画像は定期的に削除

### 本番環境ガード

```typescript
// helpers.ts で本番環境チェックを実施
guardAgainstProduction();
```

このガード関数は以下をチェック:
- 環境変数 `SALESFORCE_ENV` が `production` でないこと
- ログインURLが本番URLでないこと

---

## トラブルシューティング

### 問題: ログインができない

```
原因: 認証情報が正しくない、またはセキュリティトークンが必要

解決策:
1. .envファイルの認証情報を確認
2. セキュリティトークンを取得して設定
   - Salesforce > 設定 > 個人情報 > セキュリティトークンのリセット
3. IPアドレス制限を確認
```

### 問題: Shadow DOM要素が見つからない

```
原因: セレクターが適切でない

解決策:
1. 要素のdevtools確認（Elements > Shadow DOM展開）
2. data-id属性やSLDSクラスを使用
3. Playwrightのセレクター調整
   - 例: page.locator('lightning-input input')
```

### 問題: スクリーンショット比較が失敗する

```
原因: 動的コンテンツやサイズの違い

解決策:
1. viewportサイズを統一（playwright.config.ts）
2. 待機時間を調整（waitForLightningReady）
3. 許容差分の閾値を調整（SCREENSHOT_DIFF_THRESHOLD）
```

### 問題: タイムアウトエラー

```
原因: Salesforceの読み込みが遅い

解決策:
1. タイムアウト値を増加（playwright.config.ts）
   - timeout: 60000 → 90000
2. ネットワーク状態を確認
3. 適切な待機戦略を使用
```

---

## 参考資料

### 公式ドキュメント

- [Playwright Documentation](https://playwright.dev)
- [Salesforce LWC Developer Guide](https://developer.salesforce.com/docs/component-library/documentation/en/lwc)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [SLDS (Salesforce Lightning Design System)](https://www.lightningdesignsystem.com/)

### 学習リソース

- [Playwright Best Practices](https://playwright.dev/docs/best-practices)
- [Page Object Model Pattern](https://playwright.dev/docs/pom)
- [Visual Comparisons](https://playwright.dev/docs/test-snapshots)

### コミュニティ

- [Playwright Discord](https://discord.com/invite/playwright)
- [Salesforce Trailblazer Community](https://trailblazers.salesforce.com/)
- [Salesforce Stack Exchange](https://salesforce.stackexchange.com/)

---

## ライセンス

MIT License

---

## 作成者

V

## 最終更新

2025-01-17
