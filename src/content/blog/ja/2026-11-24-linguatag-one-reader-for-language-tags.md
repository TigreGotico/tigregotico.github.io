---
title: "linguatag: ユーザーはどの言語を求めたのか"
description: "pt_br、pt-BR、por-BR は同じ言語です。iw はヘブライ語です。単独の 'pt' は特定の一国を意味しなければなりません。そしてポルトの声はリスボンの声とは違います。linguatag は言語タグを読み取り、標準化し、照合します。さらにプライベート用途サブタグで、方言を一つの都市の単位までモデル化します。"
date: 2026-11-24
lang: ja
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "linguatag"
  - "BCP 47"
  - "dialects"
  - "NLP"
draft: false
---

多言語のユーザーに対応するプログラムは、どこでも同じ問いに行き当たります。
ユーザーが言語を指定します。手元には音声、翻訳モデル、単語リスト、キーボードレイアウトといったリソースの集合があります。どれが最も合うのか。それとも、合うものはないのか。

この問いは単純に見え、短い文字列チェックで答えが出そうに思えます。実際はそうなりません。

## 間違える五つのパターン

**同じタグにも多くの表記があります。** `pt_br`、`PT-br`、`pt-BR` は同じタグです。三文字コードを使った `por-BR` も同じです。

**コードが変わったものがあります。** `iw` はヘブライ語の旧コード、`in` はインドネシア語の旧コード、`mo` はモルドバ語（つまりルーマニア語）の旧コードです。古いデータでは今も使われています。

**単独のタグは一つの国を意味しなければなりません。** `pt` を求めたユーザーには、ある一か所の声が返されます。ではそれはどこでしょうか。

**接頭辞は語族ではありません。** アラビア語の判定によくあるのが `tag.startswith("ar")` です。これではレバント方言（`apc`）、メソポタミア方言（`acm`）、チュニジア方言（`aeb`）を見逃します。一方で、アラビア語ではないマプドゥングン語（`arn`）、アラゴン語（`arg`）、アラベラ語（`arl`）を通してしまいます。

**国は方言ではありません。** `pt-PT` はリスボン、ポルト、アソーレス諸島、マデイラを含みます。これらは話し方が違いますが、標準には都市を表すコードがありません。

