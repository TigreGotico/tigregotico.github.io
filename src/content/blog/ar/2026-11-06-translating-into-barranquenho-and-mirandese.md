---
title: "الترجمة إلى Barranquenho وMirandese"
description: "لغتان صغيرتان في البرتغال لا يكاد يوجد لهما نص يكفي لتدريب نموذج ترجمة. تترجم pt2barranquenho وpt2mirandese من البرتغالية بقواعد تذكر مصادرها، وتعملان في المتصفح دون خادم."
date: 2026-11-06
updated: 2026-12-21
lang: ar
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Barranquenho"
  - "Mirandese"
  - "machine translation"
  - "low-resource languages"
draft: false
---

في البرتغال لغتان إضافيتان إلى جانب البرتغالية، وكلتاهما صغيرة.

**Barranquenho** هي لغة بلدة باراكوس (Barrancos)، وهي بلدة يقارب عدد سكانها 1٬500 نسمة على الحدود مع إسبانيا. أساسها برتغالي، وفيها سمات من الإسبانية الأندلسية والإكستريمادورية. اعترفت بها البرتغال تراثًا ثقافيًا عام 2021، ولم يظهر أول اصطلاح إملائي لها ولا قواعدها ولا قاموسها إلا في عام 2025.

**Mirandese** (*lhéngua mirandesa*) لغة أستورية-ليونية في منطقة تيرا دي ميراندا (Terra de Miranda) في الشمال الشرقي. يقل عدد متحدثيها عن 4٬000، وهي لغة رسمية مشاركة مع البرتغالية في منطقتها.

يتعلم نموذج الترجمة من نص متوازٍ: جمل كثيرة مع ترجماتها. وفي حالة Barranquenho لا يوجد أي مدوّنة متوازية. أما Mirandese فيتوفر لها بعض النصوص من ويكيبيديا، ونظام عصبي (MADLAD-400 3B، وهو نموذج من Google بثلاثة مليارات معامل تستخدمه خدمة الترجمة التابعة لويكيميديا)، وأداة أقدم قائمة على القواعد مكتوبة بلغة JavaScript. أما Apertium، المنصة المعتادة للترجمة القائمة على القواعد للغات الصغيرة، فليس فيها زوج لأي من اللغتين. بحثنا في GitHub وHugging Face وعلى الويب فلم نجد مترجمًا آخر إلى Barranquenho، ولذلك فإن `pt2barranquenho` هو الأول على حد علمنا.

