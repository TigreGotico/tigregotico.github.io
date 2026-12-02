---
title: "linguatag：用户要的是哪种语言？"
description: "pt_br、pt-BR 和 por-BR 是同一种语言。iw 是希伯来语。单独的 'pt' 必须对应一个国家。而波尔图的声音与里斯本的声音并不相同。linguatag 可以读取、标准化和匹配语言标签，并用私有使用子标签把方言细分到一座城市。"
date: 2026-11-24
lang: zh
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "linguatag"
  - "BCP 47"
  - "dialects"
  - "NLP"
draft: false
---

为多种语言的用户提供服务的程序，到处都会遇到同一个问题。
用户请求一种语言。你手里有一组资源：语音、翻译模型、
词表、键盘布局。哪一个是最佳匹配，还是根本没有匹配项？

这个问题看起来很简单，似乎一次简短的字符串检查就能回答。其实不然。

## 五种出错的方式

**同一个标签有多种写法。** `pt_br`、`PT-br` 和 `pt-BR` 是同一个标签。
使用三字母代码的 `por-BR` 也是。

**有些代码变了。** `iw` 是希伯来语的旧代码，`in` 是印度尼西亚语的旧代码，`mo`
是摩尔多瓦语的旧代码，而摩尔多瓦语就是罗马尼亚语。旧数据仍在使用它们。

**单独的标签必须对应一个国家。** 请求 `pt` 的用户会得到来自某一个地方的声音。
是哪个地方？

**前缀不等于语族。** 判断阿拉伯语的常见做法是 `tag.startswith("ar")`。它
会漏掉黎凡特阿拉伯语（`apc`）、美索不达米亚阿拉伯语（`acm`）和突尼斯阿拉伯语（`aeb`），
却会接受马普切语（`arn`）、阿拉贡语（`arg`）和阿拉贝拉语（`arl`），而它们并不是阿拉伯语。

**国家不等于方言。** `pt-PT` 涵盖里斯本、波尔图、亚速尔群岛和马德拉。
它们听起来各不相同。标准里没有表示城市的代码。

