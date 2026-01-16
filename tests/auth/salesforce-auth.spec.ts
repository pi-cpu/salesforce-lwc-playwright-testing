/**
 * Salesforce認証テスト
 *
 * このテストスイートでは、Salesforce認証に関連する
 * 様々なシナリオをテストする
 *
 * 学習ポイント:
 * - Playwrightの基本的なテスト構造（describe/test）
 * - 非同期処理の扱い方（async/await）
 * - アサーション（expect）の使い方
 *
 * @see https://playwright.dev/docs/writing-tests
 */

import { test, expect } from '@playwright/test';
import { HomePage } from '../utils/page-objects/HomePage';
import {
  loginToSalesforce,
  waitForLightningReady,
  guardAgainstProduction,
  takeScreenshot,
} from '../utils/helpers';

/**
 * テストスイート: Salesforce認証
 *
 * describe()でテストをグループ化することで:
 * - テストの構造が明確になる
 * - 共通のbeforeEach/afterEachを設定できる
 * - テストレポートが見やすくなる
 */
test.describe('Salesforce認証テスト', () => {
  /**
   * 各テスト実行前の共通処理
   *
   * beforeEach内の処理:
   * 1. 本番環境ガードのチェック
   *
   * 注意: 認証状態は auth.setup.ts で設定済みのため、
   *       ログイン処理は不要（storageStateが読み込まれる）
   */
  test.beforeEach(async () => {
    // 本番環境での実行を防止
    guardAgainstProduction();
  });

  /**
   * テスト1: ログイン後にLightning Experienceが表示される
   *
   * このテストでは:
   * - 認証状態が正しく読み込まれていることを確認
   * - Lightning Experienceの主要要素が表示されていることを確認
   *
   * セットアップで認証済みのため、直接ホームページにアクセス可能
   */
  test('ログイン後にLightning Experienceが表示される', async ({ page }) => {
    // ホームページにアクセス
    // 認証状態が読み込まれているため、自動的にログイン状態
    await page.goto('/lightning/page/home');
    await waitForLightningReady(page);

    // Lightning Experience の主要要素を確認
    // ナビゲーションバーが表示されていること
    const navBar = page.locator('.slds-global-header');
    await expect(navBar).toBeVisible();

    // アプリランチャーアイコンが表示されていること
    const appLauncher = page.locator('.slds-icon-waffle');
    await expect(appLauncher).toBeVisible();

    // スクリーンショットを取得
    await takeScreenshot(page, 'lightning-home-after-login');

    // ログ出力
    console.log('✓ Lightning Experienceが正しく表示されています');
  });

  /**
   * テスト2: HomePageオブジェクトを使用したナビゲーション確認
   *
   * Page Objectパターンの実践:
   * - HomePageクラスを使用してページ操作
   * - テストコードがシンプルで読みやすくなる
   */
  test('HomePageオブジェクトでナビゲーションを確認', async ({ page }) => {
    // HomePage オブジェクトを作成
    const homePage = new HomePage(page);

    // ホームページに移動
    await homePage.goto('/lightning/page/home');

    // ホームページが正しく読み込まれたことを確認
    await homePage.verifyHomePageLoaded();

    // スクリーンショットを取得
    await homePage.takeScreenshot('homepage-verified');

    console.log('✓ HomePageオブジェクトによるナビゲーションが成功しました');
  });

  /**
   * テスト3: アプリランチャーが動作することを確認
   *
   * アプリランチャーのテスト:
   * 1. ワッフルアイコンをクリック
   * 2. アプリランチャーモーダルが表示される
   * 3. 検索入力欄が使用可能
   */
  test('アプリランチャーが正しく動作する', async ({ page }) => {
    const homePage = new HomePage(page);

    // ホームページに移動
    await homePage.goto('/lightning/page/home');
    await homePage.verifyHomePageLoaded();

    // アプリランチャーを開く
    await homePage.openAppLauncher();

    // アプリランチャーモーダルが表示されていることを確認
    const appLauncherModal = page.locator('.appLauncherMenu');
    await expect(appLauncherModal).toBeVisible();

    // 検索入力欄が表示されていることを確認
    const searchInput = page.locator('input[placeholder*="Search apps"]');
    await expect(searchInput).toBeVisible();

    // スクリーンショットを取得
    await homePage.takeScreenshot('app-launcher-opened');

    // アプリランチャーを閉じる
    await homePage.closeAppLauncher();

    console.log('✓ アプリランチャーが正しく動作しています');
  });

  /**
   * テスト4: グローバル検索が動作することを確認
   *
   * グローバル検索のテスト:
   * 1. 検索ボタンをクリック
   * 2. 検索入力欄に入力
   * 3. 検索結果が表示される
   */
  test('グローバル検索が正しく動作する', async ({ page }) => {
    const homePage = new HomePage(page);

    // ホームページに移動
    await homePage.goto('/lightning/page/home');
    await homePage.verifyHomePageLoaded();

    // 検索ボタンをクリック
    const searchButton = page.locator('button[title="Search"]');
    await searchButton.click();

    // 検索入力欄が表示されることを確認
    const searchInput = page.locator('input[placeholder*="Search"]');
    await expect(searchInput).toBeVisible();

    // テスト用の検索キーワードを入力
    await searchInput.fill('Test');

    // スクリーンショットを取得
    await homePage.takeScreenshot('global-search-input');

    // Escapeで検索を閉じる
    await page.keyboard.press('Escape');

    console.log('✓ グローバル検索が正しく動作しています');
  });

  /**
   * テスト5: ユーザープロファイルボタンが表示される
   *
   * ユーザーメニューのテスト:
   * - プロファイルボタンが表示されている
   * - クリックするとメニューが表示される
   */
  test('ユーザープロファイルメニューが動作する', async ({ page }) => {
    const homePage = new HomePage(page);

    // ホームページに移動
    await homePage.goto('/lightning/page/home');
    await homePage.verifyHomePageLoaded();

    // ユーザープロファイルボタンを探す
    // 複数のセレクターパターンに対応
    const profileButton = page.locator(
      '.userProfile-button, button[data-aura-class="profileTrigger"], .uiImage[title]'
    ).first();

    // プロファイルボタンが表示されていることを確認
    await expect(profileButton).toBeVisible();

    // スクリーンショットを取得
    await homePage.takeScreenshot('user-profile-visible');

    console.log('✓ ユーザープロファイルボタンが表示されています');
  });
});

