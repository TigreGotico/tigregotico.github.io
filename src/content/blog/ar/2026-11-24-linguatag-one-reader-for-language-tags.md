---
title: "linguatag: ما اللغة التي طلبها المستخدم؟"
description: "pt_br وpt-BR وpor-BR لغة واحدة. وiw هي العبرية. ورمز pt المجرد يجب أن يعني بلدًا واحدًا. وصوت من بورتو يختلف عن صوت من لشبونة. تقرأ linguatag وسوم اللغات وتوحّد صيغتها وتطابقها، وتستخدم الوسوم الفرعية للاستخدام الخاص لنمذجة اللهجات حتى مستوى المدينة."
date: 2026-11-24
lang: ar
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "linguatag"
  - "BCP 47"
  - "dialects"
  - "NLP"
draft: false
---

يواجه أي برنامج يخدم أشخاصًا بلغات متعددة السؤال نفسه في كل مكان.
يطلب المستخدم لغة ما. ولديك مجموعة من الموارد: أصوات، ونماذج ترجمة،
وقوائم كلمات، وتخطيطات لوحات مفاتيح. أيّها الأنسب، أم لا يوجد أي مورد مناسب؟

يبدو السؤال بسيطًا، ويبدو أن فحصًا قصيرًا للسلاسل النصية يكفي للإجابة عنه. لكنه لا يكفي.

## خمس طرق للوقوع في الخطأ

**للوسم الواحد عدة تهجئات.** `pt_br` و`PT-br` و`pt-BR` وسم واحد. وكذلك
`por-BR` بالرمز ذي الأحرف الثلاثة.

**بعض الرموز تغيّرت.** `iw` هو الرمز القديم للعبرية، و`in` للإندونيسية، و`mo`
للمولدافية، وهي الرومانية. وما زالت البيانات القديمة تستخدمها.

**الوسم المجرد يجب أن يعني بلدًا واحدًا.** المستخدم الذي يطلب `pt` يحصل على صوت من
مكان واحد. فأي مكان هو؟

**البادئة ليست عائلة لغوية.** اختبار شائع للغة العربية هو `tag.startswith("ar")`. وهو
يفوّت العربية الشامية (`apc`) والعربية العراقية (`acm`) والعربية التونسية (`aeb`)، ويقبل
الماپودونغون (`arn`) والأراغونية (`arg`) والأرابيلا (`arl`)، وهي ليست عربية.

**البلد ليس لهجة.** يغطي `pt-PT` لشبونة وبورتو والأزور وماديرا.
وهي تبدو مختلفة في النطق. ولا يوجد في المعيار رمز لمدينة.

