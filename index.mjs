// NB: IS_DEV が定義されていない場合は isDev が真になる (IS_PROD は参照しない)
export const isDev = (typeof IS_DEV !== "undefined") ? IS_DEV : !0;
export const isProd = !isDev;


// NB: 以下の assert 系関数は、prod版で code elimination により丸ごと除去される。
//     使ってよいかは「検査対象の値がどこから来たか」で判断する:
//
//     - 外部(ブラウザからの入力、fetch の取得結果など)由来の値は常に検査が必要なので、使ってはいけない。
//     - ライブラリから見て呼び出し元のアプリは、通常「外部」ではない。検査の責務はアプリ側にあるので、使ってよい。
//     - ただし以下は例外で、使ってはいけない:
//       - デコーダ/デシリアライザ等、入力データの検査を呼び出し元に任せられない機能
//       - 計算結果など、dev のテストでは起きず、prod の実データで初めて起こりうる値の検査
//         (例: 引数が NaN や Infinity でないこと)
//       - (注: 「引数が数値型であること」のような型の検査は、dev で通れば prod でも問題ないので使ってよい)
//
// NB: 環境判定は各関数本体内でインライン評価する(export済の isDev に依存させない)。
//     これにより、bundler は prod 版で各関数の本体を静的に消去できる。
//     (export された isDev を本体から参照すると、bundler は実行時参照として
//     残すことがあり、DCE が効かなくなってしまう。)

export function assert(isOk, msg="assertion failed") {
  if ((typeof IS_DEV !== "undefined") ? IS_DEV : !0) {
    if (!isOk) { throw new Error(msg); }
  }
}

// jsではほぼ必須級であるにも関わらず標準提供されていない、「パラメータ指定等を行うobjectに不正/間違ったキーが混入していないか」のチェック機能を提供する。
// これはprod版で完全に簡約されて code elimination される必要がある(そうでないと prod 版でも不要な処理・オブジェクト生成が残るため)。
// 以下のように使う。
// import { assertOnlyValidParams } from "@tir.jp/is-dev";
// const { foo, bar, ...invalids } = params || {}; // fooとbarは実際に参照したいパラメータ
// assertOnlyValidParams(invalids); // もしinvalidsが空でない(つまりparamsに規定以外のパラメータが含まれていた)なら、これは例外を起こす
//
// NB: 元の仕様(1.0.0)での呼び出し規約を維持した後方互換のための関数。
//     注意点として、prod 版でも呼び出し側の `{ ...invalids }` は rolldown / esbuild では除去されない(DCEされない)。
//     新規コードでは assertOnlyValidParams2 を使うこと。
export function assertOnlyValidParams(invalids) {
  if ((typeof IS_DEV !== "undefined") ? IS_DEV : !0) {
    if (Object.keys(invalids).length) {
      const msg = 'found invalid parameters';
      console.log(msg, invalids);
      throw new Error(msg);
    }
  }
}

// assertOnlyValidParams の後継(現在推奨の仕様)。
// 呼び出し側で不正キーを rest spread しないため、prod版で不正キー関連の処理が
// 完全に除去される。以下のように使う。
// import { assertOnlyValidParams2 } from "@tir.jp/is-dev";
// const { foo, bar } = params || {}; // fooとbarは実際に参照したいパラメータ
// assertOnlyValidParams2(params, ["foo", "bar"]); // もしparamsに規定以外のパラメータが含まれていたら、これは例外を起こす
export function assertOnlyValidParams2(params, validKeys) {
  if ((typeof IS_DEV !== "undefined") ? IS_DEV : !0) {
    if (params && typeof params === "object") {
      const invalids = {};
      for (const key of Object.keys(params)) {
        if (!validKeys.includes(key)) { invalids[key] = params[key]; }
      }
      if (Object.keys(invalids).length) {
        const msg = 'found invalid parameters';
        console.log(msg, invalids);
        throw new Error(msg);
      }
    }
  }
}
