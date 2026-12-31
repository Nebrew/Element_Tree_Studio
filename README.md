# Element Tree Studio

Element Tree Studio (ETS) is a browser-based editor for phonological element trees, designed for Precedence-free Phonology (PfP). Draw a tree, duplicate the page to compare derivational stages, and export your figures as PNG or SVG.

Element Tree Studio（ETS）は、Precedence-free Phonology（PfP）を念頭に開発した音韻論向けの作図ツールです。ブラウザでエレメントの樹形図を作成し、派生の各段階をページごとに比較できます。図はPNG・SVGで書き出せます。

**[Open editor / PC版を開く](https://nebrew.github.io/Element_Tree_Studio/editor/)** · **[ETS Mobile / モバイル版を開く](https://nebrew.github.io/Element_Tree_Studio/pwa/)**

[Website](https://nebrew.github.io/Element_Tree_Studio/website/en/) · [公式サイト](https://nebrew.github.io/Element_Tree_Studio/)

## Guided demos / 操作デモ

| English | 日本語 |
| --- | --- |
| [Draw and save a tree](https://nebrew.github.io/Element_Tree_Studio/editor/?demo=1&site=en) | [基本編：作図から保存まで](https://nebrew.github.io/Element_Tree_Studio/editor/?demo=1&site=ja) |
| [Edit connections](https://nebrew.github.io/Element_Tree_Studio/editor/?demo=1&course=edges&site=en) | [接続線の編集](https://nebrew.github.io/Element_Tree_Studio/editor/?demo=1&course=edges&site=ja) |
| [Work with pages](https://nebrew.github.io/Element_Tree_Studio/editor/?demo=1&course=pages&site=en) | [ページ操作](https://nebrew.github.io/Element_Tree_Studio/editor/?demo=1&course=pages&site=ja) |

These demos use the desktop editor. On mobile, tap **Learn** to watch the touch gestures, then **Try** to practice on a separate copy.

上のデモはPC版です。モバイル版では **「練習」** でタッチ操作の実演を開始し、**「試す」** で作業中の図を変えずに各段階を練習できます。

## Getting started

- **Work offline.** Select **Download HTML** on the [website](https://nebrew.github.io/Element_Tree_Studio/website/en/) and open the saved file in your browser.
- **Save editable work.** Save the project as JSON to keep all pages together. Desktop and mobile have separate autosaves. To switch devices or versions, open the JSON file in the other editor.
- **Compare stages.** Duplicate a page with **⧉**, edit the copy, then show changes or overlay the previous page. The overlay stays out of exported figures.
- **Change language.** Use the 🌐 menu to switch between English and Japanese.

## 使い方

- **オフラインで使う**　[公式サイト](https://nebrew.github.io/Element_Tree_Studio/)の「HTMLを保存」からPC版をダウンロードし、保存したファイルをブラウザで開きます。
- **編集を続ける**　JSONで保存すると、全ページが1ファイルにまとまります。PC版とモバイル版の自動保存は別々です。端末やバージョンを替えるときは、移行先でJSONを開いてください。
- **派生段階を比較する**　「⧉」でページを複製して編集すると、前ページとの差分を表示したり、前ページを透過して重ねたりできます。透過表示は出力画像に含まれません。
- **言語を切り替える**　🌐 メニューから日本語と英語を選べます。

## Reference / 関連資料

- [Keyboard shortcuts / キーボードショートカット](SHORTCUTS.md)
- [Archive / 旧版の保管場所と自動保存の取り出し](older_version/README.md)
- [Desktop releases / PC版の更新履歴・旧版](CHANGELOG.md)
- [Mobile releases / モバイル版の更新履歴・旧版](pwa/CHANGELOG.md)
- [Editor specification / 機能仕様](SPECIFICATION.md)

## License and contact / ライセンス・問い合わせ

© 2026 Daisuke SAKUMOTO · [Research Tool Sharing License 1.0 (RTSL-1.0)](LICENSE.md)

You may use ETS for paid work and sell your diagrams. Selling the software or charging for access requires prior written permission. See the license for the desktop versions covered and the conditions for redistribution and modification.

業務での作図や成果物の販売は自由です。アプリ自体の販売・有料提供には事前の書面許諾が必要です。対象となるPC版の範囲と再配布・改変の条件はライセンスをご覧ください。

Contact / 問い合わせ窓口　`sakumoto.daisuke.p60[at]kyoto-u.jp`

## 開発者向け

[開発・検査・リリース手順](DEVELOPMENT.md) · [公開版の台帳](releases.json)
