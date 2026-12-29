---
title: "सही उच्चारण: TTS के लिए पुर्तगाली heterophones को अलग करना"
description: "पुर्तगाल और ब्राज़ील में कई पुर्तगाली शब्दों की वर्तनी एक है और उच्चारण दो हैं। अर्थ तय करता है कि कौन-सा स्वर पढ़ा जाए। गलत स्वर से TTS आवाज़ कोई दूसरा शब्द बोलती है। bifonia अर्थ चुनती है और एक accent चिह्न लिखती है, जो किसी भी phonemizer को बताता है कि कौन-सा स्वर पढ़ना है। इन चिह्नों के साथ तीन phonemizers 92 से 96% परीक्षण वाक्यों में बलाघात वाला स्वर सही पढ़ते हैं।"
date: 2026-06-12
lang: hi
updated: 2026-12-01
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Datasets"
  - "Portuguese"
  - "TTS"
  - "Grapheme-to-Phoneme"
  - "NLP"
  - "Accessibility"
  - "FOSS"
draft: false
---

## सही उच्चारण: TTS के लिए पुर्तगाली heterophones को अलग करना

जब कोई text-to-speech आवाज़ "Tenho sede" पढ़ती है, तो पुर्तगाली श्रोता *प्यास* सुनने की आशा करता है। पर यही वर्तनी, `sede`, का अर्थ *मुख्यालय* भी हो सकता है, और दोनों शब्दों के स्वर अलग हैं। गलत स्वर से आवाज़ केवल अजीब नहीं लगती। वह कोई दूसरा शब्द बोलती है। जो व्यक्ति स्क्रीन पढ़ने के लिए TTS का उपयोग करता है, उसके लिए यह साफ़ बोली और उलझन के बीच का अंतर है।

यह front-end की समस्या है। grapheme-to-phoneme चरण तय करता है कि किसी शब्द को कौन-सी ध्वनियाँ मिलें, इससे पहले कि neural vocoder उनसे audio बनाए। बेहतर vocoder इसे ठीक नहीं कर सकता। यदि front end गलत उच्चारण चुनता है, तो आवाज़ गलत शब्द साफ़-साफ़ बोलती है।

### Heterophonic homographs: एक वर्तनी, दो ध्वनियाँ, दो अर्थ

पुर्तगाल और ब्राज़ील की पुर्तगाली में बहुत-से शब्दों की वर्तनी एक है और उच्चारण दो हैं। अंतर एक *खुले* स्वर या *बंद* स्वर का है, और इसे केवल व्याकरण नहीं, बल्कि **अर्थ** चुनता है। कुछ उदाहरण:

| शब्द | अर्थ | चिह्नित रूप | स्वर |
| :--- | :--- | :--- | :--- |
| `sede` | *प्यास* | **sêde** | बंद e, `ˈsedɨ` |
| `sede` | *मुख्यालय* | **séde** | खुला e, `ˈsɛdɨ` |
| `forma` | *साँचा, बेकिंग टिन* | **fôrma** | बंद o, `ˈfoɾmɐ` |
| `forma` | *आकार, तरीका* | **fórma** | खुला o, `ˈfɔɾmɐ` |
| `molho` | *चटनी* | **môlho** | बंद o, `ˈmoʎu` |
| `molho` | *गट्ठर* | **mólho** | खुला o, `ˈmɔʎu` |
| `colher` | *तोड़ना* (क्रिया) | **colhêr** | बंद e, `kuˈʎeɾ` |
| `colher` | *चम्मच* (संज्ञा) | **colhér** | खुला e, `kuˈʎɛɾ` |

circumflex (ê, ô) बंद स्वर को चिह्नित करता है, और acute accent (é, ó) खुले स्वर को। `sede`, `forma` और `molho` के दोनों अर्थ संज्ञाएँ हैं।

एक सरल TTS front end हर वर्तनी को एक ही उच्चारण देता है। वह *प्यास* को हर बार *मुख्यालय* के स्वर से पढ़ता है, और श्रोता गलत शब्द सुनता है।

### शब्द-भेद (part of speech) पर्याप्त क्यों नहीं है

