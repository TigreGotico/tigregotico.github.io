---
title: "linguonnx：基于 ONNX 的离线翻译与语种识别"
description: "linguonnx 在 CPU 上完成文本翻译和语种识别，不依赖 torch，也不依赖云服务。它包含 225 个 int8 翻译模型和 6 个语种识别模型，可路由 592 种语言；当没有任何单个模型覆盖某个语言对时，路由器会把多个小模型串联起来。"
date: 2026-08-21
lang: zh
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

毕尔巴鄂的一台语音助手收到一个葡萄牙语问题，答案必须用巴斯克语给出。一位研究人员要在没有 GPU 的笔记本电脑上翻译一批卡拜尔语文本。一家医院不能把病人的记录发送给云翻译服务。在这些情况下，首先要回答的是同样的三个问题：这段文本是什么语言，哪个模型来翻译它，以及它能否在这里、离线、在 CPU 上运行？

大多数语言对都没有专属模型。英语与葡萄牙语、英语与巴斯克语之间都有不错的模型，但葡萄牙语与巴斯克语之间的却很少。大型多语言模型（NLLB-200、MADLAD-400）覆盖数百种语言，但体积达到数 GB，其中一些的许可证还禁止商业使用。小型主机需要一种选择方式：能胜任任务的最小模型；没有直达模型时，用一串小模型接力；当没有任何模型足够好时，明确拒绝。

