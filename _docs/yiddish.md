# ETS 公式サイトのイディッシュ語用語表

対象は [website/yi/index.html](../website/yi/index.html)。本文の更新時はドイツ語版の言い回しと英語版の機能説明を照合する。以下はサイト内の統一案。学界の定訳を保証するものではない。

| 日本語 | ドイツ語版・参考語 | 採用形 | 備考 |
| --- | --- | --- | --- |
| 音韻論 | Phonologie | פֿאָנאָלאָגיע | 形容詞の語尾は文脈に合わせる |
| エレメント | Element | עלעמענט | 複数 עלעמענטן |
| エレメント理論 | Elementtheorie | עלעמענטן־טעאָריע | 暫定訳。初出は Element Theory を併記 |
| 統率音韻論 | Government Phonology | Government Phonology | 原語を維持 |
| PfP | Precedence-free Phonology | Precedence-free Phonology (PfP) | 括弧まで一組で左書き |
| 樹形図 | Baumdiagramm | בוים־דיאַגראַם | 暫定訳。複数 בוים־דיאַגראַמען |
| エディタ | Editor | רעדאַקטאָר | 製品名は翻訳しない |
| ファイル | Datei | טעקע | JSON 等の拡張子はラテン文字 |
| エレメントを追加 | Elemente hinzufügen | צוגעבן עלעמענטן | 操作見出し |
| プロジェクトを保存 | Projekt speichern | אָפּהיטן דעם פּראָיעקט | 命令形は היט אָפּ |
| 図を書き出す | Diagramm exportieren | אַרויספֿירן דעם דיאַגראַם | 保存と区別 |
| チュートリアル | Tutorial | לערנפּראָגראַם | 暫定訳 |
| モバイル版 | Mobile Version | מאָבילע ווערסיע | 製品名は ETS Mobile |

## 更新時の確認

- YIVO 正書法を基本にする。読者は איר、ボタンは不定詞、説明は命令形。母音記号やマケフ（־）を機械的に削除しない。
- HTML は lang="yi" dir="rtl"。製品名・形式名・連絡先は bdi または dir="ltr" で分離。Shift + A などは kbd dir="ltr" に収める。
- サイトの進行方向は左。アプリは英語・日本語のままなので、|A| の位置は「左」לינקס のまま。アプリの配置が変わった時だけ改める。
- 用語を変更したら、見出し、本文、title、description、OGP とこの表を同じ PR で照合する。新しい専門語は原語と採用理由を記録する。
- 画面幅 320px とデスクトップで読み順、英数字、括弧、言語選択、静的リンクを確認する。モバイル版番号は website/assets/mobile-version.js に任せる。
