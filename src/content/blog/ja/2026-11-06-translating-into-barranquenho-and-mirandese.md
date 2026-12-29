---
title: "BarranquenhoとMirandeseへの翻訳"
description: "ポルトガルの2つの少数言語には、翻訳モデルの学習に使えるテキストがほとんどありません。pt2barranquenhoとpt2mirandeseは、出典を明記したルールでポルトガル語から翻訳し、サーバーなしでブラウザ上で動作します。"
date: 2026-11-06
lang: ja
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Barranquenho"
  - "Mirandese"
  - "machine translation"
  - "low-resource languages"
draft: false
---

ポルトガルにはポルトガル語のほかに2つの言語があり、どちらも話者の少ない小さな言語です。

**Barranquenho**(バランケーニョ)は、スペインとの国境にある人口約1,500人の町バランコスの言語です。ポルトガル語を土台に、アンダルシア方言やエストレマドゥーラ方言のスペイン語の特徴が混ざっています。ポルトガルは2021年にこれを文化遺産として認定しましたが、最初の正書法規約、文法書、辞書が出たのは2025年のことです。

**Mirandese**(ミランダ語、*lhéngua mirandesa*)は、北東部のテーラ・デ・ミランダで話されるアストゥリアス・レオン語系の言語です。話者は4,000人に満たず、その地域ではポルトガル語と並ぶ公用語になっています。

翻訳モデルは対訳テキスト、つまり多数の文とその翻訳から学習します。Barranquenhoには対訳コーパスが存在しません。Mirandeseには、Wikipediaのテキストがいくらかあり、ニューラルシステム(MADLAD-400 3B。Googleの30億パラメータのモデルで、Wikimediaの翻訳サービスが使っています)と、JavaScriptで書かれた古いルールベースのツールがあります。少数言語向けの代表的なルールベース基盤であるApertiumには、どちらの言語の対も存在しません。GitHub、Hugging Face、Webを検索しましたが、Barranquenho向けの翻訳器は他に見つからなかったため、私たちの知る限り`pt2barranquenho`が最初のものです。

