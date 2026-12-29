---
title: "读对每个词：为 TTS 消除葡萄牙语异音同形词的歧义"
description: "在葡萄牙和巴西，许多葡萄牙语词拼写相同，却有两种读音，由词义决定读哪个元音。元音读错，TTS 语音就会说成另一个词。bifonia 选出词义，并写上一个重音符号，告诉任何音素转换器该读哪个元音。加上这些符号后，三个音素转换器在 92% 到 96% 的测试句子中读对了重读元音。"
date: 2026-06-12
lang: zh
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

## 读对每个词：为 TTS 消除葡萄牙语异音同形词的歧义

当文本转语音（TTS）声音读出 "Tenho sede" 时，葡萄牙语听者期望听到的是*口渴*。但同一个拼写 `sede` 也可以表示*总部*，而这两个词的元音不同。元音读错，声音不只是听起来奇怪，而是说成了另一个词。对于用 TTS 读屏幕的人来说，这就是清楚的语音与困惑之间的差别。

这是前端的问题。字素到音素（grapheme-to-phoneme）阶段决定一个词得到哪些音，然后神经声码器才用这些音生成音频。更好的声码器无法修正它。如果前端选错了读音，声音就会清楚地说出错误的词。

### 异音同形词：一个拼写，两种读音，两个意思

在葡萄牙和巴西的葡萄牙语中，许多词拼写相同，却有两种读音。区别在于*开*元音还是*闭*元音，而决定它的是**词义**，不只是语法。一些例子：

| 词 | 意思 | 标记形式 | 元音 |
| :--- | :--- | :--- | :--- |
| `sede` | *口渴* | **sêde** | 闭 e，`ˈsedɨ` |
| `sede` | *总部* | **séde** | 开 e，`ˈsɛdɨ` |
| `forma` | *模具、烤盘* | **fôrma** | 闭 o，`ˈfoɾmɐ` |
| `forma` | *形状、方式* | **fórma** | 开 o，`ˈfɔɾmɐ` |
| `molho` | *酱汁* | **môlho** | 闭 o，`ˈmoʎu` |
| `molho` | *一捆* | **mólho** | 开 o，`ˈmɔʎu` |
| `colher` | *采摘*（动词） | **colhêr** | 闭 e，`kuˈʎeɾ` |
| `colher` | *勺子*（名词） | **colhér** | 开 e，`kuˈʎɛɾ` |

扬抑符（ê、ô）标记闭元音，锐音符（é、ó）标记开元音。`sede`、`forma` 和 `molho` 的两个意思都是名词。

简单的 TTS 前端给每个拼写只分配一种读音。它每次都用*总部*的元音读*口渴*，听者听到的是错误的词。

### 为什么词性不够

词性标注器能区分名词 `colher` 和动词 `colher`。但它无法区分词性相同的两个意思。*口渴*和*总部*都是名词，所以标注器给两者相同的标签。`forma` 和 `molho` 也有同样的问题。读音跟随词义，所以前端必须选出词义。

### bifonia 做什么

