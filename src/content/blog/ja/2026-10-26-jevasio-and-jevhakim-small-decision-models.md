---
title: "JevásioとJevhakim: 小さなモデルに質問すると、確率が返ってくる"
description: "音声アシスタントやサポート窓口が扱う質問の多くは選択式です。Jevásio(ヨーロッパポルトガル語)とJevhakim(アラビア語)は、1回のフォワードパスで、選択肢ごとの較正された確率を返します。解析すべきテキストはありません。なぜ作ったのか、どう訓練したのか、何に使えるのかを説明します。"
date: 2026-10-26
lang: ja
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Jevásio"
  - "Jevhakim"
  - "NLP"
  - "Portuguese"
  - "Arabic"
draft: false
---

リスボンの店に、顧客からこんなメッセージが届きます。

> Fui cobrado duas vezes pela encomenda 1182. Podem devolver uma das cobranças?

(「注文1182の代金を二重に請求されました。どちらか一方を返金してもらえますか?」)

人間がこのメッセージを読む前に、ソフトウェアはいくつかの小さな判断を下します。どのチームに回すか(請求、配送、返品)。今日中に返信が必要か。顧客は怒っているか。音声アシスタントも、同じ種類の判断を1日に何度も行います。ユーザーが「acorda-me às sete」(「7時に起こして」)と言ったとき、インストールされた50個のインテントのうち、どれに当たるのか。アラームか、タイマーか、リマインダーか。

これらの質問はどれも自由回答ではありません。それぞれ答えの集合が決まっています。つまり選択式のテストですが、そのために普段使われるのは、テキストを書くチャットモデルです。

## チャットモデルに尋ねることの問題点

店のメッセージをチャットLLMに渡し、「billing、shipping、returnsのどれかで答えて」とプロンプトを与えると、テキストが返ってきます。たいていは「billing」です。ときには「Billing.」だったり、「これは請求の問題のようです」だったり、丁寧な段落だったりします。そうなると、テキストから答えを取り出すパーサーを書くことになります。さらに、モデルがどれほど確信しているかも知りたくなります。疑わしいケースを人が確認できるようにするためです。チャットモデルはそれを教えてくれません。モデルが自分の文章の中に書く確信度の数字は、測定値ではありません。

生成される単語にもコストがかかります。回答のトークン1つにつき、モデルをもう1回通すことになり、GPUのない小型デバイスではそのコストは重くのしかかります。

## 判断モデル