私たちは以前、この言語の発音モデル[g2p_barranquenho](https://github.com/TigreGotico/g2p_barranquenho)を作りました。今回の2つの翻訳器はその次の段階で、テキストを書き出す役目を担います。

## 何ができるか

```bash
uv pip install pt2barranquenho pt2mirandese
```

```python
from pt2barranquenho import translate as to_barranquenho
from pt2mirandese import translate as to_mirandese

to_barranquenho("Ontem fomos à feira e comprámos três quilos de feijão.")
# 'Onten fomu à fêra i compramu trêh quilu de fejãu.'

to_mirandese("Ela foi com o irmão para a escola e começou a escrever um poema.")
# 'Eilha fui cul armano pa la scola i ampeçou a screbir un poema.'
```

同じポルトガル語の文を両方の言語に訳した例です(pt2barranquenho 0.1.1a4、pt2mirandese 0.0.1a2)。

| ポルトガル語 | Barranquenho | Mirandese |
| :--- | :--- | :--- |
| A minha mãe disse-me que o leite estava frio. | A minha mãi me dissi que a lêti ehtaba friu. | La mie mai dixo-me que l lheite staba friu. |
| O livro do meu pai está na mesa. | U libru du mê pai ehtá na mesa. | L lhibro de l miu pai stá na mesa. |
| As meninas brincavam. | Ah menina brincabon. | Las ninas gaiában. |
| Ele disse que não. | Eli dissi que nãu. | El dixo que nó. |
| Lisboa é a capital de Portugal. | Lihboa é a capitá de Portugá. | Lisboua ye la capital de Pertual. |

2つの言語は別々の方向に変化します。Barranquenhoでは、子音の前の*s*が*h*になり(*Lihboa*)、強勢母音の後の語末の*-l*や*-r*が落ち(*capitá*)、代名詞が動詞の前に移ります(*me dissi*)。*leite*は女性名詞の*a lêti*になりますが、これはスペイン語の*la leche*に合わせて性が決まるためです。Mirandeseは、伝統的な語では*lh-*と書き(*lhibro*、*lheite*)、独自の冠詞(*l*、*la*)を使い、独自の語彙も持っています。たとえば「遊ぶ」は*gaiar*です。

どちらの翻訳器も`{name}`のようなテンプレートのスロットはそのまま残すので、アプリケーションのメッセージファイルの変換にも使えます。

```python
to_mirandese("Olá {name}, o alarme está ligado.")
# 'Oulá {name}, l'alarme stá ligado.'
```

## Barranquenho:2冊の本から作ったルール

コーパスがないため、頼れる資料はエヴォラ大学が2025年に出した2冊の参考書だけです。*Convenção Ortográfica do Barranquenho*(バランケーニョ正書法規約)と、M. F. Gonçalves、M. V. Navas、V. M. D. Correiaによる*Gramática Básica de Barranquenho*(バランケーニョ基礎文法)です。

`pt2barranquenho`の各ルールには、根拠となる本の節が明記されています。表にはその節の引用がページ付きで載っており、ルールと引用が食い違うとテストが失敗します。2冊の記述が食い違う場合はConvençãoを優先し、該当箇所はすべてリポジトリに一覧があります。

ルールの対象は、綴り(*viva* → *biba*)、語末母音(*tempo* → *tempu*)、歯擦音、動詞の語尾(*-ava* → *-aba*)、代名詞の位置、迂言表現、所有詞、閉じた語類です。綴りではなく文法に関わるルールもあります。ポルトガル語では代名詞を使わない動詞でも、Barranquenhoでは代名詞を使うことがあります。

```python
to_barranquenho("O meu avô já morreu.")
# 'U mê abô já se morreu.'
```

スペイン語と同様に、性が逆になる名詞もあります(*as laranjeiras* → *uh laranjêru*)。さらに13の名詞は別の語になります(*cócegas* → *cohquilha*、*javali* → *jabardu*)。

## Mirandese:ルール、単語リスト、ネイティブ話者

Mirandeseはテキストが比較的多いので、翻訳器は3つの層で構成されています。単語は、それを持っている最初の層で処理されます。

1. **ネイティブ話者による修正**がすべてに優先します。その一部は偽の友だち(同形異義語)です。ポルトガル語の*brincar*(「遊ぶ」)はMirandeseでは*gaiar*です。Mirandeseの*brincar*は「跳ぶ」の意味だからです。ポルトガル語の*bolo*(「ケーキ」)は*bolho*になります。Mirandeseの*bolo*は「飛行」の意味だからです。
2. <strong>単語リスト。</strong>1999年の正書法規約に掲載されている1,699語に加え、主にWikipedia由来の113,253行の対訳から学習した10,098語があります。表記が揺れる場合(*lhéngua*と*léngua*)は最も頻度の高い形を採用しますが、規約の形はコーパスの形より優先されます。
3. <strong>残りの語に対する綴りルール。</strong>*v* → *b*、*-ção* → *-çon*、*es-* → *s-*、そして規約の動詞語尾です。

周囲の語を見て働くルールもあります。*Não*は、動詞の前では*nun*、間(ポーズ)の前では*nó*になります(*el dixo que nó*)。

## 精度はどのくらいか

chrF2は、翻訳と参照訳がどれだけ文字列を共有しているかを0から100で表す指標です。ポルトガル語をそのままコピーした場合をベースラインとしています。

Barranquenhoの結果:

| テストセット | 行数 | ポルトガル語をそのままコピー | pt2barranquenho |
| :--- | ---: | ---: | ---: |
| Convençãoの見本テキスト | 8 | 59.1 | 94.8 |
| 2冊の本の例文(ルールはここから作成) | 321 | 40.3 | 85.1 |
| 他の資料の文を2025年の規範に書き直したもの | 34 | 34.2 | 61.7 |

1つ目のセットは、ルールがそこから作られていないため、連続した文章に対する最良のテストです。3つ目は古い資料にある未見の話し言葉で、話者の語彙や文法が本と異なるため難しいセットです。

Mirandeseの結果(MADLAD-400との比較):

| テストセット | 行数 | ポルトガル語をそのままコピー | MADLAD-400 3B | ルールのみ | pt2mirandese |
| :--- | ---: | ---: | ---: | ---: | ---: |
| Wikimediaの翻訳(テスト分割) | 1,489 | 62.4 | 89.0 | 87.2 | 94.8 |
| Tatoeba(日常的な文) | 35 | 35.1 | 48.0 | 49.9 | 63.5 |

「ルールのみ」は単語リストをオフにしたものです。単語リストはテストセットを含むすべての対訳テキストから学習しているため、未見のテキストに対する正直なスコアはこちらです。百科事典的なテキストでは、ルールのみでも30億パラメータのモデルに迫ります。日常的な文ではルールのみのほうが上回ります。単語リストを併用したpt2mirandeseは、どのCPUでも動く368 KBのPythonホイールですが、MADLADには約5 GBが必要です。

## 使い道

- <strong>ブラウザで試す。</strong>どちらもHugging Faceにデモがあります。[pt2barranquenho](https://huggingface.co/spaces/TigreGotico/pt2barranquenho)と[pt2mirandese](https://huggingface.co/spaces/TigreGotico/pt2mirandese)です。ページはPyodideでパッケージを読み込むので、ルールはブラウザ内で動き、テキストがサーバーに送られることはありません。
- <strong>アプリケーションを翻訳する。</strong>ポルトガル語のメッセージファイルを渡します。スロットはそのまま保たれ、話者が下訳を修正するので、一から訳すより速く済みます。
- <strong>学習データを作る。</strong>Mirandeseの翻訳器は、後のニューラルモデル用に合成の対訳テキストを作る目的も兼ねています。
- **他の言語から翻訳する。**[linguonnx](https://github.com/TigreGotico/linguonnx)は、ポルトガル語からMirandeseへの経路をpt2mirandese経由で用意しているため、英語からポルトガル語を介してMirandeseに到達できます。

## できないこと

- <strong>Barranquenhoの出力は、話者によるレビューを受けていません。</strong>ルールは本だけから作られています。
- <strong>未見の日常的なテキストは依然として難しいです。</strong>外部の文に対するBarranquenhoのスコアは61.7で、Mirandeseでは*pele*(「皮膚」)に対する*teç*のような日常語や慣用句が訳せません。
- <strong>Mirandeseの性の変化は完全ではありません。</strong>単語リストによって名詞の性が変わっても、冠詞がそれに追随しないことがあります。
- <strong>一方向のみです。</strong>どちらもヨーロッパポルトガル語から翻訳するもので、逆方向には対応していません。

## 入手先

- [GitHubのpt2barranquenho](https://github.com/TigreGotico/pt2barranquenho)と[PyPI](https://pypi.org/project/pt2barranquenho/)
- [GitHubのpt2mirandese](https://github.com/TigreGotico/pt2mirandese)と[PyPI](https://pypi.org/project/pt2mirandese/)
