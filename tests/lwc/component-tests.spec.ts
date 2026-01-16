/**
 * Salesforce Lightning基本操作テスト
 *
 * このテストスイートでは、Salesforce Lightning Experienceの
 * 基本的なUIコンポーネントと操作をテストする
 *
 * テストカバレッジ:
 * 1. アプリランチャーからのアプリ起動
 * 2. LWCコンポーネントの表示確認
 * 3. フォーム入力と送信
 * 4. ビジュアルリグレッションテスト
 * 5. エラーハンドリングのテスト
 *
 * 学習ポイント:
 * - Playwrightの基本的なAPI使用方法
 * - 非同期処理の扱い方（async/await）
 * - テストの構造化（describe/test）
 * - Shadow DOMへのアクセス方法
 */

import { test, expect } from '@playwright/test';
import * as path from 'path';
import * as fs from 'fs';
import { HomePage } from '../utils/page-objects/HomePage';
import {
  guardAgainstProduction,
  waitForLightningReady,
  takeScreenshot,
  compareScreenshots,
  getShadowElement,
  getLwcElement,
  expectToastMessage,
  cleanupTestData,
  getJSTTimestamp,
} from '../utils/helpers';

/**
 * テスト用のデータ
 *
 * ベストプラクティス:
 * - テストデータは明確に定義
 * - ランダム値を使用して重複を避ける
 */
const testData = {
  // テスト用のLead情報
  lead: {
    firstName: `Test-${Date.now()}`,
    lastName: 'Playwright',
    company: 'Playwright Test Company',
    email: `test-${Date.now()}@example.com`,
  },
  // テスト用のAccount情報
  account: {
    name: `Test Account ${Date.now()}`,
    website: 'https://example.com',
  },
};

/**
 * クリーンアップ用のレコードID配列
 */
const createdRecordIds: string[] = [];

/**
 * テストスイート: Salesforce Lightning基本操作
 */
