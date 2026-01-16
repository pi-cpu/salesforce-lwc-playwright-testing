/**
 * ベースページクラス
 *
 * すべてのページオブジェクトの基底クラス
 *
 * デザインパターン学習ポイント:
 * - 継承: 共通機能を親クラスに集約
 * - カプセル化: 内部実装を隠蔽し、シンプルなインターフェースを提供
 * - DRY原則: Don't Repeat Yourself（重複を避ける）
 *
 * Page Objectパターンのメリット:
 * 1. テストコードの可読性向上
 * 2. UI変更時の修正箇所を1箇所に集約
 * 3. テストコードの再利用性向上
 *
 * @example
 * // 継承して新しいページクラスを作成
 * class ContactsPage extends BasePage {
 *   async createContact(name: string) {
 *     // ...
 *   }
 * }
 */

import { Page, Locator } from '@playwright/test';
import {
  waitForLightningReady,
  takeScreenshot,
  getJSTTimestamp,
} from '../helpers';

/**
 * ベースページクラス
 *
 * TypeScript学習ポイント:
 * - protected: 子クラスからアクセス可能、外部からは不可
 * - abstract: このクラスを直接インスタンス化せず、継承して使用
 */
export class BasePage {
  /**
   * Playwrightのページオブジェクト
   *
   * protected修飾子の意味:
   * - このクラスを継承した子クラスからアクセス可能
   * - 外部のコードからは直接アクセス不可
   * - これにより、内部実装を隠蔽しつつ、継承時の柔軟性を確保
   */
  protected page: Page;

  /**
   * ページ名（ログやスクリーンショットで使用）
   */
  protected pageName: string;

  /**
   * コンストラクタ
   *
   * TypeScript学習ポイント:
   * - constructor: クラスのインスタンス作成時に呼ばれる
   * - 引数に型を指定することで、誤った値の受け渡しを防止
   *
   * @param page - Playwrightのページオブジェクト
   * @param pageName - ページ名（デフォルト: 'BasePage'）
   */
  constructor(page: Page, pageName: string = 'BasePage') {
    this.page = page;
    this.pageName = pageName;
  }

  // ============================================
  // ナビゲーション関連
  // ============================================

  /**
   * 指定したURLに移動する
   *
   * @param url - 移動先URL
   * @param waitForReady - Lightning準備完了を待機するか（デフォルト: true）
   * @returns Promise<void>
   *
   * @example
   * await page.goto('/lightning/o/Account/list');
   */
  async goto(url: string, waitForReady: boolean = true): Promise<void> {
    // URLがスラッシュで始まる場合は相対URL
    // baseURLが設定されていれば自動的に結合される
    await this.page.goto(url);

    // Lightning準備完了を待機
    if (waitForReady) {
      await this.waitForReady();
    }
  }

  /**
   * ページの再読み込み
   *
   * @returns Promise<void>
   */
  async reload(): Promise<void> {
    await this.page.reload();
    await this.waitForReady();
  }

  /**
   * ブラウザの戻るボタン
   *
   * @returns Promise<void>
   */
  async goBack(): Promise<void> {
    await this.page.goBack();
    await this.waitForReady();
  }

  /**
   * 現在のURLを取得
   *
   * @returns string - 現在のURL
   */
  getCurrentUrl(): string {
    return this.page.url();
  }

  /**
   * ページタイトルを取得
   *
   * @returns Promise<string> - ページタイトル
   */
  async getTitle(): Promise<string> {
    return this.page.title();
  }

  // ============================================
  // 待機関連
  // ============================================

  /**
   * Lightning要素の準備完了を待つ
   *
   * Salesforceの特性:
   * - 非同期でコンポーネントが読み込まれる
   * - このメソッドで確実に読み込み完了を待機
   *
   * @param timeout - 最大待機時間（ミリ秒）
   * @returns Promise<void>
   */
  async waitForReady(timeout: number = 30000): Promise<void> {
    await waitForLightningReady(this.page, timeout);
  }

  /**
   * 指定したセレクターの要素が表示されるまで待機
   *
   * @param selector - CSSセレクター
   * @param timeout - 最大待機時間（ミリ秒）
   * @returns Promise<Locator>
   */
  async waitForElement(
    selector: string,
    timeout: number = 10000
  ): Promise<Locator> {
    const element = this.page.locator(selector);
    await element.waitFor({ state: 'visible', timeout });
    return element;
  }

  /**
   * 指定した時間だけ待機（デバッグ用）
   *
   * ⚠️ 注意: 本番テストでは使用を避けること
   * 適切な待機メソッド（waitForElement等）を使用すべき
   *
   * @param ms - 待機時間（ミリ秒）
   * @returns Promise<void>
   */
  async wait(ms: number): Promise<void> {
    await this.page.waitForTimeout(ms);
  }

