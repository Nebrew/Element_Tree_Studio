# ETS Mobile の開発メモ

モバイルの版と単一HTMLの版は独立。作図、履歴、JSON、画像出力は共有する。更新時は index.html の表示版と本体参照、sw.js の依存一覧とキャッシュ版を確認する。mobile.js は本体のDOM・選択状態・投射処理に依存するため、本体の版を上げる際に再テストする。

## Mobile v1.2

本体はPC版v1.77。旧自動保存キー element-tree-studio-pwa-v1 は初回の復元用に保持。複数ページの復元は IndexedDB の ETS-projects / recovery 内の ets-mobile-project、利用できない場合は element-tree-studio-pwa-v1.project1 を使用。旧版のオンライン用コピーは版別のキーを使用。

## 今後の確認事項
- iPhoneのホーム画面起動、画面回転、ソフトキーボードと日本語入力、ファイル保存、キャッシュの更新。
- iPadでの分割表示、外付けキーボード、常設できるサイドパネルの検討。
- モバイル向けチュートリアル、ジェスチャー設定、領域・接続線の編集操作の改善。
