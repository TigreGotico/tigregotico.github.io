---
title: "linguonnx: ONNX によるオフライン翻訳と言語識別"
description: "linguonnx は torch もクラウドも使わず、CPU 上でテキストの翻訳と言語の識別を行います。int8 の翻訳モデル 225 個と言語識別モデル 6 個で 592 言語をルーティングでき、単一のモデルが言語ペアを扱えない場合は小さなモデルをつなぎます。"
date: 2026-08-21
lang: ja
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "linguonnx"
  - "translation"
  - "language identification"
  - "ONNX"
  - "self-hosted"
  - "OVOS"
draft: false
---

ビルバオにある音声アシスタントが、ポルトガル語で質問を受け取ります。答えはバスク語で返さなければなりません。ある研究者は、GPU のないノートパソコンでカビル語のコーパスを翻訳する必要があります。ある病院は、患者の記録をクラウドの翻訳サービスに送ることができません。どのケースでも、最初に出てくる問いは同じ三つです。このテキストは何語か。どのモデルで翻訳するか。それをここで、オフラインのまま、CPU 上で動かせるか。

ほとんどの言語ペアには、そのペア専用のモデルがありません。英語とポルトガル語、英語とバスク語には良いモデルがありますが、ポルトガル語とバスク語のモデルはほとんどありません。大規模な多言語モデル(NLLB-200、MADLAD-400)は数百の言語を扱えますが、サイズは数ギガバイトに及び、商用利用を禁じるライセンスのものもあります。小さなホスト環境には、選び方が必要です。目的を果たせる最小のモデルを選ぶこと、直接のモデルがなければ小さなモデルを連鎖させること、十分なものがなければはっきり断ることです。

