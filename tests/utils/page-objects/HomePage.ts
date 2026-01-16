/**
 * Salesforce Lightning ホームページ
 *
 * Lightning Experienceのホーム画面を操作するためのPage Objectクラス
 *
 * 主な機能:
 * - アプリランチャーの操作
 * - グローバル検索
 * - ナビゲーションメニュー操作
 * - クイックアクション実行
 *
 * @example
 * const homePage = new HomePage(page);
 * await homePage.openAppLauncher();
 * await homePage.searchAndOpenApp('Sales');
 */

import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';
import { waitForLightningReady } from '../helpers';

/**
 * アプリ情報の型定義
 */
interface AppInfo {
  name: string;
  description?: string;
}

/**
 * ホームページクラス
 *
 * BasePageを継承し、ホーム画面固有の機能を追加
 */
export class HomePage extends BasePage {
  // ============================================
  // セレクター定義
  // ============================================

  /**
   * ページ内で使用するセレクターを一箇所に集約
   *
   * メリット:
   * - UIが変更された場合の修正箇所を1箇所に限定
   * - セレクターの意図が明確になる
   * - IDEの補完が効く
   *
   * セレクター命名規則:
   * - 要素の役割を表す名前を使用
   * - キャメルケースで記述
   */
  private selectors = {
    // アプリランチャー関連
    appLauncherButton: '.slds-icon-waffle', // ワッフルアイコン（9つの点）
    appLauncherModal: '.appLauncherMenu',
    appSearchInput: 'input[placeholder*="Search apps"]',
    appTile: '.slds-app-launcher__tile',
    allAppsButton: 'button:has-text("View All")',

    // グローバル検索関連
    globalSearchButton: 'button[title="Search"]',
    globalSearchInput: 'input[placeholder*="Search"]',
    searchResults: '.search-results',

    // ナビゲーション関連
    navBar: '.slds-global-header',
    setupGear: '.setupGear, [title="Setup"]',
    helpButton: '[title="Help"]',
    notificationBell: '[title="Notifications"]',

    // ユーザーメニュー関連
    userProfileButton: '.userProfile-button, button[data-aura-class="profileTrigger"]',
    userMenu: '.uiPopupTarget',
    logoutLink: 'a:has-text("Log Out")',

    // ホームコンテンツ関連
    homeContainer: '.homeContainer, .forceBaseLayoutContainer',
    assistantPanel: '.forceAssistant',
    recentItems: '.slds-page-header__detail-row',

    // Lightningコンポーネント共通
    loadingSpinner: '.slds-spinner',
    toastMessage: '.toastMessage, .slds-notify__content',
  };

  /**
   * コンストラクタ
   *
   * @param page - Playwrightのページオブジェクト
   */
  constructor(page: Page) {
    // 親クラスのコンストラクタを呼び出し
    // super()は必ず最初に呼び出す必要がある
    super(page, 'HomePage');
  }

  // ============================================
  // アプリランチャー操作
  // ============================================

  /**
   * アプリランチャーを開く
   *
   * アプリランチャー:
   * - 左上のワッフルアイコン（9つの点）をクリックして開く
   * - 全てのアプリやアイテムにアクセス可能
   *
   * @returns Promise<void>
   */
  async openAppLauncher(): Promise<void> {
    this.log('アプリランチャーを開きます');

    // ワッフルアイコンをクリック
    await this.page.locator(this.selectors.appLauncherButton).click();

    // モーダルが表示されるまで待機
    await this.page
      .locator(this.selectors.appLauncherModal)
      .waitFor({ state: 'visible' });

    this.log('アプリランチャーが開きました');
  }

  /**
   * アプリランチャーを閉じる
   *
   * @returns Promise<void>
   */
  async closeAppLauncher(): Promise<void> {
    // Escapeキーで閉じる
    await this.page.keyboard.press('Escape');

    // モーダルが非表示になるまで待機
    await this.page
      .locator(this.selectors.appLauncherModal)
      .waitFor({ state: 'hidden' });
  }

