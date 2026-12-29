---
title: "正しく読む：TTS のためのポルトガル語同綴異音語の曖昧性解消"
description: "ポルトガルとブラジルのポルトガル語には、つづりが一つで発音が二つある語が多くあり、意味が母音を決めます。母音を誤ると、TTS の音声は別の語を話します。bifonia は意味を選び、どの母音を読むかをどの音素変換器にも伝えるアクセント記号を書きます。この記号を付けると、三つの音素変換器がテスト文の 92〜96% で強勢母音を正しく読みます。"
date: 2026-06-12
lang: ja
updated: 2026-12-01
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Datasets"
  - "Portuguese"
  - "TTS"
  - "Grapheme-to-Phoneme"
  - "NLP"
  - "Accessibility"
  - "FOSS"
draft: false
---

## 正しく読む：TTS のためのポルトガル語同綴異音語の曖昧性解消

音声合成（TTS）の音声が "Tenho sede" を読むと、ポルトガル語の聞き手は*のどの渇き*を聞くと考えます。しかし同じつづりの `sede` は*本社*という意味にもなり、二つの語は母音が違います。母音を誤ると、音声は変に聞こえるだけではありません。別の語を話します。画面を読むために TTS を使う人にとって、これは明瞭な音声と混乱との違いです。

これはフロントエンドの問題です。ニューラルボコーダが音から音声を作る前に、grapheme-to-phoneme の段階が語にどの音を与えるかを決めます。よりよいボコーダでは直せません。フロントエンドが誤った発音を選ぶと、音声は誤った語をはっきりと話します。

### 同綴異音語：つづり一つ、音二つ、意味二つ

ポルトガルとブラジルのポルトガル語には、つづりが一つで発音が二つある語が多くあります。違いは*開いた*母音か*閉じた*母音かで、それを選ぶのは文法だけでなく**意味**です。いくつかの例：

| 語 | 意味 | 記号付きの形 | 母音 |
| :--- | :--- | :--- | :--- |
| `sede` | *のどの渇き* | **sêde** | 閉じた e、`ˈsedɨ` |
| `sede` | *本社* | **séde** | 開いた e、`ˈsɛdɨ` |
| `forma` | *型、焼き型* | **fôrma** | 閉じた o、`ˈfoɾmɐ` |
| `forma` | *形、方法* | **fórma** | 開いた o、`ˈfɔɾmɐ` |
| `molho` | *ソース* | **môlho** | 閉じた o、`ˈmoʎu` |
| `molho` | *束* | **mólho** | 開いた o、`ˈmɔʎu` |
| `colher` | *摘む*（動詞） | **colhêr** | 閉じた e、`kuˈʎeɾ` |
| `colher` | *スプーン*（名詞） | **colhér** | 開いた e、`kuˈʎɛɾ` |

曲アクセント（ê、ô）は閉じた母音を、鋭アクセント（é、ó）は開いた母音を示します。`sede`、`forma`、`molho` の二つの意味はどちらも名詞です。

単純な TTS フロントエンドは、つづりごとに発音を一つだけ与えます。*のどの渇き*をいつも*本社*の母音で読み、聞き手は誤った語を聞きます。

### 品詞だけでは足りない理由

品詞タガーは名詞の `colher` と動詞の `colher` を区別します。しかし品詞が同じ二つの意味は区別できません。*のどの渇き*と*本社*はどちらも名詞なので、タガーは両方に同じラベルを付けます。`forma` と `molho` にも同じ問題があります。発音は意味に従うので、フロントエンドは意味を選ばなければなりません。

### bifonia がすること

