---
title: "text2spoken：为什么语音会把“£3.50”读成“Pound Three Point Five Zero”"
description: "文本转语音（TTS）的声音读的是字符，所以“£3.50”和“12/03/2024”会被读成莫名其妙的话。text2spoken 能找出数字、日期、金额、单位和缩写，并按人说话的方式把它们写出来，还能处理正确的性和格。本文介绍它为什么存在、如何工作，以及可以用在哪里。"
date: 2026-11-22
lang: zh
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "text2spoken"
  - "TTS"
  - "text normalisation"
  - "phoonnx"
  - "OVOS"
draft: false
---

把下面这句话交给一个文本转语音的声音：

> Dr Smith paid £3.50 on 21 May.

人会把它读成 "Doctor Smith paid three pounds and fifty pence on the twenty-first of
May"。而语音读出来的却不一样。神经网络语音发声之前，先由**音素转换器**（phonemizer）把文本转成音素。像 espeak-ng 这样的音素转换器，只会按收到的字符及其顺序来读。下面是 espeak-ng 对原始文本的处理结果，再用英文转述回来：

> doctor Smith paid **pound three point five zero** on **twenty one** May

货币符号排在最前面，是因为它在页面上就排在最前面。“3.50”被当成了小数。“21 May”丢掉了序数。日期的情况更糟：

| 书写形式 | 没有辅助时语音的读法 |
| :--- | :--- |
| `12/03/2024` | "twelve slash zero three slash two thousand and twenty four" |
| `1/2 kg` | "one slash two K G" |
| `3,50 € 12/03/2024`（葡萄牙语） | "três vírgula cinquenta euro doze zero três dois mil e vinte e quatro" |

