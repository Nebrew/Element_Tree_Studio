# 公式サイトの検索エンジン向け設定

- 公開URL: https://nebrew.github.io/Element_Tree_Studio/
- サイトマップ: https://nebrew.github.io/Element_Tree_Studio/sitemap.xml
- 9言語それぞれに自己参照canonical、相互hreflang（自己参照とx-defaultを含む）、翻訳済みtitle・description・OGPを設定。
- 日本語はルートURLを正本とする。旧URLの ?lang=ja も同じページを表示する。言語による自動転送は行わない。言語選択とブラウザ言語に応じた案内リンクを用意し、本文をJSなしでも読めるようにする。アプリの言語設定は変更しない。
- サイトマップは紹介ページ9件のみを対象とする。アプリ入口・ダウンロードHTMLをrobots.txtで遮断しない。
- robots.txt はホストルートにある場合にのみ有効。プロジェクト配下の robots.txt は設定例であり、このホストのクロール制御には作用しない。ホストルートにrobots.txtがない場合も通常クロール可能。
- Search ConsoleでURLプレフィックスプロパティ（https://nebrew.github.io/Element_Tree_Studio/）の所有権を確認し、sitemap.xmlを送信する。URL検査でインデックス状況を確認する。所有権確認用HTMLやmetaタグを追加する場合はGoogleが発行した値を使用する。
- 新しい言語を追加する際は全ページのcanonical・hreflang・言語リンク、サイトマップを更新する。
- PR #14 作成前の調査では公開トップページは200、ホスト直下のrobots.txt、プロジェクト配下のrobots.txtとsitemap.xmlは404、site:検索と名称検索で該当結果を確認できなかった。検索結果だけでは未登録と断定できない。Search Consoleの登録状況は未確認。
- 外部SEOサービス・有料プランや計測タグは不要。検索順位・登録は保証されない。

## 公式資料

- https://developers.google.com/search/docs/specialty/international/localized-versions
- https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites
- https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap
- https://developers.google.com/crawling/docs/robots-txt/create-robots-txt
- https://developers.google.com/search/docs/monitor-debug/search-operators/all-search-site

各言語のフッターからサイトマップを参照できる。Search Console への送信は別途必要に応じて行う。

ラテン語の更新時は [ラテン語用語表](./_docs/latin.md) を参照。
イディッシュ語の更新時は [用語表](./_docs/yiddish.md) を参照。

## 検証結果

- XMLの構文、9件の正規URL、各URLの10件の代替言語指定（x-defaultを含む）の一致を確認。
- Chromiumで9言語×JavaScript有効・無効の表示、canonical、hreflang、OGP URL、静的言語リンクと3つの起動・取得リンクを確認。
- 320・390・768・1280pxで横方向のはみ出しなし。言語切り替えと保存したラテン語の案内を確認。
- 本番配信、クローラーによる取得・登録、SNSの実際のカード表示、母語話者による翻訳校閲は未検証。

## 言語ページの配置
日本語以外の正規URLは website/言語コード/ の形式。旧URLは 404.html が同じ言語へ転送する。最初の応答は HTTP 404 であり、恒久転送ではない。新しく共有するリンクには正規URLを使用する。