  /**
   * アプリを検索して開く
   *
   * @param appName - アプリ名（例: 'Sales', 'Service', 'Contacts'）
   * @returns Promise<void>
   *
   * @example
   * await homePage.searchAndOpenApp('Sales');
   */
  async searchAndOpenApp(appName: string): Promise<void> {
    this.log(`アプリ "${appName}" を検索して開きます`);

    // アプリランチャーを開く
    await this.openAppLauncher();

    // 検索入力欄に入力
    const searchInput = this.page.locator(this.selectors.appSearchInput);
    await searchInput.fill(appName);

    // 検索結果が表示されるまで少し待機
    await this.page.waitForTimeout(500);

    // アプリタイルをクリック
    // getByTextで部分一致検索し、最初の結果を選択
    const appLink = this.page.getByText(appName, { exact: false }).first();
    await appLink.click();

    // ページ遷移を待機
    await waitForLightningReady(this.page);

    this.log(`アプリ "${appName}" を開きました`);
  }

  /**
   * 「すべてを表示」ボタンをクリックして全アプリ一覧を表示
   *
   * @returns Promise<void>
   */
  async viewAllApps(): Promise<void> {
    await this.openAppLauncher();
    await this.page.locator(this.selectors.allAppsButton).click();
    await waitForLightningReady(this.page);
  }

  // ============================================
  // グローバル検索操作
  // ============================================

  /**
   * グローバル検索を実行する
   *
   * @param searchTerm - 検索キーワード
   * @returns Promise<void>
   *
   * @example
   * await homePage.search('山田太郎');
   */
  async search(searchTerm: string): Promise<void> {
    this.log(`グローバル検索: "${searchTerm}"`);

    // 検索ボタンをクリック
    await this.page.locator(this.selectors.globalSearchButton).click();

    // 検索入力欄に入力
    const searchInput = this.page.locator(this.selectors.globalSearchInput);
    await searchInput.waitFor({ state: 'visible' });
    await searchInput.fill(searchTerm);

    // Enterキーで検索実行
    await this.page.keyboard.press('Enter');

    // 検索結果の読み込みを待機
    await waitForLightningReady(this.page);

    this.log('検索が完了しました');
  }

  /**
   * 検索結果から特定のレコードをクリックする
   *
   * @param recordName - レコード名
   * @returns Promise<void>
   */
  async clickSearchResult(recordName: string): Promise<void> {
    const resultLink = this.page.getByText(recordName, { exact: false }).first();
    await resultLink.click();
    await waitForLightningReady(this.page);
  }

  // ============================================
  // ナビゲーション操作
  // ============================================

  /**
   * 設定（Setup）ページを開く
   *
   * @returns Promise<void>
   */
  async openSetup(): Promise<void> {
    this.log('設定ページを開きます');

    // 設定ギアアイコンをクリック
    await this.page.locator(this.selectors.setupGear).click();

    // 「Setup」リンクをクリック
    await this.page.getByText('Setup', { exact: true }).click();

    // 新しいタブで開く場合があるので待機
    await waitForLightningReady(this.page);
  }

  /**
   * オブジェクトのリストビューを開く
   *
   * @param objectApiName - オブジェクトのAPI名（例: 'Account', 'Contact', 'Lead'）
   * @returns Promise<void>
   *
   * @example
   * await homePage.navigateToObject('Account');
   * await homePage.navigateToObject('Lead');
   */
  async navigateToObject(objectApiName: string): Promise<void> {
    this.log(`オブジェクト "${objectApiName}" のリストビューを開きます`);

    // Lightning Experienceの標準URLパターン
    const url = `/lightning/o/${objectApiName}/list`;
    await this.goto(url);

    this.log(`${objectApiName} リストビューを開きました`);
  }