[bifonia](https://github.com/TigreGotico/bifonia) は小さな Python ライブラリです。文を読み、規則で各同綴語の意味を選び、その意味に必要なアクセント記号を書きます：

```python
from bifonia import add_extra_diacritics

add_extra_diacritics("Depois da corrida tinha tanta sede.", "pt-PT")
# 'Depois da corrida tinha tanta sêde.'
add_extra_diacritics("A sede da empresa fica em Lisboa.", "pt-PT")
# 'A séde da empresa fica em Lisboa.'
add_extra_diacritics("O molho de tomate.", "pt-PT")
# 'O môlho de tomate.'
add_extra_diacritics("Dá-me uma colher.", "pt-PT")
# 'Dá-me uma colhér.'
```

記号が出力です。*sêde* と *séde* はそれぞれ発音が一つしかないので、標準ポルトガル語のアクセントを読む音素変換器は正しい母音を読みます。bifonia は音素変換器を置き換えません。どの音素変換器の前にも置けます。

bifonia はブラジルポルトガル語にも使えます。162 語の大部分で、ブラジルは同じ母音で同じ対立を保ちます。ブラジルが異なる場合は、`lang="pt-BR"` がブラジルの記号を適用します。たとえば、ブラジルポルトガル語の *soma* は二つの意味とも閉じた母音です：

```python
add_extra_diacritics("Ele soma os números.", "pt-PT")
# 'Ele sóma os números.'
add_extra_diacritics("Ele soma os números.", "pt-BR")
# 'Ele sôma os números.'
```

### データ

Hugging Face 上の二つのデータセットで bifonia をテストします。各行は語、その意味、その意味の発音をラベルとして持ちます。ラベルは言語モデルのエージェントが書き、人が手でラベルを付けたものではありません：

- [`bifonia-pt-homographs-gold`](https://huggingface.co/datasets/TigreGotico/bifonia-pt-homographs-gold)：40 語、2,233 文。各語の意味ごとの文の数はほぼ同じです。
- [`bifonia-pt-homographs-wild`](https://huggingface.co/datasets/TigreGotico/bifonia-pt-homographs-wild)：135 語、7,628 の実際の文。下の*記号で変わること*のセクションのスコアは、このセットの以前のバージョン（6,640 文）に基づきます。

三つ目のセット [`bifonia-pt-homographs`](https://huggingface.co/datasets/TigreGotico/bifonia-pt-homographs) は、159 語について 193,481 のラベル付き文を持ち、自分のモデルを訓練したい人のためのものです。

これらは**回帰テストセット**です。bifonia は規則を使い、訓練済みモデルが選択をするわけではありません。しかし私たちはセットを作る間に、これらの文で規則を調整しました。そのためセットはほぼ循環的です。高いスコアは、規則がこれらの文に合うことを示します。セットは規則の変更が結果にどう影響するかを示します。bifonia が他のテキストをどれだけうまく読むかは測りません。

### 記号で変わること

ベンチマークは各文を三つの音素変換器に二回ずつ渡します。一回は書かれたまま、もう一回は bifonia の記号を付けてです。各文について、同綴語の強勢母音を、ラベルの意味の発音と比べます。ベンチマークは文をヨーロッパポルトガル語として読みます。バージョンは bifonia 0.8.3a1、orthography2ipa 7.140.4a2、espeak-ng 1.52.0、epitran 1.35.3 です。

<picture>
  <source srcset="/blog/bifonia/accuracy-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/bifonia/accuracy-light.svg" alt="棒グラフ：音素変換器が同綴語の強勢母音を正しく読んだ文の割合、bifonia の記号なしとありの場合。Gold セット：orthography2ipa 0.50 から 0.96、espeak-ng 0.77 から 0.96、epitran 0.62 から 0.94。Wild セット：orthography2ipa 0.38 から 0.95、espeak-ng 0.64 から 0.94、epitran 0.61 から 0.92。" width="900" loading="lazy">
</picture>

| セット | 音素変換器 | bifonia なし | bifonia あり |
| :--- | :--- | ---: | ---: |
| gold | orthography2ipa | 49.7% | **96.4%** |
| gold | espeak-ng | 77.1% | **96.4%** |
| gold | epitran | 61.8% | **93.6%** |
| wild | orthography2ipa | 38.3% | **95.4%** |
| wild | espeak-ng | 64.5% | **93.6%** |
| wild | epitran | 60.5% | **92.3%** |

記号がないと、各音素変換器はつづりごとに一つの母音しか読まないので、どちらかの意味で誤ります。記号があると、orthography2ipa と espeak-ng はアクセント付きの母音を正しく読みます。epitran は ó と ô を正しく読みますが、é を閉じた母音として読むので、`sede` と `colher` での誤りの一部は記号ではなく epitran によるものです。残りの誤りは、誤った記号と、記号があっても音素変換器が誤って読む語によるものです。

これらはサンプル内の数値です。規則は同じ文で調整されました。「なし」から「あり」への向上は、記号が各音素変換器の役に立つことを示します。bifonia が調整に使われていないテキストをどれだけうまく読むかは測りません。

wild セットでは、bifonia が選んだ意味は 91.9% の文で正しいです。各語でいつも最も多い意味を選ぶと 52.7% になります。どちらの数値も bifonia リポジトリの `scripts/benchmark_ood.py` スクリプトから得たものです。

### なぜ重要か

正しい発音は基本的な要件です。目の見えない利用者や音声だけを使う利用者は、スクリーンリーダーと音声アシスタントでテキストを読みます。よく使う語を誤って話すフロントエンドは、すべての文をわかりにくくします。フロントエンドが正しい意味を選べば、音声はテキストの意味どおりに話します。

bifonia は小さく、速く、オープンです。GPU も、モデルのダウンロードも、ネットワーク呼び出しも要らず、どのポルトガル語音素変換器の前でも動きます。

### 試してみる

`pip install --pre bifonia` でライブラリをインストールするか、ブラウザで [bifonia デモ](https://huggingface.co/spaces/TigreGotico/bifonia) を使ってください。ソースは [GitHub](https://github.com/TigreGotico/bifonia) にあります。bifonia は **[Classical NLP for Portuguese](/blog/2026-02-28-classical-nlp-for-portuguese-syllables-and-phonemes)** と **[grapheme-to-IPA stack for 350+ languages](/blog/2026-01-15-grapheme-to-ipa-for-350-languages)** におけるポルトガル語音声学の取り組みの一部です。
