---
title: "Übersetzen ins Barranquenho und Mirandesische"
description: "Für zwei kleine Sprachen Portugals gibt es kaum Text, mit dem sich ein Übersetzungsmodell trainieren ließe. pt2barranquenho und pt2mirandese übersetzen aus dem Portugiesischen mit Regeln, die ihre Quellen nennen, und laufen ohne Server im Browser."
date: 2026-11-06
updated: 2026-12-21
lang: de
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Barranquenho"
  - "Mirandese"
  - "machine translation"
  - "low-resource languages"
draft: false
---

Portugal hat neben dem Portugiesischen zwei weitere Sprachen, und beide sind klein.

**Barranquenho** ist die Sprache von Barrancos, einer Kleinstadt mit etwa 1.500 Einwohnern
an der Grenze zu Spanien. Sie hat eine portugiesische Grundlage mit Merkmalen des
andalusischen und des extremadurischen Spanisch. Portugal erkannte sie 2021 als
Kulturerbe an, und ihre erste orthografische Konvention, Grammatik und ihr erstes
Wörterbuch erschienen erst 2025.

**Mirandesisch** (*lhéngua mirandesa*) ist eine asturleonesische Sprache der Terra de
Miranda im Nordosten. Sie hat weniger als 4.000 Sprecher und ist in ihrer Region
neben dem Portugiesischen ko-offiziell.

Ein Übersetzungsmodell lernt aus Paralleltext: vielen Sätzen zusammen mit ihren
Übersetzungen. Für Barranquenho gibt es kein Parallelkorpus. Für Mirandesisch gibt es
etwas Wikipedia-Text, ein neuronales System (MADLAD-400 3B, ein Google-Modell mit
3 Milliarden Parametern, das der Übersetzungsdienst von Wikimedia verwendet) und ein
älteres regelbasiertes Werkzeug in JavaScript. Apertium, die übliche regelbasierte
Plattform für kleine Sprachen, hat für keine der beiden Sprachen ein Paar. Wir haben auf GitHub, Hugging Face und im Web gesucht und keinen weiteren Übersetzer ins
Barranquenho gefunden. `pt2barranquenho` ist daher unseres Wissens der erste.