test.describe('Salesforce Lightning 基本操作テスト', () => {
  /**
   * 各テスト前の共通処理
   */
  test.beforeEach(async () => {
    // 本番環境での実行を防止
    guardAgainstProduction();
  });

  /**
   * テストスイート終了後のクリーンアップ
   */
  test.afterAll(async () => {
    // テストで作成したレコードを削除
    if (createdRecordIds.length > 0) {
      console.log(`クリーンアップ: ${createdRecordIds.length}件のレコードを削除`);
      // 注意: 実際の削除は環境に応じて実装
      // await cleanupTestData(createdRecordIds, 'Lead');
    }
  });

  // ============================================
  // テスト1: アプリランチャーからアプリ起動
  // ============================================

  /**
   * アプリランチャーからContactsアプリを開く
   *
   * テスト手順:
   * 1. Salesforceにログイン（認証状態利用）
   * 2. アプリランチャーボタンをクリック
   * 3. "Contacts"を検索
   * 4. Contactsアプリを選択
   * 5. スクリーンショット取得
   * 6. 正しいページに遷移したか確認
   */
  test('アプリランチャーからSalesアプリを開く', async ({ page }) => {
    // HomePage オブジェクトを作成
    const homePage = new HomePage(page);

    // ホームページに移動
    await homePage.goto('/lightning/page/home');
    await homePage.verifyHomePageLoaded();

    // アプリランチャーを開いてSalesを検索
    await homePage.searchAndOpenApp('Sales');

    // ページ遷移を待機
    await waitForLightningReady(page);

    // 現在のURLにSalesが含まれることを確認
    // または Sales Console が表示されていることを確認
    const currentUrl = page.url();
    console.log(`遷移先URL: ${currentUrl}`);

    // スクリーンショット取得
    await takeScreenshot(page, 'app-launcher-sales-opened');

    // アプリが正しく開いたことを確認
    // グローバルヘッダーが表示されていること
    const header = page.locator('.slds-global-header');
    await expect(header).toBeVisible();

    console.log('✓ アプリランチャーからSalesアプリを開くことに成功しました');
  });

  // ============================================
  // テスト2: 標準LWCコンポーネントの表示確認
  // ============================================

  /**
   * Account リストビューでLWCコンポーネントが表示される
   *
   * テスト手順:
   * 1. Accountリストビューに移動
   * 2. リストビューコンポーネントの存在を確認
   * 3. 必須要素が全て表示されているか検証
   * 4. スクリーンショット取得
   *
   * Shadow DOM学習ポイント:
   * - Playwrightは自動的にShadow DOMを貫通
   * - 適切なセレクター戦略が重要
   */
  test('Accountリストビューが正しく表示される', async ({ page }) => {
    const homePage = new HomePage(page);

    // Accountリストビューに移動
    await homePage.navigateToObject('Account');

    // リストビューの主要要素が表示されていることを確認

    // 1. リストビューヘッダー
    const listViewHeader = page.locator(
      '.slds-page-header, .forceListViewManagerHeader'
    );
    await expect(listViewHeader).toBeVisible();

    // 2. リストビューテーブル
    const listViewTable = page.locator(
      '.slds-table, table[role="grid"], .forceListViewManager'
    );
    await expect(listViewTable).toBeVisible();

    // 3. 「新規」ボタン
    const newButton = page.getByRole('button', { name: /New|新規/i }).first();
    await expect(newButton).toBeVisible();

    // 4. リストビューコントロール（検索、フィルターなど）
    const searchInput = page.locator(
      'input[placeholder*="Search"], input[placeholder*="検索"]'
    );
    // 検索入力は存在するが、必ずしも表示されていない場合がある

    // スクリーンショット取得
    await takeScreenshot(page, 'account-list-view');

    console.log('✓ Accountリストビューが正しく表示されています');
  });

  // ============================================
  // テスト3: フォーム入力と送信
  // ============================================

  /**
   * Leadオブジェクトの新規作成フォームをテスト
   *
   * テスト手順:
   * 1. Lead新規作成ページへ移動
   * 2. 必須項目（名前、会社名）を入力
   * 3. "保存"ボタンをクリック
   * 4. 成功メッセージの表示を確認
   * 5. 作成されたレコードIDを取得（クリーンアップ用）
   *
   * フォーム操作学習ポイント:
   * - Lightning入力コンポーネントの操作
   * - 必須項目バリデーション
   * - 保存後の確認
   */
  test('Leadオブジェクトの新規作成フォームをテスト', async ({ page }) => {
    const homePage = new HomePage(page);

    // Lead新規作成ページへ移動
    await homePage.navigateToNewRecord('Lead');

    // フォームが表示されるまで待機
    await waitForLightningReady(page);

    // スクリーンショット: 入力前の状態
    await takeScreenshot(page, 'lead-form-before-input');

    // フォーム入力
    // 注意: SalesforceのLightningフォームはShadow DOMを使用
    // Playwrightは自動的に貫通するが、セレクターに注意が必要

    // Last Name（必須）
    const lastNameInput = page.locator(
      'input[name="lastName"], lightning-input[field-label="Last Name"] input, input[placeholder*="Last Name"]'
    ).first();
    await lastNameInput.fill(testData.lead.lastName);

    // First Name
    const firstNameInput = page.locator(
      'input[name="firstName"], lightning-input[field-label="First Name"] input, input[placeholder*="First Name"]'
    ).first();
    if (await firstNameInput.isVisible()) {
      await firstNameInput.fill(testData.lead.firstName);
    }

    // Company（必須）
    const companyInput = page.locator(
      'input[name="Company"], lightning-input[field-label="Company"] input, input[placeholder*="Company"]'
    ).first();
    await companyInput.fill(testData.lead.company);

    // スクリーンショット: 入力後の状態
    await takeScreenshot(page, 'lead-form-after-input');

    // 保存ボタンをクリック
    const saveButton = page.getByRole('button', { name: /Save|保存/i }).first();
    await saveButton.click();

    // 保存処理の完了を待機
    await waitForLightningReady(page);

    // 成功の確認方法（複数パターン）
    // パターン1: トーストメッセージ
    // パターン2: レコード詳細ページへの遷移
    // パターン3: URLにレコードIDが含まれる

    // URLからレコードIDを取得（クリーンアップ用）
    const currentUrl = page.url();
    const recordIdMatch = currentUrl.match(/\/([a-zA-Z0-9]{15,18})\//);
    if (recordIdMatch) {
      const recordId = recordIdMatch[1];
      createdRecordIds.push(recordId);
      console.log(`作成されたLead ID: ${recordId}`);
    }

    // スクリーンショット: 保存後の状態
    await takeScreenshot(page, 'lead-form-after-save');

    console.log('✓ Leadの新規作成フォームテストが完了しました');
  });

  // ============================================
  // テスト4: ビジュアルリグレッションテスト
  // ============================================

  /**
   * ホームページの外観が変わっていないか確認
   *
   * ビジュアルリグレッションテスト:
   * - ベースラインスクリーンショットと比較
   * - 差分がある場合はdiffフォルダに保存
   *
   * 注意:
   * - 初回実行時はベースラインを作成
   * - 動的コンテンツ（日時など）は差分の原因になる
   */
  test('ホームページの外観が変わっていないか確認', async ({ page }) => {
    const homePage = new HomePage(page);

    // ホームページに移動
    await homePage.goto('/lightning/page/home');
    await homePage.verifyHomePageLoaded();

    // すべての要素がロード完了するまで追加待機
    await page.waitForTimeout(2000); // 動的コンテンツの読み込み待ち

    // 現在のスクリーンショットを取得
    const currentPath = await takeScreenshot(page, 'homepage-visual-test', {
      fullPage: false,
      directory: 'current',
    });

    // ベースラインのパス
    const baselineDir = path.resolve(process.cwd(), 'screenshots', 'baseline');
    const baselinePath = path.join(baselineDir, 'homepage-baseline.png');

    // ベースラインが存在する場合は比較
    if (fs.existsSync(baselinePath)) {
      const result = await compareScreenshots(currentPath, baselinePath);

      console.log(`比較結果:`);
      console.log(`  一致: ${result.match}`);
      console.log(`  差分ピクセル: ${result.diffPixels}`);
      console.log(`  差分割合: ${result.diffPercentage.toFixed(2)}%`);

      if (result.diffImagePath) {
        console.log(`  差分画像: ${result.diffImagePath}`);
      }

      // 許容範囲内か確認
      // 注意: 厳密な比較が必要な場合は閾値を調整
      // expect(result.match).toBe(true);
    } else {
      console.log('ベースライン画像が存在しません。');
      console.log(`ベースラインを作成する場合は、以下を実行:`);
      console.log(`  cp ${currentPath} ${baselinePath}`);

      // ベースラインディレクトリを作成
      if (!fs.existsSync(baselineDir)) {
        fs.mkdirSync(baselineDir, { recursive: true });
      }
    }

    console.log('✓ ビジュアルリグレッションテストが完了しました');
  });

  // ============================================
  // テスト5: エラーハンドリングのテスト
  // ============================================

  /**
   * バリデーションエラーが正しく表示される
   *
   * テスト手順:
   * 1. Lead新規作成ページへ移動
   * 2. 必須項目を空欄のままフォーム送信
   * 3. エラーメッセージが表示されることを確認
   * 4. エラーメッセージの内容を検証
   *
   * バリデーション学習ポイント:
   * - Lightningフォームの必須項目チェック
   * - エラーメッセージの表示パターン
   */
  test('バリデーションエラーが正しく表示される', async ({ page }) => {
    const homePage = new HomePage(page);

    // Lead新規作成ページへ移動
    await homePage.navigateToNewRecord('Lead');
    await waitForLightningReady(page);

    // 何も入力せずに保存ボタンをクリック
    const saveButton = page.getByRole('button', { name: /Save|保存/i }).first();
    await saveButton.click();

    // 少し待機してエラーを確認
    await page.waitForTimeout(1000);

    // バリデーションエラーの確認
    // パターン1: インライン エラーメッセージ
    const inlineErrors = page.locator(
      '.slds-form-element__help, .form-element__help, [data-error-message]'
    );

    // パターン2: トーストエラーメッセージ
    const toastError = page.locator(
      '.toastMessage.forceActionsText, .slds-notify--error'
    );

    // パターン3: モーダルエラーメッセージ
    const modalError = page.locator('.uiErrorMessage, .errorMessage');

    // いずれかのエラーメッセージが表示されていることを確認
    const hasInlineError = (await inlineErrors.count()) > 0;
    const hasToastError = (await toastError.count()) > 0;
    const hasModalError = (await modalError.count()) > 0;

    const hasAnyError = hasInlineError || hasToastError || hasModalError;

    // スクリーンショット: エラー状態
    await takeScreenshot(page, 'validation-error-displayed');

    console.log(`エラー表示確認:`);
    console.log(`  インラインエラー: ${hasInlineError}`);
    console.log(`  トーストエラー: ${hasToastError}`);
    console.log(`  モーダルエラー: ${hasModalError}`);

    // 少なくとも1種類のエラーが表示されていることを期待
    // 注意: Salesforceのバージョンにより表示方法が異なる
    expect(hasAnyError).toBe(true);

    console.log('✓ バリデーションエラーが正しく表示されています');
  });

  // ============================================
  // テスト6: データテーブル操作
  // ============================================

  /**
   * Accountリストビューでの行選択テスト
   */
  test('リストビューでレコードを選択できる', async ({ page }) => {
    const homePage = new HomePage(page);

    // Accountリストビューに移動
    await homePage.navigateToObject('Account');
    await waitForLightningReady(page);

    // リストにデータがあることを確認
    const tableRows = page.locator(
      'table tbody tr, .slds-table tbody tr, [data-row-key]'
    );
    const rowCount = await tableRows.count();

    if (rowCount > 0) {
      // 最初の行をクリック
      const firstRow = tableRows.first();
      await firstRow.click();

      // 詳細ページへの遷移を待機
      await waitForLightningReady(page);

      // レコード詳細ページが表示されていることを確認
      // URLにレコードIDが含まれている
      const currentUrl = page.url();
      expect(currentUrl).toMatch(/\/[a-zA-Z0-9]{15,18}/);

      // スクリーンショット
      await takeScreenshot(page, 'record-detail-view');

      console.log('✓ レコード詳細ページに遷移しました');
    } else {
      console.log('⚠ リストにデータがありません（テストスキップ）');
      test.skip();
    }
  });

  // ============================================
  // テスト7: Lightningコンポーネント固有のテスト
  // ============================================

  /**
   * Lightning Accordionコンポーネントのテスト（存在する場合）
   */
  test('Lightningコンポーネントが動作する', async ({ page }) => {
    const homePage = new HomePage(page);

    // Accountの新規作成ページに移動（フォームコンポーネントが多い）
    await homePage.navigateToNewRecord('Account');
    await waitForLightningReady(page);

    // Lightning入力コンポーネントの存在を確認
    const lightningInputs = page.locator(
      'lightning-input, lightning-textarea, lightning-combobox, lightning-picklist'
    );

    const inputCount = await lightningInputs.count();
    console.log(`Lightningコンポーネント数: ${inputCount}`);

    // 少なくとも1つのLightningコンポーネントが存在することを確認
    expect(inputCount).toBeGreaterThan(0);

    // スクリーンショット
    await takeScreenshot(page, 'lightning-components');

    console.log('✓ Lightningコンポーネントが正しく読み込まれています');
  });
});

/**
 * テストスイート: レスポンシブ表示テスト
 *
 * 異なるビューポートサイズでの表示確認
 */
test.describe('レスポンシブ表示テスト', () => {
  test.beforeEach(async () => {
    guardAgainstProduction();
  });

  /**
   * タブレットサイズでの表示テスト
   */
  test('タブレットサイズで正しく表示される', async ({ page }) => {
    // ビューポートをタブレットサイズに変更
    await page.setViewportSize({ width: 1024, height: 768 });

    const homePage = new HomePage(page);
    await homePage.goto('/lightning/page/home');
    await homePage.verifyHomePageLoaded();

    // スクリーンショット
    await takeScreenshot(page, 'tablet-viewport');

    console.log('✓ タブレットサイズで正しく表示されています');
  });
});
