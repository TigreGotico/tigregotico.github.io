---
title: "从单元测试到数据集"
description: "我们的语言库里积累了包含数千个示例句子的测试文件。我们把这些数据行移到了公开的 Hugging Face 数据集中，测试时按固定的修订版本读取。本文介绍我们这样做的原因、测试如何使用数据集、四个数据集各包含什么，以及它们不是什么。"
date: 2026-11-28
lang: zh
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "datasets"
  - "testing"
  - "numtag"
  - "chronologia"
  - "orthography2ipa"
draft: false
---

语言库的一条测试，就是一个句子，加上库必须给出的答案。[numtag](/blog/2026-11-16-numtag-find-every-number-in-a-text) 必须把 "duas dúzias" 读作 24。[chronologia](/blog/2026-11-19-chronologia-dates-in-many-languages-and-calendars) 必须把 "next Tuesday" 读作一个确切的日期。orthography2ipa 必须把 "O peixe está fresco" 转写为 `u ˈpɐjʃɨ ʃˈta ˈfɾɛʃku`。

每个句子写一条测试，在几十个句子时还行得通。而我们的库有多种语言、数万个句子。到了这个规模，测试文件就会带来问题：

- 这些数据行放在代码仓库里，项目之外的人找不到，也用不上。
- 每个仓库各自保存一份共享的数据行，这些副本会逐渐产生差异。
- 对每个句子只给出通过或失败，看不出一次改动的整体效果。一条规则的修复可能让 40 个句子变对，同时让 3 个句子变错，而 43 条测试结果的清单会掩盖这种得失平衡。

因此，我们把数据行从测试文件中移出，放进了公开的数据集。

## 测试如何读取数据集

每个数据集都发布在 Hugging Face 上，每种语言一个文件。测试不读取数据集的最新版本，而是通过完整的哈希值读取某一个确定的提交。numtag 的测试套件把这个哈希值保存在一个小的 JSON 文件中：

```json
{
  "repo": "TigreGotico/numtag-benchmark",
  "revision": "b8295e58588483d87fe54d588fc003d8c80cd429",
  "floors": {
    "read da cardinal gold": 1.0,
    "read bn cardinal gold": 0.968
  }
}
```

测试只下载该修订版本一次，并将其放入缓存。然后，它按组对库打分。对于“读出数字”，一组由一种语言、一种数字类型和一个来源层级构成。对于“把数字拼写成文字”，一组由一种语言、一种数字类型以及规范形式或变体形式构成。每一组都有一个下限，得分低于下限，测试即告失败。

固定的哈希值让测试可以重复进行。除非仓库本身有改动，否则数据集的变化不会让测试失败。要使用数据集的新版本，开发者需要修改哈希值，重新测量各个下限，并阅读差异。这个差异正是这套方法的意义所在：它逐组展示了新增的数据行让我们对这个库有了哪些新的认识。

## 四个数据集各包含什么

| 数据集 | 行数 | 语言标签数 | 一行是什么 |
| :--- | ---: | ---: | :--- |
| [numtag-benchmark](https://huggingface.co/datasets/TigreGotico/numtag-benchmark) | 3,510（修订版本 `b8295e5`） | 12 | 一个含有一个以文字书写的数字的句子，以及该数字的值、类型和位置 |
| [chronologia-benchmark](https://huggingface.co/datasets/TigreGotico/chronologia-benchmark) | 约 96,000 | 55 | 一个句子、一个参考时刻，以及它所表示的日期（或者没有日期） |
| [o2i-words-benchmark](https://huggingface.co/datasets/TigreGotico/o2i-words-benchmark) | 10,134,169 | 380 | 一个单词及其 IPA 发音 |
| [o2i-sentences-benchmark](https://huggingface.co/datasets/TigreGotico/o2i-sentences-benchmark) | 5,060 | 176 | 一个句子及其发音，包含跨越词边界起作用的规则 |

这些数据行的来源各不相同：

- **numtag 和 chronologia。** 句子由语言模型撰写，只有 1,049 行 chronologia 数据例外，它们来自其自身语料库的测试。答案不是由模型或解析器给出的。对于日期，答案是根据固定参考时刻进行日历运算得出的。对于 numtag，由模型再检查一遍每个句子。另有一些数据行与所引用来源（如 CLDR 数字规则）的措辞一致，这些行被标记为 `gold`。
- **orthography2ipa。** 每一行都来自一个具名的来源，`tier` 列给出该来源的类别。这些类别依次是：音系学家和方言学家发表的发音、词典与 Wiktionary、经模型校正的数据行，以及机器输出。句子数据集中有 874 行专家数据和 4,186 行经模型校正的数据。

## 它们不是什么

这四个数据集是**回归集**，不是准确率基准。

我们的库就是在这些数据行上调优的。一条规则的诞生，是因为某一行没有通过，之后这一行就通过了。在影响过库的数据集上得到的分数，说明的是库与该数据集的契合程度，并不说明库读取从未见过的文本时表现如何。此外，模型撰写的句子比真实文本更干净、更规整。

因此，每个数据集的说明卡都以这条警告开头，而我们对这些数据集只有一个用途：观察一次改动在两个版本之间产生了什么效果。若要宣称准确率，我们使用库从未见过的数据，例如 NeMo 文本规范化测试用例或 NTREX 翻译集。

orthography2ipa 的数据集还提供了一个帮助诚实使用的工具。`tuned_on` 列标出规则曾针对其调优的数据行，`split` 列把这些行归入 `dev`。请在 `dev` 上校准阈值，在 `test` 上测量，并为每个层级单独给出分数。

## 你可以用它们做什么

用 `datasets` 库加载一种语言：

```python
from datasets import load_dataset

rows = load_dataset("TigreGotico/o2i-sentences-benchmark", "pt-PT-x-porto", split="test")
print(rows[1]["text"], rows[1]["ipa"])
```

```
Viva a vida vivida ˈbibɐ ɐ ˈbidɐ biˈbidɐ
```

波尔图的数据行体现了葡萄牙北部 /v/ 和 /b/ 的合并，这是句子数据集中 38 种葡萄牙语变体之一。

一些用途：

- **测试你自己的库。** 固定一个修订版本，按组为你的解析器或音素转换器打分，观察每次改动的效果。
- **比较方言。** o2i 数据集为各地区变体设有单独的配置，例如美洲和西班牙的 55 种西班牙语变体。
- **找出我们的错误。** 库出错的一行说明库存在缺陷，而本身有误的一行说明数据存在缺陷。两种报告都很有用。

numtag-benchmark 和 chronologia-benchmark 采用 Apache-2.0 许可。o2i 数据集在 `licence` 列中逐行给出许可。单词数据集中有少数行带有非商业许可：如果你需要商业使用权，请按该列进行筛选。

在浏览器中试用：[numtag](https://huggingface.co/spaces/TigreGotico/numtag)、[chronologia](https://huggingface.co/spaces/TigreGotico/chronologia)、[orthography2ipa](https://huggingface.co/spaces/TigreGotico/orthography2ipa)。
