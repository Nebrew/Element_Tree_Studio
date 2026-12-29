# Element Tree Studio

[Official website / 公式サイト](https://nebrew.github.io/Element_Tree_Studio/) · [SEO and multilingual site maintenance](SEO.md)

A standalone, offline-capable tool for creating and editing phonological element trees, designed primarily for Precedence-free Phonology (PfP).

「このアプリについて」→「概要」→「更新を確認」で、必要なときだけ最新版を確認できます。作業を引き継ぐにはJSONを保存し、新版で開いてください。

## 左右反転とページ比較

Hで左右反転、Oで前ページの透過表示、Iで前ページとの差分表示を操作できます。ページを複製してから編集すると変更箇所を比較できます。キャンバス上部の両端の矢印から左右パネルを開閉できます。

複数ノードを選んで右クリックし「左右反転」を選択。2ページ目以降はキャンバス下の「前ページを透過表示」で直前の図と重ねて比較できます。透過表示は画像に出力されません。

## 利用方法
[Element_Tree_Studio_v1_84_1.html](Element_Tree_Studio_v1_84_1.html) をダウンロードしてブラウザで開く。インターネット接続不要。内蔵チュートリアルを参照。作業はJSON、図はPNG/SVGで保存できる。

## Position lock / 位置を固定
ノードを選択して F、右クリック、または「位置を固定」スイッチで切り替えます。混在時に F を押すとすべて固定します。
Select nodes and press F, right-click, or use Lock position. F locks the entire selection when mixed.

## Styles / スタイル
「基本設定・ファイル」で図の標準フォントなどを設定し、選択したページに適用できます。プリセットはブラウザ内に保存されます。
Use the File tab to copy style settings to selected pages or store named presets in this browser.

## Pages / ページ
キャンバス下の＋で新規ページ、⧉で複製。ページ一覧で派生段階をまとめて画像にできます。Shift+Jで全体を保存。[ETS Mobile v1.4](pwa/) と複数ページのJSONを共有できます。PC版v1.64やMobile v1.1.2以前に渡す図はタブを右クリックして「単独JSONを保存」を選択してください。

Use + to add a page and ⧉ to duplicate it. Open Pages to export a sequence. Shift+J saves the entire project. Right-click a tab to save a single diagram compatible with [v1.64](Element_Tree_Studio_v1_64.html). [ETS Mobile v1.4](pwa/) supports the same multi-page projects with independent autosave.

## Language / 言語
Use the 🌐 menu next to Dark mode to switch between English and Japanese without reloading. The initial language follows the browser (Japanese for ja, English otherwise). Your choice is stored locally when available. It is independent of diagram JSON.

ダークモード横の🌐から日本語と英語を切り替えられます。選択はブラウザに保存されます。旧版は [v1.63.3](Element_Tree_Studio_v1_63_3.html) を参照。

## 開発資料
- [AGENTS.md](AGENTS.md)
- [SPECIFICATION.md](SPECIFICATION.md)
- [SHORTCUTS.md](SHORTCUTS.md)
- [TESTS.md](TESTS.md)
- [CHANGELOG.md](CHANGELOG.md)

## License / 配布ライセンス

Element Tree Studio v1.84.1 · © 2026 Daisuke SAKUMOTO  
[Research Tool Sharing License 1.0 (RTSL-1.0)](LICENSE.md)

You may use the editor for paid work and sell your diagrams. Selling the software or charging for access requires prior written permission. Share modified versions under the same terms. Third-party notices are included in the standalone HTML.

業務での作図や成果物の販売は自由です。アプリ自体の販売・有料提供などには事前の書面許諾が必要です。改変版の配布・公開には同じ条件が適用されます。 第三者ライセンス全文はHTML内に収録しています。

Contact / 問い合わせ窓口：`sakumoto.daisuke.p60[at]kyoto-u.jp`

「チュートリアル」の「▶ 自動実演」で、作業中の図を変えずに基本操作を確認できます。

[操作デモを見る（約91秒）](https://nebrew.github.io/Element_Tree_Studio/editor/?demo=1&site=ja) · [Watch the demo in English](https://nebrew.github.io/Element_Tree_Studio/editor/?demo=1&site=en)

[接続線の操作デモ（約26秒）](https://nebrew.github.io/Element_Tree_Studio/editor/?demo=1&course=edges&site=ja) · [Connection editing demo](https://nebrew.github.io/Element_Tree_Studio/editor/?demo=1&course=edges&site=en)

[ページ操作のデモ（約37秒）](https://nebrew.github.io/Element_Tree_Studio/editor/?demo=1&course=pages&site=ja) · [Page operations demo](https://nebrew.github.io/Element_Tree_Studio/editor/?demo=1&course=pages&site=en)