[**linguonnx**](https://github.com/TigreGotico/linguonnx) がこの選択を行います。`onnxruntime` 上で、CPU を使い、オフラインで機械翻訳と言語識別を行う Python ライブラリです。torch は一切使いません。エンコーダ・デコーダの生成ループ、ビームサーチ、KV キャッシュは、生の ONNX グラフに対して書かれています。

```bash
uv pip install --prerelease=allow linguonnx
```

数値と出力はすべて linguonnx 0.26.5a2 のものです。

```python
from linguonnx import load_translator, load_detector

tx = load_translator()
print(tx.translate("bom dia, como estás?", src="pt", tgt="en"))
# 'Good morning, how are you?'   via opus-mt-pt-en-int8, 172 MB

det = load_detector()
print(det.detect("Egun on, zer moduz?"))    # 'eu'
```

ライセンスは Apache-2.0 で、依頼していないモデルをダウンロードすることはありません。

## 収録内容

レジストリには翻訳エントリが 453 件あります。大半のモデルについて fp32 版と int8 版があります。言語識別エントリは 12 件です。`load_translator()` は既定で int8 を使うので、既定のインストールでルーティングの対象になるのは、量子化された翻訳モデル 225 個と量子化された分類器 6 個です。いずれも ONNX に変換されたもので、HuggingFace の [`TigreGotico/`](https://huggingface.co/TigreGotico) で公開されています。

既定のグラフでは、592 言語をルーティングできます。

6 つの分類器は、5 つの fastText モデル(GlotLID、fastText の `lid.176`、OpenLID、OpenLID-v2、NLLB の `lid218e`)と、XLM-R トランスフォーマである AfroLID を ONNX にエクスポートしたものです。GlotLID は 2102 の*変種*にラベルを付けるので、口語アラビア語はナジュド語(`ars`)として、中国語は広東語として返ることがあります。方言の識別が必要なときはそのまま使えますし、不要なときは `collapse_varieties=True` を指定します。

## モデルのないペアは、モデルの連鎖になる

ほとんどの言語ペアには二言語モデルがありません。ルーターはモデルを固定された一本の辺ではなく、能力の集合として扱い、必要に応じてホップをつなぎます。

```python
tx = load_translator(prefer="dedicated", max_model_mb=500, oversize_fallback=True)

route = tx.route("pt", "eu")
print(route.model_ids)   # ('opus-mt-pt-en-int8', 'mt-hitz-en-eu-int8')
print(route.pivots)      # ('en',) — it went through English
```

このポリシーでは、ポルトガル語からバスク語への翻訳は英語を経由し、OPUS-MT モデルと HiTZ のモデルという 2 つの小さなモデルを通ります。ピボットが黙って行われることはありません。`Route` は翻訳結果とともに返り、どのモデルを使い、どの言語を経由したかを示します。

ルートは言語ペアに固有の固定された事実ではありません。呼び出し側の制約がレジストリに働いた結果です。サイズ予算やホップの優先度を変えれば、同じペアでも別の言語を経由したり、大きな多言語モデル 1 つによる単一ホップにまとまったりすることがあります。どちらになったかは `Route` が示します。

ランキングでは、その言語を担っている機関のモデルが優先されます。バスク語は HiTZ、ガリシア語は Proxecto Nós、カタルーニャ語は Projecte AINA、インド系言語のペアは AI4Bharat、西アフリカ言語のペアは Masakhane、フィン・ウゴル系言語は TartuNLP が訓練しています。同点になった場合は、専門機関のモデルが汎用の多言語モデルに勝ちます。

## ポリシーは実行時に決める。インデックス作成時には決めない

これがレジストリの設計原則です。レジストリは公開されているすべてのモデルを、サイズ、ライセンス、スコアに関わらず一覧にします。フィルタリングとランキングは実行時に、呼び出し側のプロセスで、呼び出し側のルールに従って行われます。インデックスから外れたモデルは、あとから使うことを選べません。そのため、インデックスは何も除外しません。

呼び出し側は `load_translator` でポリシーを設定します。指定できるのは `max_model_mb`、`oversize_fallback`、`count_cached_as_free`、`prefer`、`max_hops`、`precision`、`model_cache_size`、`exclude_flagged`、`min_chrf` です。いずれも呼び出しごとに上書きできます。

## サイズ上限は小さなモデルを優先するもので、言語を削除するものではない

サイズ予算は、小さなホスト環境にとって当然の調整項目です。しかし、その当然の実装は誤りです。フィルタとして使うと、`max_model_mb=500` によって、新規インストール時の 592 のルーティング可能言語は 235 に減ります。ロングテールの言語は大きな多言語モデルの中にあり、小さなモデルをどれだけ連鎖させてもその代わりにはならないからです。

すでにローカルキャッシュにあるモデルは、予算に対して 0 MB として数えられます(`count_cached_as_free=True`、既定値)。そのため、キャッシュ済みのモデルを持つホストは、同じ予算でもより多くの言語をルーティングできます。

`oversize_fallback=True` にすると、予算は絶対的な制限ではなく優先事項になります。

```python
tx = load_translator(max_model_mb=500, oversize_fallback=True)

print(tx.route("en", "ca").model_ids)        # ('opus-mt-en-ca-int8',)    157 MB
print(tx.route("en", "tt").model_ids)        # ('madlad400-3b-mt-int8',) 4945 MB
print(tx.route("en", "tt").waived_size_cap)  # 500
print(len(tx.available_languages))           # 592, not 235
```

英語からカタルーニャ語は、小さなモデルがあるので小さなモデルのままです。英語からタタール語は MADLAD に切り替わります。タタール語に届く小さなモデルも小さなモデルの連鎖もなく、代わりになるのは安いルートではなく、ルートがないことだからです。`waived_size_cap` は、ルートがどの上限を超えることを許されたかを報告します。500 MB の予算を組んだホストは、実際には 4945 MB を取得したことを知ることができます。

これを誠実に保つための規則が 4 つあります。より広い検索は、結果が空だったペアに対してのみ実行されます。上限はモデルのサイズ 1 段階ずつ引き上げられるので、NLLB-200 と MADLAD の両方が扱えるペアでは NLLB-200 が選ばれます。上限が制限するのはルート全体ではなく 1 つのモデルなので、237 MB のモデル 2 つによる 2 ホップの連鎖は、通常の上限付き検索で見つかります。そして、切り替えがダウンロード予算を超えることはありません。

## ルーティングできることと、使えることは別

`madlad400-3b-mt` はチュヴァシ語を扱えることになっています。しかし `en -> cv` を頼むと、ロシア語で答えます。`"Good day, my friend."` は `"Добрый день, мой друг."` と返ってきます。ルーティングは正しく、チュヴァシ語のタグは独立した SentencePiece のピースです。それでもモデルは別の言語で書いてしまいます。

そこでレジストリのエントリは、言語ごとに `language_flags` を持ち、その根拠となった観察結果を記録します。入力、出力、検出器の判定(`glotlid=ru`)、日付、方法です。チュヴァシ語はルーティング可能ですが、使えません。レジストリはその両方を記録しています。ルーターはこのフラグに従います。`route("en", "cv")` は `NoRouteError` を送出し、メッセージにはフラグが示されます。`madlad400-3b-mt-int8 covers cv but is flagged: answers in ru` です。

モデル全体の品質も同じ方法で記録されます。`quality` フィールドには、**人手による** FLORES-200 devtest の参照訳に対する chrF スコアが、コーパス、デコードモード、サンプル数とともに入ります。サンプル数のないスコアは意味を持たないからです。このフィールドがないことは未測定を意味し、悪いこととは別の状態です。未測定のモデルに対して、数値を作り出すことはありません。フラグが立つ条件は 2 つあります。どちらかの精度で chrF が 40 を下回る場合と、int8 が fp32 より 2 chrF を超えて劣る場合です。

フラグはレジストリから何も取り除きません。`exclude_flagged=True` と `min_chrf=` が作用する対象を与え、人間が読むべき理由を示します。

```python
for reason in tx.quality_flag_reasons("opus-mt-az-en"):
    print(reason)
# chrF-vs-reference 25.9 is below the 40 floor (flores200-devtest, n=20)
```

レジストリ全体のスイープでは、登録されたすべてのモデルに実際の文を 1 つ通し、出力が空、空白のみ、または入力と同一の場合に失敗とします。サンプル文は原文の言語ごとに用意され、人手で確認されています。サンプルのない言語は、別の言語のテキストでテストされるのではなく、スキップされます。

## 他のパッケージとの比較

linguonnx 0.26.5a2 を、よく使われる Python パッケージと NTREX-128 で比較しました。NTREX-128 は、ニュース文 1,997 件を人手で 128 言語に翻訳したデータです。

**言語識別。** 39 言語それぞれ 300 文で評価しました。

| パッケージ | 39 言語 | 全パッケージが対応する 30 言語 | モデルサイズ |
| :--- | ---: | ---: | ---: |
| linguonnx, GlotLID (既定) | 0,958 | 0,994 | 405 MB |
| linguonnx, OpenLID-v2 | 0,951 | 0,987 | 292 MB |
| linguonnx, lid.176 | 0,906 | 0,979 | 32 MB |
| [lingua-py](https://pypi.org/project/lingua-language-detector/) 2.2.0 | 0,862 | 0,974 | 292 MB |
| [langdetect](https://pypi.org/project/langdetect/) 1.0.9 | 0,784 | 0,986 | 2.5 MB |

一般的な言語では、どのパッケージも良好です。差が出るのはロングテールです。langdetect はバスク語、ガリシア語、アイスランド語、フェロー語、マレー語で一度も正しく答えられず、lingua-py はフェロー語、ガリシア語、ネパール語、セルビア語で一度も正解しません。GlotLID はガリシア語、フェロー語、アイスランド語、バスク語を 0,98 から 1,00 で読み取ります。ラテン文字のボスニア語、クロアチア語、セルビア語、およびインドネシア語と区別するマレー語は、どのパッケージも苦手です。

**翻訳。** 英語と 9 言語の間で、各方向 100 文を chrF で人手の翻訳と照らして採点し、[argos-translate](https://pypi.org/project/argostranslate/) 1.11.0 と比較しました。

| 言語 | linguonnx en→x | argos en→x | linguonnx x→en | argos x→en |
| :--- | ---: | ---: | ---: | ---: |
| ポルトガル語 | 58,6 | 57,7 | 63,6 | 63,6 |
| スペイン語 | 62,5 | 58,5 | 64,5 | 60,9 |
| フランス語 | 49,8 | 49,9 | 52,2 | 51,7 |
| イタリア語 | 59,0 | 58,1 | 64,4 | 63,0 |
| ドイツ語 | 55,6 | 57,3 | 61,4 | 61,8 |
| オランダ語 | 53,9 | 53,6 | 58,3 | 58,3 |
| デンマーク語 | 62,5 | 61,5 | 66,0 | 65,1 |
| ヒンディー語 | 28,0 | 39,6 | 39,8 | 49,3 |
| ベンガル語 | 31,0 | 31,6 | 44,2 | 0,0 |

ヨーロッパの言語では両者の差は 2 ポイント以内ですが、スペイン語だけは linguonnx が 4 ポイントリードしています。ヒンディー語では、argos-translate のほうが 10 から 12 ポイント明確に優れています。argos のベンガル語から英語への翻訳は、文分割器がベンガル語で失敗するため、すべての文で失敗します。

argos-translate は速度も 5 倍から 10 倍速くなっています。一方、linguonnx に必要なランタイム (onnxruntime) は約 75 MB で、torch は不要です。argos-translate には CTranslate2、stanza、torch が必要で、合計約 1,3 GB になります。

## 使い道

- **オフラインで翻訳する。** ライブラリをインストールし、サイズ予算を選べば、ネットワークのないノートパソコンやサーバーで翻訳できます。モデルは一度だけダウンロードされ、その後はローカルキャッシュから動きます。
- **まず言語を見つける。** テキスト、音声コマンド、文書を言語固有のツールに回す前に `detect` を実行します。GlotLID なら、答えは「アラビア語」だけでなく、ナジュド・アラビア語のような方言になることがあります。
- **答えがどう作られたかをユーザーに示す。** `translate(..., return_route=True)` は、各ホップ、そのモデル、そのライセンスを返します。アシスタントは、ポルトガル語からバスク語への答えがカタルーニャ語を経由したと伝えることができます。
- **推測せずに断る。** あるペアのモデルが非商用のものしかない場合、既定のルーターは `NoRouteError` を送出し、そのモデル名を示します。

  ```python
  tx.route("en", "kab")
  # NoRouteError: ... excluded non-commercial model(s) cover this pair:
  #   nllb-600M, nllb-600M-int8; pass include_noncommercial
  ```

  判断は、ライセンスを目の前にした呼び出し側が下します。
- **データセットを翻訳する。** 同じルーターでコーパスをバッチ処理し、各行のルートを保持すれば、どの行がピボット言語を経由したかが分かります。

## OpenVoiceOS から

[`ovos-plugin-linguonnx`](https://github.com/OpenVoiceOS/ovos-plugin-linguonnx) は、このライブラリを 1 回のインストールで 2 つのプラグインとして提供します。言語検出器 (`opm.lang.detect`、id は `ovos-lang-detect-plugin-linguonnx`) と翻訳器 (`opm.lang.translate`、id は `ovos-translate-plugin-linguonnx`) です。どちらも初回の使用時にモデルを読み込み、`load_detector` と `load_translator` のすべての引数は `mycroft.conf` から指定できます。

そのほかの事項はライブラリのドキュメントにあります。ポリシーとサイズ予算については[ルーティング](https://github.com/TigreGotico/linguonnx/blob/dev/docs/routing.md)、レジストリについては[モデル](https://github.com/TigreGotico/linguonnx/blob/dev/docs/models.md)、ティアについては[ライセンス](https://github.com/TigreGotico/linguonnx/blob/dev/docs/licences.md)を参照してください。GPL-3.0 や CC-BY-NC-4.0 のモデルもインデックスにありますが、名前を指定して明示的に求める必要があります。
