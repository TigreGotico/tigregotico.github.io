---
title: "ピュアONNXの音声ライブラリ群"
description: "TigreGóticoは、帯域拡張、声質変換、話者埋め込み、VAD、単語アクセント、音素化、TTS、そしてそれらを評価するメトリクスライブラリからなる音声ライブラリ群を公開しています。いずれも共通のランタイムルールに従い、onnxruntimeとnumpyのみを使用し、PyTorchもGPUも不要です。"
date: 2026-08-03
lang: ja
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "ONNX"
  - "TTS"
  - "voice cloning"
  - "VAD"
  - "self-hosted"
  - "phoonnx"
draft: false
---

ONNXは、学習済みニューラルネットワークのためのファイル形式です。重みと計算グラフが固定された状態で保存され、学習に使ったフレームワークへの依存はありません。ONNXにエクスポートしたモデルは、**ONNX Runtime**で実行できます。ONNX Runtimeは、そのグラフを実行することだけを行う小さな推論エンジンです。

モデルがどのように学習されたかは関知せず、学習もサポートせず、PyTorchやTensorFlowのインストールも必要ありません。

私たちのライブラリの多くは、1つのルールを守っています。実行時の依存関係は`onnxruntime`と`numpy`だけです。「ほとんど」ではありません。パッケージ自体のimportが学習フレームワークを引き込むことは決してありません。

`audiosronnx`(帯域拡張とノイズ除去)、`voiceclonnx`(声質変換)、`speakeronnx`(話者埋め込み)、`speechonnxmetrics`(評価)、`stressonnx`(単語アクセント)、`vadonnx`(音声区間検出)、`phoonnx`(音素化とテキスト読み上げ)はすべてこのルールに従っており、それぞれ独立したPyPIパッケージです。さらに`phoonnx.js`と`precise-onnx-js`の2つは、同じ考え方をブラウザ上で`onnxruntime-web`を使って実現しています。

## なぜそこまでこだわるのか

音声モデルを配布する分かりやすい方法は、推論にも学習フレームワークをそのまま使うことです。開発中は便利ですが、本番環境では負担になります。

- **インストールサイズ。** PyTorchとCUDAをインストールすると、モデルを1つも読み込む前にギガバイト単位になります。`onnxruntime`と`numpy`を合わせても数十メガバイトです。
- **CUDAの管理が不要。** GPUドライバ、CUDAツールキットのバージョン、フレームワークのビルドを揃える作業は、繰り返し問題を起こす原因です。CPU専用のONNX Runtimeならこれを完全に回避でき、GPUがある環境では同じグラフをGPUで実行することもできます。
- **控えめなハードウェアで動く。** Raspberry Piや10年前のノートPCでも`onnxruntime`は快適に動作します。一方、完全なPyTorch環境は、実用的な速度で動かせないことが多く、32ビットやメモリの限られたボードではインストールすらできないことがあります。
- **1つの成果物で全プラットフォーム対応。** 同じ`.onnx`ファイルが、Linux、macOS、Windowsでそのまま動き、`onnxruntime-web`を通せばブラウザのタブ内でも動きます。ターゲットごとに別のエクスポート手順は要りません。
- **学習環境と運用環境のバージョン競合がない。** 学習環境では特定のフレームワークとCUDAのバージョンを固定します。運用環境では、依存関係をできるだけ小さく安定したものにしたいところです。両者を分けておけば、一方を更新しても他方が壊れません。

## 代償

この制約は現実的なもので、無償ではありません。

### プロセス内でファインチューニングはできない

ONNXグラフにはオプティマイザも逆伝播もありません。これらのライブラリはどれも、モデルを固定された成果物として扱います。読み込んで実行するだけです。学習やファインチューニングは元のフレームワークで別に行い、その結果を後からONNXにエクスポートします。`stressonnx`と`speechonnxmetrics`には、オフラインの変換作業のためだけに`torch`を導入する任意の`export`extraがありますが、推論には使われません。

### すべてのアーキテクチャがきれいにエクスポートできるわけではない

