---
title: "翻译成巴兰克尼奥语和米兰达语"
description: "葡萄牙的两种小语种几乎没有可用于训练翻译模型的文本。pt2barranquenho 和 pt2mirandese 用带有来源出处的规则从葡萄牙语翻译，并且可以在浏览器中运行，无需服务器。"
date: 2026-11-06
lang: zh
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Barranquenho"
  - "Mirandese"
  - "machine translation"
  - "low-resource languages"
draft: false
---

除葡萄牙语之外，葡萄牙还有两种语言，而且规模都很小。

**巴兰克尼奥语**（Barranquenho）是巴兰库什（Barrancos）镇的语言，该镇约有 1,500 人，位于与西班牙的边境上。它以葡萄牙语为基础，带有安达卢西亚和埃斯特雷马杜拉西班牙语的特征。葡萄牙在 2021 年将其认定为文化遗产，而它的第一部正字法规范、语法书和词典直到 2025 年才出现。

**米兰达语**（Mirandese，*lhéngua mirandesa*）是东北部米兰达地区（Terra de Miranda）的一种阿斯图里亚斯-莱昂语。它的使用者不到 4,000 人，在当地与葡萄牙语同为官方语言。

翻译模型从平行文本中学习：大量句子及其译文。巴兰克尼奥语没有任何平行语料库。米兰达语则有一些维基百科文本、一个神经网络系统（MADLAD-400 3B，这是谷歌的一个 30 亿参数模型，维基媒体的翻译服务使用它），以及一个较早的、用 JavaScript 编写的基于规则的工具。Apertium 是面向小语种的常用规则翻译平台，但它没有这两种语言的语言对。我们搜索了 GitHub、Hugging Face 和整个网络，没有找到其他翻译成巴兰克尼奥语的翻译器，因此据我们所知，`pt2barranquenho` 是第一个。