[**linguatag**](https://github.com/TigreGotico/linguatag) は、文字列のトリックではなくデータでこれらの問題を一つずつ解決します。

```bash
uv pip install --prerelease=allow linguatag
```

以下の出力はすべて linguatag 0.13.5a1 によるものです。

## すべてのタグを一つの形に

```python
from linguatag import standardize_lang

standardize_lang("pt_br")   # 'pt-BR'
standardize_lang("por-BR")  # 'pt-BR'
standardize_lang("iw")      # 'he'
standardize_lang("mo")      # 'ro'
standardize_lang("sh")      # 'sr-Latn'
```

規則は IANA Language Subtag Registry と、Unicode のロケールデータである CLDR に基づいています。linguatag は両方をパッケージに同梱しているため、ネットワークは不要で、依存パッケージもありません。

## 単独のタグと最も近い一致

単独のタグには、既定の地域と、最も可能性の高い文字体系が与えられます。

```python
from linguatag import with_default_region, likely_script

with_default_region("pt")  # 'pt-PT'
with_default_region("en")  # 'en-GB'
likely_script("zh-TW")     # 'Hant'
```

linguatag は単独のタグに、その言語が生まれ、今も話されている地域を割り当てます。`pt` はポルトガル、`en` はイギリスです。これは標準ではなく、選択です。Python のタグ処理ライブラリとして最もよく知られている [langcodes](https://pypi.org/project/langcodes/) は逆の選択をしており、`pt` はブラジル、`en` はアメリカ合衆国です。どちらにも理があります。ただし、プログラムはどちらが使われるかを把握しておく必要があります。

リソースを選ぶには、手持ちのリストから最も近いタグを尋ねます。

```python
from linguatag import closest_lang

closest_lang("pt-AO", ["pt-BR", "pt-PT"])                # 'pt-PT'
closest_lang("zh-HK-HiuMaanNeural", ["zh-CN", "zh-HK"])  # 'zh-HK'
closest_lang("de", ["fr", "it"])                         # None
```

アンゴラのポルトガル語はヨーロッパの規範に従うため、`pt-PT` の声が選ばれます。タグの後ろに付いた声の名前は無視されます。十分に近いものがないときは、誤った言語ではなく `None` が返ります。

## アラビア語は語族である

アラビア語はマクロ言語です。モロッコ方言から湾岸方言まで、約30の言語に対する一つの名前です。ISO 639-3 がその構成言語を一覧にしており、linguatag はその一覧を読み込みます。

```python
from linguatag import is_arabic_variety

[is_arabic_variety(t) for t in ["apc", "acm", "aeb", "arz"]]  # [True, True, True, True]
[is_arabic_variety(t) for t in ["arn", "arg", "arl"]]         # [False, False, False]
```

## プライベート用途タグによる方言

言語タグの標準である BCP 47 は、国のところで止まっています。それより下については、プライベート用途サブタグ `-x-` を用意しています。`x` の後ろは、利用者が自由に定義できます。多くのライブラリはこれを無視します。

linguatag はこれらのサブタグに意味を与えます。私たちの音素化ツール [orthography2ipa](https://github.com/TigreGotico/orthography2ipa) の言語仕様から作った、189 の方言（lect）のツリーを持っています。各 lect には親があります。

```python
from linguatag import parent, ancestors, family

parent("pt-PT-x-porto")         # 'pt-PT-x-minho'
ancestors("pt-PT-x-porto")[:3]  # ['pt-PT-x-minho', 'pt-PT', 'pt-PT-x-medieval']
family("pt-PT-x-porto")         # 'Indo-European > Italic > Romance > Ibero-Romance'
ancestors("ars-SA-x-qassim")[:2]  # ['ars-SA', 'ar-x-peninsul']
```

ポルトの話し方は、ポルトガル北部のミーニョ地方のグループに属し、その上位にヨーロッパポルトガル語があり、さらにその祖先は中世ポルトガル語です。カシームの話し方は、サウジアラビアのナジュド・アラビア語（`ars-SA`）に属し、これは半島アラビア語の一つです。

このツリーによって、方言の照合が可能になります。ポルトガル語の声が五つあるとします。

```python
voices = ["pt-PT", "pt-BR", "pt-PT-x-porto", "pt-PT-x-lisbon", "pt-PT-x-acores"]
```

ブラガ出身のユーザーが、自分の話し方を求めます。ブラガの声はありません。どの声が最も近いでしょうか。それはユーザーが何を望むかによるので、linguatag は次のように尋ねます。

```python
closest_lang("pt-PT-x-braga", voices)                     # 'pt-PT'
closest_lang("pt-PT-x-braga", voices, lects="dialect")    # 'pt-PT-x-porto'
closest_lang("pt-PT-x-braga", voices, lects="standard")   # 'pt-PT'
```

`lects="dialect"` を指定すると、最も近い方言が選ばれます。ブラガもポルトもミーニョ地方のグループに属し、ツリー上では2ステップの距離です。`lects="standard"` を指定すると、標準語が選ばれます。引数を省略すると、標準が定めるとおり、プライベート用途の部分には重みが付きません。

タグには、ツリーが知らない部分、たとえば話者の名前が含まれることもあります。その場合 linguatag は、RFC 4647 のルックアップ方式と同じように、末尾からサブタグを一つずつ落としていきます。

```python
from linguatag import lookup_tags

lookup_tags("pt-PT-x-porto-miro")
# ['pt-PT-x-porto-miro', 'pt-PT-x-porto', 'pt-PT', 'pt']
closest_lang("pt-PT-x-porto-miro", voices, lects="standard")  # 'pt-PT-x-porto'
```

このように、言語、国、方言、都市、話者と、好きなだけ細かくリソースを指定できます。それでもリクエストは、存在する最も近いリソースを見つけます。

同じタグは、私たちのライブラリ全体で使えます。orthography2ipa には `pt-PT-x-porto` の発音規則があり、それを使って声を訓練できます。テキストツールは、リスボンの綴りの慣習を求めることもできます。どれも同じ方法でタグを読み取ります。

## linguatag と langcodes

langcodes は優れたライブラリで、一般的なケースでは両者の結果は一致します。私たちは、出典のあるケース（IANA レジストリ、CLDR、ISO 639-3 のマクロ言語表）で両方をテストしました。

| タスク | linguatag 0.13.1a1 | langcodes 3.5.1 | `startswith("ar")` |
| :--- | ---: | ---: | ---: |
| `pt_br`、`iw`、`in`、`mo`、`sh` の標準化 | 5/5 | 5/5 | — |
| `zh-TW` が `zh-Hant` に一致する | はい | はい | — |
| アラビア語か。7ケース | 7/7 | 6/7 | 1/7 |

langcodes は、メソポタミア・アラビア語（`acm`）とアラビア語の距離を64としています。これは langcodes 自身の一致の上限である25を超えています。そのため、イラクのユーザーをアラビア語のリソースに結び付けられません。

違いは方言にあります。langcodes は、標準と同じく `-x-` サブタグに意味を与えません。linguatag は与えます。

## まだできていないこと

- **ツリーの大部分は薄いです。** 多くの lect は親だけを持ち、より細かいグループがありません。たとえばアソーレス諸島は、まだ一つの Azores ノードの下にまとまっていないため、`pt-PT-x-sao-miguel` はまず `pt-PT-x-acores` には一致しません。
- **lect の名前は私たち独自のものです。** プライベート用途サブタグはレジストリではありません。別のプログラムが `-x-porto` を別の意味で使うこともあります。
- **既定の地域は選択です。** ユーザーが `pt` をブラジルの意味で期待するなら、地域を明示的に指定してください。

## 入手

- [GitHub の linguatag](https://github.com/TigreGotico/linguatag)（[ドキュメント](https://github.com/TigreGotico/linguatag/tree/dev/docs)付き）
- [ブラウザで試す](https://huggingface.co/spaces/TigreGotico/linguatag)
