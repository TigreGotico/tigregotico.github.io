---
title: "标签不只是语言：linguatag 中的地区与宏语言"
description: "ar-EG、zh-HK、mwr 这类语言标签里藏着选择：埃及的阿拉伯语指哪种语言？宏语言又代表哪个成员？linguatag 把地区和宏语言当作数据，从 CLDR、Glottolog 和 IANA 读取。在对 13,888 个标签的扫描中，有 25 个从宏语言改为该地区多数人使用的语言变体。"
date: 2026-12-02
lang: zh
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Language Tags"
  - "NLP"
  - "Multilingual"
  - "FOSS"
  - "Python"
draft: false
---

## 标签不只是语言：linguatag 中的地区与宏语言

语音系统拿到一个语言标签，就必须据此行动。语音选择器、音素转换器和文本规范化器都在问同一个问题：这是哪种语言？像 `ar-EG` 这样的标签看起来很简单，表示埃及的阿拉伯语。但查找表里的"阿拉伯语"指的是现代标准阿拉伯语，而开罗人说的是埃及阿拉伯语。如果查找表分不清两者，系统就会选错数据，而且不会有任何报错。

[linguatag](https://github.com/TigreGotico/linguatag) 是一个小型 Python 语言知识库，提供标签解析、谱系、地区和语言间距离等功能。本文介绍其中三组修复。它们针对同一个薄弱点：标签指的是一个群组，而数据里记录的是其中的成员。

### 为什么：宏语言是一个群组，不是一种语言

ISO 639 中有宏语言。`ar`（阿拉伯语）、`zh`（中文）、`ms`（马来语）和 `sq`（阿尔巴尼亚语）各自涵盖若干种具体语言。例如 `zh` 涵盖普通话（`cmn`）、粤语（`yue`）等。由此产生三个问题。

1. **成员没有数据。** `cmn` 是普通话，但以 `zh` 为键的谱系表里没有 `cmn` 这一行。该成员得不到语系，也得不到祖先语言。
2. **地区决定成员。** `zh-HK` 表示香港的中文。香港大多数人说粤语，而不是普通话。把 `zh-HK` 读成普通话的表，对他们来说是错的。
3. **宏语言与其成员永远对不上。** `mwr` 是马尔瓦里语，`rwr` 是它的成员之一。如果匹配器需要 `mwr` 的语音，而手头恰好有 `rwr` 的语音，就应该接受。简单的代码比较做不到这一点。

### 怎么做：三条规则，全部来自数据

**没有节点的成员读取其宏语言。** 如果一个标签没有谱系节点，linguatag 会按 CLDR 的宏语言规则对它折叠，并读取折叠后的节点。这样标签 `cmn` 就有了语系。扫描覆盖了 IANA 注册表中全部 8,276 个语言子标签，其中 35 个发生变化，全部是从无谱系变为其宏语言的节点，而已有节点的标签没有任何一个被改动（linguatag 提交 `f254e0a`，PR 211）。

```python
>>> import linguatag
>>> linguatag.family("cmn")
'Sino-Tibetan > Sinitic'
>>> linguatag.standardize_lang("cmn", macro=True)
'zh'
>>> linguatag.standardize_lang("yue", macro=True)
'yue'
```

最后一行是有意为之。CLDR 不会把 `yue` 折叠进 `zh`，linguatag 也不这样做。

**地区读取其多数人使用的成员。** 当宏语言带有一个本身没有节点的地区时，linguatag 会读取 CLDR 的地区数据。如果某个成员语言在该地区占 50% 或更多，标签就读取该成员。这个门槛可以防止小众语言占用标签：CLDR 给出的内志阿拉伯语在沙特阿拉伯的占比是 3%，所以 `ar-SA` 仍然是现代标准阿拉伯语。CLDR 涵盖 258 个地区，数据文件列出了其中 59 个地区的成员占比，而其中 19 个地区有成员达到 50% 或更多（提交 `02698ff`，PR 199）。

```python
>>> linguatag.catalog_ids("ar-EG")
{'glottolog_code': 'egyp1253', 'wikidata_qid': 'Q29919'}
>>> linguatag.catalog_ids("ar-MA")
{'glottolog_code': 'moro1292', 'wikidata_qid': 'Q56426'}
>>> linguatag.catalog_ids("ar-SA")
{'glottolog_code': 'stan1318'}
>>> linguatag.catalog_ids("zh-HK")
{'glottolog_code': 'cant1236', 'wikidata_qid': 'Q9186'}
>>> linguatag.catalog_ids("zh-TW")
{'glottolog_code': 'mand1415', 'wikidata_qid': 'Q7850'}
```

`egyp1253` 是埃及阿拉伯语，`moro1292` 是摩洛哥阿拉伯语，`stan1318` 是现代标准阿拉伯语，`cant1236` 是粤语，`mand1415` 是普通话。台湾仍然是普通话，因为 CLDR 没有为它指定成员语言。

这条规则背后的扫描对 13,888 个标签各做了五次查找：每个谱系节点、IANA 的全部 63 种宏语言与每个地区的组合，以及 `zh` 和 `ar` 的三种带文字系统的形式与每个地区的组合。共有 25 个标签发生变化，全部从宏语言改为某个成员语言变体。其中有九个阿拉伯语地区，例如埃及（CLDR 占比 64%）、摩洛哥（87%）、阿尔及利亚（83%）和突尼斯（90%）。香港和澳门改为粤语（占比分别为 90% 和 86%），科索沃改为盖格阿尔巴尼亚语（提交 `02698ff`）。

**宏语言与其成员相互匹配。** 匹配器需要为宏语言指定一个默认成员，而且这个选择必须有出处，不能靠猜。linguatag 维护了一张小表，目前只有一条记录：`mwr` 的默认成员是 `rwr`，依据是 Glottolog 5.4（`marw1260`，Marwari (India) [rwr]）和 SIL 的 ISO 639-3 记录（提交 `d4f53bb`，PR 253）。

```python
>>> linguatag.default_member("mwr")
'rwr'
>>> sorted(linguatag.macrolanguage_members("mwr"))
['dhd', 'mtr', 'mve', 'rwr', 'swv', 'wry']
>>> linguatag.lang_distance("mwr", "rwr")
4
>>> linguatag.closest_lang("mwr", ["dhd", "rwr", "hi"])
'rwr'
```

修改之前，`mwr` 与 `rwr` 的距离是 80，`mwr` 与 `mve` 的距离是 134。修改之后，`mwr` 到 `rwr` 是 4，`mwr` 到 `mve` 是 58。对于 `closest_lang("mwr", ["dhd","rwr","hi"])`，旧的结果是 `dhd`，新的结果是 `rwr`，候选列表的全部 6 种排列顺序都是如此。这次修改不影响其他宏语言对。PR 将 `no`、`sq`、`ms`、`sw`、`fa`、`zh` 和 `ar` 与它们之前的结果做了对照检查（提交 `d4f53bb`）。

### 用途：把地区当作数据，以及快速的首次调用

同样的数据工作还让另一个调用成为公开接口。`region_members` 和 `region_contains` 读取软件包自带的 CLDR 地区包含关系表。处理拉丁美洲西班牙语的软件需要 `419` 下的 52 个地区，过去只能自己维护一份手写列表。

```python
>>> len(linguatag.region_members("419"))
52
>>> linguatag.region_contains("419", "MX")
True
>>> linguatag.region_contains("419", "US")
False
```

这 52 个代码与一份独立的 espeak 西班牙语数据文件中的联合国 M.49 列表一致。该文件还为 es-US 列出了 `US`，但 M.49 和 CLDR 都没有把它归入 `419`，所以测试中将其排除（提交 `3b21add`，PR 252）。

这一切受一条速度规则的约束：两种语言之间的匹配不能从磁盘读取庞大的语言注册表。宏语言查找最初在第一次调用时就这样做了，`dev` 分支上的一个测试发现了这个问题。修复方案是改为读取只有 395 字节的默认成员表。像 `closest_lang("es-MX", ["es", "es-419"])` 这样的首次匹配不再读取注册表，冷启动、宏语言和匹配测试全部通过（PR 中有 1,350 个测试通过，提交 `8de2c8b`，PR 260）。

```python
>>> linguatag.closest_lang("es-MX", ["es", "es-419"])
'es-419'
```

### 能帮上什么

为 `ar-EG` 选择语音的 TTS 前端，会查看埃及阿拉伯语的数据，而不是现代标准阿拉伯语。拥有粤语语音的工具可以为 `zh-HK` 提供服务。以成员代码 `rwr` 登记了马尔瓦里语语音的工具，可以响应对 `mwr` 的请求。需要 `419` 地区列表的软件包，直接向 linguatag 查询即可，不必再维护自己的列表。

本文中的每个数字都来自 linguatag 仓库的某个拉取请求，并标注了对应的提交。示例在 alpha 渠道的 linguatag 0.23.3a1 上运行。该库是自由软件，数据表中列出了各自的来源。
