/**
 * Playwright設定ファイル
 *
 * 学習ポイント:
 * - defineConfigは型安全な設定を提供する関数
 * - 環境変数を使って機密情報を管理
 * - 複数ブラウザでのテスト実行が可能
 *
 * @see https://playwright.dev/docs/test-configuration
 */

import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';
import path from 'path';

// 環境変数を読み込む
// 学習ポイント: dotenvライブラリで.envファイルの内容をprocess.envに展開
dotenv.config({ path: path.resolve(__dirname, '.env') });

/**
 * Playwright設定のエクスポート
 *
 * TypeScript学習ポイント:
 * - defineConfig()で型補完とバリデーションを有効化
 * - export defaultでモジュールのデフォルトエクスポート
 */
export default defineConfig({
  /* ===== 基本設定 ===== */

  // テストファイルのディレクトリ
  testDir: './tests',

  // テスト全体のタイムアウト（60秒）
  // Salesforceは読み込みが遅いため、余裕を持った時間を設定
  timeout: 60000,

  // アサーション（expect）のタイムアウト
  expect: {
    timeout: 10000, // 要素が見つかるまで最大10秒待機
  },

  /* ===== 並列実行設定 ===== */

  // 並列実行の無効化
  // 理由: Salesforceでは同じデータを操作するテストが競合する可能性がある
  fullyParallel: false,

  // ワーカー数（同時実行するテストプロセス数）
  // 最初は1で実行し、安定したら増やすことを検討
  workers: 1,

  // リトライ回数（不安定なテスト対策）
  // CI環境では2回リトライ、ローカルでは0回
  retries: process.env.CI ? 2 : 0,

  // 失敗したテストで即座に停止するか
  // 学習段階では全テスト実行して問題を把握するためfalse
  forbidOnly: !!process.env.CI,

  /* ===== レポート設定 ===== */

  // レポーターの設定
  // 複数のフォーマットで出力し、異なる用途に対応
  reporter: [
    // HTML形式: 視覚的なレポート（ブラウザで確認）
    ['html', { outputFolder: 'playwright-report', open: 'never' }],

    // リスト形式: コンソールにテスト名と結果を表示
    ['list'],

    // JSON形式: CI/CDツールや他のシステムとの連携用
    ['json', { outputFile: 'test-results/results.json' }],
  ],

  /* ===== 共通使用設定 ===== */

  use: {
    /* スクリーンショット設定 */
    // 'only-on-failure': 失敗時のみ保存（ストレージ節約）
    // 'on': 常に保存
    // 'off': 保存しない
    screenshot: 'only-on-failure',

    /* 動画録画設定 */
    // 'retain-on-failure': 失敗時のみ保存
    // 'on': 常に録画
    // 'off': 録画しない
    video: 'retain-on-failure',

    /* トレース設定（デバッグ用の詳細ログ） */
    // 'on-first-retry': 最初のリトライ時にトレースを取得
    // トレースにはネットワーク、DOM、スクリーンショットが含まれる
    trace: 'on-first-retry',

    /* ビューポート（画面サイズ）設定 */
    // フルHDサイズで統一（スクリーンショット比較の安定性向上）
    viewport: { width: 1920, height: 1080 },

    /* ヘッドレスモード */
    // true: ブラウザを表示せずに実行（CI向け）
    // false: ブラウザを表示して実行（デバッグ向け）
    headless: true,

    /* 基本URL */
    // 環境変数から取得、未設定時はデフォルト値を使用
    baseURL: process.env.SALESFORCE_INSTANCE_URL || 'https://login.salesforce.com',

    /* アクションタイムアウト */
    // クリックや入力などのアクションの最大待機時間
    actionTimeout: 15000,

    /* ナビゲーションタイムアウト */
    // ページ遷移の最大待機時間（Salesforceは遅いので長めに）
    navigationTimeout: 30000,

    // 注意: storageStateは各プロジェクトで個別に設定
    // グローバル設定はsetupプロジェクトに影響するため削除
  },

  /* ===== ブラウザ設定 ===== */

  projects: [
    // セットアップ: 認証状態を作成
    // 他のテストが実行される前に1回だけ実行される
    {
      name: 'setup',
      testMatch: /.*\.setup\.ts/,
      use: {
        storageState: undefined, // セットアップでは認証状態を使わない
      },
    },

    // Chromium（Chrome）でのテスト
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        // セットアップで作成した認証状態を使用
        storageState: 'auth-state.json',
      },
      // セットアッププロジェクトに依存
      dependencies: ['setup'],
    },

    // WebKit（Safari）でのテスト（オプション）
    // macOSユーザーはSafariでのテストも重要
    // {
    //   name: 'webkit',
    //   use: {
    //     ...devices['Desktop Safari'],
    //     storageState: 'auth-state.json',
    //   },
    //   dependencies: ['setup'],
    // },

    // Firefox でのテスト（オプション）
    // {
    //   name: 'firefox',
    //   use: {
    //     ...devices['Desktop Firefox'],
    //     storageState: 'auth-state.json',
    //   },
    //   dependencies: ['setup'],
    // },
  ],

  /* ===== 出力設定 ===== */

  // テスト結果の出力ディレクトリ
  outputDir: 'test-results/',

  /* ===== グローバルセットアップ/ティアダウン ===== */

  // 全テスト実行前に1回だけ実行されるスクリプト
  // globalSetup: require.resolve('./tests/global-setup.ts'),

  // 全テスト実行後に1回だけ実行されるスクリプト
  // globalTeardown: require.resolve('./tests/global-teardown.ts'),
});