動的な制御フロー、独自のCUDAカーネル、ONNXに対応する演算がないopsは、単純なエクスポートを妨げることがあります。`audiosronnx`のREADMEはこの点を明記しており、すべての研究モデルが移植できるかのように装うのではなく、評価して採用を見送ったモデルを理由付きで[非採用リスト](https://github.com/TigreGotico/audiosronnx)にまとめています。

### 前処理は手作業で再実装しなければならない

PyTorchやKaldiのようなフレームワークには、STFT(波形をスペクトログラムに変換する処理)、メルフィルタバンク特徴量、リサンプリングの高速でテスト済みの実装が付属しています。モデル自体がそのフレームワークに依存しなくなれば、前処理も依存できなくなります。

`speakeronnx`は、まさにこの理由から、80バンドの対数メルフィルタバンクを純粋なNumPyで再実装しており、`audiosronnx`もSTFTとリサンプリングで同じことをしています。正しく実装するにはコード量が増え、元の実装との一致を確認する専用のテストも必要です。

## 1つのタスク、複数のエンジン、1つのAPI

学習済みの音声モデルは、言語、録音条件、対象ドメインによって性能が大きく異なります。クリーンな朗読音声で学習した話者照合モデルは、電話音声ではうまく動かないことがあります。英語の音色変換向けに調整した声質変換モデルは、声調言語では明瞭さを損なうことがあります。

あらゆる場面で最良となる単一のモデルは存在しないため、最初から1つに決めてしまうのは賭けになります。

このファミリーの各ライブラリは、1つのタスクを選び、公開されている複数の独立したモデルを1つのインターフェースの背後にまとめています。そのため、エンジンの切り替えは書き直しではなく、1行の変更で済みます。

`audiosronnx`は、ノイズ除去と帯域拡張(8 kHzの電話音声のような狭帯域の録音を、より豊かに聞こえる高サンプルレートの信号に変換する処理)という2つの仕事を、それぞれ複数のエンジンに支えられた2つのローダーに分けています。

```python
from audiosronnx import load_denoise, load_sr

clean, rate = load_denoise("dpdfnet").denoise("noisy_call.wav")   # remove noise
wide, _ = load_sr("lavasr").upscale(clean, rate)                  # extend to 48 kHz
```

`load_denoise`には現在10種類のノイズ除去モデル(`dpdfnet`、`mossformer2`、`frcrn`、`mpsenet`、`gtcrn`、`cmgan`、`metadenoiser`、`mossformergan`、`voicefixer`、`deepfilternet`)が登録されています。モデルサイズは0.54 MBから415 MBまで、ライセンスもさまざまです。`load_sr`には7種類の帯域拡張モデル(`lavasr`、`novasr`、`flowhigh`、`hifiganbwe`、`apbwe`、`sidon`、`callenhancer`)が登録されています。

測定したすべての軸で別のエンジンに負けているモデルも、公開済みのベンチマーク結果をいつでも再現できるように、レジストリに残しています。

`voiceclonnx`は、声質変換(既存の録音の声を、テキストを経由せずに別の参照話者の声に聞こえるよう変換すること)に同じアプローチをとっています。

```python
from voiceclonnx import VoiceCloner

cloner = VoiceCloner(engine="facodec")
out = cloner.clone_voice("source.wav", "reference.wav", "out.wav")
```

10個のエンジン(`facodec`、`openvoice`、`chatterbox`、`triaan`、`cosyvoice`、`bicodec`、`knnvc`、`focalcodec`、`lscodec`、`rvc`)が登録されており、kNN特徴量スワップ、分解型コーデック、フローマッチング、音色変換、ARコーデックLM、話者分離型コーデックという6つの異なるモデルファミリーにまたがっています。

どのエンジンにも、公開された明瞭度と話者類似度の数値が付いているため、エンジン選びはコイン投げではなく比較になります。

`vadonnx`は、音声区間検出(音声ストリームのどの部分が音声を含んでいるかを判定する処理)にこのパターンを適用しています。

```python
from vadonnx import load_vad

vad = load_vad("silero")
segments = vad.get_speech_segments(audio, sample_rate=16000)
# -> [SpeechSegment(start=0.32, end=2.27), SpeechSegment(start=3.27, end=4.45), ...]
```

6つのモデルファミリー(`silero`、`marblenet`、`pyannote`、`fsmn`、`speechbrain`、`ten`)が登録されています。宣言的な`IOSignature`により、1つの汎用エンジンでそのほとんどを動かせるほか、任意のカスタム`.onnx` VADファイルを指定することもできます。

`speakeronnx`は**話者埋め込み**を抽出します。これは、何を話したかとは無関係に、誰が話しているかを要約した固定長のベクトルです。2つの埋め込みをコサイン類似度で比較すれば、2つのクリップが同じ話者かどうかを確認できます。

```python
from speakeronnx import SpeakerEmbedder, cosine

embedder = SpeakerEmbedder(model="wespeaker-resnet34")
alice1 = embedder.embed("alice_clip1.wav")
alice2 = embedder.embed("alice_clip2.wav")
print(cosine(alice1, alice2))   # e.g. 0.82 - same speaker
```

4つのアーキテクチャファミリー(WeSpeaker、CAM++、ERes2Net、ReDimNet)にわたる9つのモデルが登録されており、埋め込みの次元数とライセンスも公開されています。

`stressonnx`は、テキスト読み上げのフロントエンド向けに単語のアクセントを決定します。単語のどの音節に強勢が置かれるかは、多くの言語で表記されない情報です(ロシア語の *за́мок*(城)と *замо́к*(錠前)は、綴りの文字がすべて同じです)。ロシア語向けのニューラルパイプライン、ウクライナ語とベラルーシ語向けの別のパイプライン、そしてニューラル推論をまったく使わずに26言語をカバーするルール・語彙ベースのバックエンドが登録されています。

```python
from stressonnx import stress

stress("старинный замок стоит на горе", "ru")
# 'стари́нный за́мок сто́ит на горе́'
```

`phoonnx`はテキストを音素化(綴られた単語をTTSモデルが扱う音の単位に変換すること)し、17の登録済み合成エンジンと、複数のエコシステム(ネイティブのphoonnx、Piper、Mimic3、Coqui、MMS、Transformers)からエクスポートされた音声でテキスト読み上げを実行します。

```python
import wave
from phoonnx.voice import TTSVoice

voice = TTSVoice.load("model.onnx", "model.json")
with wave.open("hello.wav", "wb") as wav_file:
    voice.synthesize_wav("Hello world!", wav_file)
```

`phoonnx.js`は同じトークナイザーの処理を`onnxruntime-web`でブラウザに持ち込み、`precise-onnx-js`はウェイクワード検出(MFCC特徴量抽出とONNX分類器の組み合わせで、Mycroft Preciseのモデルと互換)をJavaScriptに移植しています。どちらもサーバーを必要としません。

```ts
import { loadVoice, synthesizeWav } from "phoonnx";
import { getVoice } from "phoonnx/voices";

const voice = await loadVoice(getVoice("phoonnx_eu-ES_dii_unicode")!);
const blob = await synthesizeWav(voice, "Kaixo mundua!");
```

`audiosronnx`(公開モデル18個)と`voiceclonnx`(公開モデル10個)の重みは、[TigreGótico Hugging Face組織](https://huggingface.co/TigreGotico)に個別のダウンロードとして置かれており、初回利用時に取得されてローカルにキャッシュされます。そのため、別のエンジンを選ぶのは再デプロイではなく設定の変更で済みます。

## どのエンジンが本当に優れているかを測る

1つのAPIの背後に多数のエンジンを登録しても、入力に対してどれが本当に優れているかを判断できなければ意味がありません。そのためにあるのが`speechonnxmetrics`です。同じ`numpy` + `onnxruntime`の制約で作られたメトリクスライブラリなので、モデルを評価するために追加でインストールするものはありません。

メトリクスは3種類に分類されます。**参照なしMOS**推定器(UTMOS、DNSMOS、NISQA、SIGMOS)は、比較対象となるクリーンな参照音声がなくても、**平均オピニオン評点(MOS)**、つまり人間の聴取パネルがそのクリップに付けるであろう1〜5の自然さの評価を予測します。

**侵襲的メトリクス**(STOI:短時間客観的明瞭度、SI-SDR:スケール不変信号対歪み比、MCD:メルケプストラム歪み)は、対応するクリーンな参照音声を必要とし、出力がそれにどれだけ近いかを測ります。**ASRベースのテキストメトリクス**であるWER(単語誤り率)とCER(文字誤り率)は、出力に対して音声認識器を実行し、書き起こしを期待されるテキストと比較します。これにより、聞こえはよいのに誤った単語を発話しているモデルを見つけられます。

```python
import speechonnxmetrics as s

print(s.score("degraded.wav", ["utmos"]))
# -> {'utmos': 4.41...}

print(s.score("clone_output.wav", ["stoi", "mcd", "si_sdr"], ref="source.wav"))
# -> {'stoi': 0.662..., 'mcd': 10.459..., 'si_sdr': -26.937...}
```

これにより、エンジンの選択は聴き比べのテストから表の比較へと変わります。`voiceclonnx`は、10個の声質変換エンジンについてまさにこの比較を公開しており、エンジンごとに、元の書き起こしに対するWERと、別枠の話者類似度スコアを掲載しています。そのため、「facodecはWER 0%」や「lscodecはWERと引き換えに音色の変換を強める」といった主張は、印象ではなく測定結果です。

これを言語や録音条件ごとに掛け合わせると、手作業での比較は現実的ではなくなります。10エンジンのレジストリを扱いやすく保つのは、客観的なメトリクスです。

## どんな場面で役立つか

録音のクリーンアップ、声質変換、話者の検出、音声合成といった音声処理を、GPUとは縁のないハードウェア上でオフラインで行う必要があるなら、探すべきなのはこのような構成です。実行時の依存関係が小さく、固定された1つのデフォルトではなく公開モデルから選べ、自分のケースで実際にどれが機能するかを測定する手段がそろっています。

上記のライブラリはすべて`pip install`で導入でき、コードのレベルではMITまたはApacheライセンスで、(個々のモデルの重みには上流のライセンスが適用され、エンジンごとに文書化されています)ノートPCでもサーバーでもRaspberry Piでも同じように動作します。

お問い合わせは[/contact](/contact)から、ほかに私たちが手がけているものは[/services](/services)をご覧ください。
