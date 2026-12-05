MOAI CUP RACING - 日本海ステージ

新規独立プロジェクト。既存ゲームと sources/ は変更していません。
車両は Downloads/moai_racer_v011.html の埋め込み GLB を抽出して利用。
配布用GLBは形状を保ち、テクスチャを1024pxに縮小。

操作: 自動加速。左右ボタン長押し / 矢印キー / A D。
BOOSTボタン長押し / SPACE。PまたはEscで一時停止。
9台3周。接触で減速。スリップストリームでBOOST回復が加速。
ベストタイムはこのブラウザーだけに保存します。

確認: ブラウザーで3D描画、レース開始、追い抜き表示、BOOST、
一時停止、390x844の表示を確認。スマホ実機では未検証。
レース処理の自動テスト4件通過（残量・周回完了・接触・順位）。

ローカル起動: このフォルダーで python -m http.server 4173
テスト: node --test race.test.mjs

素材ライセンスは CREDITS.txt および vendor/LICENSE.txt を参照。