  // ============================================
  // 要素操作関連
  // ============================================

  /**
   * 要素を取得する
   *
   * @param selector - CSSセレクター
   * @returns Locator
   */
  getElement(selector: string): Locator {
    return this.page.locator(selector);
  }

  /**
   * テキストで要素を取得する
   *
   * @param text - 検索するテキスト
   * @param exact - 完全一致かどうか（デフォルト: false）
   * @returns Locator
   */
  getByText(text: string, exact: boolean = false): Locator {
    return this.page.getByText(text, { exact });
  }

  /**
   * ラベルで要素を取得する（フォーム入力に便利）
   *
   * @param label - ラベルテキスト
   * @returns Locator
   */
  getByLabel(label: string): Locator {
    return this.page.getByLabel(label);
  }

  /**
   * ロールで要素を取得する（アクセシビリティ対応）
   *
   * @param role - 要素のロール（button, link, textbox等）
   * @param options - オプション（name等）
   * @returns Locator
   */
  getByRole(
    role: Parameters<Page['getByRole']>[0],
    options?: Parameters<Page['getByRole']>[1]
  ): Locator {
    return this.page.getByRole(role, options);
  }

  /**
   * data-testid属性で要素を取得する
   *
   * テスト用属性を使用するメリット:
   * - UIの変更に強い
   * - 意図が明確
   *
   * @param testId - data-testid属性の値
   * @returns Locator
   */
  getByTestId(testId: string): Locator {
    return this.page.getByTestId(testId);
  }

  /**
   * ボタンをクリックする
   *
   * @param selector - ボタンのセレクター
   * @returns Promise<void>
   */
  async clickButton(selector: string): Promise<void> {
    await this.page.locator(selector).click();
  }

  /**
   * テキストを入力する
   *
   * @param selector - 入力欄のセレクター
   * @param text - 入力するテキスト
   * @param clear - 既存のテキストをクリアするか（デフォルト: true）
   * @returns Promise<void>
   */
  async fillInput(
    selector: string,
    text: string,
    clear: boolean = true
  ): Promise<void> {
    const input = this.page.locator(selector);

    if (clear) {
      // fill()は自動的にクリアしてから入力
      await input.fill(text);
    } else {
      // type()は既存のテキストに追記
      await input.type(text);
    }
  }

  /**
   * ドロップダウンから選択する
   *
   * @param selector - ドロップダウンのセレクター
   * @param value - 選択する値
   * @returns Promise<void>
   */
  async selectOption(selector: string, value: string): Promise<void> {
    await this.page.locator(selector).selectOption(value);
  }

  // ============================================
  // スクリーンショット関連
  // ============================================

  /**
   * スクリーンショットを取得する
   *
   * @param name - スクリーンショット名（省略時はページ名を使用）
   * @param fullPage - ページ全体をキャプチャするか
   * @returns Promise<string> - 保存したファイルパス
   */
  async takeScreenshot(
    name?: string,
    fullPage: boolean = false
  ): Promise<string> {
    const screenshotName = name || this.pageName;
    return takeScreenshot(this.page, screenshotName, {
      fullPage,
      directory: 'current',
    });
  }

  /**
   * ベースラインスクリーンショットを取得する
   *
   * ベースラインは比較の基準となる画像
   * 初回実行時や、UIを意図的に変更した後に実行
   *
   * @param name - スクリーンショット名
   * @returns Promise<string>
   */
  async takeBaselineScreenshot(name?: string): Promise<string> {
    const screenshotName = name || this.pageName;
    return takeScreenshot(this.page, screenshotName, {
      fullPage: false,
      directory: 'baseline',
    });
  }

  // ============================================
  // デバッグ関連
  // ============================================

  /**
   * コンソールにログを出力（デバッグ用）
   *
   * @param message - ログメッセージ
   */
  log(message: string): void {
    const timestamp = getJSTTimestamp();
    console.log(`[${timestamp}] [${this.pageName}] ${message}`);
  }

  /**
   * 現在のページの状態をダンプ（デバッグ用）
   *
   * @returns Promise<void>
   */
  async dumpPageInfo(): Promise<void> {
    this.log('=== ページ情報ダンプ ===');
    this.log(`URL: ${this.getCurrentUrl()}`);
    this.log(`タイトル: ${await this.getTitle()}`);

    // ビューポートサイズを取得
    const viewport = this.page.viewportSize();
    if (viewport) {
      this.log(`ビューポート: ${viewport.width}x${viewport.height}`);
    }
  }
}
