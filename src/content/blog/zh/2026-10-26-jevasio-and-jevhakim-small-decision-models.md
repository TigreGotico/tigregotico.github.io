---
title: "Jevásio 与 Jevhakim：向小模型提问，得到一个概率"
description: "语音助手或客服台要回答的大多数问题都是选择题。Jevásio（欧洲葡萄牙语）和 Jevhakim（阿拉伯语）只需一次前向传播，就能为每个选项给出校准过的概率，无需解析任何文本。本文介绍我们为什么训练它们、如何训练，以及它们适合做什么。"
date: 2026-10-26
lang: zh
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Jevásio"
  - "Jevhakim"
  - "NLP"
  - "Portuguese"
  - "Arabic"
draft: false
---

里斯本一家商店收到一位顾客的留言：

> Fui cobrado duas vezes pela encomenda 1182. Podem devolver uma das cobranças?

（"订单 1182 我被扣了两次款。你们能退还其中一笔吗？"）

在真人阅读这条消息之前，软件已经为它做了几个小决定。
该交给哪个团队：账单、物流还是退货？今天需要回复吗？
顾客生气了吗？语音助手每天也要多次做同类决定。
用户说"acorda-me às sete"（"七点叫醒我"）。在已安装的五十个意图中，这是哪一个：闹钟、计时器还是提醒？

这些问题都不是开放式的，每个问题的答案都来自固定的集合。它们其实是选择题，但常用的工具却是一个会写文本的聊天模型。

## 向聊天模型提问的问题

把这条商店留言交给聊天式大语言模型，并附上提示"回答 billing、shipping 或 returns"，你会得到一段文本。通常这段文本是 "billing"，有时是 "Billing."，或者 "This looks like a billing issue"，甚至是一段客气的长话。接着你得写一个解析器，从文本里找出答案。你还想知道模型有多大把握，以便让人去复核那些存疑的情况。聊天模型不会告诉你这一点。模型在文本里写出的置信度数字，并不是一种测量。

你还要为生成的词付费。答案中的每个 token 都是对模型的又一次前向计算，而在没有 GPU 的小型设备上，这个代价很高。

## 决策模型

