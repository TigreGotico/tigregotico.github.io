---
title: "Richtig aussprechen: portugiesische Heterophone für TTS eindeutig machen"
description: "Viele portugiesische Wörter haben in Portugal und in Brasilien eine Schreibung und zwei Aussprachen, und die Bedeutung bestimmt den Vokal. Ein falscher Vokal lässt eine TTS-Stimme ein anderes Wort sagen. bifonia bestimmt die Bedeutung und schreibt ein Akzentzeichen, das jedem Phonemisierer sagt, welchen Vokal er lesen soll. Mit den Zeichen lesen drei Phonemisierer den betonten Vokal in 92 bis 96 % der Testsätze richtig."
date: 2026-06-12
lang: de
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

## Richtig aussprechen: portugiesische Heterophone für TTS eindeutig machen

Wenn eine Sprachausgabe "Tenho sede" vorliest, erwartet ein portugiesischer Hörer *Durst*. Aber dieselbe Schreibung, `sede`, kann auch *Sitz (einer Firma)* bedeuten, und die zwei Wörter haben verschiedene Vokale. Mit dem falschen Vokal klingt die Stimme nicht nur seltsam. Sie sagt ein anderes Wort. Für eine Person, die mit TTS den Bildschirm liest, ist das der Unterschied zwischen klarer Sprache und Verwirrung.

Das ist ein Problem des Frontends. Die Stufe Graphem zu Phonem bestimmt, welche Laute ein Wort bekommt, bevor ein neuronaler Vocoder daraus Audio macht. Ein besserer Vocoder kann das nicht beheben. Wenn das Frontend die falsche Aussprache wählt, sagt die Stimme deutlich das falsche Wort.

### Heterophone Homographe: eine Schreibung, zwei Laute, zwei Bedeutungen

Das Portugiesische hat in Portugal und in Brasilien viele Wörter mit einer Schreibung und zwei Aussprachen. Der Unterschied ist ein *offener* oder ein *geschlossener* Vokal, und die **Bedeutung** bestimmt ihn, nicht nur die Grammatik. Einige Beispiele:

| Wort | Bedeutung | Markierte Form | Vokal |
| :--- | :--- | :--- | :--- |
| `sede` | *Durst* | **sêde** | geschlossenes e, `ˈsedɨ` |
| `sede` | *Sitz, Hauptsitz* | **séde** | offenes e, `ˈsɛdɨ` |
| `forma` | *Form, Backform* | **fôrma** | geschlossenes o, `ˈfoɾmɐ` |
| `forma` | *Gestalt, Art und Weise* | **fórma** | offenes o, `ˈfɔɾmɐ` |
| `molho` | *Soße* | **môlho** | geschlossenes o, `ˈmoʎu` |
| `molho` | *Bund, Bündel* | **mólho** | offenes o, `ˈmɔʎu` |
| `colher` | *pflücken* (ein Verb) | **colhêr** | geschlossenes e, `kuˈʎeɾ` |
| `colher` | *Löffel* (ein Nomen) | **colhér** | offenes e, `kuˈʎɛɾ` |

Der Zirkumflex (ê, ô) markiert einen geschlossenen Vokal, und der Akut (é, ó) markiert einen offenen Vokal. Beide Bedeutungen von `sede`, `forma` und `molho` sind Nomen.

Ein einfaches TTS-Frontend gibt jeder Schreibung eine Aussprache. Es liest *Durst* jedes Mal mit dem Vokal von *Hauptsitz*, und der Hörer hört das falsche Wort.

### Warum die Wortart nicht ausreicht

Ein Wortart-Tagger trennt `colher` als Nomen von `colher` als Verb. Aber er kann zwei Bedeutungen mit derselben Wortart nicht trennen. *Durst* und *Hauptsitz* sind beide Nomen, also gibt ein Tagger beiden dieselbe Markierung. Dasselbe Problem tritt bei `forma` und `molho` auf. Die Aussprache folgt der Bedeutung, also muss das Frontend die Bedeutung bestimmen.

### Was bifonia macht

