# Salesforce LWC テスト自動化 - 学習記録

このファイルはObsidianで管理しやすいようにMarkdown形式で記述されています。
学習の進捗と獲得した知識を記録してください。

---

## 📊 進捗状況

### 環境構築
- [ ] Node.js インストール完了
- [ ] npm 依存関係インストール完了
- [ ] Playwright ブラウザインストール完了
- [ ] .env ファイル設定完了
- [ ] 最初のテスト実行成功

### 基本テスト作成
- [ ] ログインテスト作成
- [ ] ナビゲーションテスト作成
- [ ] フォーム操作テスト作成
- [ ] スクリーンショット比較テスト作成
- [ ] エラーハンドリングテスト作成

### 発展的な内容
- [ ] Page Object パターン理解
- [ ] カスタムヘルパー関数作成
- [ ] CI/CD 統合
- [ ] カスタムLWCコンポーネントテスト

---

## 📚 学んだこと

### JavaScript/TypeScript

#### async/await の使い方

```typescript
// 非同期処理を同期的に書ける
// await は Promise が解決するまで待機する

async function example() {
  // ❌ これは動かない（awaitなし）
  // const result = someAsyncFunction();

  // ✅ これが正しい
  const result = await someAsyncFunction();
  console.log(result);
}
```

**学習ポイント:**
- `async` 関数内でのみ `await` が使える
- `await` はPromiseの結果を待つ
- エラーは `try/catch` で処理する

#### Promise の理解

```typescript
// Promise は非同期処理の結果を表すオブジェクト
// 3つの状態: pending(待機中), fulfilled(成功), rejected(失敗)

function fetchData(): Promise<string> {
  return new Promise((resolve, reject) => {
    // 成功時
    resolve('データ');

    // 失敗時
    // reject(new Error('エラー'));
  });
}
```

#### 型定義の重要性

```typescript
// ❌ 型がないと何が入るかわからない
function processData(data) {
  return data.name; // dataにnameがあるか不明
}

// ✅ 型定義があれば安全
interface User {
  name: string;
  email: string;
}

function processData(data: User): string {
  return data.name; // 型が保証されている
}
```

---

### Playwright

#### 自動待機の仕組み

```typescript
// Playwrightは要素が準備完了するまで自動的に待機
// 明示的なsleep()は不要

// ✅ 自動待機（推奨）
await page.locator('button').click();

// ⚠️ 明示的待機（必要な場合のみ）
await page.waitForSelector('.loading', { state: 'hidden' });
```

**待機戦略:**
1. `auto-wait`: デフォルトで有効
2. `waitForLoadState`: ページ全体の状態待機
3. `waitForSelector`: 特定要素の状態待機

#### Shadow DOM 対応

```typescript
// LWCはShadow DOMを使用
// Playwrightは自動的にShadow DOMを貫通

// ✅ 通常のセレクターでOK
await page.locator('lightning-input input').fill('テスト');

// セレクター戦略:
// 1. data-id属性（最も安定）
// 2. SLDSクラス
// 3. ロール属性（アクセシビリティ）
```

#### スクリーンショット比較

```typescript
// ベースラインとの比較でUI変更を検出
const result = await compareScreenshots(
  'current.png',
  'baseline.png'
);

if (!result.match) {
  console.log(`差分: ${result.diffPercentage}%`);
}
```

---

### セキュリティ

#### 環境変数による機密情報管理

```bash
# .env ファイル（Gitにコミットしない）
SALESFORCE_PASSWORD=SecurePassword123

# コードから参照
const password = process.env.SALESFORCE_PASSWORD;
```

**ベストプラクティス:**
- `.env` を `.gitignore` に追加
- 本番環境の認証情報は使用しない
- パスワードは定期的に変更

#### .gitignore の重要性

```gitignore
# 必ず除外するもの
.env
auth-state.json
screenshots/current/
```

---

### Salesforce

#### Lightning Experience の特徴

- 非同期でコンポーネントが読み込まれる
- Shadow DOM を使用
- SLDS（Salesforce Lightning Design System）

#### LWC の理解

```html
<!-- LWCテンプレート例 -->
<template>
  <lightning-card title="My Component">
    <lightning-input
      label="Name"
      data-id="name-input">
    </lightning-input>
  </lightning-card>
</template>
```

**テスト時のポイント:**
- `data-id` 属性を活用
- ローディング完了を待機
- Shadow DOM を意識したセレクター

---

## 📝 テスト実行記録

### テンプレート

```markdown
## テスト実行: YYYY-MM-DD

**環境:**
- Salesforce環境: Sandbox / Production
- ブラウザ: Chromium / WebKit

**実行コマンド:**
```bash
npm run test:e2e
```

**結果:**
- 成功: X件
- 失敗: Y件
- スキップ: Z件

**失敗したテスト:**
1. テスト名: 原因と対策

**学び:**
- 新しく学んだこと

**次回やること:**
- 次のアクション
```

---

## 🎯 次にやること

### 短期（1週間以内）
1. [ ] 全テストを実行して動作確認
2. [ ] エラーが出た場合は原因を調査
3. [ ] スクリーンショットのベースラインを作成

### 中期（1ヶ月以内）
1. [ ] カスタムLWCコンポーネントのテストを追加
2. [ ] テストケースを10件以上に増やす
3. [ ] CI/CD（GitHub Actions）を設定

### 長期
1. [ ] 自動回帰テストを毎日実行
2. [ ] テストカバレッジを向上
3. [ ] チームへの展開

---

## 🔗 参考リンク

### Playwright
- [公式ドキュメント](https://playwright.dev)
- [Best Practices](https://playwright.dev/docs/best-practices)
- [Page Object Model](https://playwright.dev/docs/pom)

### Salesforce
- [LWC Developer Guide](https://developer.salesforce.com/docs/component-library/documentation/en/lwc)
- [SLDS](https://www.lightningdesignsystem.com/)
- [Trailhead](https://trailhead.salesforce.com/)

### TypeScript
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [TypeScript Deep Dive](https://basarat.gitbook.io/typescript/)

---

## 📌 よく使うコマンド

```bash
# テスト実行
npm run test:e2e           # 全テスト
npm run test:e2e:headed    # ブラウザ表示
npm run test:e2e:debug     # デバッグモード

# レポート
npm run test:e2e:report    # HTMLレポート表示

# コード品質
npm run lint               # Lint実行
npm run format             # コード整形
```

---

## 💡 Tips & Tricks

### デバッグのコツ

1. **ブラウザを表示して実行**
   ```bash
   npm run test:e2e:headed
   ```

2. **特定のテストだけ実行**
   ```bash
   npx playwright test -g "テスト名"
   ```

3. **スクリーンショットで状態確認**
   ```typescript
   await page.screenshot({ path: 'debug.png' });
   ```

### セレクター選択の優先順位

1. `data-id` / `data-testid` （最も安定）
2. ロール属性 `[role="button"]`
3. SLDSクラス `.slds-button`
4. テキスト内容 `getByText()`

---

*最終更新: 2025-01-17*
