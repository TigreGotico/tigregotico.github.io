---
title: "numtag: 「Duas Dúzias」が2ではなく24である理由"
description: "数は、数字、単語、序数、分数、「2 milhões e meio」のような混在表記など、さまざまな形でテキストに潜んでいます。numtag はそのすべてを見つけ、正確な値を文字列として、種類と位置とともに返し、値を単語で書き戻すこともできます。なぜ作ったのか、どう動くのか、何に使えるのかを紹介します。"
date: 2026-11-16
lang: ja
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "numtag"
  - "NLP"
  - "numbers"
  - "OVOS"
  - "TTS"
draft: false
---

テキスト中の数は、数字だけで書かれているとは限りません。

| テキスト | 値 |
| :--- | :--- |
| o vigésimo terceiro lugar（「23位」） | 23rd |
| tenho duas dúzias de ovos（「卵を2ダース持っている」） | 24 |
| dreihundertzweiundvierzig Bücher | 342 |
| un milione e duecentomila | 1,200,000 |
| 2 milhões e meio | 2,500,000 |

音声アシスタントは、コマンドに含まれるこうした数を読み取らなければなりません。音声合成は、それを声に出して言わなければなりません。データを抽出するスクリプトは、文書の中からそれらを見つけなければなりません。どの仕事にも正確な値が必要で、多くの場合、テキスト中のどこに数があるかも必要です。

## 1 billion が常に同じ数とは限らない

リスボンのニュースは「um bilião de euros」と言います。サンパウロのニュースは「um bilhão de reais」と言います。この2つの語は同じ語に見え、英語の「billion」にも似ています。しかし、同じ数ではありません。

| テキスト | 言語 | 値 |
| :--- | :--- | ---: |
| one billion dollars | en | 1,000,000,000 |
| um bilhão de reais | pt-BR | 1,000,000,000 |
| um bilião de euros | pt-PT | 1,000,000,000,000 |
| un milliard d'euros | fr-FR | 1,000,000,000 |
| un billion | fr-FR | 1,000,000,000,000 |
| eine Billion | de-DE | 1,000,000,000,000 |

英語とブラジルのポルトガル語は<strong>短い尺度(short scale)</strong>を使います。新しい語(billion、trillion)は、その前の語の1000倍です。ヨーロッパのポルトガル語、フランス語、ドイツ語は<strong>長い尺度(long scale)</strong>を使います。新しい語は前の語の*100万*倍で、その間の段階には独自の名前(milliard、Milliarde)や句(「mil milhões」)があります。「bilião」を「billion」に対応させる翻訳者は、1,000倍の誤りを犯すことになります。

numtag は、与えられた言語タグの尺度に従って単語を読み、値も同じ方法で書き出します。

```python
from numtag import spell

for lang in ["en", "pt-BR", "pt-PT", "fr-FR", "de-DE", "es-ES", "it-IT"]:
    print(lang, spell("1" + "0" * 9, lang)[0].text, "|", spell("1" + "0" * 12, lang)[0].text)
```

```text
en one billion | one trillion
pt-BR um bilhão | um trilhão
pt-PT mil milhões | um bilião
fr-FR un milliard | un billion
de-DE eine Milliarde | eine Billion
es-ES mil millones | un billón
it-IT un miliardo | un bilione
```

ポルトガルとブラジルは、同じ言語の内部でも問題が生じることを示しています。大きな数の数え方が違うだけでなく、小さな数の綴りも違います。

| 値 | pt-PT | pt-BR |
| ---: | :--- | :--- |
| 14 | catorze | quatorze |
| 16 | dezasseis | dezesseis |
| 19 | dezanove | dezenove |
| 10^9 | mil milhões | um bilhão |
| 10^12 | um bilião | um trilhão |
| 10^30 | um quintilião | um nonilhão |

読み取り側は、両方の変種のあらゆる綴りを受け付けます。ヨーロッパ向けのテキストにある「dezesseis」も16です。書き出し側は、指定した変種の形を出力します。ブラジルの音声は「dezesseis」と言い、ヨーロッパの音声は「dezasseis」と言います。

数が大きくなるほど、違いも大きくなります。10^30 は英語では「one nonillion」、ヨーロッパのポルトガル語では「um quintilião」です。numtag は値を数字の文字列として保持するため、上限がありません。ロシア語の 10^39 は「дуодециллион」です。

## 独自に作った理由

一般的な設計では、言語ごとに独自の読み取りと書き出しを持つモジュールを用意し、`int` または `float` を返します。この設計には3つの限界があります。

- **言語ごとに別のバグがあった。** 同じ考え方を言語ごとに書き直していたため、ポルトガル語での修正はイタリア語には何の効果もありませんでした。
- **テキストにつき値が1つ。** テキスト全体に対して1つの数を返し、位置は返しません。「Set a timer for 5 minutes and call mum at 6」には2つの数が含まれています。
- **2進数の浮動小数点。** float は 0.1 を正確に保持できないため、0.1 + 0.2 は 0.30000000000000004 になり、書き出し側はその誤差を声に出して読んでしまいます。また、float が保持できる有効桁数は約16桁だけです。