part-of-speech tagger संज्ञा `colher` को क्रिया `colher` से अलग करता है। पर वह एक ही शब्द-भेद वाले दो अर्थों को अलग नहीं कर सकता। *प्यास* और *मुख्यालय* दोनों संज्ञाएँ हैं, इसलिए tagger दोनों को एक ही label देता है। यही समस्या `forma` और `molho` के साथ है। उच्चारण अर्थ के पीछे चलता है, इसलिए front end को अर्थ चुनना होगा।

### bifonia क्या करती है

[bifonia](https://github.com/TigreGotico/bifonia) एक छोटी Python library है। वह वाक्य पढ़ती है, नियमों से हर homograph का अर्थ चुनती है, और उस अर्थ के लिए आवश्यक accent चिह्न लिखती है:

```python
from bifonia import add_extra_diacritics

add_extra_diacritics("Depois da corrida tinha tanta sede.", "pt-PT")
# 'Depois da corrida tinha tanta sêde.'
add_extra_diacritics("A sede da empresa fica em Lisboa.", "pt-PT")
# 'A séde da empresa fica em Lisboa.'
add_extra_diacritics("O molho de tomate.", "pt-PT")
# 'O môlho de tomate.'
add_extra_diacritics("Dá-me uma colher.", "pt-PT")
# 'Dá-me uma colhér.'
```

चिह्न ही output है। *sêde* और *séde* दोनों का केवल एक उच्चारण है, इसलिए जो phonemizer मानक पुर्तगाली accents पढ़ता है, वह अब सही स्वर पढ़ता है। bifonia phonemizer की जगह नहीं लेती। वह किसी भी phonemizer के आगे लगती है।

bifonia ब्राज़ीली पुर्तगाली के लिए भी काम करती है। उसके 162 शब्दों में से अधिकांश के लिए ब्राज़ील उसी स्वर पर वही अंतर रखता है। जहाँ ब्राज़ील अलग है, वहाँ `lang="pt-BR"` ब्राज़ीली चिह्न लगाता है। उदाहरण के लिए, ब्राज़ीली पुर्तगाली में *soma* के दोनों अर्थों में बंद स्वर है:

```python
add_extra_diacritics("Ele soma os números.", "pt-PT")
# 'Ele sóma os números.'
add_extra_diacritics("Ele soma os números.", "pt-BR")
# 'Ele sôma os números.'
```

### डेटा

Hugging Face पर दो datasets bifonia की जाँच करते हैं। हर पंक्ति शब्द, उसका अर्थ और उस अर्थ का उच्चारण label करती है। labels language-model agents ने लिखे, और किसी व्यक्ति ने उन्हें हाथ से label नहीं किया:

- [`bifonia-pt-homographs-gold`](https://huggingface.co/datasets/TigreGotico/bifonia-pt-homographs-gold): 40 शब्दों के लिए 2,233 वाक्य। किसी शब्द के हर अर्थ के लिए वाक्यों की संख्या लगभग बराबर है।
- [`bifonia-pt-homographs-wild`](https://huggingface.co/datasets/TigreGotico/bifonia-pt-homographs-wild): 135 शब्दों के लिए 7,628 वास्तविक वाक्य। नीचे दिए गए *चिह्न क्या बदलते हैं* खंड के स्कोर इस सेट के पहले के संस्करण से आते हैं, जिसमें 6,640 वाक्य थे।

एक तीसरा set, [`bifonia-pt-homographs`](https://huggingface.co/datasets/TigreGotico/bifonia-pt-homographs), 159 शब्दों के लिए 193,481 labelled वाक्य रखता है, उनके लिए जो अपना model train करना चाहते हैं।

ये **regression sets** हैं। bifonia नियमों का उपयोग करती है, और कोई trained model उसके चुनाव नहीं करता। पर हमने sets बनाते समय नियमों को इन्हीं वाक्यों पर tune किया। इसलिए sets अधिकतर circular हैं: ऊँचा score दिखाता है कि नियम इन वाक्यों पर ठीक बैठते हैं। sets दिखाते हैं कि नियमों में बदलाव परिणामों को कैसे प्रभावित करता है। वे यह नहीं मापते कि bifonia दूसरा text कितना अच्छा पढ़ती है।

### चिह्न क्या बदलते हैं

benchmark हर वाक्य को तीन phonemizers को दो बार देता है: एक बार जैसा लिखा है, और एक बार bifonia चिह्नों के साथ। हर वाक्य के लिए वह homograph के बलाघात वाले स्वर की तुलना labelled अर्थ के उच्चारण से करता है। benchmark वाक्यों को यूरोपीय पुर्तगाली के रूप में पढ़ता है। versions हैं bifonia 0.8.3a1, orthography2ipa 7.140.4a2, espeak-ng 1.52.0 और epitran 1.35.3।

<picture>
  <source srcset="/blog/bifonia/accuracy-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/bifonia/accuracy-light.svg" alt="bar chart: उन वाक्यों का हिस्सा जहाँ phonemizer homograph का बलाघात वाला स्वर सही पढ़ता है, bifonia चिह्नों के बिना और साथ। Gold set: orthography2ipa 0.50 से 0.96, espeak-ng 0.77 से 0.96, epitran 0.62 से 0.94। Wild set: orthography2ipa 0.38 से 0.95, espeak-ng 0.64 से 0.94, epitran 0.61 से 0.92।" width="900" loading="lazy">
</picture>

| Set | Phonemizer | bifonia के बिना | bifonia के साथ |
| :--- | :--- | ---: | ---: |
| gold | orthography2ipa | 49.7% | **96.4%** |
| gold | espeak-ng | 77.1% | **96.4%** |
| gold | epitran | 61.8% | **93.6%** |
| wild | orthography2ipa | 38.3% | **95.4%** |
| wild | espeak-ng | 64.5% | **93.6%** |
| wild | epitran | 60.5% | **92.3%** |

चिह्नों के बिना हर phonemizer हर वर्तनी के लिए एक ही स्वर पढ़ता है, इसलिए वह किसी एक अर्थ के लिए गलत होता है। चिह्नों के साथ orthography2ipa और espeak-ng accent वाले स्वर सही पढ़ते हैं। epitran ó और ô सही पढ़ता है, पर é को बंद स्वर पढ़ता है, इसलिए `sede` और `colher` पर उसकी कुछ गलतियाँ epitran से आती हैं, चिह्नों से नहीं। बाकी गलतियाँ गलत चिह्नों से और उन शब्दों से आती हैं जिन्हें कोई phonemizer चिह्न के साथ भी गलत पढ़ता है।

ये in-sample संख्याएँ हैं: नियम इन्हीं वाक्यों पर tune किए गए। "बिना" से "साथ" तक का लाभ दिखाता है कि चिह्न हर phonemizer की मदद करते हैं। यह नहीं मापता कि bifonia उस text को कितना अच्छा पढ़ती है जिस पर उसे tune नहीं किया गया।

wild set पर bifonia जो अर्थ चुनती है, वह 91.9% वाक्यों में सही है। यदि आप हर शब्द का सबसे आम अर्थ हमेशा चुनें, तो आपको 52.7% मिलता है। दोनों संख्याएँ bifonia repository की `scripts/benchmark_ood.py` script से आती हैं।

### यह क्यों महत्वपूर्ण है

सही उच्चारण एक बुनियादी आवश्यकता है। screen readers और voice assistants से ही दृष्टिहीन उपयोगकर्ता और केवल आवाज़ का उपयोग करने वाले लोग text पढ़ते हैं। जो front end आम शब्दों को गलत बोलता है, वह हर वाक्य को कम स्पष्ट बनाता है। जब front end सही अर्थ चुनता है, तो आवाज़ वही कहती है जो text का अर्थ है।

bifonia छोटी, तेज़ और खुली है। उसे न GPU चाहिए, न model download, न network call, और वह किसी भी पुर्तगाली phonemizer के आगे काम करती है।

### आज़माएँ

library को `pip install --pre bifonia` से install करें, या अपने browser में [bifonia demo](https://huggingface.co/spaces/TigreGotico/bifonia) का उपयोग करें। source [GitHub](https://github.com/TigreGotico/bifonia) पर है। bifonia **[Classical NLP for Portuguese](/blog/2026-02-28-classical-nlp-for-portuguese-syllables-and-phonemes)** और **[grapheme-to-IPA stack for 350+ languages](/blog/2026-01-15-grapheme-to-ipa-for-350-languages)** में पुर्तगाली ध्वनि-विज्ञान के काम का एक भाग है।
