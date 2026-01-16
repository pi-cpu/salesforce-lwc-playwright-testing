/**
 * Salesforce LWC UIテスト - ユーティリティ関数集
 *
 * このファイルには、テスト全体で再利用可能なヘルパー関数を集約
 *
 * 学習ポイント:
 * - 関数の再利用性を高めることで、コードの保守性が向上
 * - TypeScriptの型定義により、関数の使い方を明確に
 * - async/awaitで非同期処理を同期的に記述
 *
 * @module helpers
 */

import { Page, Locator, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

// ============================================
// 型定義（TypeScript学習ポイント）
// ============================================

/**
 * スクリーンショット比較の結果を表す型
 *
 * TypeScript学習ポイント:
 * - interfaceで構造化されたデータ型を定義
 * - プロパティの型を明確にすることで、IDEの補完が効く
 */
interface ScreenshotCompareResult {
  /** 一致したかどうか */
  match: boolean;
  /** 差分のピクセル数 */
  diffPixels: number;
  /** 差分の割合（0-100%） */
  diffPercentage: number;
  /** 差分画像のパス（差分がある場合） */
  diffImagePath?: string;
}

/**
 * Salesforce認証の設定を表す型
 */
interface SalesforceAuthConfig {
  instanceUrl: string;
  username: string;
  password: string;
  securityToken?: string;
}

// ============================================
// 環境チェック関数
// ============================================

/**
 * 本番環境でのテスト実行を防ぐガード関数
 *
 * セキュリティポイント:
 * - 本番環境での誤ったテスト実行を防止
 * - 環境変数でチェックを制御可能
 *
 * @throws {Error} 本番環境で実行しようとした場合
 *
 * @example
 * // テストの最初に呼び出す
 * test.beforeEach(async () => {
 *   guardAgainstProduction();
 * });
 */
export function guardAgainstProduction(): void {
  const env = process.env.SALESFORCE_ENV || 'sandbox';
  const allowProduction = process.env.ALLOW_PRODUCTION_TESTS === 'true';

  // 本番環境チェック
  if (env === 'production' && !allowProduction) {
    throw new Error(
      '⚠️ セキュリティエラー: 本番環境でのテスト実行は禁止されています。\n' +
        'Sandbox環境を使用するか、ALLOW_PRODUCTION_TESTS=trueを設定してください（非推奨）。'
    );
  }

  // ログインURLのチェック
  const instanceUrl = process.env.SALESFORCE_INSTANCE_URL || '';
  if (instanceUrl.includes('login.salesforce.com') && !allowProduction) {
    throw new Error(
      '⚠️ セキュリティエラー: 本番ログインURLが検出されました。\n' +
        'Sandbox環境（test.salesforce.com）を使用してください。'
    );
  }
}

/**
 * 環境変数から認証設定を取得する
 *
 * セキュリティポイント:
 * - ハードコーディングを避け、環境変数から取得
 * - 必須項目が未設定の場合はエラーを投げる
 *
 * @returns {SalesforceAuthConfig} 認証設定オブジェクト
 * @throws {Error} 必須の環境変数が未設定の場合
 */
export function getAuthConfig(): SalesforceAuthConfig {
  const instanceUrl = process.env.SALESFORCE_INSTANCE_URL;
  const username = process.env.SALESFORCE_USERNAME;
  const password = process.env.SALESFORCE_PASSWORD;
  const securityToken = process.env.SALESFORCE_SECURITY_TOKEN;

  // 必須項目のバリデーション
  if (!instanceUrl) {
    throw new Error('環境変数 SALESFORCE_INSTANCE_URL が設定されていません');
  }
  if (!username) {
    throw new Error('環境変数 SALESFORCE_USERNAME が設定されていません');
  }
  if (!password) {
    throw new Error('環境変数 SALESFORCE_PASSWORD が設定されていません');
  }

  return {
    instanceUrl,
    username,
    password,
    securityToken,
  };
}

// ============================================
// Salesforce認証関数
// ============================================

/**
 * Salesforceにログインする
 *
 * 処理の流れ:
 * 1. ログインページに移動
 * 2. ユーザー名を入力
 * 3. パスワード（+セキュリティトークン）を入力
 * 4. ログインボタンをクリック
 * 5. Lightning Experienceの読み込み完了を待機
 *
 * @param page - Playwrightのページオブジェクト
 * @returns Promise<void>
 *
 * @example
 * test('ログインテスト', async ({ page }) => {
 *   await loginToSalesforce(page);
 *   // ログイン後の処理...
 * });
 */
export async function loginToSalesforce(page: Page): Promise<void> {
  // 本番環境ガード
  guardAgainstProduction();

  // 認証設定を取得
  const config = getAuthConfig();

  // ログインページに移動
  await page.goto(config.instanceUrl);

  // ページの読み込み完了を待機
  await page.waitForLoadState('domcontentloaded');

  // ユーザー名入力
  // fill()は要素をクリアしてから入力する（type()は追記）
  await page.locator('#username').fill(config.username);

  // パスワード入力（セキュリティトークンがある場合は連結）
  const fullPassword = config.securityToken
    ? `${config.password}${config.securityToken}`
    : config.password;

  await page.locator('#password').fill(fullPassword);

  // ログインボタンをクリック
  await page.locator('#Login').click();

  // Lightning Experienceの読み込み完了を待機
  await waitForLightningReady(page);
}

// ============================================
// Lightning Experience待機関数
// ============================================

/**
 * Lightning要素のロード完了を待機する
 *
 * Salesforceの特性:
 * - 非同期でコンポーネントが読み込まれる
 * - 複数のAPIコールが発生する
 * - ローディングスピナーが表示される
 *
 * 待機戦略:
 * 1. ネットワークがアイドル状態になるまで待機
 * 2. ローディングスピナーが消えるまで待機
 * 3. メインコンテンツ領域が表示されるまで待機
 *
 * @param page - Playwrightのページオブジェクト
 * @param timeout - 最大待機時間（ミリ秒）、デフォルト30秒
 * @returns Promise<void>
 */
export async function waitForLightningReady(
  page: Page,
  timeout: number = 30000
): Promise<void> {
  // ネットワークアイドル待機
  // 500ms以上ネットワーク通信がない状態を待つ
  await page.waitForLoadState('networkidle', { timeout });

  // Salesforceのローディングスピナーが消えるまで待機
  // 複数のスピナーパターンに対応
  const spinnerSelectors = [
    '.slds-spinner',                    // SLDS標準スピナー
    '.loadingSpinner',                  // Classic UIスピナー
    '.forceSpinner',                    // Lightning Forceスピナー
    '[data-aura-rendered-by] .slds-spinner',  // Auraコンポーネント内スピナー
  ];

  for (const selector of spinnerSelectors) {
    const spinner = page.locator(selector);

    // スピナーが存在する場合のみ、非表示になるまで待機
    // count()で要素数を取得し、存在チェック
    const count = await spinner.count();
    if (count > 0) {
      await spinner.first().waitFor({
        state: 'hidden',
        timeout: timeout,
      });
    }
  }

  // メインコンテンツ領域の表示を確認
  // oneApp divはLightning Experienceのメインコンテナ
  await page.waitForSelector('.oneAppContainer, .desktop, .oneContent', {
    state: 'visible',
    timeout: timeout,
  });
}

/**
 * 特定のLightningコンポーネントの読み込みを待機
 *
 * @param page - Playwrightのページオブジェクト
 * @param componentSelector - コンポーネントのセレクター
 * @param timeout - 最大待機時間（ミリ秒）
 * @returns Promise<Locator> - コンポーネントのLocator
 */
export async function waitForLightningComponent(
  page: Page,
  componentSelector: string,
  timeout: number = 15000
): Promise<Locator> {
  // 汎用のLightning準備完了を待機
  await waitForLightningReady(page, timeout);

  // 特定のコンポーネントを取得
  const component = page.locator(componentSelector);

  // コンポーネントが表示されるまで待機
  await component.waitFor({ state: 'visible', timeout });

  return component;
}

// ============================================
// Shadow DOM対応関数
// ============================================

/**
 * Shadow DOM内の要素を取得する
 *
 * LWCの特性:
 * - LWCはShadow DOMを使用してスタイルをカプセル化
 * - 通常のCSSセレクターでは内部要素にアクセスできない
 *
 * Playwrightの対応:
 * - Playwrightは自動的にShadow DOMを貫通する
 * - 明示的なShadow DOM操作は不要
 *
 * セレクター戦略:
 * 1. data-id属性: LWCでよく使われるテスト用属性
 * 2. CSSクラス: SLDSクラスを活用
 * 3. ロール属性: アクセシビリティ属性を活用
 *
 * @param page - Playwrightのページオブジェクト
 * @param selector - CSSセレクター
 * @returns Promise<Locator> - 要素のLocator
 *
 * @example
 * // data-id属性で取得
 * const button = await getShadowElement(page, '[data-id="submit-button"]');
 *
 * // SLDSクラスで取得
 * const input = await getShadowElement(page, 'input.slds-input');
 */
export async function getShadowElement(
  page: Page,
  selector: string
): Promise<Locator> {
  // Playwrightは自動的にShadow DOMを貫通するため、
  // 通常のlocator()で取得可能
  const element = page.locator(selector);

  // 要素が存在するか確認
  const count = await element.count();
  if (count === 0) {
    throw new Error(
      `Shadow DOM内で要素が見つかりません: ${selector}\n` +
        'ヒント: data-id属性やSLDSクラスを使用してください。'
    );
  }

  return element;
}

/**
 * LWCコンポーネント内の要素を取得する
 *
 * @param page - Playwrightのページオブジェクト
 * @param componentTag - LWCコンポーネントのタグ名（例: 'c-my-component'）
 * @param innerSelector - コンポーネント内のセレクター
 * @returns Promise<Locator>
 *
 * @example
 * // c-account-cardコンポーネント内のボタンを取得
 * const button = await getLwcElement(page, 'c-account-card', 'button.save-btn');
 */
export async function getLwcElement(
  page: Page,
  componentTag: string,
  innerSelector: string
): Promise<Locator> {
  // コンポーネント→内部要素の順でセレクター結合
  const fullSelector = `${componentTag} ${innerSelector}`;
  return getShadowElement(page, fullSelector);
}

// ============================================
// スクリーンショット関数
// ============================================

/**
 * 日本標準時（JST）のタイムスタンプを生成
 *
 * フォーマット: "2025-01-17_14-30-45"
 *
 * JavaScript学習ポイント:
 * - Dateオブジェクトでの日時操作
 * - padStart()で0埋め
 * - テンプレートリテラルでの文字列結合
 *
 * @returns string - JSTタイムスタンプ
 */
export function getJSTTimestamp(): string {
  // 現在時刻を取得
  const now = new Date();

  // UTCから日本時間（+9時間）に変換
  // getTimezoneOffset()は分単位のオフセット（JSTは-540）
  const jstOffset = 9 * 60; // 9時間 = 540分
  const jstTime = new Date(now.getTime() + jstOffset * 60 * 1000);

  // 各要素を取得してフォーマット
  const year = jstTime.getUTCFullYear();
  const month = String(jstTime.getUTCMonth() + 1).padStart(2, '0'); // 月は0始まり
  const day = String(jstTime.getUTCDate()).padStart(2, '0');
  const hours = String(jstTime.getUTCHours()).padStart(2, '0');
  const minutes = String(jstTime.getUTCMinutes()).padStart(2, '0');
  const seconds = String(jstTime.getUTCSeconds()).padStart(2, '0');

  // フォーマット: "2025-01-17_14-30-45"
  return `${year}-${month}-${day}_${hours}-${minutes}-${seconds}`;
}

/**
 * スクリーンショットを取得して保存する
 *
 * 保存先:
 * - current: テスト実行時のスクリーンショット
 * - baseline: 期待される基準画像
 * - diff: 差分画像
 *
 * @param page - Playwrightのページオブジェクト
 * @param name - スクリーンショット名（拡張子なし）
 * @param options - オプション設定
 * @returns Promise<string> - 保存したファイルのパス
 */
export async function takeScreenshot(
  page: Page,
  name: string,
  options: {
    fullPage?: boolean;
    directory?: 'current' | 'baseline';
  } = {}
): Promise<string> {
  const { fullPage = false, directory = 'current' } = options;

  // ファイルパスを生成
  const timestamp = getJSTTimestamp();
  const filename = `${timestamp}_${name}.png`;
  const screenshotDir = path.resolve(
    process.cwd(),
    'screenshots',
    directory
  );

  // ディレクトリが存在しない場合は作成
  if (!fs.existsSync(screenshotDir)) {
    fs.mkdirSync(screenshotDir, { recursive: true });
  }

  const filePath = path.join(screenshotDir, filename);

  // スクリーンショットを取得
  // fullPage: ページ全体をキャプチャ（スクロールが必要な場合）
  await page.screenshot({
    path: filePath,
    fullPage: fullPage,
  });

  return filePath;
}

/**
 * スクリーンショットを比較する
 *
 * ビジュアルリグレッションテスト:
 * - ベースライン画像と現在の画像を比較
 * - 差分がある場合は差分画像を生成
 *
 * @param currentPath - 現在のスクリーンショットパス
 * @param baselinePath - ベースラインのスクリーンショットパス
 * @returns Promise<ScreenshotCompareResult>
 */
export async function compareScreenshots(
  currentPath: string,
  baselinePath: string
): Promise<ScreenshotCompareResult> {
  // 動的インポート（pixelmatchとpngjsを使用）
  const { PNG } = await import('pngjs');
  const pixelmatch = (await import('pixelmatch')).default;

  // ベースライン画像が存在するか確認
  if (!fs.existsSync(baselinePath)) {
    return {
      match: false,
      diffPixels: -1,
      diffPercentage: -1,
      diffImagePath: undefined,
    };
  }

  // 画像を読み込み
  const currentImg = PNG.sync.read(fs.readFileSync(currentPath));
  const baselineImg = PNG.sync.read(fs.readFileSync(baselinePath));

  // サイズチェック
  const { width, height } = currentImg;
  if (width !== baselineImg.width || height !== baselineImg.height) {
    console.warn(
      `画像サイズが異なります: current(${width}x${height}) vs baseline(${baselineImg.width}x${baselineImg.height})`
    );
    return {
      match: false,
      diffPixels: -1,
      diffPercentage: 100,
    };
  }

  // 差分画像用のバッファを作成
  const diff = new PNG({ width, height });

  // 許容閾値を環境変数から取得
  const threshold = parseInt(
    process.env.SCREENSHOT_DIFF_THRESHOLD || '100',
    10
  );

  // 画像比較を実行
  const diffPixels = pixelmatch(
    currentImg.data,
    baselineImg.data,
    diff.data,
    width,
    height,
    { threshold: 0.1 } // ピクセル単位の許容差
  );

  // 差分の割合を計算
  const totalPixels = width * height;
  const diffPercentage = (diffPixels / totalPixels) * 100;

  // 差分がある場合は差分画像を保存
  let diffImagePath: string | undefined;
  if (diffPixels > threshold) {
    const timestamp = getJSTTimestamp();
    const diffDir = path.resolve(process.cwd(), 'screenshots', 'diff');

    if (!fs.existsSync(diffDir)) {
      fs.mkdirSync(diffDir, { recursive: true });
    }

    diffImagePath = path.join(
      diffDir,
      `${timestamp}_diff_${path.basename(currentPath)}`
    );
    fs.writeFileSync(diffImagePath, PNG.sync.write(diff));
  }

  return {
    match: diffPixels <= threshold,
    diffPixels,
    diffPercentage,
    diffImagePath,
  };
}

// ============================================
// データクリーンアップ関数
// ============================================

/**
 * テストで作成したデータをクリーンアップする
 *
 * ベストプラクティス:
 * - テスト後は必ずデータをクリーンアップ
 * - 本番環境での誤削除を防ぐチェック
 * - jsforceライブラリでSalesforce APIを呼び出し
 *
 * @param recordIds - 削除するレコードIDの配列
 * @param objectType - Salesforceオブジェクトタイプ（例: 'Account', 'Lead'）
 * @returns Promise<void>
 *
 * @example
 * // テスト後にLeadレコードを削除
 * await cleanupTestData(['00Qxx000000001A', '00Qxx000000001B'], 'Lead');
 */
export async function cleanupTestData(
  recordIds: string[],
  objectType: string = 'Account'
): Promise<void> {
  // 本番環境ガード
  guardAgainstProduction();

  // 削除対象がない場合は終了
  if (recordIds.length === 0) {
    console.log('クリーンアップ対象のレコードがありません');
    return;
  }

  try {
    // jsforceを使用してSalesforce APIに接続
    const jsforce = await import('jsforce');
    const config = getAuthConfig();

    // 接続を確立
    const conn = new jsforce.Connection({
      loginUrl: config.instanceUrl,
    });

    // パスワード（+セキュリティトークン）でログイン
    const fullPassword = config.securityToken
      ? `${config.password}${config.securityToken}`
      : config.password;

    await conn.login(config.username, fullPassword);

    // レコードを削除
    // destroy()は複数レコードの一括削除をサポート
    const result = await conn.sobject(objectType).destroy(recordIds);

    // 結果を確認
    const results = Array.isArray(result) ? result : [result];
    const successCount = results.filter((r) => r.success).length;
    const failCount = results.filter((r) => !r.success).length;

    console.log(
      `クリーンアップ完了: 成功=${successCount}, 失敗=${failCount}`
    );

    // 失敗があればエラー詳細を出力
    results
      .filter((r) => !r.success)
      .forEach((r) => {
        console.error('削除エラー:', r.errors);
      });
  } catch (error) {
    console.error('クリーンアップ中にエラーが発生:', error);
    throw error;
  }
}

// ============================================
// アサーション補助関数
// ============================================

/**
 * トースト通知が表示されることを確認する
 *
 * Salesforceの特性:
 * - 操作成功/失敗時にトースト通知が表示される
 * - 一定時間後に自動的に消える
 *
 * @param page - Playwrightのページオブジェクト
 * @param expectedMessage - 期待するメッセージ（部分一致）
 * @param timeout - タイムアウト（ミリ秒）
 */
export async function expectToastMessage(
  page: Page,
  expectedMessage: string,
  timeout: number = 10000
): Promise<void> {
  // Salesforceのトースト通知セレクター
  const toastSelector = '.toastMessage, .slds-notify__content';

  // トーストが表示されるまで待機
  const toast = page.locator(toastSelector);
  await toast.waitFor({ state: 'visible', timeout });

  // メッセージを確認（部分一致）
  await expect(toast).toContainText(expectedMessage);
}

/**
 * Lightning Experienceのグローバル検索を実行
 *
 * @param page - Playwrightのページオブジェクト
 * @param searchTerm - 検索キーワード
 */
export async function performGlobalSearch(
  page: Page,
  searchTerm: string
): Promise<void> {
  // グローバル検索ボタンをクリック
  await page.locator('button[title="Search"]').click();

  // 検索入力欄に入力
  await page.locator('input[placeholder*="Search"]').fill(searchTerm);

  // Enterキーで検索実行
  await page.keyboard.press('Enter');

  // 検索結果の読み込みを待機
  await waitForLightningReady(page);
}
