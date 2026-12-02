---
title: "text2spoken: 音声が「ポンド・スリー・ポイント・ファイブ・ゼロ」と読んでしまう理由"
description: "音声合成は文字を読むため、「£3.50」や「12/03/2024」は意味不明な読み上げになります。text2spoken は数字、日付、金額、単位、略語を見つけ、正しい性と格を保って、話し手が実際に言う形に書き換えます。なぜ必要なのか、どう動くのか、どこで使えるのかを説明します。"
date: 2026-11-22
lang: ja
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "text2spoken"
  - "TTS"
  - "text normalisation"
  - "phoonnx"
  - "OVOS"
draft: false
---

次の文を音声合成(TTS)の音声に渡してみます。

> Dr Smith paid £3.50 on 21 May.

人間なら "Doctor Smith paid three pounds and fifty pence on the twenty-first of
May" と読みます。しかし音声は違う読み方をします。ニューラル音声が音を出す前に、**音素化器(phonemizer)** がテキストを音素に変換します。espeak-ng のような音素化器は、受け取った文字を、受け取った順に読みます。espeak-ng が生のテキストをどう読むかを、英語に直して示します。

> doctor Smith paid **pound three point five zero** on **twenty one** May

通貨記号は紙面で先頭にあるため、先に読まれます。「3.50」は小数として読まれます。「21 May」は序数を失います。日付ではさらにひどくなります。

| 書かれた形 | 補助なしで音声が言うこと |
| :--- | :--- |
| `12/03/2024` | "twelve slash zero three slash two thousand and twenty four" |
| `1/2 kg` | "one slash two K G" |
| `3,50 € 12/03/2024` (ポルトガル語) | "três vírgula cinquenta euro doze zero três dois mil e vinte e quatro" |