تحلّ [**linguatag**](https://github.com/TigreGotico/linguatag) كل واحدة من هذه المشكلات
بالبيانات لا بحيل السلاسل النصية.

```bash
uv pip install --prerelease=allow linguatag
```

جميع المخرجات أدناه من linguatag 0.13.5a1.

## صيغة واحدة لكل وسم

```python
from linguatag import standardize_lang

standardize_lang("pt_br")   # 'pt-BR'
standardize_lang("por-BR")  # 'pt-BR'
standardize_lang("iw")      # 'he'
standardize_lang("mo")      # 'ro'
standardize_lang("sh")      # 'sr-Latn'
```

تأتي القواعد من سجل IANA للوسوم الفرعية للغات ومن CLDR، أي بيانات اللغات المحلية
في Unicode. تحمل linguatag كليهما داخل الحزمة، فلا تحتاج إلى شبكة وليس لها
أي اعتماديات.

## وسم مجرد وأقرب تطابق

يحصل الوسم المجرد على منطقة افتراضية وكتابة محتملة:

```python
from linguatag import with_default_region, likely_script

with_default_region("pt")  # 'pt-PT'
with_default_region("en")  # 'en-GB'
likely_script("zh-TW")     # 'Hant'
```

تعطي linguatag الوسم المجرد المنطقة التي نشأت فيها اللغة وما زالت تُنطق فيها:
`pt` هي البرتغال و`en` هي بريطانيا. وهذا خيار وليس معيارًا.
أما [langcodes](https://pypi.org/project/langcodes/)، وهي أشهر مكتبات Python
للوسوم، فتتخذ الخيار الآخر: `pt` هي البرازيل و`en` هي الولايات المتحدة. وكلاهما
معقول. لكن على البرنامج أن يعرف أيّهما يحصل عليه.

لاختيار مورد، اطلب أقرب وسم في قائمتك:

```python
from linguatag import closest_lang

closest_lang("pt-AO", ["pt-BR", "pt-PT"])                # 'pt-PT'
closest_lang("zh-HK-HiuMaanNeural", ["zh-CN", "zh-HK"])  # 'zh-HK'
closest_lang("de", ["fr", "it"])                         # None
```

تتبع البرتغالية الأنغولية المعيار الأوروبي، لذلك تحصل على صوت `pt-PT`. ويُتجاهل اسم
الصوت الذي يأتي بعد الوسم. وحين لا يوجد شيء قريب بما يكفي، تكون الإجابة `None`، لا
لغة خاطئة.

## العربية عائلة لغوية

العربية لغة شاملة (macrolanguage): اسم واحد لنحو 30 لغة، من المغربية إلى
العربية الخليجية. يسرد ISO 639-3 أعضاءها، وتقرأ linguatag هذه القائمة:

```python
from linguatag import is_arabic_variety

[is_arabic_variety(t) for t in ["apc", "acm", "aeb", "arz"]]  # [True, True, True, True]
[is_arabic_variety(t) for t in ["arn", "arg", "arl"]]         # [False, False, False]
```

## اللهجات بوسوم الاستخدام الخاص

يتوقف معيار وسوم اللغات BCP 47 عند مستوى البلد. وللمستويات الأدنى منه، يوفر
الوسم الفرعي للاستخدام الخاص `-x-`: كل ما بعد `x` متروك لك لتعريفه. ومعظم
المكتبات تتجاهله.

تمنح linguatag هذه الوسوم الفرعية معنى. فهي تحمل شجرة من 189 لهجة (lects)،
مأخوذة من مواصفات اللغات في أداة التحويل الصوتي لدينا
[orthography2ipa](https://github.com/TigreGotico/orthography2ipa). ولكل لهجة
أصل:

```python
from linguatag import parent, ancestors, family

parent("pt-PT-x-porto")         # 'pt-PT-x-minho'
ancestors("pt-PT-x-porto")[:3]  # ['pt-PT-x-minho', 'pt-PT', 'pt-PT-x-medieval']
family("pt-PT-x-porto")         # 'Indo-European > Italic > Romance > Ibero-Romance'
ancestors("ars-SA-x-qassim")[:2]  # ['ars-SA', 'ar-x-peninsul']
```

ينتمي كلام بورتو إلى مجموعة مينيو في شمال البرتغال، تحت البرتغالية الأوروبية، التي
تنحدر من البرتغالية الوسيطة. وينتمي كلام القصيم إلى العربية النجدية في المملكة العربية
السعودية (`ars-SA`)، وهي من العربيات الجزيرية.

وتجعل الشجرة مطابقة اللهجات ممكنة. لنفترض أن لديك خمسة أصوات برتغالية:

```python
voices = ["pt-PT", "pt-BR", "pt-PT-x-porto", "pt-PT-x-lisbon", "pt-PT-x-acores"]
```

يطلب مستخدم من براغا كلامه الخاص. لا يوجد صوت لبراغا. فأي صوت هو الأقرب؟
يعتمد ذلك على ما يريده المستخدم، لذلك تسأل linguatag:

```python
closest_lang("pt-PT-x-braga", voices)                     # 'pt-PT'
closest_lang("pt-PT-x-braga", voices, lects="dialect")    # 'pt-PT-x-porto'
closest_lang("pt-PT-x-braga", voices, lects="standard")   # 'pt-PT'
```

مع `lects="dialect"` تفوز أقرب لهجة: براغا وبورتو كلتاهما في مجموعة مينيو، على
بُعد خطوتين في الشجرة. ومع `lects="standard"` تفوز اللغة المعيارية. وبدون هذه
الوسيطة لا يكون لجزء الاستخدام الخاص أي وزن، كما ينص المعيار.

وقد يحمل الوسم أيضًا جزءًا لا تعرفه الشجرة، مثل اسم متحدث. عندها تُسقط linguatag
وسمًا فرعيًا واحدًا في كل مرة من النهاية، كما تفعل طريقة البحث (lookup) في
RFC 4647:

```python
from linguatag import lookup_tags

lookup_tags("pt-PT-x-porto-miro")
# ['pt-PT-x-porto-miro', 'pt-PT-x-porto', 'pt-PT', 'pt']
closest_lang("pt-PT-x-porto-miro", voices, lects="standard")  # 'pt-PT-x-porto'
```

فيمكنك أن تسمّي المورد بالدقة التي تريدها: اللغة، أو البلد، أو اللهجة، أو المدينة، أو
المتحدث. ويظل الطلب يجد أقرب مورد موجود.

وتعمل الوسوم نفسها عبر مكتباتنا. فلدى orthography2ipa قواعد نطق لـ
`pt-PT-x-porto`، ويمكن تدريب صوت عليها. ويمكن لأداة نصية أن تطلب أعراف الإملاء
اللشبونية. وكلها تقرأ الوسم بالطريقة نفسها.

## linguatag وlangcodes

langcodes مكتبة جيدة، وفي الحالات الشائعة تتفق المكتبتان. اختبرنا كلتيهما
على حالات لها مصدر (سجل IANA وCLDR
وجدول اللغات الشاملة في ISO 639-3):

| المهمة | linguatag 0.13.1a1 | langcodes 3.5.1 | `startswith("ar")` |
| :--- | ---: | ---: | ---: |
| توحيد `pt_br` و`iw` و`in` و`mo` و`sh` | 5 من 5 | 5 من 5 | — |
| `zh-TW` يطابق `zh-Hant` | نعم | نعم | — |
| هل هي عربية؟ 7 حالات | 7 من 7 | 6 من 7 | 1 من 7 |

تضع langcodes العربية العراقية (`acm`) على مسافة 64 من العربية، وهي أعلى من حد
المطابقة الخاص بها وهو 25. ولذلك لا تطابق مستخدمًا عراقيًا مع مورد عربي.

الفرق في اللهجات. فـ langcodes، كالمعيار، لا تمنح الوسوم الفرعية `-x-` أي معنى.
أما linguatag فتمنحها.

## ما لم يُنجز

- **معظم الشجرة ضعيف التفصيل.** لكثير من اللهجات أصل فقط دون مجموعة أدق. فجزر
  الأزور مثلًا ليست بعد تحت عقدة أزور واحدة، لذلك لا يطابق
  `pt-PT-x-sao-miguel` الوسم `pt-PT-x-acores` أولًا.
- **أسماء اللهجات من وضعنا.** الوسوم الفرعية للاستخدام الخاص ليست سجلًا. وقد
  يستخدم برنامج آخر `-x-porto` لشيء آخر.
- **المنطقة الافتراضية خيار.** إذا كان مستخدموك يتوقعون أن يعني `pt` البرازيل، فحدّد
  المنطقة صراحةً.

## احصل عليها

- [linguatag على GitHub](https://github.com/TigreGotico/linguatag)، مع
  [التوثيق](https://github.com/TigreGotico/linguatag/tree/dev/docs)
- [جرّبها في المتصفح](https://huggingface.co/spaces/TigreGotico/linguatag)