كنا قد كتبنا سابقًا [g2p_barranquenho](https://github.com/TigreGotico/g2p_barranquenho)، وهو نموذج للنطق في هذه اللغة. والمترجمان الحاليان هما الخطوة التالية: فهما يكتبان النص.

## ماذا يفعلان

```bash
uv pip install --prerelease=allow pt2barranquenho pt2mirandese
```

```python
from pt2barranquenho import translate as to_barranquenho
from pt2mirandese import translate as to_mirandese

to_barranquenho("Ontem fomos à feira e comprámos três quilos de feijão.")
# 'Onten fomu à fêra i compramu trêh quilu de fejãu.'

to_mirandese("Ela foi com o irmão para a escola e começou a escrever um poema.")
# 'Eilha fui cul armano pa la scola i ampeçou a screbir un poema.'
```

الجمل البرتغالية نفسها في اللغتين (pt2barranquenho 1.0.4a1، pt2mirandese 0.5.2a1):

| البرتغالية | Barranquenho | Mirandese |
| :--- | :--- | :--- |
| A minha mãe disse-me que o leite estava frio. | A minha mãi me dissi que a lêti ehtaba friu. | La mie mai dixo-me que l lheite staba friu. |
| O livro do meu pai está na mesa. | U libru du mê pai ehtá na mesa. | L lhibro de l miu pai stá na mesa. |
| As meninas brincavam. | Ah menina brincabon. | Las ninas gaiában. |
| Ele disse que não. | Eli dissi que nãu. | El dixo que nó. |
| Lisboa é a capital de Portugal. | Lihboa é a capitá de Portugá. | Lisboua ye la capital de Pertual. |

تسلك اللغتان اتجاهين مختلفين. فـ Barranquenho تبدّل *s* قبل الحرف الساكن إلى *h* (*Lihboa*)، وتحذف *-l* أو *-r* الأخيرة بعد الصائت المنبور (*capitá*)، وتقدّم الضمير على الفعل (*me dissi*). وكلمة *leite* فيها مؤنثة، *a lêti*، لأن الجنس يتبع الإسبانية *la leche*. أما Mirandese فتكتب *lh-* في الكلمات التقليدية (*lhibro*، *lheite*)، وتستخدم أدوات تعريف خاصة بها (*l*، *la*)، ولها مفرداتها الخاصة: فالفعل *gaiar* يعني «يلعب».

يُبقي المترجمان خانات القوالب مثل `{name}` كما هي، ولذلك يمكنهما تحويل ملفات الرسائل في أي تطبيق:

```python
to_mirandese("Olá {name}, o alarme está ligado.")
# 'Oulá {name}, l'alarme stá ligado.'
```

## Barranquenho: قواعد مستمدة من كتابين

لا توجد مدوّنة، فلا مصدر سوى المرجعين الصادرين عام 2025 عن جامعة إيفورا (University of Évora): *Convenção Ortográfica do Barranquenho* و*Gramática Básica de Barranquenho*، من تأليف M. F. Gonçalves وM. V. Navas وV. M. D. Correia.

كل قاعدة في `pt2barranquenho` تسمّي القسم الذي أُخذت منه في الكتاب. يقتبس جدول ذلك القسم مع رقم الصفحة، ويفشل اختبار إذا تعارضت القاعدة مع الاقتباس. وحيث يختلف الكتابان تُقدَّم Convenção، ويسرد المستودع كل حالة من هذه الحالات.

تغطي القواعد الإملاء (*viva* ← *biba*)، والصوائت الأخيرة (*tempo* ← *tempu*)، والصفيريات، ونهايات الأفعال (*-ava* ← *-aba*)، وموضع الضمير، والتراكيب الفعلية المركبة، وأسماء الملكية، وأصناف الكلمات المغلقة. وبعض القواعد نحوية لا إملائية. فـ Barranquenho تستخدم ضميرًا مع بعض الأفعال حيث لا تستخدم البرتغالية أي ضمير:

```python
to_barranquenho("O meu avô já morreu.")
# 'U mê abô já se morreu.'
```

وبعض الأسماء يأخذ الجنس الآخر كما في الإسبانية: *as laranjeiras* ← *uh laranjêru*. و13 اسمًا هي كلمة مختلفة تمامًا: *cócegas* ← *cohquilha*، *javali* ← *jabardu*.

## Mirandese: قواعد وقوائم كلمات ومتحدث أصلي

نصوص Mirandese أكثر، ولذلك يستخدم مترجمها ثلاث طبقات. تذهب الكلمة إلى أول طبقة تحتويها.

1. **تصحيحات متحدث أصلي** تتقدم على كل شيء. وبعضها «أصدقاء كاذبون». فالفعل البرتغالي *brincar* («يلعب») يقابله في Mirandese *gaiar*، لأن *brincar* في Mirandese تعني «يقفز». و*bolo* البرتغالية («كعكة») تقابلها *bolho*، لأن *bolo* في Mirandese تعني «طيران».
2. **قوائم الكلمات.** 1٬699 كلمة يطبعها الاصطلاح الإملائي لعام 1999، ثم 10٬106 كلمة استُخلصت من 113٬593 صفًا متوازيًا، معظمها من ويكيبيديا. وحيث يختلف الكتّاب (*lhéngua* و*léngua*) يفوز الشكل الأكثر تكرارًا، لكن شكل الاصطلاح يتقدم على شكل المدوّنة.
3. **قواعد الإملاء** لما تبقى: *v* ← *b*، *-ção* ← *-çon*، *es-* ← *s-*، ونهايات الأفعال في الاصطلاح.

بعض القواعد تنظر إلى الكلمات المحيطة بالكلمة. فـ *Não* تصبح *nun* قبل الفعل و*nó* قبل الوقف: *el dixo que nó*.

## ما جودتهما؟

يقيس chrF2 عدد تسلسلات الأحرف المشتركة بين الترجمة والمرجع، على مقياس من 0 إلى 100. وخط الأساس هو نسخ النص البرتغالي كما هو.

بالنسبة إلى Barranquenho:

| مجموعة الاختبار | الصفوف | نسخ البرتغالية | pt2barranquenho |
| :--- | ---: | ---: | ---: |
| نص العيّنة في Convenção نفسها | 8 | 59٫1 | 94٫8 |
| الأمثلة في الكتابين (القواعد مستمدة منها) | 321 | 40٫3 | 85٫2 |
| جمل من مصادر أخرى، أُعيدت كتابتها وفق معيار 2025 | 34 | 34٫2 | 61٫7 |

المجموعة الأولى هي أفضل اختبار للنص المتصل: فالقواعد لم تُكتب انطلاقًا منها. أما الثالثة فهي كلام غير مرئي من مصادر أقدم. وهي صعبة لأن كلمات أولئك المتحدثين ونحوهم يختلفان عما في الكتابين.

بالنسبة إلى Mirandese، مقارنةً بـ MADLAD-400:

| مجموعة الاختبار | الصفوف | نسخ البرتغالية | MADLAD-400 3B | القواعد وحدها | pt2mirandese |
| :--- | ---: | ---: | ---: | ---: | ---: |
| ترجمات ويكيميديا (قسم الاختبار) | 1٬489 | 62٫4 | 89٫0 | 87٫2 | 94٫7 |
| Tatoeba، جمل يومية | 35 | 35٫1 | 48٫0 | 50٫1 | 64٫3 |

«القواعد وحدها» تعطّل قوائم الكلمات. وهي الدرجة الصادقة على نص غير مرئي، لأن قوائم الكلمات تتعلم من كل النص المتوازي بما في ذلك مجموعات الاختبار. وفي النص الموسوعي تقترب القواعد وحدها من نموذج بثلاثة مليارات معامل. وفي الجمل اليومية تتفوق عليه. ومع القوائم، تأتي pt2mirandese في حزمة wheel بلغة Python حجمها 408 KB تعمل على أي معالج، بينما يحتاج MADLAD إلى نحو 5 GB.

## ما الذي يمكنك فعله بهما

- **جرّبهما في المتصفح.** لكل منهما عرض توضيحي على Hugging Face: [pt2barranquenho](https://huggingface.co/spaces/TigreGotico/pt2barranquenho) و[pt2mirandese](https://huggingface.co/spaces/TigreGotico/pt2mirandese). تحمّل الصفحة الحزمة عبر Pyodide، فتعمل القواعد في متصفحك ولا يرى أي خادم نصك.
- **ترجمة تطبيق.** زوّدهما بملفات الرسائل البرتغالية. تبقى الخانات سليمة، ويصحح متحدث المسودة، وهذا أسرع من الترجمة من الصفر.
- **إنتاج بيانات تدريب.** مترجم Mirandese موجود جزئيًا لإنتاج نص متواز اصطناعي لنموذج عصبي لاحق.
- **الترجمة من لغات أخرى.** يوجّه [linguonnx](https://github.com/TigreGotico/linguonnx) البرتغالية إلى Mirandese عبر pt2mirandese، فيمكن للإنجليزية أن تصل إلى Mirandese عن طريق البرتغالية.

## ما لا يستطيعان فعله

- **لم يراجع أي متحدث مخرجات Barranquenho.** فقواعدها مستمدة من الكتابين فقط.
- **النص اليومي غير المرئي ما زال صعبًا.** درجة Barranquenho على الجمل الخارجية 61٫7، وتفوت Mirandese كلمات يومية مثل *teç* بمعنى *pele* («جلد») والتعابير الاصطلاحية.
- **تغييرات الجنس غير مكتملة في Mirandese.** حين تغيّر قائمة الكلمات جنس اسم، لا تتبعه أداة التعريف دائمًا.
- **في اتجاه واحد فقط.** كلاهما يترجم من البرتغالية الأوروبية، لا في الاتجاه المعاكس.

## احصل عليهما

- [pt2barranquenho على GitHub](https://github.com/TigreGotico/pt2barranquenho) و[على PyPI](https://pypi.org/project/pt2barranquenho/)
- [pt2mirandese على GitHub](https://github.com/TigreGotico/pt2mirandese) و[على PyPI](https://pypi.org/project/pt2mirandese/)
