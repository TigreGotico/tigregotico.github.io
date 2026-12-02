---
title: "text2spoken: لماذا ينطق الصوت «جنيه ثلاثة فاصلة خمسة صفر»"
description: "صوت تحويل النص إلى كلام يقرأ الحروف والرموز كما هي، فيخرج '£3.50' و'12/03/2024' كلامًا لا معنى له. تعثر text2spoken على الأعداد والتواريخ والمبالغ المالية والوحدات والاختصارات، وتكتبها كما ينطقها المتحدث، بالجنس والإعراب الصحيحين. لماذا وُجدت، وكيف تعمل، وأين يمكنك استخدامها."
date: 2026-11-22
lang: ar
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "text2spoken"
  - "TTS"
  - "text normalisation"
  - "phoonnx"
  - "OVOS"
draft: false
---

أعطِ صوتًا لتحويل النص إلى كلام هذه الجملة:

> Dr Smith paid £3.50 on 21 May.

يقرؤها الإنسان هكذا: "Doctor Smith paid three pounds and fifty pence on the twenty-first of
May". أما الصوت فينطق شيئًا آخر. قبل أن ينطق الصوت العصبي أي شيء، يحوّل **المُفَنِّم** (phonemizer) النص إلى فونيمات. ومُفَنِّم مثل espeak-ng يقرأ الحروف التي يتلقاها بالترتيب الذي يتلقاها به. وهذا ما يخرج من espeak-ng للنص الخام، مترجمًا إلى الإنجليزية:

> doctor Smith paid **pound three point five zero** on **twenty one** May

يأتي رمز العملة أولًا لأنه أول ما في السطر. ويصبح "3.50" عددًا عشريًا. ويفقد "21 May" صيغته الترتيبية. والأمر أسوأ مع التواريخ:

| المكتوب | ما ينطقه الصوت دون مساعدة |
| :--- | :--- |
| `12/03/2024` | "twelve slash zero three slash two thousand and twenty four" |
| `1/2 kg` | "one slash two K G" |
| `3,50 € 12/03/2024` (بالبرتغالية) | "três vírgula cinquenta euro doze zero três dois mil e vinte e quatro" |

