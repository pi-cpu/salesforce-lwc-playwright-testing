/**
 * Salesforce認証セットアップ
 *
 * このファイルは他のテストが実行される前に1回だけ実行される
 * 認証状態をファイルに保存し、後続のテストで再利用する
 *
 * 学習ポイント:
 * - テストのセットアップ/ティアダウンの概念
 * - 認証状態の永続化によるテスト高速化
 * - PlaywrightのstorageState機能
 *
 * @see https://playwright.dev/docs/auth
 */

import { test as setup, expect } from '@playwright/test';
import { loginToSalesforce, guardAgainstProduction } from '../utils/helpers';

/**
 * 認証状態を保存するファイルパス
 *
 * playwright.config.ts の storageState と一致させる
 */
const AUTH_FILE = 'auth-state.json';

/**
 * 認証セットアップテスト
 *
 * 処理の流れ:
 * 1. Salesforceにログイン
 * 2. ログイン成功を確認
 * 3. 認証状態（Cookie、LocalStorage）をファイルに保存
 *
 * この認証状態は後続のテストで読み込まれ、
 * 毎回ログインする必要がなくなる
 */
setup('Salesforce認証', async ({ page }) => {
  // 本番環境でのテスト実行を防止
  guardAgainstProduction();

  console.log('='.repeat(50));
  console.log('Salesforce認証セットアップを開始します');
  console.log('='.repeat(50));

  try {
    // ステップ1: Salesforceにログイン
    console.log('ステップ1: Salesforceにログイン中...');
    await loginToSalesforce(page);

    // ステップ2: ログイン成功の確認
    console.log('ステップ2: ログイン成功を確認中...');

    // Lightning Experienceの特徴的な要素が表示されていることを確認
    // 複数のセレクターを試行（Salesforceのバージョンにより異なる場合がある）
    const lightningIndicators = [
      '.oneAppContainer',           // Lightning Experienceメインコンテナ
      '.desktop.container',         // デスクトップコンテナ
      '.slds-global-header',       // グローバルヘッダー
      '.slds-icon-waffle',         // アプリランチャーアイコン
    ];

    let loginSuccess = false;
    for (const selector of lightningIndicators) {
      try {
        await page.waitForSelector(selector, { state: 'visible', timeout: 10000 });
        loginSuccess = true;
        console.log(`  ✓ Lightning要素を確認: ${selector}`);
        break;
      } catch {
        // このセレクターは見つからなかった、次を試す
        continue;
      }
    }

    if (!loginSuccess) {
      throw new Error(
        'ログイン後のLightning要素が見つかりません。\n' +
          '認証情報を確認してください。'
      );
    }

    // 現在のURLを確認（ログインページでないこと）
    const currentUrl = page.url();
    console.log(`  現在のURL: ${currentUrl}`);

    // ログインページのURLでないことを確認
    expect(currentUrl).not.toContain('/login');
    expect(currentUrl).not.toContain('login.salesforce.com');
    expect(currentUrl).not.toContain('test.salesforce.com/');

    // ステップ3: 認証状態を保存
    console.log('ステップ3: 認証状態を保存中...');

    // storageStateメソッドでCookie、LocalStorage、SessionStorageを保存
    await page.context().storageState({ path: AUTH_FILE });

    console.log(`  ✓ 認証状態を保存しました: ${AUTH_FILE}`);
    console.log('='.repeat(50));
    console.log('認証セットアップが完了しました');
    console.log('='.repeat(50));

  } catch (error) {
    console.error('='.repeat(50));
    console.error('認証セットアップに失敗しました');
    console.error('='.repeat(50));

    // エラーの詳細を出力
    if (error instanceof Error) {
      console.error('エラーメッセージ:', error.message);
    }

    // デバッグ用にスクリーンショットを保存
    try {
      await page.screenshot({
        path: 'screenshots/current/auth-setup-failure.png',
        fullPage: true,
      });
      console.error('スクリーンショットを保存しました: screenshots/current/auth-setup-failure.png');
    } catch {
      // スクリーンショット保存に失敗してもテストは続行
    }

    // エラーを再スロー
    throw error;
  }
});

// 注意: 認証状態の確認は認証セットアップ内で行っています
// 認証成功後にauth-state.jsonが生成されます