Jared Palmer 的 [Kev](https://github.com/jaredpalmer/kev) 采用了不同的思路。Kev 模型读取一个**状态**（一段文本或一个 JSON 对象）和一组关于它的**类型化问题**：

- `choice`：从多个选项中选一个；
- `score`：有序的等级，例如紧急程度；
- `noul`：是或否。

对每个问题，模型为每个选项返回一个概率，不生成任何文本。一个小型指针头（pointer head）在模型的**一次前向传播**中，针对问题为每个选项打分。这些概率是经过校准的：当模型说 0.9 时，它大约有九成的时候是对的。

Kev-0.8B 在英语上表现很好，但在葡萄牙语和阿拉伯语上不行。面对一个葡萄牙语语音助手的意图，它对 51% 的请求选出了正确意图。在 MASSIVE 数据集的阿拉伯语请求上，正确率为 43.5%。我们需要在最常用的两种语言中拥有同样的工具，于是训练了两个模型：面向欧洲葡萄牙语的 **Jevásio** 和面向阿拉伯语的 **Jevhakim**。

## 我们如何训练

两个模型都从同一个骨干网络 `Qwen/Qwen3.5-0.8B-Base` 出发。骨干网络保持冻结，由一个 LoRA 适配器（Jevásio 有 1130 万个可训练参数）和 Kev 的指针头来学习任务。在冻结模型上训练小型适配器有一个好处：0.8B 模型的训练在一块消费级 GPU 上只需数小时，而不是在集群上花费数天。

真正的工作在数据上。决策模型从有已知答案的问题中学习，而没有人公开发布过欧洲葡萄牙语的类型化问题数据集。不过，有许多带标注的数据集可以转换成问题：

- 意图数据集变成 `choice` 问题："用户提出的是以下哪种请求？"，每个意图对应一个选项。
- 情感数据集变成 `score` 问题。
- 带版块分类的新闻档案变成"这篇文章来自哪个版块？"
- 议会记录变成"这个党派是如何投票的？"
- 葡萄牙语变体数据集变成"这段文本来自葡萄牙还是巴西？"

Jevásio-0.8B-V2 读取以这种方式生成的 267,950 条葡萄牙语请求，外加 12,576 条英语记录。英语记录能避免模型遗忘 Kev 原本已掌握的知识。其中 63 个数据源自带标注，其余的由教师模型 AMALIA-9B 标注。

对于 Jevhakim，我们定了更严格的规则：**不让任何模型写标签**。442,627 条训练请求来自 58 个公开的阿拉伯语数据源，标签由人工撰写或由数据源本身的设计给出。这些数据源涵盖现代标准阿拉伯语和各方言：方言识别、讽刺、攻击性语言与仇恨言论、事实核查、宣传、情感、蕴含、翻译对以及意图路由。

有些数据源共享行。好几个阿拉伯语 Twitter 数据集包含相同的推文，只是标签不同。如果一条推文既在某个数据源的训练数据中，又在另一个数据源的留出数据中，测试分数就是虚假的。构建过程发现了 9,800 个这样的行，并将它们从训练集中移除。

## 效果如何？

在包含 37,972 条请求的葡萄牙语留出测试集上，Jevásio-0.8B-V2 答对了 77.5% 的问题，第一版是 66.0%。校准误差（ECE）为 0.016，这意味着它给出的概率是诚实的。

对于 Jevhakim，阿拉伯语测试集有 141,217 个问题，其中包括 22 个模型在训练中从未见过的数据源。

| | Kev-0.8B | Jevhakim-0.8B |
| :--- | ---: | ---: |
| 准确率 | 0.503 | 0.661 |
| 置信度 ≥ 0.9 的问题占比 | 0.050 | 0.366 |
| 这些问题上的准确率 | 0.926 | 0.940 |

后两行对实际使用最重要。Jevhakim 对大约三分之一的问题有把握（0.9 或更高），而有把握时,它有 94% 的概率是对的。Kev 只对二十分之一的问题有把握。因此，你可以让有把握的答案直接通过，只把其余的交给人处理。

<picture>
  <source srcset="/blog/jevasio/jevhakim-per-source-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/jevasio/jevhakim-per-source-light.svg" alt="各阿拉伯语测试数据源上 Kev-0.8B 与 Jevhakim-0.8B 准确率的点图。Jevhakim 在每个训练过的数据源上都更高，例如 arafacts 从 0.097 升至 0.763，而在未见过的 belebele_ar 和 arabic_mmlu 上略低。" width="800" loading="lazy">
</picture>

有些任务的变化很大。一些数据源用于核查阿拉伯语论断是否属实：Kev 在 arafacts 上得分 0.097，而 Jevhakim 得分 0.763。不安全提示词的检测（guardrail）从 0.392 提升到 0.894。埃及阿拉伯语的翻译对从 0.614 提升到 0.980。在两个训练中从未见过的数据源 belebele_ar 和 arabic_mmlu（阅读理解和考试题）上，Jevhakim 略低于 Kev。

## 你可以用它们做什么

### 分拣客服收件箱

下面是那条商店留言，带两个问题。代码使用 Kev 客户端和一个运行 Jevásio 的本地 Kev 服务器：

```python
from typesafe_sdk import Choice, Noul, TypeSafeClient

client = TypeSafeClient(api_key="local", base_url="http://127.0.0.1:8008", model="kev-latest")
response = client.system_one(
    state={"request": "Fui cobrado duas vezes pela encomenda 1182. Podem devolver uma das cobranças?"},
    questions={
        "team": Choice(instructions="Que equipa deve tratar deste pedido?",
                       criteria={"billing": "Cobranças e reembolsos",
                                 "shipping": "Entregas",
                                 "returns": "Trocas"}),
        "urgent": Noul(instructions="Este pedido precisa de resposta hoje?"),
    },
)
print(response.choices["team"].choice, response.nouls["urgent"].noul)
```

与训练数据一致，键用英语书写，值用葡萄牙语书写。[模型卡片](https://huggingface.co/TigreGotico/jevasio-0.8b-v2)中说明了如何启动服务器。

### 审核和核查阿拉伯语文本

Jevhakim 的训练数据源包括攻击性语言、网络欺凌、仇恨言论、宣传以及值得核查的论断，涵盖现代标准阿拉伯语和各方言。一个模型就能回答所有这些问题，你不必为每个任务各自训练和部署一个分类器。训练集已作为 [jevhakim-decisions](https://huggingface.co/datasets/TigreGotico/jevhakim-decisions) 公开，因此你可以清楚地看到它掌握了哪些任务。

## 试一试

每个模型都有一个演示 Space：
[Jevásio](https://huggingface.co/spaces/Jarbas/jevasio) 和
[Jevhakim](https://huggingface.co/spaces/Jarbas/jevhakim)。我们用四个选项（weather、timer、music、alarm）发送了真实请求：

| 请求 | 答案 | 概率 |
| :--- | :--- | ---: |
| Vai chover amanhã em Lisboa? | weather | 0.983 |
| Põe um temporizador de dez minutos | timer | 0.989 |
| Acorda-me às sete da manhã | alarm | 0.994 |
| كيف الطقس في الرياض اليوم؟ | weather | 1.000 |
| شغل لي أغنية لفيروز | music | 1.000 |
| صحيني الساعة سبعة الصبح | alarm | 0.982 |

在 Space 的 GPU 上，预热后的请求耗时 243 到 323 毫秒，冷启动需要几秒钟。

## 它们的不足

是非题是薄弱环节。对于 "quero trocar"（"我想换货"），Jevásio 对"顾客是否要求退款？"给出 0.514。这像是抛硬币，而不是答案。Jevhakim 对一段明显愤怒的文本，给"顾客生气了吗？"的概率只有 0.318。

在没有训练过的任务类型上，Jevásio 几乎没有提升（0.477 对 0.479）。Jevhakim 在新类型的任务上过于自信（ECE 为 0.09 到 0.21），因此在新任务上信任它的概率之前，请先加以检验。我们没有每种阿拉伯语方言各自的准确率数据。

许可证也是一个限制。训练数据采用相同方式共享且仅限非商业使用，因此两个模型都采用 CC BY-NC-SA 4.0。如需商业使用，可选择 Kev-0.8B（Apache-2.0）。

## 获取它们

- 模型：[jevasio-0.8b-v2](https://huggingface.co/TigreGotico/jevasio-0.8b-v2)、
  [jevasio-4b-v2](https://huggingface.co/TigreGotico/jevasio-4b-v2)、
  [jevhakim-0.8b](https://huggingface.co/TigreGotico/jevhakim-0.8b) 和
  [jevhakim-4b](https://huggingface.co/TigreGotico/jevhakim-4b)。
- 数据集：[jevasio-decisions-v2](https://huggingface.co/datasets/TigreGotico/jevasio-decisions-v2)
  和 [jevhakim-decisions](https://huggingface.co/datasets/TigreGotico/jevhakim-decisions)。
- 上文所有数字均针对 0.8B 模型。
