/**
 * pixelmatchライブラリの型定義
 *
 * 学習ポイント:
 * - TypeScriptの型定義ファイル（.d.ts）
 * - 外部ライブラリに型がない場合の対処法
 */
declare module 'pixelmatch' {
  interface PixelmatchOptions {
    /** 色の差異の許容閾値 (0-1) */
    threshold?: number;
    /** アンチエイリアスを含めるか */
    includeAA?: boolean;
    /** 差分ピクセルの色 [R, G, B] */
    diffColor?: [number, number, number];
    /** アンチエイリアス差分の色 [R, G, B] */
    aaColor?: [number, number, number];
    /** 差分マスクを作成するか */
    diffMask?: boolean;
  }

  /**
   * 2つの画像を比較し、差分ピクセル数を返す
   *
   * @param img1 - 画像1のピクセルデータ
   * @param img2 - 画像2のピクセルデータ
   * @param output - 差分画像の出力先
   * @param width - 画像の幅
   * @param height - 画像の高さ
   * @param options - オプション
   * @returns 差分ピクセル数
   */
  function pixelmatch(
    img1: Buffer | Uint8Array,
    img2: Buffer | Uint8Array,
    output: Buffer | Uint8Array | null,
    width: number,
    height: number,
    options?: PixelmatchOptions
  ): number;

  export = pixelmatch;
}