Zuvor haben wir [g2p_barranquenho](https://github.com/TigreGotico/g2p_barranquenho)
geschrieben, ein Aussprachemodell für die Sprache. Diese beiden Übersetzer sind der
nächste Schritt: Sie schreiben den Text.

## Was sie leisten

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

Dieselben portugiesischen Sätze in beiden Sprachen (pt2barranquenho 1.0.4a1,
pt2mirandese 0.5.2a1):

| Portugiesisch | Barranquenho | Mirandesisch |
| :--- | :--- | :--- |
| A minha mãe disse-me que o leite estava frio. | A minha mãi me dissi que a lêti ehtaba friu. | La mie mai dixo-me que l lheite staba friu. |
| O livro do meu pai está na mesa. | U libru du mê pai ehtá na mesa. | L lhibro de l miu pai stá na mesa. |
| As meninas brincavam. | Ah menina brincabon. | Las ninas gaiában. |
| Ele disse que não. | Eli dissi que nãu. | El dixo que nó. |
| Lisboa é a capital de Portugal. | Lihboa é a capitá de Portugá. | Lisboua ye la capital de Pertual. |

Die beiden Sprachen entwickeln sich in unterschiedliche Richtungen. Barranquenho macht
aus *s* vor Konsonant ein *h* (*Lihboa*), lässt ein finales *-l* oder *-r* nach dem
betonten Vokal weg (*capitá*) und stellt ein Pronomen vor das Verb (*me dissi*). Sein
*leite* ist feminin, *a lêti*, weil das Genus dem spanischen *la leche* folgt.
Mirandesisch schreibt in traditionellen Wörtern *lh-* (*lhibro*, *lheite*), hat eigene
Artikel (*l*, *la*) und eigene Wörter: *gaiar* für „spielen“.

Beide Übersetzer lassen Platzhalter wie `{name}` unverändert, sodass sie die
Nachrichtendateien einer Anwendung umwandeln können:

```python
to_mirandese("Olá {name}, o alarme está ligado.")
# 'Oulá {name}, l'alarme stá ligado.'
```

## Barranquenho: Regeln aus zwei Büchern

Ohne Korpus sind die einzigen Quellen die beiden Referenzwerke von 2025 der
Universität Évora: die *Convenção Ortográfica do Barranquenho* und die *Gramática
Básica de Barranquenho* von M. F. Gonçalves, M. V. Navas und
V. M. D. Correia.

Jede Regel in `pt2barranquenho` nennt den Abschnitt des Buches, aus dem sie stammt. Eine
Tabelle zitiert diesen Abschnitt mit Seitenzahl, und ein Test schlägt fehl, wenn Regel
und Zitat nicht übereinstimmen. Wo die beiden Bücher einander widersprechen, gilt die
Convenção, und das Repository listet jeden dieser Fälle auf.

Die Regeln decken die Schreibung (*viva* → *biba*), die Endvokale (*tempo* → *tempu*),
die Sibilanten, die Verbendungen (*-ava* → *-aba*), die Stellung des Pronomens, die
Periphrasen, die Possessiva und die geschlossenen Wortklassen ab. Manche Regeln sind
Grammatik und keine Schreibung. Barranquenho verwendet bei einigen Verben ein Pronomen,
wo das Portugiesische keines hat:

```python
to_barranquenho("O meu avô já morreu.")
# 'U mê abô já se morreu.'
```

Manche Nomen haben wie im Spanischen das andere Genus: *as laranjeiras* → *uh
laranjêru*. Und bei 13 Nomen ist das Wort ein anderes: *cócegas* → *cohquilha*,
*javali* → *jabardu*.

## Mirandesisch: Regeln, Wortlisten und ein Muttersprachler

Für Mirandesisch gibt es mehr Text, daher arbeitet der Übersetzer mit drei Schichten.
Ein Wort geht an die erste Schicht, die es kennt.

1. **Korrekturen eines Muttersprachlers** haben Vorrang vor allem anderen. Einige davon
   sind falsche Freunde. Portugiesisch *brincar* („spielen“) ist mirandesisch *gaiar*,
   denn mirandesisch *brincar* bedeutet „springen“. Portugiesisch *bolo* („Kuchen“) ist
   *bolho*, denn mirandesisch *bolo* bedeutet „Flug“.
2. **Wortlisten.** 1.699 Wörter, die die Orthografiekonvention von 1999 aufführt, dann
   10.106 Wörter, die aus 113.593 Parallelzeilen gelernt wurden, überwiegend aus
   Wikipedia. Wo die Schreibenden uneins sind (*lhéngua* und *léngua*), gewinnt die
   häufigste Form, aber die Form der Konvention schlägt die des Korpus.
3. **Schreibregeln** für den Rest: *v* → *b*, *-ção* → *-çon*, *es-* → *s-* und die
   Verbendungen der Konvention.

Manche Regeln beachten die Wörter in der Umgebung eines Wortes. *Não* ist *nun* vor
einem Verb und *nó* vor einer Pause: *el dixo que nó*.

## Wie gut sind sie?

chrF2 misst auf einer Skala von 0 bis 100, wie viele Zeichenfolgen eine Übersetzung mit
der Referenz gemeinsam hat. Als Basis dient das unveränderte Kopieren des Portugiesischen.

Für Barranquenho:

| Testmenge | Zeilen | Portugiesisch kopieren | pt2barranquenho |
| :--- | ---: | ---: | ---: |
| Der Beispieltext der Convenção selbst | 8 | 59,1 | 94,8 |
| Die Beispiele in den beiden Büchern (die Regeln stammen daraus) | 321 | 40,3 | 85,2 |
| Sätze aus anderen Quellen, auf die Norm von 2025 umgeschrieben | 34 | 34,2 | 61,7 |

Die erste Menge ist der beste Test für fortlaufenden Text: Die Regeln wurden nicht aus
ihr abgeleitet. Die dritte besteht aus ungesehener gesprochener Sprache aus älteren
Quellen. Sie ist schwierig, weil sich Wörter und Grammatik dieser Sprecher von denen in
den Büchern unterscheiden.

Für Mirandesisch, im Vergleich mit MADLAD-400:

| Testmenge | Zeilen | Portugiesisch kopieren | MADLAD-400 3B | Nur Regeln | pt2mirandese |
| :--- | ---: | ---: | ---: | ---: | ---: |
| Wikimedia-Übersetzungen (Test-Split) | 1.489 | 62,4 | 89,0 | 87,2 | 94,7 |
| Tatoeba, Alltagssätze | 35 | 35,1 | 48,0 | 50,1 | 64,3 |

„Nur Regeln“ schaltet die Wortlisten aus. Das ist der ehrliche Wert für ungesehenen
Text, denn die Wortlisten lernen aus dem gesamten Paralleltext, Testmengen
eingeschlossen. Bei enzyklopädischem Text kommen die Regeln allein einem Modell mit
3 Milliarden Parametern nahe. Bei Alltagssätzen sind sie besser. Mit den Listen ist
pt2mirandese ein 408 KB großes Python-Wheel, das auf jeder CPU läuft, während MADLAD
etwa 5 GB braucht.

## Was man damit machen kann

- **Im Browser ausprobieren.** Beide haben eine Demo auf Hugging Face:
  [pt2barranquenho](https://huggingface.co/spaces/TigreGotico/pt2barranquenho) und
  [pt2mirandese](https://huggingface.co/spaces/TigreGotico/pt2mirandese). Die Seite
  lädt das Paket mit Pyodide, sodass die Regeln in Ihrem Browser laufen und kein Server
  Ihren Text sieht.
- **Eine Anwendung übersetzen.** Füttern Sie die portugiesischen Nachrichtendateien ein.
  Die Platzhalter bleiben erhalten, und ein Sprecher korrigiert den Entwurf, was
  schneller geht als Übersetzen von Grund auf.
- **Trainingsdaten erzeugen.** Der Mirandesisch-Übersetzer existiert teilweise, um
  synthetischen Paralleltext für ein späteres neuronales Modell zu erzeugen.
- **Aus anderen Sprachen übersetzen.** [linguonnx](https://github.com/TigreGotico/linguonnx)
  leitet Portugiesisch über pt2mirandese ins Mirandesische, sodass Englisch das
  Mirandesische über das Portugiesische erreichen kann.

## Was sie nicht können

- **Kein Sprecher hat die Barranquenho-Ausgabe geprüft.** Ihre Regeln stammen nur aus
  den Büchern.
- **Ungesehener Alltagstext bleibt schwierig.** Der Barranquenho-Wert für externe
  Sätze liegt bei 61,7, und Mirandesisch verfehlt Alltagswörter wie *teç* für *pele*
  („Haut“) sowie Redewendungen.
- **Genuswechsel sind im Mirandesischen nicht vollständig.** Wenn die Wortliste das
  Genus eines Nomens ändert, folgt der Artikel nicht immer.
- **Nur eine Richtung.** Beide übersetzen aus dem europäischen Portugiesisch, nicht
  zurück.

## Herunterladen

- [pt2barranquenho auf GitHub](https://github.com/TigreGotico/pt2barranquenho) und
  [auf PyPI](https://pypi.org/project/pt2barranquenho/)
- [pt2mirandese auf GitHub](https://github.com/TigreGotico/pt2mirandese) und
  [auf PyPI](https://pypi.org/project/pt2mirandese/)