  /**
   * レコード詳細ページを開く
   *
   * @param recordId - Salesforce レコードID（15文字または18文字）
   * @returns Promise<void>
   */
  async navigateToRecord(recordId: string): Promise<void> {
    this.log(`レコード "${recordId}" の詳細ページを開きます`);

    const url = `/lightning/r/${recordId}/view`;
    await this.goto(url);
  }

  /**
   * 新規レコード作成ページを開く
   *
   * @param objectApiName - オブジェクトのAPI名
   * @returns Promise<void>
   */
  async navigateToNewRecord(objectApiName: string): Promise<void> {
    this.log(`新規 ${objectApiName} 作成ページを開きます`);

    const url = `/lightning/o/${objectApiName}/new`;
    await this.goto(url);
  }

  // ============================================
  // ユーザーメニュー操作
  // ============================================

  /**
   * ユーザーメニューを開く
   *
   * @returns Promise<void>
   */
  async openUserMenu(): Promise<void> {
    await this.page.locator(this.selectors.userProfileButton).click();
    await this.page
      .locator(this.selectors.userMenu)
      .waitFor({ state: 'visible' });
  }

  /**
   * ログアウトする
   *
   * @returns Promise<void>
   */
  async logout(): Promise<void> {
    this.log('ログアウトします');

    await this.openUserMenu();
    await this.page.locator(this.selectors.logoutLink).click();

    // ログインページへのリダイレクトを待機
    await this.page.waitForURL('**/login*');

    this.log('ログアウトしました');
  }

  /**
   * 現在のユーザー名を取得
   *
   * @returns Promise<string>
   */
  async getCurrentUserName(): Promise<string> {
    const profileButton = this.page.locator(this.selectors.userProfileButton);
    return (await profileButton.textContent()) || '';
  }

  // ============================================
  // 検証メソッド
  // ============================================

  /**
   * ホームページが正しく読み込まれたことを確認
   *
   * @returns Promise<void>
   */
  async verifyHomePageLoaded(): Promise<void> {
    this.log('ホームページの読み込みを確認');

    // ナビゲーションバーが表示されていることを確認
    await expect(this.page.locator(this.selectors.navBar)).toBeVisible();

    // アプリランチャーボタンが表示されていることを確認
    await expect(
      this.page.locator(this.selectors.appLauncherButton)
    ).toBeVisible();

    this.log('ホームページが正しく読み込まれました');
  }

  /**
   * トースト通知が表示されることを確認
   *
   * @param expectedMessage - 期待するメッセージ（部分一致）
   * @returns Promise<void>
   */
  async verifyToastMessage(expectedMessage: string): Promise<void> {
    const toast = this.page.locator(this.selectors.toastMessage);
    await toast.waitFor({ state: 'visible' });
    await expect(toast).toContainText(expectedMessage);
  }

  /**
   * 現在のアプリ名を取得
   *
   * @returns Promise<string>
   */
  async getCurrentAppName(): Promise<string> {
    // アプリ名はヘッダーに表示される
    const appNameElement = this.page.locator(
      '.slds-context-bar__label-action .slds-truncate, .appName'
    );
    return (await appNameElement.textContent()) || '';
  }

  /**
   * 現在のアプリが指定したアプリかどうかを確認
   *
   * @param appName - 期待するアプリ名
   * @returns Promise<void>
   */
  async verifyCurrentApp(appName: string): Promise<void> {
    const currentApp = await this.getCurrentAppName();
    expect(currentApp.toLowerCase()).toContain(appName.toLowerCase());
  }

  // ============================================
  // ヘルパーメソッド
  // ============================================

  /**
   * ページのスクリーンショットを取得（ホーム用のデフォルト設定）
   *
   * @param suffix - ファイル名のサフィックス
   * @returns Promise<string>
   */
  async captureHomeScreenshot(suffix: string = ''): Promise<string> {
    const name = suffix ? `home_${suffix}` : 'home';
    return this.takeScreenshot(name);
  }
}