语音模型可以很完美，却依然说出错误的词。问题出在文本上，出在语音开始之前。解决办法叫作**文本规范化**（text normalisation）：把每种书面形式改写成说话人实际会说的词。这正是 [**text2spoken**](https://github.com/TigreGotico/text2spoken) 的工作。它建立在前两篇文章的基础上：[numtag](/blog/2026-11-16-numtag-find-every-number-in-a-text) 负责拼写数字，[chronologia](/blog/2026-11-19-chronologia-dates-in-many-languages-and-calendars) 负责用越来越多的语言写出日期。

```bash
uv pip install --prerelease=allow "text2spoken[pt]"
```

`pt` 这个附加包会安装 [tugalex](https://github.com/TigreGotico/tugalex)，这是一个葡萄牙语词典，提供每个名词的性。没有它，葡萄牙语的数字就无法与名词保持一致：“Comprei 2 maçãs”会变成“Comprei dois maçãs”。

## 经过 text2spoken 之后的同样句子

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

在最后一行中，“5km”中间没有空格，但它仍然是 five kilometres，“3rd”也仍然是 “third”。所有输出均来自 text2spoken 0.0.2a172。

## 难点：一个数字并不只对应一个词

在英语里，“2”放在任何名词前都读作 “two”。而在大多数其他语言里并非如此。

```text
pt-PT  Comprei 2 maçãs e 1 laranja.
       Comprei duas maçãs e uma laranja.

fr-FR  Il a 21 pages et 1 minute de retard.
       Il a vingt et une pages et une minute de retard.

ru-RU  о 3 квинтиллионах книг
       о трёх квинтиллионах книг
```

“Maçã”（苹果）是阴性名词，所以 2 是 *duas*，而不是 *dois*。法语里“page”是阴性，所以 21 是 *vingt et une*。在俄语中，前置词 *о*（“关于”）要求名词用前置格，数字也必须随之变化：是 *трёх*，而不是 *три*。直接读原始数字的音素转换器，这些情况每一个都会读错。

所以 text2spoken 不会孤立地转换一个数字。它会读取数字后面的词，在语言文件中查出该词的性和格，再向数字书写器要求一个与之一致的形式。

## 工作原理

text2spoken 分两步工作：**查找**，然后**朗读**。

1. **查找。** 识别器在文本中标出那些不是普通词的片段：数字、日期、时钟时间、金额、单位、缩写和表情符号。
2. **朗读。** 拼写器把每个片段写成文字，并带上相邻名词的性和格。

text2spoken 自身并不包含数字或日期的书写器。数字来自 [numtag](https://github.com/TigreGotico/numtag)，葡萄牙语的日期和时钟时间来自 [chronologia](https://github.com/TigreGotico/chronologia)。同样的库在语音指令中也负责*读取*数字和日期。因此，读取端对“doze de março”的一处修复，同时也是对语音的修复。每个引擎都能读取人们写出的各种形式，并说出标准形式。

每种语言对应一个数据文件：其中有该语言的缩写、单位、名词的性和格，以及用来书写它的库。测试套件有 4,400 多行。每一行都会引用一本语法书、一部词典或一份风格指南；如果没有任何来源陈述该规则，就标记为 *silver*（银级），以免有人把它当成经过核实的事实。

text2spoken 读不懂的形式会保持原样，不会去猜。例如，英式英语里的 `1/2` 和孟加拉语的计数形式 `3টি` 都保持原样。错误的词比原始字符更糟，因为听者无法察觉它是错的。

### 我们没有构建的东西

大型语音规范化工具都是 FST 语法。[NeMo](https://github.com/NVIDIA/NeMo-text-processing) 用 Pynini 构建语法，并通过 Sparrowhawk 在 C++ 中运行。这是一套很重的构建流程。用纯 Python 数据写成的语言文件更容易扩展，而且这个库只需 `uv pip` 就能安装，不需要别的东西。

## 对照 NeMo 的测试用例

text2spoken 在别人的测试上表现如何？NVIDIA 的 [NeMo text processing](https://github.com/NVIDIA/NeMo-text-processing) 为它的规范化器提供了测试用例：书面形式，以及 NeMo 期望的口语形式。我们从中取了 7 种语言、8 个类别共 1,483 条用例：基数词、序数词、小数、分数、日期、时间、金额和度量。其中的葡萄牙语用例是巴西葡萄牙语。

常见的小工具是 [num2words](https://pypi.org/project/num2words/)，再配合一个查找数字的正则表达式。它只会把单独的数字写成文字，别的什么也不做。我们把每条测试输入同时交给两者，并把输出与 NeMo 的期望文本做比较：

<picture>
  <source srcset="/blog/text2spoken/nemo-cases-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/text2spoken/nemo-cases-light.svg" alt="柱状图：输出与 NeMo 期望文本一致的测试用例所占比例。text2spoken 0.0.2a187：pt-BR 0.77，fr 0.77，es 0.57，ru 0.48，de 0.43，it 0.34，en 0.33。num2words 加数字正则：pt-BR 0.38，fr 0.30，es 0.14，ru 0.17，de 0.14，it 0.23，en 0.09。" width="850" loading="lazy">
</picture>

text2spoken 在每种语言上答对的用例都比 num2words 多：六种语言是后者的两到四倍，意大利语是 1.5 倍。它也更慢：每条用例约 1.2 ms，而 num2words 为 0.1 ms。

这些分数看起来偏低，所以要看看那些没答对的用例。其中许多只是惯例不同，两种形式都是正确的：

| 输入 | NeMo 期望 | text2spoken 输出 |
| :--- | :--- | :--- |
| `14h30` | catorze horas e trinta | quatorze horas e trinta minutos |
| `0,15` | zero vírgula um cinco | zero vírgula quinze |
| `$1,50` | un dólar cincuenta centavos | un dólar con cincuenta centavos |

在英语中，连字符、逗号和 “and” 造成了大部分差异。如果测试忽略它们，英语得分会从 0.33 升到 0.60。

其他未答对的用例源于 text2spoken 的一条规则：只有上下文让读法明确时，它才会去读某种形式。德语句末的 `2.` 是一个数字加一个句号，而不是 “zweiter”。德语的 `100.` 只有在 *zum* 这类词之后才算序数，因为列表编号和俱乐部名称 “1. FC Köln” 看起来是一样的。单独的 `14:30` 可能是比分，也可能是时间，所以保持原样；而 `Às 14:30` 则读作 “Às quatorze e trinta”。

图中没有 NeMo 规范化器本身：它在我们的测试环境中没有安装成功。

## 让缓存保持准确

语音系统会缓存音频。如果“3,50 €”这句话昨天合成过，缓存今天就会播放同样的音频。但如果 numtag 的新版本改变了“3,50 €”的读法，旧音频就是错的。

text2spoken 为每种语言提供一个**修订号**（revision）：它背后各个库的确切版本。phoonnx 和 scriptconv 把这个修订号放进缓存键。书写器一旦变化，键就会变化，旧音频便不会再被使用。

## 你可以用它做什么

### 为语音提供正确的输入

[phoonnx](https://github.com/TigreGotico/phoonnx) 会先让每条输入经过 text2spoken，然后才交给音素转换器。切换时，8,336 条测试输入得到的输出与旧的 phoonnx 规范化器完全相同。旧的规范化器随后被弃用。如果你训练或运行 phoonnx 语音，text2spoken 已经在它前面了。

### 让助手正确说出它的回复

在 OpenVoiceOS 中，技能会写出这样的回复：“O alarme toca às 7h30”。`ovos-dialog-normalizer-plugin`（自 0.1.0a1 起）会在 TTS 之前让每条回复经过 text2spoken，于是助手会说“às sete horas e trinta minutos”。

### 清洗 TTS 和 ASR 的数据

训练语音时，转写文本必须包含说话人实际说出的词。评测语音识别器时，“21”和“twenty-one”必须算作同一个词。把两边都送进 text2spoken，再拿词和词作比较。

### 放在音素转换器前面

[scriptconv](https://github.com/TigreGotico/scriptconv) 的 `normalize` 附加包会在每个音素转换器之前运行 text2spoken，并把修订号放进缓存键。

## 使用方法

```python
from text2spoken import normalize

normalize("Comprei 2 maçãs e 1 laranja.", "pt-PT")
# 'Comprei duas maçãs e uma laranja.'
```

text2spoken 有 19 个语言文件。每种语言的规则、来源和已知缺口都在[文档](https://github.com/TigreGotico/text2spoken/tree/dev/docs)中。

可以在浏览器中试用：[text2spoken](https://huggingface.co/spaces/TigreGotico/text2spoken)、[numtag](https://huggingface.co/spaces/TigreGotico/numtag)、[chronologia](https://huggingface.co/spaces/TigreGotico/chronologia)。
