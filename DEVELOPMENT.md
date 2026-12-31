# ETS 開発基盤 1.0d

アプリの公開番号は [releases.json](releases.json) の current を参照。PC、モバイル（末尾 p）、開発基盤（末尾 d）は別々に扱う。既存の末尾 p のないモバイル版は当時の番号を維持する。version.json は従来の更新確認用。JSONプロジェクト形式の更新は別途互換性を検証する。

## 作業の流れ

Python 3.12、UTF-8、リポジトリ直下で実行する。ビルド、リンク検査、採番・旧版移動は標準ライブラリだけで動く。アプリの起動・配布にPythonは不要。

1. main から作業ブランチを作成。編集前に次の確認を行う。

   ```sh
   python scripts/build.py
   python scripts/check.py --quick
   ```

2. PC版は src/html、css、js、i18n の必要な部分を修正する。src/vendor には同梱の第三者コードとライセンスが含まれる。各ファイルは元のスコープと実行順を保つ断片。追加・並べ替えは src/order.json で管理。結合時に改行を追加しない。モバイルの開発用ファイルは src/mobile にある。PWAのアイコンは pwa に保持する。
3. 作業中のPC版は次のように生成できる。出力先は未使用の名前にする。配布用HTMLの直接編集はしない。

   ```sh
   python scripts/build.py --out preview.html
   ```

4. 公開時はPC版とモバイル版を組で採番する。以下は例。--notes は両履歴に共通の本文を入れる。個別の説明は生成後に追記できる。モバイル番号の p は省略しても付与される。

   ```sh
   python scripts/release.py --pc 1.91 --mobile 1.11p --notes "変更内容"
   python scripts/release.py --pc 1.91 --mobile 1.11p --notes "変更内容" --apply
   python scripts/check.py --full
   ```

   初回は一時コピーのみで生成・検証する。適用時も一時コピーを検査してからファイルを反映する。事前に作業ブランチに変更を記録し、適用中は同時編集しない。Git操作・公開は自動実行しない。更新履歴、全言語のHP、配布先、PWAキャッシュ、復元元、テスト対象、ライセンス範囲を差分で確認する。
5. 本体変更を伴わない基盤整備は development のみを更新する。初回は 1.0d。AGENTS.md と本書の表記も合わせる。

## 旧版と復旧

直近3世代（現行含む）と固定版を現在の場所に残す。PC版 v1.84.1 は固定。既存アーカイブは再移動しない。PC本体は同一バイトで移し、モバイル旧版はオンライン用に保存、ローダーの相対パスを調整する。配布済みの旧番号を再発行しない。保管場所の変更は通常リリースに含まれる。保持世代だけを変更するときは、移動予定を別コピーで確認してから scripts/archive.py を実行する。

旧URLへの訪問は GitHub Pages の 404.html で転送する。HTTPの恒久転送ではなくJavaScriptが必要。直接取得には履歴のURLを使う。PC版の旧パスに残った自動保存は同一ブラウザの [回収ページ](older_version/recover.html) でJSONに取り出せる。サイトデータ消去前に保存する。モバイル旧版は版ごとの保存キーを維持する。

## 検査

- --links はローカル参照、版台帳、配布ハッシュ、ビルド一致、転送・復旧一覧、旧版リンクを検査する。外部サイトの稼働は対象外。
- --quick は上記と一時コピーでの2回の模擬リリース、重複・逆行・改変の拒否を確認する。
- --ui は代表的な操作を追加する。--full は tests の全Pythonテストを実行。1件失敗しても残りを実行し、最後に非ゼロで終了する。
- 本体編集後はリリース適用済みの作業ブランチで総合検査する。未生成のソース差分は一致検査で検出される。

```sh
python -m pip install playwright pillow
python -m playwright install chromium
python scripts/visual_test.py --out .artifacts/before
# 編集・リリース適用後
python scripts/visual_test.py --out .artifacts/after --against .artifacts/before
```

ETS_BROWSER でChromium実行ファイル、ETS_FONT で輪郭化テスト用のDejaVuSans.ttfを指定できる。比較対象のPC版を明示する場合は --html を追加する。モバイルは同じPC本体を参照する。16画面を同じブラウザ・フォント環境で比較。diff.json の矩形と差分PNGを目視確認し、意図した変更か判断する。画像差だけで統合を禁止しない。

GitHub Actions は main 宛てのPRで軽量検査を実行する。手動起動時に full を選ぶと全テストと公開ファイル・再生成物の画面比較を実行し、画像を3日間保存する。書き込み権限や有料サービスのキーは不要。利用枠や設定により実行できない場合もローカル検査を使用できる。統合後は Pages の反映を待ち、全言語の入口、最新版、履歴、転送先、PWAの読み込みを確認する。