[bifonia](https://github.com/TigreGotico/bifonia) 是一个小型 Python 库。它读取句子，用规则为每个同形词选出词义，并写上该词义需要的重音符号：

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

符号就是输出。*sêde* 和 *séde* 各自只有一种读音，所以能读标准葡萄牙语重音符号的音素转换器就会读对元音。bifonia 不取代音素转换器，而是放在任何音素转换器之前。

bifonia 也适用于巴西葡萄牙语。在它的 162 个词中，大多数词在巴西的同一个元音上保持同样的对立。巴西不同的地方，`lang="pt-BR"` 会使用巴西的符号。例如，巴西葡萄牙语中 *soma* 的两个意思都是闭元音：

```python
add_extra_diacritics("Ele soma os números.", "pt-PT")
# 'Ele sóma os números.'
add_extra_diacritics("Ele soma os números.", "pt-BR")
# 'Ele sôma os números.'
```

### 数据

Hugging Face 上有两个数据集用于测试 bifonia。每一行标注了词、词义以及该词义的读音。标注由语言模型代理写成，没有人工逐条标注：

- [`bifonia-pt-homographs-gold`](https://huggingface.co/datasets/TigreGotico/bifonia-pt-homographs-gold)：40 个词，2,233 个句子。每个词的各个意思句子数量相近。
- [`bifonia-pt-homographs-wild`](https://huggingface.co/datasets/TigreGotico/bifonia-pt-homographs-wild)：135 个词，7,628 个真实句子。下面*符号带来的变化*一节的分数来自这个数据集的较早版本，共 6,640 句。

第三个数据集 [`bifonia-pt-homographs`](https://huggingface.co/datasets/TigreGotico/bifonia-pt-homographs) 包含 159 个词的 193,481 个已标注句子，供想训练自己模型的人使用。

这些是**回归测试集**。bifonia 使用规则，没有训练好的模型替它做选择。但我们在构建这些数据集时，用这些句子调整了规则。所以这些数据集大体上是循环的：高分只说明规则适合这些句子。数据集能显示规则的改动如何影响结果，但不能衡量 bifonia 读其他文本的效果。

### 符号带来的变化

基准测试把每个句子交给三个音素转换器各两次：一次按原文，一次加上 bifonia 符号。对每个句子，它把同形词的重读元音与所标注词义的读音进行比较。基准测试按欧洲葡萄牙语读这些句子。版本为 bifonia 0.8.3a1、orthography2ipa 7.140.4a2、espeak-ng 1.52.0 和 epitran 1.35.3。

<picture>
  <source srcset="/blog/bifonia/accuracy-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/bifonia/accuracy-light.svg" alt="柱状图：音素转换器读对同形词重读元音的句子比例，分别为不加和加上 bifonia 符号。Gold 集：orthography2ipa 0.50 到 0.96，espeak-ng 0.77 到 0.96，epitran 0.62 到 0.94。Wild 集：orthography2ipa 0.38 到 0.95，espeak-ng 0.64 到 0.94，epitran 0.61 到 0.92。" width="900" loading="lazy">
</picture>

| 数据集 | 音素转换器 | 不加 bifonia | 加上 bifonia |
| :--- | :--- | ---: | ---: |
| gold | orthography2ipa | 49.7% | **96.4%** |
| gold | espeak-ng | 77.1% | **96.4%** |
| gold | epitran | 61.8% | **93.6%** |
| wild | orthography2ipa | 38.3% | **95.4%** |
| wild | espeak-ng | 64.5% | **93.6%** |
| wild | epitran | 60.5% | **92.3%** |

不加符号时，每个音素转换器对每个拼写只读一个元音，所以总有一个意思读错。加上符号后，orthography2ipa 和 espeak-ng 能读对带重音符号的元音。epitran 能读对 ó 和 ô，但把 é 读成闭元音，所以它在 `sede` 和 `colher` 上的部分错误来自 epitran，而不是来自符号。其余错误来自错误的符号，以及即使有符号音素转换器也读错的词。

这些是样本内数字：规则就是在这些句子上调整的。从"不加"到"加上"的提升说明符号对每个音素转换器都有帮助，但不能衡量 bifonia 读未经调整的文本时的效果。

在 wild 集上，bifonia 选出的词义在 91.9% 的句子中是正确的。如果总是为每个词选最常见的意思，结果是 52.7%。两个数字都来自 bifonia 仓库中的 `scripts/benchmark_ood.py` 脚本。

### 为什么重要

正确的读音是基本要求。盲人用户和只用语音的用户靠屏幕阅读器和语音助手来读文本。把常用词读错的前端会让每个句子都不那么清楚。前端选对了词义，声音才会说出文本的意思。

bifonia 小巧、快速、开源。它不需要 GPU，不需要下载模型，也不需要网络调用，并且可以放在任何葡萄牙语音素转换器之前使用。

### 试一试

用 `pip install --pre bifonia` 安装该库，或在浏览器中使用 [bifonia 演示](https://huggingface.co/spaces/TigreGotico/bifonia)。源代码在 [GitHub](https://github.com/TigreGotico/bifonia) 上。bifonia 是 **[Classical NLP for Portuguese](/blog/2026-02-28-classical-nlp-for-portuguese-syllables-and-phonemes)** 和 **[grapheme-to-IPA stack for 350+ languages](/blog/2026-01-15-grapheme-to-ipa-for-350-languages)** 中葡萄牙语语音工作的一部分。
