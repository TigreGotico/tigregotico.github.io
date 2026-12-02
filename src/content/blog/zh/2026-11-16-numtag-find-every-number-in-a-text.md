---
title: "numtag：为什么“Duas Dúzias”是 24，而不是 2"
description: "文本中的数字可能以阿拉伯数字、文字、序数、分数，或“2 milhões e meio”这样的混合形式出现。numtag 能找出每一个数字，以字符串形式给出精确值、类型和位置，还能把数值用文字拼写出来。本文介绍它为什么存在、如何工作以及能用它做什么。"
date: 2026-11-16
lang: zh
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "numtag"
  - "NLP"
  - "numbers"
  - "OVOS"
  - "TTS"
draft: false
---

文本中的数字很少只是阿拉伯数字：

| 文本 | 数值 |
| :--- | :--- |
| o vigésimo terceiro lugar（“第二十三名”） | 第 23 |
| tenho duas dúzias de ovos（“我有两打鸡蛋”） | 24 |
| dreihundertzweiundvierzig Bücher | 342 |
| un milione e duecentomila | 1,200,000 |
| 2 milhões e meio | 2,500,000 |

语音助手必须在命令中读懂这些数字。语音合成器必须把它们念出来。数据提取脚本必须在文档中找到它们。每项工作都需要精确的数值，大多数还需要知道数字在文本中的位置。

## 十亿并不总是十亿

里斯本的一则新闻说“um bilião de euros”。圣保罗的一则新闻说“um bilhão de reais”。这两个词看起来是同一个词，也都像英语的“billion”。但它们并不是同一个数：

| 文本 | 语言 | 数值 |
| :--- | :--- | ---: |
| one billion dollars | en | 1,000,000,000 |
| um bilhão de reais | pt-BR | 1,000,000,000 |
| um bilião de euros | pt-PT | 1,000,000,000,000 |
| un milliard d'euros | fr-FR | 1,000,000,000 |
| un billion | fr-FR | 1,000,000,000,000 |
| eine Billion | de-DE | 1,000,000,000,000 |

英语和巴西葡萄牙语使用**短级差制**（short scale）：每个新词（billion、trillion）是前一个词的一千倍。欧洲葡萄牙语、法语和德语使用**长级差制**（long scale）：每个新词是前一个词的*一百万*倍，中间的步骤有自己的名称（milliard、Milliarde）或用短语表示（“mil milhões”）。如果译者把“bilião”对应成“billion”，就会差出 1,000 倍。

numtag 按你给出的语言标签所对应的级差制来读取词语，并以同样的方式写出数值：

```python
from numtag import spell

for lang in ["en", "pt-BR", "pt-PT", "fr-FR", "de-DE", "es-ES", "it-IT"]:
    print(lang, spell("1" + "0" * 9, lang)[0].text, "|", spell("1" + "0" * 12, lang)[0].text)
```

```text
en one billion | one trillion
pt-BR um bilhão | um trilhão
pt-PT mil milhões | um bilião
fr-FR un milliard | un billion
de-DE eine Milliarde | eine Billion
es-ES mil millones | un billón
it-IT un miliardo | un bilione
```

葡萄牙和巴西在同一种语言内部就体现了这个问题。两地不仅对大数的计数方式不同，小数的拼写也不同：

| 数值 | pt-PT | pt-BR |
| ---: | :--- | :--- |
| 14 | catorze | quatorze |
| 16 | dezasseis | dezesseis |
| 19 | dezanove | dezenove |
| 10^9 | mil milhões | um bilhão |
| 10^12 | um bilião | um trilhão |
| 10^30 | um quintilião | um nonilhão |

读取时两种变体的拼写都接受：欧洲葡萄牙语文本中的“dezesseis”仍然是 16。写出时则给出你所要求的变体的形式。巴西语音会说“dezesseis”，欧洲语音会说“dezasseis”。

数越大，差异越大。10^30 在英语中是“one nonillion”，在欧洲葡萄牙语中是“um quintilião”。因为 numtag 把数值保存为数字字符串，所以没有上限：俄语中的 10^39 是“дуодециллион”。

## 为什么要自己写

常见的设计是每种语言一个模块，各有自己的读取器和写出器，并返回 `int` 或 `float`。这种设计有三个局限：

- **每种语言都有自己的缺陷。** 同一个思路在每种语言中重写一遍，所以葡萄牙语中的修复对意大利语毫无帮助。
- **每段文本只有一个值。** 它为整段文本返回一个数字，没有位置信息。“Set a timer for 5 minutes and call mum at 6”包含两个数字。
- **二进制浮点数。** float 无法精确表示 0.1，所以 0.1 + 0.2 等于 0.30000000000000004，而写出器会把这个误差念出来。float 也只能保留约 16 位有效数字。