[**linguatag**](https://github.com/TigreGotico/linguatag) 用数据而不是字符串技巧来解决这些问题。

```bash
uv pip install --prerelease=allow linguatag
```

下面所有输出均来自 linguatag 0.13.5a1。

## 每个标签只有一种形式

```python
from linguatag import standardize_lang

standardize_lang("pt_br")   # 'pt-BR'
standardize_lang("por-BR")  # 'pt-BR'
standardize_lang("iw")      # 'he'
standardize_lang("mo")      # 'ro'
standardize_lang("sh")      # 'sr-Latn'
```

这些规则来自 IANA 语言子标签注册表和 CLDR（Unicode 区域数据）。
linguatag 把两者都打包在库中，因此不需要网络，也没有
依赖项。

## 单独的标签与最接近的匹配

单独的标签会得到默认地区和可能的文字：

```python
from linguatag import with_default_region, likely_script

with_default_region("pt")  # 'pt-PT'
with_default_region("en")  # 'en-GB'
likely_script("zh-TW")     # 'Hant'
```

linguatag 给单独的标签指定该语言的发源地，且该语言在那里仍在使用：
`pt` 是葡萄牙，`en` 是英国。这是一种选择，而不是标准。
[langcodes](https://pypi.org/project/langcodes/) 是最知名的 Python 标签库，
它做了另一种选择：`pt` 是巴西，`en` 是美国。两者都
合理。程序必须清楚自己得到的是哪一种。

要挑选资源，可以在你的列表中请求最接近的标签：

```python
from linguatag import closest_lang

closest_lang("pt-AO", ["pt-BR", "pt-PT"])                # 'pt-PT'
closest_lang("zh-HK-HiuMaanNeural", ["zh-CN", "zh-HK"])  # 'zh-HK'
closest_lang("de", ["fr", "it"])                         # None
```

安哥拉葡萄牙语遵循欧洲规范，因此得到 `pt-PT` 的声音。标签后面的语音
名称会被忽略。当没有足够接近的项时，答案是 `None`，而不是
错误的语言。

## 阿拉伯语是一个语族

阿拉伯语是一种宏语言：一个名称涵盖约 30 种语言，从摩洛哥阿拉伯语到
海湾阿拉伯语。ISO 639-3 列出了它的成员，linguatag 读取这份列表：

```python
from linguatag import is_arabic_variety

[is_arabic_variety(t) for t in ["apc", "acm", "aeb", "arz"]]  # [True, True, True, True]
[is_arabic_variety(t) for t in ["arn", "arg", "arl"]]         # [False, False, False]
```

## 用私有使用标签表示方言

语言标签标准 BCP 47 只到国家为止。对于更细的层级，它
提供了私有使用子标签 `-x-`：`x` 之后的任何内容都由你自己定义。大多数
库会忽略它。

linguatag 赋予这些子标签含义。它带有一棵包含 189 种方言（lect）的树，
来自我们的音素化工具
[orthography2ipa](https://github.com/TigreGotico/orthography2ipa) 的语言规范。每个 lect
都有一个父节点：

```python
from linguatag import parent, ancestors, family

parent("pt-PT-x-porto")         # 'pt-PT-x-minho'
ancestors("pt-PT-x-porto")[:3]  # ['pt-PT-x-minho', 'pt-PT', 'pt-PT-x-medieval']
family("pt-PT-x-porto")         # 'Indo-European > Italic > Romance > Ibero-Romance'
ancestors("ars-SA-x-qassim")[:2]  # ['ars-SA', 'ar-x-peninsul']
```

波尔图话属于葡萄牙北部的米尼奥（Minho）语组，隶属于欧洲
葡萄牙语，后者源自中世纪葡萄牙语。盖西姆话属于沙特阿拉伯的内志
阿拉伯语（`ars-SA`），后者是一种半岛阿拉伯语。

这棵树使方言匹配成为可能。假设你有五个葡萄牙语声音：

```python
voices = ["pt-PT", "pt-BR", "pt-PT-x-porto", "pt-PT-x-lisbon", "pt-PT-x-acores"]
```

一位来自布拉加的用户请求自己的口音。没有布拉加的声音。哪个声音
最接近？这取决于用户想要什么，所以 linguatag 让你来指定：

```python
closest_lang("pt-PT-x-braga", voices)                     # 'pt-PT'
closest_lang("pt-PT-x-braga", voices, lects="dialect")    # 'pt-PT-x-porto'
closest_lang("pt-PT-x-braga", voices, lects="standard")   # 'pt-PT'
```

使用 `lects="dialect"` 时，最近的方言胜出：布拉加和波尔图都属于
米尼奥语组，在树中相距两步。使用 `lects="standard"` 时，标准
语言胜出。不带该参数时，私有使用部分没有权重，这与
标准一致。

标签还可能带有树中不存在的部分，例如说话人的名字。linguatag 随后
从末尾起每次去掉一个子标签，就像 RFC 4647 的查找
方法那样：

```python
from linguatag import lookup_tags

lookup_tags("pt-PT-x-porto-miro")
# ['pt-PT-x-porto-miro', 'pt-PT-x-porto', 'pt-PT', 'pt']
closest_lang("pt-PT-x-porto-miro", voices, lects="standard")  # 'pt-PT-x-porto'
```

因此你可以随意精确地命名一个资源：语言、国家、
方言、城市、说话人。请求仍然能找到现有的最近资源。

同样的标签在我们的各个库中通用。orthography2ipa 有
`pt-PT-x-porto` 的发音规则，并且可以据此训练声音。文本工具可以请求里斯本
拼写惯例。它们都以相同的方式读取标签。

## linguatag 与 langcodes

langcodes 很好，在常见情况下两个库的结果一致。我们用有出处的案例
对两者做了测试（IANA 注册表、CLDR 和 ISO 639-3 宏语言
表）：

| 任务 | linguatag 0.13.1a1 | langcodes 3.5.1 | `startswith("ar")` |
| :--- | ---: | ---: | ---: |
| 标准化 `pt_br`、`iw`、`in`、`mo`、`sh` | 5/5 | 5/5 | — |
| `zh-TW` 匹配 `zh-Hant` | 是 | 是 | — |
| 是否为阿拉伯语？7 个案例 | 7/7 | 6/7 | 1/7 |

langcodes 把美索不达米亚阿拉伯语（`acm`）与阿拉伯语的距离定为 64，超过了它自己
25 的匹配上限。因此它不会把伊拉克用户与阿拉伯语资源匹配起来。

差别在于方言。langcodes 与标准一样，不给 `-x-` 子标签赋予含义。
linguatag 则赋予了含义。

## 尚未完成的部分

- **这棵树的大部分还很单薄。** 许多 lect 只有一个父节点，没有更细的分组。
  例如亚速尔群岛还没有归到同一个亚速尔节点之下，因此
  `pt-PT-x-sao-miguel` 不会优先匹配 `pt-PT-x-acores`。
- **lect 的名称是我们自己定的。** 私有使用子标签不是注册表。其他
  程序可以把 `-x-porto` 用于别的含义。
- **默认地区是一种选择。** 如果你的用户期望 `pt` 指巴西，请明确给出
  地区。

## 获取

- [GitHub 上的 linguatag](https://github.com/TigreGotico/linguatag)，附
  [文档](https://github.com/TigreGotico/linguatag/tree/dev/docs)
- [在浏览器中试用](https://huggingface.co/spaces/TigreGotico/linguatag)