[**numtag**](https://github.com/TigreGotico/numtag) は、別の設計から出発しています。

```bash
uv pip install --prerelease=allow numtag
```

## すべての数を、テキスト中の位置とともに

```python
from numtag import tag_numbers

text = "Chegou em vigésimo terceiro lugar, com 2 milhões e meio de votos e um quarto dos lugares."
for m in tag_numbers(text, "pt-PT"):
    print(m.text, m.char_span, m.value, m.kind)
```

```text
vigésimo terceiro  (10, 27)  '23'       ORDINAL
2 milhões e meio   (39, 55)  '2500000'  CARDINAL
um quarto          (67, 76)  '0.25'     FRACTION
```

各メンションは、テキスト、文字範囲、値、種類(基数、序数、分数)、形式(数字または単語)、そして信頼度を持ちます。「2 milhões e meio」は数字と単語が混ざっていますが、それでも1つの数です。出力はすべて numtag 0.50.0a1 によるものです。

位置情報は重要です。日付リーダーの [chronologia](https://github.com/TigreGotico/chronologia) は、これを使って「daqui a duas semanas」や「vinte e sete de novembro」の中にある数を見つけます。[text2spoken](https://github.com/TigreGotico/text2spoken) は `spell` を呼び出して、各数を単語で読み上げます。

## 値は文字列

numtag は各値を数字の文字列(`"1200000"`、`"0.25"`、`"3/4"`)として返します。float には変換しないため、2進数の丸め誤差は入りません。また、文字列には上限もありません。

```python
from numtag import spell

spell("0.3", "en")[0].text            # 'zero point three'
spell("1" + "0" * 30, "pt-PT")[0].text  # 'um quintilião'
spell("1" + "0" * 39, "ru")[0].text     # 'дуодециллион'
```

呼び出し側が数値を必要とする場合は、自分で文字列を変換します。`int(m.value)` または `Decimal(m.value)` です。この選択はパーサーではなく、呼び出し側のものです。

## 曖昧さは現実の問題

数は普通の単語の中に隠れています。ポルトガル語の「segundo」は「second(2番目)」ですが、「according to(〜によれば)」でもあります。

```python
tag_numbers("segundo o jornal choveu", "pt-PT")
# []    "according to the newspaper, it rained"
```

numtag はここでは何も返しませんが、それが正しい答えです。「segundo」のたびに数を見つける数値リーダーは、情報源を引用するあらゆる文を壊してしまいます。

正しく見えたものの、マージ前に取り下げたルールもあります。あるルールは「só um」(「ただ1つ」)を確実な数 1 として扱っていました。しかしそれでは「É só um exemplo」(「ただの例です」)が確実な 1 になってしまうため、このルールは削除しました。分数に関するカビル語のルール(「N seg M」)も「3つのうちの1つ」を分数として読んでしまうため、これも削除しました。どちらにも、否定のままでなければならないテストが用意されています。

## 言語はデータ

numtag では、各言語は1つの JSON レキシコンです。数の単語、桁(スケール)の単語、序数、分数が入っています。1つのエンジンがそのすべてを読み、1つのライターがそれらを話します。言語ごとの Python コードはありません。

レキシコンの各形式には、文法書、辞書、またはネイティブスピーカーという出典が付いています。パターンに従っているだけで、それを示す出典がない形式には SILVER の印が付きます。リーダーは、人々が書くあらゆる綴りを受け付けます。ライターは標準の綴りを先に、異形をその後に出します。カビル語は、この両方がなぜ重要かを示しています。ネイティブスピーカーは 100 を「mya」と書きます。Dallet による1982年の辞書は「meyya」と書きます。numtag は両方を読み、「mya」を書き出し、「meyya」を異形として一覧に載せます。

### 行わなかったこと

- **num2words や babel との照合テスト。** 別のライブラリも同じように間違っている可能性があります。テストは他のコードではなく、出典付きの行と比較します。

## 他の数値ライブラリとの比較

numtag は、すでに使われている数値パッケージと比べてどうでしょうか。[text2num](https://pypi.org/project/text2num/) 3.1.0 と [number-parser](https://pypi.org/project/number-parser/) 0.3.2 を相手に、12言語・3,510文(言語あたり約300文)で試しました。各文は、1つの数(基数、序数、小数、分数)を中心にモデルが書き、別のモデルが検証しました。これは回帰テスト用のセットであり、ホールドアウトデータではありません。

パッケージごとに役割が違うため、同じ条件で比較しました。

| パッケージ | 入力 | 出力 | 位置 |
| :--- | :--- | :--- | :--- |
| numtag `tag_numbers` | 文 | すべての数と、その種類 | あり |
| text2num `text2num` | 数の単語のみ | 1つの値 | なし |
| text2num `alpha2digit` | 文 | 数字に置き換えた文 | なし |
| number-parser `parse` | 文 | 数字に置き換えた文 | なし |

このテストでは、各パッケージに文全体を渡し、見つかった値を確認します。

<picture>
  <source srcset="/blog/numtag/thirdparty-sentence-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/numtag/thirdparty-sentence-light.svg" alt="言語ごとの正しく読み取られた文の割合を示す棒グラフ。numtag: pt-PT 0.97、pt-BR 0.98、es-CO 0.95、fr 0.94、it 0.93、de 0.98、nl 0.89、da 1.00、hi 0.86、kab 0.60、bn 0.47、mwr 0.73。text2num: ヨーロッパの8言語で 0.76〜0.85、hi、kab、bn、mwr は非対応。number-parser: es-CO 0.34、hi 0.37。" width="900" loading="lazy">
</picture>

numtag は、ヨーロッパの7言語で文の 93〜100 %、オランダ語で 89 % を読み取ります。text2num は同じ言語で 76〜85 % です。number-parser は12言語のうち2言語に対応し、その約3分の1を読み取ります。カビル語、ベンガル語、マールワーリー語を読み取れるパッケージは numtag だけです。numtag の最も弱い言語は、ベンガル語(0.47)とカビル語(0.60)です。

各数の位置を返すのは numtag だけです。他のパッケージは文を数字に書き換えるため、呼び出し側が数をもう一度探さなければなりません。

違いが最もはっきり表れるのは、桁(スケール)のテストです。

| テキスト | 正しい値 | numtag | text2num |
| :--- | ---: | :--- | :--- |
| um bilião (pt-PT) | 10^12 | 10^12 | 10^9、誤り |
| um bilhão (pt-BR) | 10^9 | 10^9 | 10^9 |
| un billion (fr) | 10^12 | 10^12 | エラー |
| eine Milliarde (de) | 10^9 | 10^9 | エラー |
| eine Billion (de) | 10^12 | 10^12 | エラー |

numtag は、27件の桁と綴りのケースをすべて正しく読み、正しく書き出します。書き出しについては、[num2words](https://pypi.org/project/num2words/) も、対応しているすべてのケースで正しい結果を返します。

代償もあります。numtag は1台のノートPCの1コアで1文あたり約 2.1 ms かかり、text2num は約 0.02 ms です。numtag は位置と種類を付けてあらゆる種類の数を探し、他のパッケージが対応していない言語も読みます。音声コマンドや文書の処理であれば、2 ms は小さな値です。英語またはフランス語だけの数百万文のバッチ処理なら、text2num のほうが高速です。

### 標準ライブラリとの比較

Python は、数字の文字列を `float` と `Decimal` で読み取ります。float は2進数なので、ほとんどの10進数の値を正確には保持できません。

| 入力 | float | numtag の値 |
| :--- | :--- | :--- |
| 「zero vírgula um」に 0.2 を足す | `0.1 + 0.2` = 0.30000000000000004 | "0.1"、正確 |
| 2.675 を小数第2位に丸める | `round(2.675, 2)` = 2.67 | "2.675"、正確 |
| 有効桁数17桁の数 | 17桁目が失われる | 17桁すべてを保持 |
| one nonillion (10^30) | `int(float(10**30))` = 1000000000000000019884624838656 | "1" に 0 が30個続く |
| 10^309 | `float("1e309")` = inf | 数字の文字列、上限なし |

`Decimal` も正確ですが、読み取れるのは数字だけです。「dois milhões e meio」は読み取れません。

## 使い道

- **コマンドを読み取る。** 音声アシスタントは `tag_numbers` で「set a timer for twenty minutes」を読み取り、値とコマンド中の位置を得ます。
- **数を話す。** アラート、カウント、診断のスキルは `spell` を直接呼び出します。text2spoken は、数を話すために `spell` を使います。
- **日付を読み取る。** chronologia は `tag_numbers` で日付の中の数を見つけます。
- **データを抽出する。** 文書からあらゆる数量を、位置と正確な値とともに取り出します。価格、個数、パーセンテージは、すべての桁が保たれます。
- **書き起こしを整える。** 2つの書き起こしを比較する前に、「twenty-one」と「21」を同じ値にそろえます。

## うまくいかないところ

リーダーはライターより多くの言語に対応しています。`spell` が書き出せるのは 29 のレキシコン(24言語)です。ヒンディー語の名前付き分数は、まだ読み取れません。ढाई सौ(「250」、文字どおりには「2と半分の100」)は何も返しません。

## 試してみる

[numtag Space](https://huggingface.co/spaces/TigreGotico/numtag) はブラウザ上で動きます。PyPI から最新のアルファ版をインストールし、約50言語のサンプル文を提供します。
