---
title: "OVOS و HiveMind في الصناعة التحويلية"
description: "بنى المشروعان الأوروبيان COALA و WASABI إطار عمل كاملًا لمساعد صوتي صناعي حول OVOS + HiveMind، مُدمِجَين إياهما مع أدواتهما وواجهتهما ومحركات المحادثة الخاصة بهما."
date: 2025-11-26
lang: ar
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "OVOS"
  - "HiveMind"
  - "Industry"
  - "manufacturing"
draft: false
---

بنى المشروعان الأوروبيان **[COALA](https://cordis.europa.eu/project/id/957296)** و<strong>[WASABI](https://wasabiproject.eu)</strong> إطار عمل كاملًا لمساعد صوتي صناعي فوق **[OpenVoiceOS](https://openvoiceos.org)** (منصة صوتية مفتوحة المصدر غير ربحية) و<strong>[HiveMind](https://jarbashivemind.github.io/HiveMind-community-docs/)</strong>، مُدمِجَين إياهما مع واجهة Android ومحرك NLP وحزمة Docker الخاصة بهما.

لم أشارك في عمليات النشر هذه. وهذا هو بيت القصيد: تُعتمَد الحزمة بناءً على جدارتها الذاتية، من قِبل فرق ذات متطلبات صناعية حقيقية.

---

## الدعوة المفتوحة WASABI

أُغلقت مؤخرًا [الدعوة المفتوحة WASABI](https://wasabiproject.eu/wp-content/uploads/2025/08/WASABI_Guide_for_Applicants_2nd-OC_vFIN.pdf) الثانية لتقديم دعم مالي لما لا يقل عن 10 تجارب تقودها الشركات الصغيرة والمتوسطة.
صُمِّمت هذه الدعوة المفتوحة لدعم تجارب المساعدة الرقمية القائمة على الذكاء الاصطناعي التي تشارك فيها الشركات الصغيرة والمتوسطة من الصناعة التحويلية.

يُشترَط على جميع تجارب الدعوة المفتوحة WASABI أن:

* تُشغّل **حزمة Docker OVOS الخاصة بـ WASABI/COALA**
* تتصل عبر **HiveMind**
* تطوّر **Skill خاصة بـ OVOS** تحتوي على منطقها الصناعي

يُشرَح استخدام OVOS/HiveMind في هاتين الوثيقتين من مشروع WASABI:
- [Deliverable D2.1](https://wasabiproject.eu/wp-content/uploads/2024/01/WASABI_D2.1_template_v0.7_FINAL.pdf)
- [Deliverable D2.4](https://files.wasabiproject.eu/wp-content/uploads/2023/Docs/wp2/Deliverables/D2.4/WASABI_D2.4_Joint%20WASABI%20Demonstrator_v0.5_final.pdf)

![OVOS و HiveMind في التجربة الصناعية الرائدة WASABI](../2025-11-26-OVOS-hivemind-industry.png)

---

## أمثلة على التطبيقات الصناعية

### **1. توجيه العمال ودعم التجميع**

تستخدم تجارب مثل **[TICONAI](https://wasabiproject.eu/ticonai-2)** و<strong>[SKITE](https://wasabiproject.eu/skite-main-2)</strong> مهارات OVOS لتوجيه العمال أثناء المهام المعقدة مثل تجميع المكونات، أو التحقق من الإجراءات، أو تقديم تعليمات خطوة بخطوة دون استخدام اليدين.

### **2. مراقبة الجودة وتقليل الأخطاء**

تركّز مشاريع مثل **[WALLABI](https://wasabiproject.eu/wallabi)** و<strong>[HUMANENERDIA](https://wasabiproject.eu/humanenerdia)</strong> على تزويد العمال بتعليمات وقوائم تحقق في الوقت الفعلي لمنع الأخطاء. يساعد المساعدون الصوتيون المشغّلين على التحقق من الإعدادات، أو تذكّر فحوصات السلامة، أو التحقق من المعاملات.

### **3. المساعدة في الصيانة التنبؤية**

تستخدم تجارب مثل **[GENIUS-PM](https://wasabiproject.eu/genius-pm)** المساعد لمنح فنيي الصيانة وصولًا سريعًا إلى بيانات سلامة الآلات، وشروح الأعطال، وخطوات الإصلاح — خاصة عندما تكون أيديهم مشغولة.

### **4. اللوجستيات ومناولة المواد ودعم المستودعات**

تستخدم **[VELO](https://wasabiproject.eu/velo-2)** و<strong>[AIVEA](https://wasabiproject.eu/aivea)</strong> الصوت لمساعدة العمال على تحديد مواقع الأصناف، أو تأكيد المخزون، أو التحقق من مهام التسليم أثناء تنقلهم في أرضية المصنع.

### **5. الإدماج والتدريب**

تختبر **[ONBOARD](https://wasabiproject.eu/onboard)** و<strong>[AI-MODE](https://wasabiproject.eu/ai-mode)</strong> كيف يمكن توجيه الموظفين الجدد عبر المهام باستخدام التوجيه الصوتي، ما يقلل العبء على المشرفين.

### **6. الاستدامة وتتبع النفايات وكفاءة الموارد**

تدمج **[VAFER](https://wasabiproject.eu/vafer)** الواجهات الصوتية مع أنظمة تراقب إعادة التدوير وإعادة استخدام المواد وتدفقات الموارد — إعداد تقارير دون استخدام اليدين في بيئات المصانع.

يعتمد كل هذا على OVOS وعلى HiveMind لتوجيه الاتصال بين الأجهزة وواجهة Android وأنظمة الواجهة الخلفية.

---

## ما الذي بنته COALA/WASABI فوق OVOS

رغم أن المشروعين لم ينتجا مهارات صناعية مفتوحة المصدر، فقد أنشآ عدة مكونات حول OVOS + HiveMind:

### **1. مساعد نطاقي (DA) قائم على RASA**

طوّرت أبحاث COALA المبكرة **خط أنابيب NLP قائم على RASA** مُدرَّبًا على محادثات الصناعة التحويلية (حول فحوصات الجودة، واستكشاف الأخطاء وإصلاحها، وتشغيل الآلات).
في WASABI، يُوصَل محرك RASA هذا بـ OVOS باعتباره **skill**، متوليًا الحوار الخاص بالنطاق.

### **2. تطبيق Android الخاص بـ COALA**

واجهة أمامية بنظام Android للعمال، تتصل بـ OVOS عبر HiveMind.

أُصدرت النسخة المبكرة هنا:
[https://github.com/BIBA-GmbH/Mycroft-Android](https://github.com/BIBA-GmbH/Mycroft-Android)

تشمل الميزات:

* تسجيل الدخول عبر Keycloak
* الدردشة النصية أو الصوتية
* واجهة للتعليمات والتحذيرات والملاحظات
* المراسلة القائمة على HiveMind

### **3. حزمة صناعية كاملة قائمة على Docker**

يوفّر كلا المشروعين بيئة Docker مُهيّأة مسبقًا تجمع:

* OVOS
* HiveMind
* Keycloak (إدارة المستخدمين)
* محرك NLP RASA
* خدمات موصّل COALA

يشكّل هذا حزمة المساعد الصوتي الصناعي القياسية التي يجب على جميع تجارب WASABI نشرها.

### **4. مجموعة بيانات كلام صناعية**

نشرت COALA مجموعة بيانات كلام متعددة اللغات مُسجَّلة في المصانع والورش:
[https://zenodo.org/record/8268928](https://zenodo.org/record/8268928)

---

## لماذا ينجح في الصناعة

أهداف التصميم المهمة في أرضية المصنع — الشفافية الكاملة للقطاعات المنظَّمة، والنشر المحلي/على الحافة دون الاعتماد على السحابة، والمهارات المعيارية للمنطق المملوك، وقدرة HiveMind على توزيع العُقَد الصوتية عبر المنشأة — رُسِّخت منذ البداية، ولم تُضَف لاحقًا.

الكود المصدري لـ OVOS و HiveMind: [github.com/OpenVoiceOS](https://github.com/OpenVoiceOS) · [github.com/JarbasHiveMind](https://github.com/JarbasHiveMind)