قد يكون نموذج الصوت مثاليًا ومع ذلك ينطق كلمات خاطئة. فالعيب في النص، قبل أن يبدأ الصوت. ويسمى الحل **تطبيع النص** (text normalisation): أن نعيد كتابة كل صيغة مكتوبة في صورة الكلمات التي ينطقها المتحدث. وهذه مهمة
[**text2spoken**](https://github.com/TigreGotico/text2spoken). وهي تبني على المقالين السابقين: [numtag](/blog/2026-11-16-numtag-find-every-number-in-a-text) يكتب الأعداد بالحروف، و
[chronologia](/blog/2026-11-19-chronologia-dates-in-many-languages-and-calendars) يكتب التواريخ في مجموعة متنامية من اللغات.

```bash
uv pip install --prerelease=allow "text2spoken[pt]"
```

تثبّت الإضافة `pt` المعجم البرتغالي [tugalex](https://github.com/TigreGotico/tugalex)، وهو الذي يعطي جنس كل اسم. وبدونه لا تتفق الأعداد البرتغالية مع الاسم المعدود: فتصبح "Comprei 2 maçãs" هكذا: "Comprei dois maçãs".

## الجمل نفسها بعد text2spoken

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

في السطر الأخير لا مسافة في "5km"، ومع ذلك فهي خمسة كيلومترات، و"3rd" هي "third". جميع المخرجات من text2spoken 0.0.2a172.

## الجزء الصعب: العدد ليس كلمة واحدة

في الإنجليزية، "2" هي "two" قبل أي اسم. أما في معظم اللغات الأخرى فليس الأمر كذلك.

```text
pt-PT  Comprei 2 maçãs e 1 laranja.
       Comprei duas maçãs e uma laranja.

fr-FR  Il a 21 pages et 1 minute de retard.
       Il a vingt et une pages et une minute de retard.

ru-RU  о 3 квинтиллионах книг
       о трёх квинтиллионах книг
```

كلمة "Maçã" (تفاحة) مؤنثة، لذا فالعدد 2 هو *duas* لا *dois*. وكلمة "page" مؤنثة في الفرنسية، لذا فالعدد 21 هو *vingt et une*. وفي الروسية، يضع حرف الجر *о* ("عن") الاسم في حالة الجر (prepositional)، ويجب أن يتبعه العدد: *трёх* لا *три*. أما المُفَنِّم الذي يقرأ الرقم الخام فيخطئ في كل هذه الحالات.

لذلك لا تحوّل text2spoken العدد وحده. إنها تقرأ الكلمة التي تلي العدد، وتبحث عن جنسها وإعرابها في ملف اللغة، ثم تطلب من كاتب الأعداد الصيغة التي تتفق معها.

## كيف تعمل

تعمل text2spoken على خطوتين: **العثور** ثم **النطق**.

1. **العثور.** تحدّد المُتعرِّفات في النص المقاطع التي ليست كلمات: الأعداد والتواريخ والأوقات والمبالغ المالية والوحدات والاختصارات والرموز التعبيرية.
2. **النطق.** يكتب مُهَجِّئ كل مقطع بالكلمات، بجنس الاسم المجاور وإعرابه.

لا تحتوي text2spoken على كاتبي أعداد أو تواريخ خاصين بها. فالأعداد تأتي من
[numtag](https://github.com/TigreGotico/numtag)، والتواريخ والأوقات البرتغالية تأتي من [chronologia](https://github.com/TigreGotico/chronologia). والمكتبتان نفسهما *تقرآن* الأعداد والتواريخ في الأوامر الصوتية. وبذلك يكون إصلاح "doze de março" في القارئ هو نفسه إصلاحها في الصوت. فكل محرك يقرأ كل صيغة يكتبها الناس، وينطق الصيغة القياسية.

كل لغة ملف بيانات واحد: اختصاراتها ووحداتها وجنس أسمائها وإعرابها والمكتبات التي تكتبها. وتضم مجموعة الاختبارات أكثر من 4٬400 صف. ويستشهد كل صف بكتاب نحو أو معجم أو دليل أسلوب، أو يوسَم بأنه *silver* حين لا يصرّح أي مصدر بالقاعدة، حتى لا يظنه أحد حقيقة موثّقة.

وإذا لم تستطع text2spoken قراءة صيغة ما تركتها كما كُتبت، ولا تخمّن. فمثلًا يبقى `1/2` في الإنجليزية البريطانية، وصيغة العد البنغالية `3টি`، كما كُتبتا. فالكلمة الخاطئة أسوأ من الحرف الخام، لأن المستمع لا يستطيع أن يعرف أنها خاطئة.

### ما لم نبنه

المُطبِّعات الكبرى للكلام قائمة على قواعد FST.
يبني [NeMo](https://github.com/NVIDIA/NeMo-text-processing) قواعده بمكتبة
Pynini، وتعمل بلغة C++ عبر Sparrowhawk. وهذا بناء ثقيل. أما ملف اللغة المكتوب ببيانات Python العادية فتوسيعه أسهل، وتُثبَّت المكتبة بـ `uv pip` دون أي شيء آخر.

## على حالات اختبار NeMo

كيف تؤدي text2spoken على اختبارات غيرها؟ تضم مكتبة NVIDIA
[NeMo text processing](https://github.com/NVIDIA/NeMo-text-processing) حالات اختبار لمُطبِّعها: صيغ مكتوبة مع الصيغة المنطوقة التي يتوقعها NeMo. أخذنا منها
1٬483 حالة في 7 لغات، من 8 فئات: الأعداد الأصلية والترتيبية والعشرية والكسور والتواريخ والأوقات والمبالغ المالية والمقاييس. والحالات البرتغالية برتغالية برازيلية.

الأداة الصغيرة المعتادة هي [num2words](https://pypi.org/project/num2words/)، مع تعبير نمطي يعثر على الأرقام. فهي تكتب العدد المجرد بالكلمات ولا تفعل غير ذلك. أعطينا كلًّا منهما كل مدخل اختبار، وقارنّا المخرجات بنص NeMo المتوقع:

<picture>
  <source srcset="/blog/text2spoken/nemo-cases-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/text2spoken/nemo-cases-light.svg" alt="مخطط أعمدة لنسبة حالات اختبار NeMo التي يطابق فيها الناتج نص NeMo المتوقع. text2spoken 0.0.2a187: pt-BR 0٫77، fr 0٫77، es 0٫57، ru 0٫48، de 0٫43، it 0٫34، en 0٫33. num2words مع تعبير نمطي للأرقام: pt-BR 0٫38، fr 0٫30، es 0٫14، ru 0٫17، de 0٫14، it 0٫23، en 0٫09." width="850" loading="lazy">
</picture>

تصيب text2spoken حالات أكثر من num2words في كل لغة: من ضعفين إلى أربعة أضعاف في ست لغات، و1٫5 ضعف في الإيطالية.
وهي أبطأ أيضًا: نحو 1٫2 ms للحالة الواحدة مقابل 0٫1 ms.

تبدو النتائج منخفضة، فاقرأ الحالات الفائتة. كثير منها اختلاف في الاصطلاح، وكلتا الصيغتين صحيحة:

| المدخل | ما يتوقعه NeMo | ما تكتبه text2spoken |
| :--- | :--- | :--- |
| `14h30` | catorze horas e trinta | quatorze horas e trinta minutos |
| `0,15` | zero vírgula um cinco | zero vírgula quinze |
| `$1,50` | un dólar cincuenta centavos | un dólar con cincuenta centavos |

وفي الإنجليزية تسبب الواصلات والفواصل و"and" معظم الفروق. فإذا تجاهل الاختبار هذه العناصر ارتفعت النتيجة الإنجليزية من 0٫33 إلى 0٫60.

وتأتي حالات فائتة أخرى من قاعدة في text2spoken: لا تقرأ الصيغة إلا إذا جعل السياق قراءتها واضحة. فالصيغة الألمانية `2.` في آخر الجملة عدد ونقطة، وليست "zweiter". والصيغة الألمانية `100.` ترتيبية فقط بعد كلمة مثل *zum*، لأن رقم القائمة واسم النادي "1. FC Köln" يبدوان متماثلين. و`14:30` المجردة قد تكون نتيجة مباراة أو وقتًا، لذا تبقى كما كُتبت؛ أما `Às 14:30` فتُقرأ "Às quatorze e trinta".

أما مُطبِّع NeMo نفسه فليس في المخطط: لم يكتمل تثبيته في بيئة الاختبار لدينا.

## حافظ على صدق الذاكرة المؤقتة

تخزّن أنظمة الصوت الصوت مؤقتًا. فإذا كانت الجملة "3,50 €" قد صُنعت أمس، فستشغّل الذاكرة المؤقتة الصوت نفسه اليوم. لكن إذا غيّر إصدار جديد من numtag طريقة نطق "3,50 €"، صار الصوت القديم خاطئًا.

تعطي text2spoken كل لغة **مراجعة** (revision): الإصدارات الدقيقة للمكتبات التي تقف خلفها. وتضع phoonnx وscriptconv هذه المراجعة في مفاتيح ذاكرتهما المؤقتة. فإذا تغيّر أحد الكاتبين تغيّر المفتاح، ولم يُستخدم الصوت القديم.

## ماذا يمكنك أن تفعل بها

### أعطِ الصوت مدخلات صحيحة

ترسل [phoonnx](https://github.com/TigreGotico/phoonnx) كل مدخل عبر text2spoken قبل المُفَنِّم. وعند التحويل أعطى 8٬336 مدخل اختبار الناتج نفسه الذي يعطيه مُطبِّع phoonnx القديم. ثم أُوقف العمل بالمُطبِّع القديم. فإذا كنت تدرّب صوت phoonnx أو تشغّله، فإن text2spoken أمامه بالفعل.

### اجعل المساعد ينطق ردوده نطقًا صحيحًا

في OpenVoiceOS تكتب المهارة ردًّا مثل "O alarme toca às 7h30". ويرسل
`ovos-dialog-normalizer-plugin` (ابتداءً من 0.1.0a1) كل رد عبر
text2spoken قبل TTS، فينطق المساعد "às sete horas e trinta minutos".

### نظّف البيانات لـ TTS وASR

لتدريب صوت يجب أن تحتوي النصوص المكتوبة على الكلمات التي نطقها المتحدث. ولتقييم أداء نظام التعرف على الكلام يجب أن تُحسب "21" و"twenty-one" كلمة واحدة. مرّر الجانبين عبر text2spoken وقارن الكلمات بالكلمات.

### ضعها أمام المُفَنِّم

تشغّل الإضافة `normalize` في
[scriptconv](https://github.com/TigreGotico/scriptconv) المكتبة text2spoken قبل
كل مُفَنِّم، مع وضع المراجعة في مفتاح الذاكرة المؤقتة.

## استخدمها

```python
from text2spoken import normalize

normalize("Comprei 2 maçãs e 1 laranja.", "pt-PT")
# 'Comprei duas maçãs e uma laranja.'
```

تضم text2spoken 19 ملف لغة. وقواعد كل لغة ومصادرها والثغرات المعروفة موجودة في
[التوثيق](https://github.com/TigreGotico/text2spoken/tree/dev/docs).

جرّبها في متصفحك: [text2spoken](https://huggingface.co/spaces/TigreGotico/text2spoken)، [numtag](https://huggingface.co/spaces/TigreGotico/numtag)، [chronologia](https://huggingface.co/spaces/TigreGotico/chronologia).
