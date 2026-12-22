---
title: "纯 ONNX 语音库家族"
description: "TigreGótico 维护着一组语音库——带宽扩展、声音克隆、说话人嵌入、VAD、单词重音、音素化、TTS，以及一个用来给它们打分的指标库——它们遵循同一条运行时规则：只用 onnxruntime 和 numpy，不依赖 PyTorch，也不需要 GPU。"
date: 2026-08-03
lang: zh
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

ONNX 是训练好的神经网络的一种文件格式：权重和计算图都被固定下来，不依赖训练它的框架。导出为 ONNX 的模型可以通过 **ONNX Runtime** 运行，这是一个小型推理引擎，只负责执行这张计算图。

它不知道模型是如何训练的，不支持训练，也不需要安装 PyTorch 或 TensorFlow。

我们的好几个库都遵守同一条规则：运行时唯一的依赖就是 `onnxruntime` 和 `numpy`。不是"基本上"，而是导入包本身绝不会拉入任何训练框架。

`audiosronnx`（带宽扩展与降噪）、`voiceclonnx`（声音克隆）、`speakeronnx`（说话人嵌入）、`speechonnxmetrics`（评估）、`stressonnx`（单词重音）、`vadonnx`（语音活动检测）以及 `phoonnx`（音素化与语音合成）都遵循这一规则，每个库都是独立的 PyPI 包。另外还有两个库，`phoonnx.js` 和 `precise-onnx-js`，用 `onnxruntime-web` 把同样的思路带到了浏览器中。

## 为什么要这样做

发布语音模型最常见的做法，是在推理时也保留训练框架。这在开发阶段很方便，但在生产环境中是个隐患。

- **安装体积。** 安装 PyTorch + CUDA 动辄数 GB，而此时还没有加载任何模型。`onnxruntime` 加 `numpy` 总共只有几十 MB。
- **无需管理 CUDA。** 让 GPU 驱动、CUDA 工具包版本和框架构建三者相互匹配，是经常出问题的地方。仅 CPU 的 ONNX Runtime 完全绕开了这一问题，而且在有 GPU 的机器上仍能运行同一张计算图。
- **能在普通硬件上运行。** 树莓派或十年前的笔记本都可以流畅运行 `onnxruntime`，但通常无法以可用的速度运行完整的 PyTorch 环境，在 32 位或内存受限的开发板上甚至根本装不上。
- **一个文件，所有平台。** 同一个 `.onnx` 文件无需修改即可在 Linux、macOS、Windows 上运行，并且通过 `onnxruntime-web` 还能在浏览器标签页中运行。不需要为每个目标平台单独做导出。
- **训练与部署之间没有版本冲突。** 训练环境会固定特定的框架和 CUDA 版本，而部署环境希望依赖项尽可能少、尽可能稳定。把两者分开，就可以升级其中一个而不影响另一个。

## 代价是什么

这一约束是实实在在的，并非没有代价。

### 无法在进程内微调

ONNX 计算图没有优化器，也没有反向传播。这些库都把模型当作固定的产物：加载、运行。训练或微调要另外用原始框架完成，之后再把结果导出为 ONNX。`stressonnx` 和 `speechonnxmetrics` 都提供了一个可选的 `export` 附加依赖，会引入 `torch`，但仅用于离线转换这一步，绝不用于推理。

### 并非所有架构都能顺利导出