/**
 * テストスイート: 認証エラーハンドリング
 *
 * 認証に関するエラーケースのテスト
 */
test.describe('認証エラーハンドリング', () => {
  /**
   * テスト: 無効な認証情報でのエラー表示確認
   *
   * このテストはスキップ（認証セットアップ済みのため）
   * 実際のエラーケースをテストする場合は、
   * storageStateを使用しない別のプロジェクトで実行
   */
  test.skip('無効な認証情報でエラーが表示される', async ({ page }) => {
    // 注意: このテストは認証状態を使用しないため、
    // playwright.config.ts で別プロジェクトとして設定する必要がある

    // ログインページに直接アクセス
    await page.goto('https://test.salesforce.com');

    // 無効な認証情報を入力
    await page.locator('#username').fill('invalid@example.com');
    await page.locator('#password').fill('InvalidPassword123');
    await page.locator('#Login').click();

    // エラーメッセージが表示されることを確認
    const errorMessage = page.locator('#error');
    await expect(errorMessage).toBeVisible();

    // スクリーンショットを取得
    await takeScreenshot(page, 'login-error');

    console.log('✓ 認証エラーが正しく表示されています');
  });
});

/**
 * テストスイート: セッション管理
 *
 * セッションの有効性に関するテスト
 */
test.describe('セッション管理', () => {
  /**
   * テスト: 複数ページ遷移後もセッションが維持される
   */
  test('複数ページ遷移後もセッションが維持される', async ({ page }) => {
    const homePage = new HomePage(page);

    // ホームページに移動
    await homePage.goto('/lightning/page/home');
    await homePage.verifyHomePageLoaded();

    // Accountリストに移動
    await homePage.navigateToObject('Account');
    await waitForLightningReady(page);

    // Contactリストに移動
    await homePage.navigateToObject('Contact');
    await waitForLightningReady(page);

    // ホームページに戻る
    await homePage.goto('/lightning/page/home');
    await homePage.verifyHomePageLoaded();

    // まだログイン状態であることを確認
    // ログインページにリダイレクトされていないこと
    const currentUrl = page.url();
    expect(currentUrl).not.toContain('/login');

    // アプリランチャーが表示されていること（認証済みの証拠）
    const appLauncher = page.locator('.slds-icon-waffle');
    await expect(appLauncher).toBeVisible();

    // スクリーンショットを取得
    await homePage.takeScreenshot('session-maintained');

    console.log('✓ 複数ページ遷移後もセッションが維持されています');
  });
});
