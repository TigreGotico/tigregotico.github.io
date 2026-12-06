---
title: "chronologia：从“下周五三点”到6600万年前"
description: "语音助手必须把“daqui a duas semanas”或“von Juni bis August”这样的说法转换成日历上的一段时间。chronologia 用一个引擎、各语言的数据、18 种历法和没有年份上限的日期来完成这件事。本文介绍为什么这样做、怎样做，以及你能用它构建什么。"
date: 2026-11-19
lang: zh
updated: 2026-12-02
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "chronologia"
  - "NLP"
  - "dates"
  - "calendars"
  - "OVOS"
draft: false
---

对语音助手说这四句话：

- "The meeting is on the second of May."（会议在 5 月 2 日。）
- "Daqui a duas semanas."（两周后。）
- "Tenho uma reunião às três e meia."（我三点半有个会。）
- "Von Juni bis August."（从 6 月到 8 月。）

每一句都指向日历上的某个时间。语音助手必须先找到这个时间，才能设置提醒、回答“那是哪一天？”，或查询那天的天气。假设现在是 2026 年 11 月 27 日 10:00：

| 句子 | 含义 |
| :--- | :--- |
| the meeting is on the second of may | 2027 年 5 月 2 日 |
| daqui a duas semanas | 2026 年 12 月 11 日 10:00 |
| tenho uma reunião às três e meia | 今天 15:30 |
| von Juni bis August | 2027 年 6 月 1 日至 9 月 1 日 |

这些说法并不罕见。每种语言里，人们每天都在这样说话。

## 一个引擎，适用所有语言

读取日期的常见做法是为每种语言手写一套规则循环。对一种语言来说这行得通。语言一多，同一条规则要在每个循环里重写一遍，每份副本都有自己的错误：在葡萄牙语里修好的问题，对德语毫无帮助。