动态控制流、自定义 CUDA 内核，或者没有 ONNX 对应算子的操作，都可能阻碍直接导出。`audiosronnx` 的 README 对此有明确说明：它维护着一份[未收录列表](https://github.com/TigreGotico/audiosronnx)，列出评估后被淘汰的模型及原因，而不是假装每个研究模型都能移植过来。

### 预处理必须手工重新实现

PyTorch 或 Kaldi 这样的框架提供了经过测试的快速实现，用于 STFT（把波形转换为频谱图）、梅尔滤波器组特征和重采样。模型本身一旦不再依赖该框架，预处理也不能再依赖它。

`speakeronnx` 正是出于这个原因，用纯 NumPy 重新实现了 80 频带的对数梅尔滤波器组，`audiosronnx` 对 STFT 和重采样也是如此。这意味着要写更多代码并确保正确，还需要针对原始实现做专门的一致性测试。

## 一个任务，多个引擎，一套 API

训练好的语音模型在语言、录音条件和目标领域上差异极大。在干净朗读语音上训练的说话人验证模型，可能在电话音频上失效。针对英语音色迁移调优的声音克隆模型，在声调语言上可能会损失可懂度。

没有哪个模型能在所有场景中都胜出，所以事先押注某一个只是在猜。

这个家族中的每个库都只选定一个任务，并把多个独立发布的模型封装在同一个接口之后，因此切换引擎只需改一行，而不必重写。

`audiosronnx` 把降噪和带宽扩展这两项工作分开，由两个加载器负责，每个都有多个引擎支撑。带宽扩展是指把窄带录音（例如 8 kHz 的电话音频）转换为听感更丰满、采样率更高的信号：

```python
from audiosronnx import load_denoise, load_sr

clean, rate = load_denoise("dpdfnet").denoise("noisy_call.wav")   # remove noise
wide, _ = load_sr("lavasr").upscale(clean, rate)                  # extend to 48 kHz
```

`load_denoise` 目前注册了十个降噪器（`dpdfnet`、`mossformer2`、`frcrn`、`mpsenet`、`gtcrn`、`cmgan`、`metadenoiser`、`mossformergan`、`voicefixer`、`deepfilternet`），模型大小从 0,54 MB 到 415 MB 不等，许可证也各不相同。`load_sr` 注册了七个带宽扩展器（`lavasr`、`novasr`、`flowhigh`、`hifiganbwe`、`apbwe`、`sidon`、`callenhancer`）。

被全面超越的模型，即在每个测量维度上都被其他引擎击败的模型，仍然保留在注册表中，这样已发布的基准测试结果可以随时复现。

`voiceclonnx` 对声音克隆采用同样的做法，即把现有录音中的声音转换成另一位参考说话人的声音，而无需经过文本：

```python
from voiceclonnx import VoiceCloner

cloner = VoiceCloner(engine="facodec")
out = cloner.clone_voice("source.wav", "reference.wav", "out.wav")
```

共注册了十个引擎（`facodec`、`openvoice`、`chatterbox`、`triaan`、`cosyvoice`、`bicodec`、`knnvc`、`focalcodec`、`lscodec`、`rvc`），涵盖六大不同的模型家族：kNN 特征替换、分解式编解码器、流匹配、音色迁移、自回归编解码语言模型，以及说话人解耦编解码器。

每个引擎都附有公开的可懂度和说话人相似度数据，因此选择引擎是一次比较，而不是碰运气。

`vadonnx` 把这一模式应用于语音活动检测，即判断音频流中哪些部分包含语音：

```python
from vadonnx import load_vad

vad = load_vad("silero")
segments = vad.get_speech_segments(audio, sample_rate=16000)
# -> [SpeechSegment(start=0.32, end=2.27), SpeechSegment(start=3.27, end=4.45), ...]
```

共注册了六个模型家族（`silero`、`marblenet`、`pyannote`、`fsmn`、`speechbrain`、`ten`），声明式的 `IOSignature` 让一个通用引擎就能驱动其中大多数模型，也可以指向任意自定义的 `.onnx` VAD 文件。

`speakeronnx` 提取**说话人嵌入**，这是一个定长向量，概括了说话者是谁，而与说了什么无关。它通过余弦相似度比较两个嵌入，以判断两段音频是否来自同一说话人：

```python
from speakeronnx import SpeakerEmbedder, cosine

embedder = SpeakerEmbedder(model="wespeaker-resnet34")
alice1 = embedder.embed("alice_clip1.wav")
alice2 = embedder.embed("alice_clip2.wav")
print(cosine(alice1, alice2))   # e.g. 0.82 - same speaker
```

它注册了九个模型，分属四个架构家族（WeSpeaker、CAM++、ERes2Net、ReDimNet），并公布了嵌入维度和许可证。

`stressonnx` 为文本转语音前端判定单词重音，即一个单词中哪个音节承担重读。许多语言的书写并不标出这类信息（俄语 *за́мок*（城堡）与 *замо́к*（锁）字母完全相同）。它注册了一条针对俄语的神经网络流水线，一条针对乌克兰语和白俄罗斯语的流水线，以及一个覆盖 26 种语言、完全不需要神经网络推理的基于规则和词表的后端：

```python
from stressonnx import stress

stress("старинный замок стоит на горе", "ru")
# 'стари́нный за́мок сто́ит на горе́'
```

`phoonnx` 负责文本音素化（把拼写出来的单词转换成 TTS 模型所使用的发音单元），并通过 17 个已注册的合成引擎运行语音合成，支持从多个生态导出的声音（原生 phoonnx、Piper、Mimic3、Coqui、MMS、Transformers）：

```python
import wave
from phoonnx.voice import TTSVoice

voice = TTSVoice.load("model.onnx", "model.json")
with wave.open("hello.wav", "wb") as wav_file:
    voice.synthesize_wav("Hello world!", wav_file)
```

`phoonnx.js` 借助 `onnxruntime-web` 把同样的分词路径带入浏览器，`precise-onnx-js` 则把唤醒词检测（MFCC 特征提取加 ONNX 分类器，兼容 Mycroft Precise 模型）移植到了 JavaScript，二者都无需服务器：

```ts
import { loadVoice, synthesizeWav } from "phoonnx";
import { getVoice } from "phoonnx/voices";

const voice = await loadVoice(getVoice("phoonnx_eu-ES_dii_unicode")!);
const blob = await synthesizeWav(voice, "Kaixo mundua!");
```

`audiosronnx`（18 个已发布模型）和 `voiceclonnx`（10 个已发布模型）的权重作为独立下载项存放在 [TigreGótico Hugging Face 组织](https://huggingface.co/TigreGotico)中，首次使用时下载并在本地缓存，因此更换引擎只是修改配置，而不需要重新部署。

## 衡量哪个引擎真正更好

只有能判断哪个引擎对你的输入真正更好，把多个引擎注册在同一套 API 之后才有意义。`speechonnxmetrics` 就是为此而生：这是一个基于同样的 `numpy` + `onnxruntime` 约束构建的指标库，因此给模型打分不需要额外的安装成本。

它把指标分为三类。**无参考 MOS** 估计器（UTMOS、DNSMOS、NISQA、SIGMOS）预测**平均意见得分**，即人类听众小组会给一段音频打出的 1 到 5 分自然度评分，而不需要干净的参考音频作对比。

**侵入式指标**（STOI，短时客观可懂度；SI-SDR，尺度不变信号失真比；MCD，梅尔倒谱失真）需要匹配的干净参考，衡量输出与参考有多接近。**基于 ASR 的文本指标**，即 WER（词错误率）和 CER（字符错误率），会对输出运行语音识别器，并把转写结果与期望文本比较，从而发现模型生成的音频听起来不错、但说的词是错的这类情况。

```python
import speechonnxmetrics as s

print(s.score("degraded.wav", ["utmos"]))
# -> {'utmos': 4.41...}

print(s.score("clone_output.wav", ["stoi", "mcd", "si_sdr"], ref="source.wav"))
# -> {'stoi': 0.662..., 'mcd': 10.459..., 'si_sdr': -26.937...}
```

这把引擎选择从听音测试变成了一张表格。`voiceclonnx` 就为其十个克隆引擎发布了这样的对比：每个引擎相对于源转写文本的 WER，以及单独的说话人相似度得分。因此"facodec 的 WER 为 0%"或"lscodec 以 WER 换取更强的音色迁移"都是测量得出的结论，而不是主观印象。

把这一点乘以多种语言和录音条件，人工比较就不现实了。客观指标才能让一个包含十个引擎的注册表保持可管理。

## 适用场景

如果你需要离线的语音处理（清理录音、克隆声音、检测谁在说话，或者合成语音），而且硬件永远不会有 GPU，那么这就是值得寻找的形态：运行时依赖很小，可以在多个已发布的模型中选择而不是只有一个固定默认值，并且有办法衡量哪一个真正适合你的场景。

上面的每个库都可以通过 `pip install` 安装，代码层面采用 MIT 或 Apache 许可证（各模型权重带有各自上游的许可证，按引擎分别记录在文档中），在笔记本、服务器或树莓派上运行效果一致。

欢迎通过 [/contact](/contact) 与我们联系，或者在 [/services](/services) 了解我们还在构建的其他内容。