[bifonia](https://github.com/TigreGotico/bifonia) ist eine kleine Python-Bibliothek. Sie liest den Satz, bestimmt mit Regeln die Bedeutung jedes Homographs und schreibt das Akzentzeichen, das diese Bedeutung braucht:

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

Das Zeichen ist die Ausgabe. *sêde* und *séde* haben jeweils nur eine Aussprache, also liest ein Phonemisierer, der die üblichen portugiesischen Akzente liest, dann den richtigen Vokal. bifonia ersetzt den Phonemisierer nicht. Es steht vor jedem beliebigen Phonemisierer.

bifonia funktioniert auch für brasilianisches Portugiesisch. Bei den meisten seiner 162 Wörter behält Brasilien denselben Kontrast auf demselben Vokal. Wo Brasilien abweicht, setzt `lang="pt-BR"` die brasilianischen Zeichen. Zum Beispiel hat brasilianisches Portugiesisch in *soma* für beide Bedeutungen einen geschlossenen Vokal:

```python
add_extra_diacritics("Ele soma os números.", "pt-PT")
# 'Ele sóma os números.'
add_extra_diacritics("Ele soma os números.", "pt-BR")
# 'Ele sôma os números.'
```

### Die Daten

Zwei Datensätze auf Hugging Face testen bifonia. Jede Zeile gibt das Wort, seine Bedeutung und die Aussprache dieser Bedeutung an. Agenten auf Basis von Sprachmodellen haben die Labels geschrieben, und kein Mensch hat sie von Hand vergeben:

- [`bifonia-pt-homographs-gold`](https://huggingface.co/datasets/TigreGotico/bifonia-pt-homographs-gold): 2.233 Sätze für 40 Wörter. Jede Bedeutung eines Worts hat eine ähnliche Anzahl von Sätzen.
- [`bifonia-pt-homographs-wild`](https://huggingface.co/datasets/TigreGotico/bifonia-pt-homographs-wild): 7.628 echte Sätze für 135 Wörter. Die Werte in *Was die Zeichen ändern* unten stammen von einer älteren Version dieses Sets mit 6.640 Sätzen.

Ein dritter Datensatz, [`bifonia-pt-homographs`](https://huggingface.co/datasets/TigreGotico/bifonia-pt-homographs), enthält 193.481 gelabelte Sätze für 159 Wörter, für alle, die ein eigenes Modell trainieren wollen.

Das sind **Regressionssätze**. bifonia nutzt Regeln, und kein trainiertes Modell trifft seine Entscheidungen. Aber wir haben die Regeln an diesen Sätzen abgestimmt, während wir die Datensätze erstellt haben. Die Datensätze sind also größtenteils zirkulär: Ein hoher Wert zeigt, dass die Regeln zu diesen Sätzen passen. Die Datensätze zeigen, wie eine Änderung der Regeln die Ergebnisse beeinflusst. Sie messen nicht, wie gut bifonia andere Texte liest.

### Was die Zeichen ändern

Der Benchmark gibt jeden Satz zweimal an drei Phonemisierer: einmal wie geschrieben und einmal mit den bifonia-Zeichen. Für jeden Satz vergleicht er den betonten Vokal des Homographs mit der Aussprache der gelabelten Bedeutung. Der Benchmark liest die Sätze als europäisches Portugiesisch. Die Versionen sind bifonia 0.8.3a1, orthography2ipa 7.140.4a2, espeak-ng 1.52.0 und epitran 1.35.3.

<picture>
  <source srcset="/blog/bifonia/accuracy-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/bifonia/accuracy-light.svg" alt="Balkendiagramm des Anteils der Sätze, in denen der Phonemisierer den betonten Vokal des Homographs richtig liest, ohne und mit bifonia-Zeichen. Gold-Datensatz: orthography2ipa 0,50 bis 0,96, espeak-ng 0,77 bis 0,96, epitran 0,62 bis 0,94. Wild-Datensatz: orthography2ipa 0,38 bis 0,95, espeak-ng 0,64 bis 0,94, epitran 0,61 bis 0,92." width="900" loading="lazy">
</picture>

| Datensatz | Phonemisierer | Ohne bifonia | Mit bifonia |
| :--- | :--- | ---: | ---: |
| gold | orthography2ipa | 49,7 % | **96,4 %** |
| gold | espeak-ng | 77,1 % | **96,4 %** |
| gold | epitran | 61,8 % | **93,6 %** |
| wild | orthography2ipa | 38,3 % | **95,4 %** |
| wild | espeak-ng | 64,5 % | **93,6 %** |
| wild | epitran | 60,5 % | **92,3 %** |

Ohne die Zeichen liest jeder Phonemisierer einen Vokal pro Schreibung, also liegt er bei einer der Bedeutungen falsch. Mit den Zeichen lesen orthography2ipa und espeak-ng die akzentuierten Vokale richtig. epitran liest ó und ô richtig, aber é als geschlossenen Vokal, also kommen einige seiner Fehler bei `sede` und `colher` von epitran und nicht von den Zeichen. Die übrigen Fehler kommen von falschen Zeichen und von Wörtern, die ein Phonemisierer auch mit dem Zeichen falsch liest.

Das sind Werte innerhalb der Stichprobe: Die Regeln wurden an denselben Sätzen abgestimmt. Der Gewinn von "ohne" zu "mit" zeigt, dass die Zeichen jedem Phonemisierer helfen. Er misst nicht, wie gut bifonia Texte liest, an denen es nicht abgestimmt wurde.

Im Wild-Datensatz ist die Bedeutung, die bifonia wählt, in 91,9 % der Sätze richtig. Wählt man immer die häufigste Bedeutung jedes Worts, erhält man 52,7 %. Beide Werte stammen aus dem Skript `scripts/benchmark_ood.py` im bifonia-Repository.

### Warum es wichtig ist

Richtige Aussprache ist eine Grundanforderung. Mit Screenreadern und Sprachassistenten lesen blinde Menschen und Menschen, die nur per Sprache arbeiten, Texte. Ein Frontend, das häufige Wörter falsch ausspricht, macht jeden Satz weniger klar. Wenn das Frontend die richtige Bedeutung wählt, sagt die Stimme, was der Text bedeutet.

bifonia ist klein, schnell und offen. Es braucht keine GPU, keinen Modell-Download und keinen Netzwerkzugriff, und es funktioniert vor jedem portugiesischen Phonemisierer.

### Ausprobieren

Installieren Sie die Bibliothek mit `pip install --pre bifonia`, oder nutzen Sie die [bifonia-Demo](https://huggingface.co/spaces/TigreGotico/bifonia) im Browser. Der Quellcode liegt auf [GitHub](https://github.com/TigreGotico/bifonia). bifonia ist ein Teil der Arbeit zur portugiesischen Phonetik in **[Klassisches NLP für Portugiesisch](/blog/2026-02-28-classical-nlp-for-portuguese-syllables-and-phonemes)** und im **[Graphem-zu-IPA-Stack für über 350 Sprachen](/blog/2026-01-15-grapheme-to-ipa-for-350-languages)**.