[**linguonnx**](https://github.com/TigreGotico/linguonnx) 就负责做这个选择。它是一个 Python 库，用于在 CPU 上、离线、基于 `onnxruntime` 进行机器翻译和语种识别。它全程不使用 torch：编码器-解码器的生成循环、束搜索（beam search）和 KV 缓存，都是直接针对原始 ONNX 计算图编写的。

```bash
uv pip install --prerelease=allow linguonnx
```

所有数字和输出均来自 linguonnx 0.26.5a2。

```python
from linguonnx import load_translator, load_detector

tx = load_translator()
print(tx.translate("bom dia, como estás?", src="pt", tgt="en"))
# 'Good morning, how are you?'   via opus-mt-pt-en-int8, 172 MB

det = load_detector()
print(det.detect("Egun on, zer moduz?"))    # 'eu'
```

它采用 Apache-2.0 许可证，并且不会下载任何你没有要求的模型。

## 内置内容

注册表中有 453 个翻译条目（大多数模型同时有 fp32 和 int8 版本）和 12 个语种识别条目。`load_translator()` 默认使用 int8，因此默认安装下参与路由的是 225 个量化翻译模型和 6 个量化分类器。它们全部是 ONNX 转换版本，发布在 HuggingFace 的 [`TigreGotico/`](https://huggingface.co/TigreGotico) 下。

在默认的路由图上，可路由的语言共有 592 种。

这 6 个分类器是五个 fastText 模型（GlotLID、fastText 的 `lid.176`、OpenLID、OpenLID-v2 以及 NLLB 的 `lid218e`）和 AfroLID（一个 XLM-R Transformer）的 ONNX 导出版本。GlotLID 标注 2102 种*变体*，因此口语阿拉伯语会被识别为内志语（Najdi，`ars`），中文可能被识别为粤语。需要方言识别时，这正是你想要的；不需要时，可以使用 `collapse_varieties=True`。

## 没有模型的语言对，就是一串模型

大多数语言对没有双语模型。路由器把模型视为一组能力，而不是固定的边，必要时会把多跳串联起来：

```python
tx = load_translator(prefer="dedicated", max_model_mb=500, oversize_fallback=True)

route = tx.route("pt", "eu")
print(route.model_ids)   # ('opus-mt-pt-en-int8', 'mt-hitz-en-eu-int8')
print(route.pivots)      # ('en',) — it went through English
```

在这一策略下，葡萄牙语到巴斯克语会经由英语，通过两个小模型完成：一个 OPUS-MT 模型和一个 HiTZ 模型。中转从不是静默的：`Route` 会与译文一起返回，并说明使用了哪些模型、经过了哪些语言。

路由并不是语言对的固定属性，而是调用方的约束作用在注册表上的结果：改变体积预算或跳数偏好，同一个语言对可能会改经另一种语言中转，也可能合并成通过一个大型多语言模型完成的单跳。`Route` 会告诉你实际得到的是哪一种。

排序时优先考虑负责该语言的机构。HiTZ 训练巴斯克语，Proxecto Nós 训练加利西亚语，Projecte AINA 训练加泰罗尼亚语，AI4Bharat 训练印度语言对，Masakhane 训练西非语言对，TartuNLP 训练芬兰-乌戈尔语言。在分数相同时，专业机构的模型优先于通用多语言模型。

## 策略在运行时决定，而不是在建索引时

这是注册表的设计准则：它列出所有已发布的模型，无论其体积、许可证或分数如何。过滤和排序在运行时、在调用方的进程中、按调用方的规则进行。被索引排除的模型根本无法被选用，所以索引不排除任何模型。

调用方通过 `load_translator` 设置策略：`max_model_mb`、`oversize_fallback`、`count_cached_as_free`、`prefer`、`max_hops`、`precision`、`model_cache_size`、`exclude_flagged` 和 `min_chrf`。其中每一项也都可以在单次调用时覆盖。

## 体积上限是偏好小模型，而不是删除语言

对小型主机来说，体积预算是最直观的旋钮，但最直观的实现是错的。如果把它当作过滤器，`max_model_mb=500` 会让全新安装下的可路由语言从 592 种减少到 235 种，因为长尾语言都在大型多语言模型里，任何一串小模型都无法取代它们。

已经在本地缓存中的模型，在预算中按 0 MB 计算（`count_cached_as_free=True`，这是默认值），因此有缓存模型的主机在相同预算下能路由更多语言。

`oversize_fallback=True` 会把预算变成一种偏好：

```python
tx = load_translator(max_model_mb=500, oversize_fallback=True)

print(tx.route("en", "ca").model_ids)        # ('opus-mt-en-ca-int8',)    157 MB
print(tx.route("en", "tt").model_ids)        # ('madlad400-3b-mt-int8',) 4945 MB
print(tx.route("en", "tt").waived_size_cap)  # 500
print(len(tx.available_languages))           # 592, not 235
```

英语到加泰罗尼亚语仍使用小模型，因为存在小模型。英语到鞑靼语则升级到 MADLAD，因为没有任何小模型或小模型链能到达鞑靼语，此时的替代方案不是更便宜的路线，而是根本没有路线。`waived_size_cap` 会报告该路线被允许突破的上限，因此预算为 500 MB 的主机可以知道自己实际拉取了 4945 MB。

有四条规则保证这一点的可信度。更宽的搜索只针对返回为空的那个语言对运行。上限每次只提高一个模型体积档位，因此同时有 NLLB-200 和 MADLAD 支持的语言对会得到 NLLB-200。上限约束的是单个模型而不是整条路线，因此由两个 237 MB 模型组成的两跳链，会被普通的有上限搜索找到。并且升级永远不会超过下载预算。

## 可路由不等于可用

`madlad400-3b-mt` 覆盖楚瓦什语。请求 `en -> cv`，它却用俄语回答：`"Good day, my friend."` 返回的是 `"Добрый день, мой друг."`。路由本身是正确的，楚瓦什语标签是一个独立的 SentencePiece 词元，但模型写出的仍然是错误的语言。

因此，注册表条目带有 `language_flags`，逐语言记录，并附上其背后的观察结果：输入、输出、检测器判定（`glotlid=ru`）、日期和方法。楚瓦什语是可路由的，但不可用，注册表同时记录了这两点。路由器会根据该标记采取行动：`route("en", "cv")` 会抛出 `NoRouteError`，错误信息中会指明标记：`madlad400-3b-mt-int8 covers cv but is flagged: answers in ru`。

整个模型的质量也以同样方式记录。`quality` 字段给出相对于**人工**翻译的 FLORES-200 devtest 参考译文的 chrF 分数，同时附上语料、解码模式和样本量，因为没有样本量的分数毫无意义。字段缺失表示未测量，这与“差”不是同一种状态，也不会为未测量的模型编造数字。有两项检查会触发标记：任一精度下 chrF 低于 40，以及 int8 比 fp32 低 2 chrF 以上。

标记不会从注册表中移除任何内容。它为 `exclude_flagged=True` 和 `min_chrf=` 提供了依据，也给人类提供了值得一读的原因：

```python
for reason in tx.quality_flag_reasons("opus-mt-az-en"):
    print(reason)
# chrF-vs-reference 25.9 is below the 40 floor (flores200-devtest, n=20)
```

全注册表扫描会让每个已注册模型翻译一个真实句子，并在输出为空、仅含空白字符或与输入相同时判定失败。示例句子按源语言准备并经过人工核对；没有示例的语言会被跳过，而不是用另一种语言的文本去测试。

## 与其他软件包的对比

我们在 NTREX-128 上将 linguonnx 0.26.5a2 与常用的 Python 软件包做了比较：1,997 个新闻句子，由人工翻译成 128 种语言。

**语种识别。** 39 种语言，每种 300 个句子：

| 软件包 | 39 种语言 | 所有软件包都覆盖的 30 种语言 | 模型大小 |
| :--- | ---: | ---: | ---: |
| linguonnx，GlotLID（默认） | 0,958 | 0,994 | 405 MB |
| linguonnx，OpenLID-v2 | 0,951 | 0,987 | 292 MB |
| linguonnx，lid.176 | 0,906 | 0,979 | 32 MB |
| [lingua-py](https://pypi.org/project/lingua-language-detector/) 2.2.0 | 0,862 | 0,974 | 292 MB |
| [langdetect](https://pypi.org/project/langdetect/) 1.0.9 | 0,784 | 0,986 | 2.5 MB |

在常见语言上，所有软件包表现都不错。差别在于长尾语言：langdetect 对巴斯克语、加利西亚语、冰岛语、法罗语和马来语从未给出正确答案，lingua-py 对法罗语、加利西亚语、尼泊尔语和塞尔维亚语从未给出正确答案。GlotLID 识别加利西亚语、法罗语、冰岛语和巴斯克语的准确率在 0,98 到 1,00 之间。所有软件包在拉丁字母的波斯尼亚语、克罗地亚语和塞尔维亚语上，以及在马来语与印度尼西亚语的区分上都表现较弱。

**翻译。** 英语与 9 种语言之间的双向翻译，每个方向 100 个句子，以相对于人工译文的 chrF 评分，对比 [argos-translate](https://pypi.org/project/argostranslate/) 1.11.0：

| 语言 | linguonnx en→x | argos en→x | linguonnx x→en | argos x→en |
| :--- | ---: | ---: | ---: | ---: |
| 葡萄牙语 | 58,6 | 57,7 | 63,6 | 63,6 |
| 西班牙语 | 62,5 | 58,5 | 64,5 | 60,9 |
| 法语 | 49,8 | 49,9 | 52,2 | 51,7 |
| 意大利语 | 59,0 | 58,1 | 64,4 | 63,0 |
| 德语 | 55,6 | 57,3 | 61,4 | 61,8 |
| 荷兰语 | 53,9 | 53,6 | 58,3 | 58,3 |
| 丹麦语 | 62,5 | 61,5 | 66,0 | 65,1 |
| 印地语 | 28,0 | 39,6 | 39,8 | 49,3 |
| 孟加拉语 | 31,0 | 31,6 | 44,2 | 0,0 |

在欧洲语言上，两者相差在 2 分以内，西班牙语除外，linguonnx 领先 4 分。在印地语上，argos-translate 明显更好，领先 10 到 12 分。argos 的孟加拉语到英语对每个句子都失败，原因是它的分句器无法处理孟加拉语。

argos-translate 的速度也要快 5 到 10 倍。linguonnx 需要约 75 MB 的运行时（onnxruntime），不需要 torch。argos-translate 需要 CTranslate2、stanza 和 torch，约 1,3 GB。

## 你可以用它做什么

- **离线翻译。** 安装库，选择体积预算，在没有网络的笔记本电脑或服务器上翻译。模型只需下载一次，之后从本地缓存运行。
- **先识别语言。** 在把文本、语音命令或文档路由给某个特定语言的工具之前，先运行 `detect`。使用 GlotLID 时，答案可以是方言：内志阿拉伯语，而不仅仅是“阿拉伯语”。
- **向用户展示答案是如何产生的。** `translate(..., return_route=True)` 会给出每一跳、其模型及其许可证。助手可以说明，某个从葡萄牙语到巴斯克语的答案是经由加泰罗尼亚语得到的。
- **拒绝，而不是猜测。** 当某个语言对只有非商业模型时，默认路由器会抛出 `NoRouteError` 并列出这些模型：

  ```python
  tx.route("en", "kab")
  # NoRouteError: ... excluded non-commercial model(s) cover this pair:
  #   nllb-600M, nllb-600M-int8; pass include_noncommercial
  ```

  由调用方在看到许可证的情况下做决定。
- **翻译数据集。** 通过同一个路由器批量处理语料，并保留每一行的路由，这样你就知道哪些行经过了中转语言。

## 来自 OpenVoiceOS

[`ovos-plugin-linguonnx`](https://github.com/OpenVoiceOS/ovos-plugin-linguonnx) 把这个库封装为同一次安装中的两个插件：语种检测器（`opm.lang.detect`，id 为 `ovos-lang-detect-plugin-linguonnx`）和翻译器（`opm.lang.translate`，id 为 `ovos-translate-plugin-linguonnx`）。两者都在首次使用时加载模型，`load_detector` 和 `load_translator` 的每个参数都可以在 `mycroft.conf` 中设置。

其余内容可参考库的文档：[路由](https://github.com/TigreGotico/linguonnx/blob/dev/docs/routing.md)介绍策略和体积预算，[模型](https://github.com/TigreGotico/linguonnx/blob/dev/docs/models.md)介绍注册表，[许可证](https://github.com/TigreGotico/linguonnx/blob/dev/docs/licences.md)介绍许可证分级——索引中包含 GPL-3.0 和 CC-BY-NC-4.0 模型，必须按名称明确请求才会使用。