我们之前编写了 [g2p_barranquenho](https://github.com/TigreGotico/g2p_barranquenho)，这是针对该语言的发音模型。这两个翻译器是下一步：它们负责写出文本。

## 它们能做什么

```bash
uv pip install pt2barranquenho pt2mirandese
```

```python
from pt2barranquenho import translate as to_barranquenho
from pt2mirandese import translate as to_mirandese

to_barranquenho("Ontem fomos à feira e comprámos três quilos de feijão.")
# 'Onten fomu à fêra i compramu trêh quilu de fejãu.'

to_mirandese("Ela foi com o irmão para a escola e começou a escrever um poema.")
# 'Eilha fui cul armano pa la scola i ampeçou a screbir un poema.'
```

同样的葡萄牙语句子，翻译成两种语言（pt2barranquenho 0.1.1a4，pt2mirandese 0.0.1a2）：

| 葡萄牙语 | 巴兰克尼奥语 | 米兰达语 |
| :--- | :--- | :--- |
| A minha mãe disse-me que o leite estava frio. | A minha mãi me dissi que a lêti ehtaba friu. | La mie mai dixo-me que l lheite staba friu. |
| O livro do meu pai está na mesa. | U libru du mê pai ehtá na mesa. | L lhibro de l miu pai stá na mesa. |
| As meninas brincavam. | Ah menina brincabon. | Las ninas gaiában. |
| Ele disse que não. | Eli dissi que nãu. | El dixo que nó. |
| Lisboa é a capital de Portugal. | Lihboa é a capitá de Portugá. | Lisboua ye la capital de Pertual. |

这两种语言的演变方向不同。巴兰克尼奥语把辅音前的 *s* 变成 *h*（*Lihboa*），在重读元音之后省略词尾的 *-l* 或 *-r*（*capitá*），并把代词放到动词之前（*me dissi*）。它的 *leite* 是阴性，即 *a lêti*，因为性别遵循西班牙语的 *la leche*。米兰达语在传统词汇中写 *lh-*（*lhibro*、*lheite*），使用自己的冠词（*l*、*la*），也有自己的词：用 *gaiar* 表示“玩耍”。

两个翻译器都会原样保留 `{name}` 这样的模板占位符，因此可以用来转换应用程序的消息文件：

```python
to_mirandese("Olá {name}, o alarme está ligado.")
# 'Oulá {name}, l'alarme stá ligado.'
```

## 巴兰克尼奥语：来自两本书的规则

没有语料库，唯一的资料来源就是 2025 年出版、由évora大学发布的两本参考书：*Convenção Ortográfica do Barranquenho* 和 *Gramática Básica de Barranquenho*，作者为 M. F. Gonçalves、M. V. Navas 和 V. M. D. Correia。

`pt2barranquenho` 中的每条规则都注明了它所依据的书中章节。一张表格引用该章节及页码，如果规则与引文不一致，测试就会失败。当两本书互相矛盾时，以 Convenção 为准，仓库中列出了每一处这样的情况。

这些规则涵盖拼写（*viva* → *biba*）、词尾元音（*tempo* → *tempu*）、咝音、动词词尾（*-ava* → *-aba*）、代词的位置、迂回结构、物主词和封闭词类。有些规则属于语法，而非拼写。巴兰克尼奥语中，有些动词会带一个代词，而葡萄牙语中不用：

```python
to_barranquenho("O meu avô já morreu.")
# 'U mê abô já se morreu.'
```

有些名词像西班牙语那样换成另一种性：*as laranjeiras* → *uh laranjêru*。还有 13 个名词是完全不同的词：*cócegas* → *cohquilha*，*javali* → *jabardu*。

## 米兰达语：规则、词表和一位母语者

米兰达语的文本较多，因此它的翻译器使用三层结构。每个词会交给第一个收录它的层来处理。

1. **母语者的更正**优先于一切。其中一些是假朋友。葡萄牙语的 *brincar*（“玩耍”）在米兰达语中是 *gaiar*，因为米兰达语的 *brincar* 意为“跳”。葡萄牙语的 *bolo*（“蛋糕”）在米兰达语中是 *bolho*，因为米兰达语的 *bolo* 意为“飞行”。
2. <strong>词表。</strong>先是 1999 年正字法规范中列出的 1,699 个词，然后是从 113,253 行平行语料中学到的 10,098 个词，这些语料主要来自维基百科。当写法不一致时（如 *lhéngua* 和 *léngua*），取最常见的形式，但规范中的形式优先于语料中的形式。
3. **拼写规则**处理其余的词：*v* → *b*、*-ção* → *-çon*、*es-* → *s-*，以及规范中的动词词尾。

有些规则会查看一个词周围的词。*Não* 在动词之前是 *nun*，在停顿之前是 *nó*：*el dixo que nó*。

## 效果如何？

chrF2 衡量译文与参考译文共有多少字符序列，取值从 0 到 100。原样照抄葡萄牙语作为基线。

巴兰克尼奥语：

| 测试集 | 行数 | 照抄葡萄牙语 | pt2barranquenho |
| :--- | ---: | ---: | ---: |
| Convenção 自带的示例文本 | 8 | 59,1 | 94,8 |
| 两本书中的例句（规则即来源于此） | 321 | 40,3 | 85,1 |
| 来自其他来源、已按 2025 年规范重新拼写的句子 | 34 | 34,2 | 61,7 |

第一组是检验连续文本的最佳测试：规则不是根据它写的。第三组是来自较早资料的未见过的口语。它很难，因为这些说话者的词汇和语法与书中不同。

米兰达语，与 MADLAD-400 对比：

| 测试集 | 行数 | 照抄葡萄牙语 | MADLAD-400 3B | 仅规则 | pt2mirandese |
| :--- | ---: | ---: | ---: | ---: | ---: |
| 维基媒体译文（测试划分） | 1.489 | 62,4 | 89,0 | 87,2 | 94,8 |
| Tatoeba，日常句子 | 35 | 35,1 | 48,0 | 49,9 | 63,5 |

“仅规则”会关闭词表。对于未见过的文本，这才是真实的得分，因为词表是从所有平行文本（包括测试集）中学习的。在百科类文本上，仅用规则就接近 30 亿参数的模型。在日常句子上，规则的表现更好。加上词表后，pt2mirandese 是一个 368 KB 的 Python wheel 包，可在任何 CPU 上运行，而 MADLAD 需要约 5 GB。

## 你可以用它们做什么

- <strong>在浏览器中试用。</strong>两者在 Hugging Face 上都有演示：[pt2barranquenho](https://huggingface.co/spaces/TigreGotico/pt2barranquenho) 和 [pt2mirandese](https://huggingface.co/spaces/TigreGotico/pt2mirandese)。页面通过 Pyodide 加载该软件包，因此规则在你的浏览器中运行，没有服务器能看到你的文本。
- <strong>翻译应用程序。</strong>把葡萄牙语的消息文件交给它。占位符保持不变，再由母语者修改草稿，这比从零开始翻译更快。
- <strong>生成训练数据。</strong>米兰达语翻译器的部分用途是为之后的神经模型生成合成平行文本。
- **从其他语言翻译。**[linguonnx](https://github.com/TigreGotico/linguonnx) 通过 pt2mirandese 把葡萄牙语转成米兰达语，因此英语可以经由葡萄牙语到达米兰达语。

## 它们做不到什么

- <strong>没有母语者审阅过巴兰克尼奥语的输出。</strong>它的规则只来自那两本书。
- <strong>未见过的日常文本仍然很难。</strong>巴兰克尼奥语在外部句子上的得分是 61,7，而米兰达语会漏掉日常词汇，例如 *pele*（“皮肤”）对应的 *teç*，以及习语。
- <strong>米兰达语的性转换并不完整。</strong>当词表改变了名词的性时，冠词并不总是随之改变。
- <strong>只能单向。</strong>两者都只能从欧洲葡萄牙语翻译过来，不能反向翻译。

## 获取

- [GitHub 上的 pt2barranquenho](https://github.com/TigreGotico/pt2barranquenho) 和 [PyPI 上的 pt2barranquenho](https://pypi.org/project/pt2barranquenho/)
- [GitHub 上的 pt2mirandese](https://github.com/TigreGotico/pt2mirandese) 和 [PyPI 上的 pt2mirandese](https://pypi.org/project/pt2mirandese/)
