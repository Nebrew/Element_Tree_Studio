# ETS 公式サイトのラテン語用語表

対象は [website/la/index.html](../website/la/index.html)。英語版と機能を照合し、専門語は以下のサイト内表記に統一する。ラテン語の学術的定訳を保証するものではない。

| 日本語 | 英語 | 採用形 | 備考 |
| --- | --- | --- | --- |
| 音韻論 | phonology | phonologia | 形容詞 phonologicus |
| エレメント | element | elementum | 中性。複数 elementa |
| エレメント理論 | Element Theory | theoria elementorum | 試訳。初出は英語併記。secundum の後は theoriam |
| 統率音韻論 | Government Phonology | Government Phonology | 理論名を維持し、政治用語との混同を避ける |
| PfP | Precedence-free Phonology | Precedence-free Phonology (PfP) | precedence の解釈を訳語で限定しない |
| エレメントの樹形図 | element tree | arbor elementorum | 試訳。arbor は女性。複数 arbores |
| 音韻樹形図 | phonological tree | arbor phonologica | ページタイトルでは対格複数 |
| 図 | diagram | diagramma | 中性。複数 diagrammata |
| 作図領域 | canvas | area delineandi | 機能を記述。本文では与格 areae |
| 接続する | connect | inter se coniungere | エレメント間の接続 |
| 作図エディタ | editor | instrumentum ad arbores phonologicas delineandas | 操作ボタンでは instrumentum |
| ツールバー | toolbar | series instrumentorum | 固定式は fixa |
| パネル | panel | tabula | 左側なら in tabula sinistra |
| ファイル | file | fasciculus | JSON 等の形式名は不変 |
| ブラウザ | browser | navigatrum | in navigatro |
| オフライン | offline | sine interreti | 前置詞句 |
| パス | path | lineamentum | SVG の輪郭線。ファイルの所在とは区別 |
| モバイル版 | mobile version | versio mobilis | 製品名 ETS Mobile は原綴り |
| 保存 | save | serva | 命令法。下記用例参照 |
| 編集・変更 | edit | muta | 命令法。下記用例参照 |
| ダウンロード | download | deprome | サイト内試訳 |
| 書き出し | export | exporta | サイト内試訳 |

## 用例と校閲

[Minecraft Java Edition 1.21.11-pre3 のラテン語リソース（MC Assets）](https://mcasset.cloud/1.21.11-pre3/assets/minecraft/lang/la_la.json) の selectWorld.edit（Muta）、gui.done（Serva exique）、selectWorld.create（Crea mundum novum）を参考に、操作は二人称単数の命令形に統一。保存のみの場合は終了を含意する exique を付けない。表のほかの語は同資料からの引用ではない。

- 長母音記号は省略。言語コードは la、表示名は Lingua Latina。
- エディタは日英のみ。端末やエディタの実際の表示を探せるように Share、Add to Home Screen、Offline ready、Image export は英語のまま残す。
- 更新時は英語版の機能・許諾条件、見出し、本文、メタデータと表を照合する。モバイル版番号は website/assets/mobile-version.js に任せる。