[**numtag**](https://github.com/TigreGotico/numtag) 从另一种设计出发。

```bash
uv pip install --prerelease=allow numtag
```

## 每个数字及其在文本中的位置

```python
from numtag import tag_numbers

text = "Chegou em vigésimo terceiro lugar, com 2 milhões e meio de votos e um quarto dos lugares."
for m in tag_numbers(text, "pt-PT"):
    print(m.text, m.char_span, m.value, m.kind)
```

```text
vigésimo terceiro  (10, 27)  '23'       ORDINAL
2 milhões e meio   (39, 55)  '2500000'  CARDINAL
um quarto          (67, 76)  '0.25'     FRACTION
```

每个匹配项包含文本、字符范围、数值、类型（基数、序数或分数）、形式（数字或文字）以及置信度。“2 milhões e meio”混合了数字和文字，但它仍然是一个数字。所有输出均来自 numtag 0.50.0a1。

位置信息很重要。日期读取器 [chronologia](https://github.com/TigreGotico/chronologia) 用它来找出“daqui a duas semanas”或“vinte e sete de novembro”中的数字。[text2spoken](https://github.com/TigreGotico/text2spoken) 调用 `spell` 把每个数字用文字说出来。

## 数值是字符串

numtag 以数字字符串的形式给出每个数值：`"1200000"`、`"0.25"`、`"3/4"`。它从不转换为 float，因此不会引入二进制舍入。字符串也没有上限。

```python
from numtag import spell

spell("0.3", "en")[0].text            # 'zero point three'
spell("1" + "0" * 30, "pt-PT")[0].text  # 'um quintilião'
spell("1" + "0" * 39, "ru")[0].text     # 'дуодециллион'
```

如果调用方需要数字，可以自己转换字符串：`int(m.value)` 或 `Decimal(m.value)`。这个选择属于调用方，而不属于解析器。

## 歧义是真实存在的

数字隐藏在普通词语中。在葡萄牙语中，“segundo”是“第二”，但它也是“根据”的意思：

```python
tag_numbers("segundo o jornal choveu", "pt-PT")
# []    "according to the newspaper, it rained"
```

numtag 在这里什么也不返回，这是正确的答案。如果数字读取器在每个“segundo”中都看到一个数字，就会破坏每一个引用消息来源的句子。

有些规则看起来正确，但在合并之前被舍弃了。有一条规则把“só um”（“就一个”）当作确定的计数 1。结果“É só um exemplo”（“这只是一个例子”）就成了确定的 1，于是这条规则被移除。卡拜尔语的一条分数规则（“N seg M”）也把“三个中的一个”读成了分数，同样被移除。这两种情况现在都有必须保持为负的测试。

## 语言即数据

在 numtag 中，每种语言是一个 JSON 词典：包含它的数词、级差词、序数和分数。一个引擎读取所有语言，一个写出器说出所有语言。没有任何语言拥有自己的 Python 代码。

词典中的每个形式都标注来源：语法书、词典或母语者。如果某个形式只是遵循某种规律，而没有来源能证明它，就会标记为 SILVER。读取器接受人们书写的每种拼写。写出器先给出标准拼写，再给出变体。卡拜尔语说明了两者为何都重要。母语者把 100 写作“mya”，Dallet 1982 年的词典写作“meyya”。numtag 两者都能读取，写出“mya”，并把“meyya”列为变体。

### 我们没有做的事

- **对照 num2words 或 babel 进行测试。** 另一个库可能犯同样的错误。测试与有出处的条目对比，而不是与其他代码对比。

## 与其他数字库的比较

numtag 与人们已经在用的数字处理包相比如何？我们在 12 种语言的 3,510 个句子（每种语言约 300 句）上，将它与 [text2num](https://pypi.org/project/text2num/) 3.1.0 和 [number-parser](https://pypi.org/project/number-parser/) 0.3.2 做了对比。每个句子由一个模型围绕一个数字（基数、序数、小数和分数）写成，再由第二个模型检查。这是回归测试集，不是留出数据。

这些包的功能不同，所以我们做同类比较：

| 包 | 输入 | 输出 | 位置 |
| :--- | :--- | :--- | :--- |
| numtag `tag_numbers` | 一个句子 | 每个数字及其类型 | 有 |
| text2num `text2num` | 仅数词 | 一个数值 | 无 |
| text2num `alpha2digit` | 一个句子 | 带阿拉伯数字的句子 | 无 |
| number-parser `parse` | 一个句子 | 带阿拉伯数字的句子 | 无 |

测试把整个句子交给每个包，并检查它找到的数值：

<picture>
  <source srcset="/blog/numtag/thirdparty-sentence-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/numtag/thirdparty-sentence-light.svg" alt="各语言正确读取句子比例的柱状图。numtag：pt-PT 0.97，pt-BR 0.98，es-CO 0.95，fr 0.94，it 0.93，de 0.98，nl 0.89，da 1.00，hi 0.86，kab 0.60，bn 0.47，mwr 0.73。text2num：八种欧洲语言为 0.76 到 0.85，不支持 hi、kab、bn 和 mwr。number-parser：es-CO 0.34，hi 0.37。" width="900" loading="lazy">
</picture>

numtag 在七种欧洲语言中正确读取了 93% 到 100% 的句子，在荷兰语中为 89%。text2num 在同样的语言中为 76% 到 85%。number-parser 支持十二种语言中的两种，读对了其中约三分之一。对于卡拜尔语、孟加拉语和马尔瓦里语，numtag 是唯一能读取它们的包。它最弱的语言是孟加拉语（0.47）和卡拜尔语（0.60）。

只有 numtag 给出每个数字的位置。其他包会用阿拉伯数字重写句子，所以调用方必须重新去找这个数字。

级差制测试最能说明差别：

| 文本 | 正确值 | numtag | text2num |
| :--- | ---: | :--- | :--- |
| um bilião (pt-PT) | 10^12 | 10^12 | 10^9，错误 |
| um bilhão (pt-BR) | 10^9 | 10^9 | 10^9 |
| un billion (fr) | 10^12 | 10^12 | 报错 |
| eine Milliarde (de) | 10^9 | 10^9 | 报错 |
| eine Billion (de) | 10^12 | 10^12 | 报错 |

numtag 正确读取了全部 27 个级差和拼写用例，也能正确写出。在写出方面，[num2words](https://pypi.org/project/num2words/) 对它所支持的所有用例同样是正确的。

这是有代价的。在笔记本电脑的单个核心上，numtag 每个句子约需 2.1 毫秒，而 text2num 约需 0.02 毫秒。numtag 会查找每一种数字，并给出位置和类型，而且能读取其他库不支持的语言。对于语音命令或文档来说，2 毫秒很小。对于仅处理英语或法语的数百万句批量任务，text2num 更快。

### 与标准库的比较

Python 用 `float` 和 `Decimal` 读取数字字符串。float 是二进制的，所以无法精确表示大多数十进制数值：

| 输入 | float | numtag 的值 |
| :--- | :--- | :--- |
| “zero vírgula um”，再加 0.2 | `0.1 + 0.2` = 0.30000000000000004 | "0.1"，精确 |
| 2.675，保留 2 位小数 | `round(2.675, 2)` = 2.67 | "2.675"，精确 |
| 一个有 17 位有效数字的数 | 第 17 位丢失 | 保留全部 17 位 |
| one nonillion (10^30) | `int(float(10**30))` = 1000000000000000019884624838656 | "1" 后跟 30 个零 |
| 10^309 | `float("1e309")` = inf | 一个数字字符串，没有上限 |

`Decimal` 同样是精确的，但它只能读取数字。它读不懂“dois milhões e meio”。

## 你可以用它做什么

- **读取命令。** 语音助手用 `tag_numbers` 读取“set a timer for twenty minutes”，得到数值及其在命令中的位置。
- **说出数字。** 用于提醒、计数和诊断的技能直接调用 `spell`。text2spoken 用 `spell` 来说出数字。
- **读取日期。** chronologia 用 `tag_numbers` 找出日期中的数字。
- **提取数据。** 从文档中提取每个数量，附带位置和精确值。价格、计数和百分比保留全部数字。
- **清理转录文本。** 在比较两份转录文本之前，把“twenty-one”和“21”转为相同的值。

## 它的不足之处

读取器覆盖的语言比写出器多：`spell` 可写出 29 个词典（24 种语言）。印地语的命名分数目前还无法读取。ढाई सौ（“二百五十”，字面意思是“两个半百”）什么也读不出来。

## 试一试

[numtag Space](https://huggingface.co/spaces/TigreGotico/numtag) 可在浏览器中运行。它会从 PyPI 安装最新的 alpha 版本，并为约 50 种语言提供示例句子。