[**chronologia**](https://github.com/TigreGotico/chronologia) 只有一个引擎，它读取每种语言的数据。在引擎里修一次，所有语言都受益。日期中的数字，比如“daqui a duas semanas”里的“duas”，来自 [numtag](/blog/2026-11-16-numtag-find-every-number-in-a-text)，也就是上一篇文章介绍的数字读取器。

```bash
uv pip install --prerelease=allow chronologia
```

```python
import datetime as dt
from chronologia import extract_timespan

anchor = dt.datetime(2026, 11, 27, 10, 0)
r = extract_timespan("tenho uma reunião às três e meia", "pt-PT", anchor)
# start 2026-11-27 15:30, end 15:31, remainder 'tenho uma reunião'
```

本文所有输出都来自 chronologia 0.48.2a2，并使用上述锚点时间。

## 一个短语指向一段时间

简单的读取器只返回一个时刻。但“六月”不是一个时刻，而是一个月。“下午 3 点”是一分钟。“1990 年代”是十年。如果读取器对“六月”只返回一个时刻，调用方就无法判断它指的是 6 月的第一秒，还是整个月。

chronologia 返回的是**半开区间**，`[start, end)`。区间的宽度就是不确定程度。“Às três e meia”只有一分钟宽。“Von Juni bis August”从 6 月 1 日开始，到 9 月 1 日结束，所以包含整个 8 月。区间的分辨率可以从宽度直接得出，因此不会有单独的标签与数值相互矛盾。

不属于日期的文本作为**剩余部分**返回。“The meeting is on the second of may”会得到一个区间，以及剩余部分“the meeting is”。技能可以把剩余部分用作提醒的标题。

## 没有年份上限的日期

Python 的 `datetime` 只支持公元 1 年到 9999 年。做日历应用足够了，但无法表示“侏罗纪”或“6600 万年前”。chronologia 有自己的日期类型 `AstroDate`。它的行为像 `datetime`，但没有年份上限。它使用天文纪年，其中公元前 1 年是 0 年。

```python
extract_timespan("66 million years ago", "en", anchor)
# start year -65998050, end year -64998050: a span one million years wide
```

这个区间宽 100 万年。当区间太宽、`timedelta` 装不下时（约 274 万年），chronologia 会改为返回 `WideDuration`。

## 18 种历法

chronologia 里的每种历法都通过儒略日数（Julian Day Number）进行转换，这是所有历法共用的天数计数。共有 18 种历法，包括希伯来历、伊斯兰历（民用历和乌姆库拉历）、中国农历、科普特历、埃塞俄比亚历、巴哈伊历、法国共和历和玛雅长纪历。

```python
from datetime import date
from chronologia import CALENDARS

CALENDARS["hebrew"].from_astro(date(2026, 11, 27))       # 5787-09-17
CALENDARS["umm_al_qura"].from_astro(date(2026, 11, 27))  # 1448-06-17

extract_timespan("the 15th of Ramadan 1446", "en", anchor)
# 2025-03-15
```

每个区间还带有一个**依据**（basis）：精确、查表、重建或预测。伊斯兰历的月份从人们看到新月时开始，未来的日期无法精确给出。chronologia 把它表示为两天宽的区间，依据为 `predicted`。公元前 44 年 3 月的望日（Ides of March），按外推儒略历计算，对应格里高利历的 3 月 13 日。

## 不只是词，还有语法

在印地语中，कल 既表示“昨天”，也表示“明天”。词表无法判断是哪一个，由动词决定：

```python
extract_timespan("कल की दावत कैसी थी", "hi", anchor)       # 2026-11-26
extract_timespan("कल की दावत में आना ज़रूर", "hi", anchor)  # 2026-11-28
```

第一句中，动词 थी 是 होना（“是”）的过去式，所以 कल 是昨天。第二句中，आना 是祈使式，所以 कल 是明天。如果没有动词，或者两种时态的动词都有，chronologia 不会猜测，而是不返回日期，因为一位印地语母语者指出，单独的这个词取决于上下文。过去式和将来式的动词列表是数据文件，不是代码。

## 语言即数据

chronologia 中的大多数语言就是一个 JSON 文件、若干词表和一套标准测试集。少数语言，比如印地语，还在引擎里有一个小的 Python 钩子，用来处理数据格式无法表达的规则。仓库里有 62 个语言区域文件夹，其中没有 Python 代码。日期中的数字（“duas semanas”“vinte e sete”）来自 [numtag](https://github.com/TigreGotico/numtag)，它能读取多种语言的数字。

难点案例都写成了裁定。例如，13:04 说“in two hours”是 15:04，把它舍入到 15:00 是缺陷。“Next”指严格晚于现在的第一次出现。只有月份没有日期的说法（“in March”），如果现在正处在该月，就指本月；如果该月已经结束，就指明年的该月；否则指今年的该月。

## 说出日期

读取器旁边还有一个写出器。对于葡萄牙语，`chronologia.spoken` 可以按欧洲或巴西的规范，把日期或钟点写成文字：

```python
from chronologia.spoken import spoken_date
spoken_date("pt-BR", day=27, month=11, year=2026, weekday=4)
# 'sexta-feira vinte e sete de novembro de dois mil e vinte e seis'
```

当语音朗读葡萄牙语日期时，[text2spoken](https://github.com/TigreGotico/text2spoken) 会使用这个写出器。

## 与其他日期库对比

我们把 chronologia 0.55.8a1 与三个读取日期的 Python 包做了比较：
[dateparser](https://pypi.org/project/dateparser/) 1.5.1、
[parsedatetime](https://pypi.org/project/parsedatetime/) 2.6 和
[dateutil](https://pypi.org/project/python-dateutil/) 4.0.0。测试集包含 12 种语言的 15,145 个句子，涵盖星期、一天中的时段、钟点、节日、两段式日期、屈折变化的形式，以及只是看起来像日期的常见词。每个句子由一个模型编写，再由另一个模型检查。正确的日期由 Python 根据固定的锚点计算得出。句子由语言模型编写，而 chronologia 又是在这些句子上调优的，所以这是一个回归测试集，不是留出数据。测试集对 chronologia 有利。

这几个包做的事情并不相同：

| 包 | 输入 | 输出 | 位置 |
| :--- | :--- | :--- | :--- |
| chronologia `extract_timespans` | 一个句子 | 每个日期，以区间表示 | 有 |
| dateparser `search_dates` | 一个句子 | 每个匹配项，以时刻表示 | 仅文本 |
| parsedatetime `nlp` | 一个句子 | 每个匹配项，以时刻表示 | 有 |
| dateutil `parse(fuzzy=True)` | 一个句子 | 一个时刻 | 无 |

dateutil 只能读取英文的月份和星期名称，所以测试没有运行它。测试把整个句子交给每个包，并检查它读到的第一个日期：

<picture>
  <source srcset="/blog/chronologia/thirdparty-sentence-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/chronologia/thirdparty-sentence-light.svg" alt="柱状图：正确读出日期的句子所占比例。chronologia：pt-PT 0.98，pt-BR 0.97，es-CO 0.88，fr 0.99，it 0.92，de 0.92，nl 0.97，da 0.86，hi 0.80，bn 0.80，kab 0.60，mwr 0.49。dateparser：0.18 到 0.36，不支持 kab 和 mwr。parsedatetime：在 pt-PT、pt-BR、es-CO、fr、de 和 nl 中为 0.11 到 0.45。" width="900" loading="lazy">
</picture>

在八种欧洲语言中，chronologia 能正确读出 86% 到 99% 的日期，dateparser 为 24% 到 36%，parsedatetime 为 11% 到 45%。在印地语和孟加拉语中，chronologia 读对 80%，dateparser 分别为 25% 和 18%。对于卡拜尔语和马尔瓦里语，chronologia 是唯一支持的包。它读对了 60% 的卡拜尔语句子和 49% 的马尔瓦里语句子。

另一面同样重要：日期读取器不能在没有日期的地方找出日期。“Verão”是“夏天”，但在“eles verão o filme”中它是动词，意思是“他们将看”。单独的一个数字通常也不是日期中的“日”。

<picture>
  <source srcset="/blog/chronologia/thirdparty-false-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/chronologia/thirdparty-false-light.svg" alt="柱状图：在没有日期的句子中，包给出了日期的句子所占比例，越低越好。chronologia：pt-PT 0.05，pt-BR 0.03，es-CO 0.30，fr 0.28，it 0.03，de 0.02，nl 0.06，da 0.15，hi 0.05，bn 0.01，kab 0.03，mwr 0.02。dateparser：pt-PT 0.14，pt-BR 0.08，es-CO 0.56，fr 0.60，it 0.00，de 0.69，nl 0.16，da 0.47，hi 0.39，bn 0.24。parsedatetime：pt-PT 0.08，pt-BR 0.03，es-CO 0.26，fr 0.29，de 0.42，nl 0.28。" width="900" loading="lazy">
</picture>

在这一项上，chronologia 在大多数语言中给出的错误日期最少，但并非在所有语言中都是如此。在意大利语中它是 3%，dateparser 是 0%。在西班牙语中它是 30%，parsedatetime 是 26%。西班牙语（30%）和法语（28%）也是它错误率最高的两种语言。这些句子大多是我们故意设置的陷阱，但每一个都是真实的缺陷。

chronologia 也是最慢的：在笔记本电脑的单个核心上，每个句子约 12 毫秒，而 dateparser 是 1.6 毫秒，parsedatetime 是 0.2 毫秒。它按语法把句子中的每个日期都读成区间。对于语音命令，12 毫秒很小。但如果要处理数百万行日期格式固定的日志，更简单的解析器会更快。

### 与标准库对比

Python 的 `datetime` 只支持公元 1 年到 9999 年：

| 输入 | `datetime` | chronologia |
| :--- | :--- | :--- |
| the year 10000 | `date(10000, 1, 1)`：ValueError | +010000-01-01 |
| the year 0 | `date(0, 1, 1)`：ValueError | 0000-01-01 |
| "44 a.C."（公元前 44 年） | 不支持 1 年以前 | -43 年，按天文纪年 |
| "27 de junho de 2017" | `strptime(..., "%d de %B de %Y")`：在默认区域设置下 ValueError | 2017 年 6 月 27 日 |
| "amanhã às cinco da tarde" | `fromisoformat`：ValueError | 2017-06-28 17:00 |

## 它有多确定？

每个读取结果都带有 `confidence`（置信度）。语音助手用它来决定是直接按日期行动，还是先询问：“明天 15:00，对吗？”。这个分数是排序值，不是概率，chronologia 导出了两个阈值：`medium` 和 `high`：

```python
from datetime import datetime
from chronologia.extract import extract_candidates
from chronologia.extract.confidence import SETTINGS

print(SETTINGS)
# {'low': 0.0, 'medium': 0.4846, 'high': 0.7572}

now = datetime(2026, 12, 1, 10, 0)
for text, lang in [("le 14 juillet", "fr"), ("in two weeks", "en"), ("next summer", "en")]:
    best = extract_candidates(text, lang, now)[0]
    print(text, best.construction, round(best.confidence, 3))
# le 14 juillet holiday_ref 0.845
# in two weeks relative_offset 0.776
# next summer season_ref 0.048
```

一个简单的策略是：达到 `high` 时直接行动，介于 `medium` 和 `high` 之间时请用户确认，低于 `medium` 时重新询问。季节的读取结果在基准测试中从未正确过，因为季节从何时开始取决于所用的约定，所以“next summer”得分很低。

一个读取结果的分数从其构式（calendar date、clock time、season 等）的先验值开始。这些先验值来自每种构式在基准测试五分之一的数据行上的实测准确率。我们在另外五分之四（16,198 行）上测量了结果，这部分数据没有用于拟合。此前使用手工设定的先验值时，分数把正确读取排在错误读取之前的能力并不比随机好：AUROC 为 0.508。现在 AUROC 是 0.789。在测量的 12 种语言中，它都有所提高，其中 11 种语言的提高具有显著性。孟加拉语的分数原本就排序良好，提高的 0.06 不显著。

<picture>
  <source srcset="/blog/chronologia-confidence/risk-coverage-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/chronologia-confidence/risk-coverage-light.svg" alt="全部 11,312 个测试读取结果的风险与覆盖率关系。修复前，风险在 0.07 和 0.24 之间起伏，覆盖率下降时风险并不下降。修复后，覆盖率 20% 时风险为 0.04，50% 时为 0.05，80% 时为 0.08，两条曲线在完整覆盖率下都交汇于 0.15。" width="900" loading="lazy">
</picture>

这条曲线按置信度对读取结果排序，保留得分最高的一部分，并统计其中错误的比例。在得分最高的一半中，5.2% 是错误的，而此前是 16.5%。在 `high` 阈值下，保留的读取结果中有 96.2% 是正确的，并且 `high` 保留了五分之一的读取结果，此前是十二分之一。印地语（87.6%）和卡拜尔语（88.3%）在 `high` 阈值下仍低于 90% 的目标。“until Christmas”的读取结果在高分时仍然是错的：错误出在读取本身，而不是分数。这个基准是一个回归测试集，句子大多由模型编写，所以真实文本可能给出不同的数字。

## 你可以用它构建什么

- **语音助手技能。** OpenVoiceOS 的日期时间、提醒和天气技能使用 chronologia 来读取请求中的日期和时间。
- **日历工具。** 把日期转换成希伯来历或伊斯兰历，查找某个节日的格里高利历日期，或并排显示一个日期在两种历法中的写法。
- **历史与科学。** 读取文本中的“侏罗纪”“公元前 44 年”或“6600 万年前”，得到可以排序、并能与现代日期比较的区间。
- **语音输出。** 为葡萄牙语语音提供任意日期的正确句子。

## 它在哪里会失败

最大的未解决缺陷是在没有日期的文本中给出错误日期。常见词也可能同时是时间词。“I had a bad fall”会得到 9 月到 12 月，因为“fall”也有“秋天”的意思。“May I come in”会得到 5 月。

## 试一试

[chronologia Space](https://huggingface.co/spaces/TigreGotico/chronologia) 用 Pyodide 在浏览器中运行这个包。文本不会发送到服务器。