Jared Palmerによる[Kev](https://github.com/jaredpalmer/kev)は、別のアプローチを取ります。Kevのモデルは、**状態**(テキストまたはJSONオブジェクト)と、それに関する**型付きの質問**の集合を読み込みます。

- `choice`: 複数の選択肢から1つを選ぶ。
- `score`: 順序のあるレベル。たとえば緊急度。
- `noul`: はい・いいえ。

モデルは質問ごとに、選択肢それぞれの確率を返します。テキストは生成しません。小さなポインタヘッドが、モデルの**1回のフォワードパス**で、各選択肢を質問に照らしてスコア付けします。確率は較正されています。モデルが0.9と言うとき、およそ10回中9回は正解です。

Kev-0.8Bは英語では優秀です。しかしポルトガル語とアラビア語ではそうではありません。ポルトガル語の音声アシスタントのインテントでは、リクエストの51%で正しいインテントを選びます。MASSIVEデータセットのアラビア語リクエストでは、43.5%で正しいインテントを選びます。私たちが最もよく使う2つの言語で同じツールが必要だったので、2つのモデルを訓練しました。ヨーロッパポルトガル語向けの**Jevásio**と、アラビア語向けの**Jevhakim**です。

## どう訓練したか

2つのモデルは、同じバックボーン`Qwen/Qwen3.5-0.8B-Base`から出発します。バックボーンは凍結したままです。LoRAアダプタ(Jevásioでは学習可能パラメータが1130万)とKevのポインタヘッドがタスクを学習します。凍結したモデルに小さなアダプタを訓練する方式には利点があります。0.8Bモデルの訓練は、クラスタで数日ではなく、一般向けGPU 1枚で数時間で済みます。

本当の作業はデータでした。判断モデルは、答えの分かっている質問から学習しますが、ヨーロッパポルトガル語の型付き質問のデータセットを公開している人はいません。一方で、質問に変換できるラベル付きデータセットは数多くあります。

- インテントのデータセットは、`choice`の質問「ユーザーはこれらのうちどのリクエストをしているか?」になります。選択肢はインテントごとに1つです。
- 感情分析のデータセットは、`score`の質問になります。
- セクション付きのニュースアーカイブは、「この記事はどのセクションのものか?」になります。
- 議会の記録は、「この政党はどう投票したか?」になります。
- ポルトガル語の変種のデータセットは、「このテキストはポルトガルのものか、ブラジルのものか?」になります。

Jevásio-0.8B-V2は、このようにして作った267,950件のポルトガル語リクエストと、12,576件の英語レコードを読み込みます。英語レコードは、Kevがすでに知っていたことをモデルが忘れないようにするためのものです。ソースのうち63個は独自のラベルを持っています。残りには、教師モデルAMALIA-9Bがラベルを付けました。

Jevhakimには、より厳しいルールを課しました。**どのモデルもラベルを書かない**というものです。訓練用の442,627件のリクエストは、人間またはソースの設計がラベルを付けた、58個の公開アラビア語ソースから来ています。ソースは現代標準アラビア語(MSA)と方言をカバーしており、方言識別、皮肉、攻撃的な言葉遣いとヘイトスピーチ、ファクトチェック、プロパガンダ、感情、含意関係、対訳ペア、インテントのルーティングを含みます。

一部のソースは行を共有しています。複数のアラビア語Twitterデータセットには、異なるラベルで同じツイートが含まれています。あるツイートが、あるソースの訓練データにあり、別のソースのホールドアウトデータにもあると、テストスコアは偽物になります。ビルド処理でこうした行が9,800件見つかり、訓練分割から取り除きました。

## 効果はあるのか

37,972件のリクエストからなるポルトガル語のホールドアウトテストセットで、Jevásio-0.8B-V2は質問の77.5%に正解します。最初のバージョンは66.0%でした。較正誤差(ECE)は0.016で、確率が正直であることを意味します。

Jevhakimのアラビア語テストセットには141,217件の質問があり、訓練で一度も見ていない22個のソースが含まれます。

| | Kev-0.8B | Jevhakim-0.8B |
| :--- | ---: | ---: |
| 正解率 | 0.503 | 0.661 |
| 確信度0.9以上で回答した質問の割合 | 0.050 | 0.366 |
| それらの質問での正解率 | 0.926 | 0.940 |

実際の利用で重要なのは、最後の2行です。Jevhakimは3問に1問で確信(0.9以上)を持ち、確信しているときは94%の確率で正解します。Kevが確信を持つのは20問に1問です。したがって、確信のある答えはそのまま通し、残りだけを人に回すことができます。

<picture>
  <source srcset="/blog/jevasio/jevhakim-per-source-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/jevasio/jevhakim-per-source-light.svg" alt="Kev-0.8BとJevhakim-0.8Bの、アラビア語テストソースごとの正解率のドットプロット。訓練に使った全ソースでJevhakimが上回っており、たとえばarafactsは0.097から0.763に上がっている。未見のbelebele_arとarabic_mmluでは、わずかに下回っている。" width="800" loading="lazy">
</picture>

大きく変わったタスクもあります。アラビア語の主張が真実かどうかを確かめるソースでは、arafactsでKevが0.097だったのに対し、Jevhakimは0.763です。安全でないプロンプトの検出(ガードレール)は0.392から0.894になりました。エジプトアラビア語の対訳ペアは0.614から0.980になりました。訓練で見ていない2つのソース、belebele_arとarabic_mmlu(読解と試験問題)では、JevhakimはKevをわずかに下回ります。

## 何に使えるか

### サポートの受信箱を仕分ける

先ほどの店のメッセージに、2つの質問を付けた例です。コードはKevクライアントと、Jevásioを動かすローカルのKevサーバーを使います。

```python
from typesafe_sdk import Choice, Noul, TypeSafeClient

client = TypeSafeClient(api_key="local", base_url="http://127.0.0.1:8008", model="kev-latest")
response = client.system_one(
    state={"request": "Fui cobrado duas vezes pela encomenda 1182. Podem devolver uma das cobranças?"},
    questions={
        "team": Choice(instructions="Que equipa deve tratar deste pedido?",
                       criteria={"billing": "Cobranças e reembolsos",
                                 "shipping": "Entregas",
                                 "returns": "Trocas"}),
        "urgent": Noul(instructions="Este pedido precisa de resposta hoje?"),
    },
)
print(response.choices["team"].choice, response.nouls["urgent"].noul)
```

訓練データと同じように、キーは英語で、値はポルトガル語で書いてください。サーバーの起動方法は[モデルカード](https://huggingface.co/TigreGotico/jevasio-0.8b-v2)に載っています。

### アラビア語テキストのモデレーションと確認

Jevhakimの訓練ソースには、攻撃的な言葉遣い、ネットいじめ、ヘイトスピーチ、プロパガンダ、チェック価値のある主張が含まれており、MSAと方言の両方をカバーしています。1つのモデルがこれらすべての質問に答えます。タスクごとに分類器を訓練してデプロイする必要はありません。訓練セットは[jevhakim-decisions](https://huggingface.co/datasets/TigreGotico/jevhakim-decisions)として公開しているので、モデルがどのタスクを知っているかを正確に確認できます。

## 試してみる

各モデルにはデモのSpaceがあります。
[Jevásio](https://huggingface.co/spaces/Jarbas/jevasio)と
[Jevhakim](https://huggingface.co/spaces/Jarbas/jevhakim)です。4つの選択肢(weather、timer、music、alarm)を付けて、実際のリクエストを送りました。

| リクエスト | 回答 | 確率 |
| :--- | :--- | ---: |
| Vai chover amanhã em Lisboa? | weather | 0.983 |
| Põe um temporizador de dez minutos | timer | 0.989 |
| Acorda-me às sete da manhã | alarm | 0.994 |
| كيف الطقس في الرياض اليوم؟ | weather | 1.000 |
| شغل لي أغنية لفيروز | music | 1.000 |
| صحيني الساعة سبعة الصبح | alarm | 0.982 |

ウォーム状態のリクエストは、SpaceのGPUで243〜323 msかかります。コールドスタートは数秒かかります。

## うまくいかないところ

弱点は、はい・いいえの質問です。「quero trocar」(「交換したい」)に対して、Jevásioは「顧客は返金を求めているか?」に0.514を付けます。これは答えではなく、コイン投げです。Jevhakimは、明らかに怒っているテキストに対して、「顧客は怒っているか?」に0.318を付けます。

Jevásioは、訓練していない種類のタスクではほとんど向上しません(0.477から0.479)。Jevhakimは新しい種類のタスクで自信過剰になります(ECEは0.09から0.21)。新しいタスクでは、確率を信頼する前に確認してください。アラビア語の方言ごとの正解率は、まだ数字がありません。

ライセンスも制約です。訓練データはシェアアライクかつ非商用なので、2つのモデルはどちらもCC BY-NC-SA 4.0です。商用利用には、Kev-0.8B(Apache-2.0)が選択肢になります。

## 入手先

- モデル: [jevasio-0.8b-v2](https://huggingface.co/TigreGotico/jevasio-0.8b-v2)、
  [jevasio-4b-v2](https://huggingface.co/TigreGotico/jevasio-4b-v2)、
  [jevhakim-0.8b](https://huggingface.co/TigreGotico/jevhakim-0.8b)、
  [jevhakim-4b](https://huggingface.co/TigreGotico/jevhakim-4b)。
- データセット: [jevasio-decisions-v2](https://huggingface.co/datasets/TigreGotico/jevasio-decisions-v2)と
  [jevhakim-decisions](https://huggingface.co/datasets/TigreGotico/jevhakim-decisions)。
- 上記の数値はすべて0.8Bモデルのものです。