音声モデルが完璧でも、間違った言葉を話すことはあります。欠陥は音声が始まる前の、テキストにあります。その修正は**テキスト正規化(text normalisation)** と呼ばれ、書かれた各形式を、話し手が言う言葉に書き換えるものです。これが
[**text2spoken**](https://github.com/TigreGotico/text2spoken) の役割です。前の2本の記事を土台にしています。[numtag](/blog/2026-11-16-numtag-find-every-number-in-a-text) が数字を綴り、
[chronologia](/blog/2026-11-19-chronologia-dates-in-many-languages-and-calendars) が日付を、対応言語を増やしながら書き出します。

```bash
uv pip install --prerelease=allow "text2spoken[pt]"
```

`pt` extra は、各名詞の性を与えるポルトガル語辞書 [tugalex](https://github.com/TigreGotico/tugalex) をインストールします。これがないと、ポルトガル語の数詞が名詞と一致しません。「Comprei 2 maçãs」が「Comprei dois maçãs」になってしまいます。

## text2spoken を通した後の同じ文

```text
en-GB  Dr Smith paid £3.50 for 2 tickets on 21 May.
       Doctor Smith paid three pounds and fifty pence for two tickets on the twenty-first of May.

pt-PT  A reunião é a 12/03/2024 às 14h30 e custa 3,50 €.
       A reunião é a doze de março de dois mil e vinte e quatro às catorze horas
       e trinta minutos e custa três euros e cinquenta cêntimos.

de-DE  Am 3. Mai kostet es 25 €.
       Am dritten Mai kostet es fünfundzwanzig Euro.

en-GB  St. Patrick's Day, 3rd floor, 5km
       St. Patrick's Day, third floor, five kilometres
```

最後の行では、「5km」にスペースがありませんが、それでも five kilometres であり、「3rd」は「third」です。出力はすべて text2spoken 0.0.2a172 によるものです。

## 難しいところ: 数は1つの単語ではない

英語では、「2」はどんな名詞の前でも「two」です。ほとんどの他の言語では、そうではありません。

```text
pt-PT  Comprei 2 maçãs e 1 laranja.
       Comprei duas maçãs e uma laranja.

fr-FR  Il a 21 pages et 1 minute de retard.
       Il a vingt et une pages et une minute de retard.

ru-RU  о 3 квинтиллионах книг
       о трёх квинтиллионах книг
```

「Maçã」(りんご)は女性名詞なので、2は *dois* ではなく *duas* です。フランス語では「page」が女性名詞なので、21は *vingt et une* です。ロシア語では、前置詞 *о*(「〜について」)が名詞を前置格にするため、数詞もそれに従って *трёх* になり、*три* ではありません。生の数字を読む音素化器は、これらすべてを間違えます。

そのため text2spoken は、数字だけを単独で変換しません。数字の後ろの単語を読み、言語ファイルでその性と格を調べ、それに一致する形を数字の書き手に要求します。

## 仕組み

text2spoken は2段階で動きます。**検出(find)**、そして**読み上げ(speak)** です。

1. **検出。** 認識器が、テキストの中で単語ではない範囲を印付けします。数字、日付、時刻、金額、単位、略語、絵文字です。
2. **読み上げ。** 綴り器(speller)が、各範囲を言葉で書き出します。そのとき、隣にある名詞の性と格を反映します。

text2spoken は、自前の数や日付の書き手を持っていません。数字は
[numtag](https://github.com/TigreGotico/numtag) から、ポルトガル語の日付と時刻は
[chronologia](https://github.com/TigreGotico/chronologia) から来ています。
同じライブラリが、音声コマンドの中の数字や日付を*読む*ときにも使われます。そのため、リーダー側で「doze de março」を直せば、音声側も直ります。各エンジンは、人が書くあらゆる形を読み取り、標準的な形で話します。

各言語は1つのデータファイルです。略語、単位、名詞の性と格、そしてその言語を書き出すライブラリが入っています。テストスイートには4,400行以上があります。各行は文法書、辞書、スタイルガイドのいずれかを出典として示しています。どの資料にも規則が書かれていない場合は *silver* と記されるので、確認済みの事実と取り違えることはありません。

text2spoken が読めない形は、書かれたまま残されます。推測はしません。たとえば、英国英語の `1/2` や、ベンガル語の助数詞付きの形 `3টি` は、書かれたままです。聞き手には間違いかどうか分からないため、間違った単語は生の文字よりも悪いからです。

### 作らなかったもの

音声向けの大規模な正規化器は FST 文法で作られています。
[NeMo](https://github.com/NVIDIA/NeMo-text-processing) は Pynini で文法を構築し、それらは Sparrowhawk を通して C++ で動きます。これは重いビルドです。素の Python データによる言語ファイルは拡張が簡単で、このライブラリは `uv pip` だけでインストールできます。

## NeMo のテストケースで試す

text2spoken は他者のテストでどの程度の成績でしょうか。NVIDIA の
[NeMo text processing](https://github.com/NVIDIA/NeMo-text-processing) には、正規化器のテストケースが付属しています。書かれた形と、NeMo が期待する読み上げ形の組です。そのうち7言語、8種類(基数、序数、小数、分数、日付、時刻、金額、単位)の計1,483件を使いました。ポルトガル語のケースはブラジル・ポルトガル語です。

よくある小さなツールは [num2words](https://pypi.org/project/num2words/) で、数字を見つける正規表現と組み合わせて使います。これは裸の数を言葉にするだけで、他には何もしません。各テスト入力を両方に与え、出力を NeMo の期待テキストと比較しました。

<picture>
  <source srcset="/blog/text2spoken/nemo-cases-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/text2spoken/nemo-cases-light.svg" alt="出力が NeMo の期待テキストと一致したテストケースの割合を示す棒グラフ。text2spoken 0.0.2a187: pt-BR 0.77、fr 0.77、es 0.57、ru 0.48、de 0.43、it 0.34、en 0.33。数字用正規表現付きの num2words: pt-BR 0.38、fr 0.30、es 0.14、ru 0.17、de 0.14、it 0.23、en 0.09。" width="850" loading="lazy">
</picture>

text2spoken はどの言語でも num2words より多くのケースに正解しています。6言語では2〜4倍、イタリア語では1.5倍です。
そのぶん時間もかかります。1ケースあたり約1.2 ms で、num2words は 0.1 ms です。

スコアは低く見えますが、外れたケースを見てください。多くは別の表記慣習で、どちらの形も正しいものです。

| 入力 | NeMo の期待 | text2spoken の出力 |
| :--- | :--- | :--- |
| `14h30` | catorze horas e trinta | quatorze horas e trinta minutos |
| `0,15` | zero vírgula um cinco | zero vírgula quinze |
| `$1,50` | un dólar cincuenta centavos | un dólar con cincuenta centavos |

英語では、差の大部分はハイフン、カンマ、「and」が原因です。テストでこれらを無視すれば、英語のスコアは 0.33 から 0.60 になります。

そのほかの外れは、text2spoken の規則によるものです。文脈から読み方がはっきりする場合にだけ、その形を読みます。文末にあるドイツ語の `2.` は、数字とピリオドであり、「zweiter」ではありません。ドイツ語の `100.` が序数になるのは *zum* のような語の後だけです。リスト番号とクラブ名「1. FC Köln」は見た目が同じだからです。裸の `14:30` はスコアにも時刻にもなり得るため、書かれたまま残ります。`Às 14:30` なら「Às quatorze e trinta」と読みます。

NeMo の正規化器自体は、グラフに含まれていません。私たちのテスト環境ではインストールが完了しなかったためです。

## キャッシュを正しく保つ

音声システムは音声をキャッシュします。昨日「3,50 €」の文を合成していれば、キャッシュは今日も同じ音声を再生します。しかし、新しい numtag のバージョンが「3,50 €」の読み方を変えたなら、古い音声は間違いになります。

text2spoken は各言語に**リビジョン**を付けます。その背後にあるライブラリの正確なバージョンです。phoonnx と scriptconv は、このリビジョンをキャッシュキーに入れます。書き手が変わればキーが変わり、古い音声は使われません。

## 何ができるか

### 音声に正しい入力を与える

[phoonnx](https://github.com/TigreGotico/phoonnx) は、すべての入力を音素化器の前に text2spoken に通します。切り替えの際、8,336件のテスト入力が、以前の phoonnx の正規化器と同じ出力になりました。その後、以前の正規化器は非推奨になりました。phoonnx の音声を学習または実行しているなら、text2spoken はすでに前段にあります。

### アシスタントの返答を正しく言わせる

OpenVoiceOS では、スキルが「O alarme toca às 7h30」のような返答を書きます。`ovos-dialog-normalizer-plugin`(0.1.0a1 以降)は、各返答を TTS の前に text2spoken に通すため、アシスタントは「às sete horas e trinta minutos」と言います。

### TTS と ASR のデータを整える

音声を学習するには、書き起こしが話し手の言った言葉そのものでなければなりません。音声認識器を採点するには、「21」と「twenty-one」を同じ単語として数える必要があります。両側を text2spoken に通せば、単語同士で比較できます。

### 音素化器の前に置く

[scriptconv](https://github.com/TigreGotico/scriptconv) の `normalize` extra は、各音素化器の前に text2spoken を実行し、リビジョンをキャッシュキーに入れます。

## 使い方

```python
from text2spoken import normalize

normalize("Comprei 2 maçãs e 1 laranja.", "pt-PT")
# 'Comprei duas maçãs e uma laranja.'
```

text2spoken には19の言語ファイルがあります。各言語の規則、出典、既知の不足点は
[ドキュメント](https://github.com/TigreGotico/text2spoken/tree/dev/docs)にあります。

ブラウザで試せます: [text2spoken](https://huggingface.co/spaces/TigreGotico/text2spoken)、[numtag](https://huggingface.co/spaces/TigreGotico/numtag)、[chronologia](https://huggingface.co/spaces/TigreGotico/chronologia)。
