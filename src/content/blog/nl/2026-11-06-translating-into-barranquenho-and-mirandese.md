---
title: "Vertalen naar Barranquenho en Mirandees"
description: "Twee kleine talen van Portugal hebben bijna geen tekst om een vertaalmodel op te trainen. pt2barranquenho en pt2mirandese vertalen vanuit het Portugees met regels die hun bronnen vermelden, en ze draaien in een browser zonder server."
date: 2026-11-06
updated: 2026-12-21
lang: nl
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Barranquenho"
  - "Mirandese"
  - "machine translation"
  - "low-resource languages"
draft: false
---

Portugal heeft naast het Portugees nog twee talen, en beide zijn klein.

**Barranquenho** is de taal van Barrancos, een stad met ongeveer 1.500 inwoners aan de
grens met Spanje. Het heeft een Portugese basis met kenmerken van het Andalusisch en
het Extremeens Spaans. Portugal erkende het in 2021 als cultureel erfgoed, en de eerste
spellingconventie, grammatica en het eerste woordenboek verschenen pas in 2025.

**Mirandees** (*lhéngua mirandesa*) is een Asturisch-Leonese taal uit de Terra de
Miranda, in het noordoosten. Het heeft minder dan 4.000 sprekers en is in zijn regio
samen met het Portugees officieel erkend.

Een vertaalmodel leert van parallelle tekst: veel zinnen samen met hun vertalingen. Voor
Barranquenho bestaat geen parallel corpus. Voor het Mirandees is er wat Wikipedia-tekst,
een neuraal systeem (MADLAD-400 3B, een Google-model met 3 miljard parameters dat de
vertaaldienst van Wikimedia gebruikt) en een ouder regelgebaseerd hulpmiddel in
JavaScript. Apertium, het gebruikelijke regelgebaseerde platform voor kleine talen,
heeft voor geen van beide talen een paar. We zochten op GitHub, Hugging Face en het web
en vonden geen andere vertaler naar het Barranquenho, dus `pt2barranquenho` is voor
zover we weten de eerste.

Eerder schreven we [g2p_barranquenho](https://github.com/TigreGotico/g2p_barranquenho),
een uitspraakmodel voor de taal. Deze twee vertalers zijn de volgende stap: zij schrijven
de tekst.

## Wat ze doen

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

Dezelfde Portugese zinnen in beide talen (pt2barranquenho 1.0.4a1,
pt2mirandese 0.5.2a1):

| Portugees | Barranquenho | Mirandees |
| :--- | :--- | :--- |
| A minha mãe disse-me que o leite estava frio. | A minha mãi me dissi que a lêti ehtaba friu. | La mie mai dixo-me que l lheite staba friu. |
| O livro do meu pai está na mesa. | U libru du mê pai ehtá na mesa. | L lhibro de l miu pai stá na mesa. |
| As meninas brincavam. | Ah menina brincabon. | Las ninas gaiában. |
| Ele disse que não. | Eli dissi que nãu. | El dixo que nó. |
| Lisboa é a capital de Portugal. | Lihboa é a capitá de Portugá. | Lisboua ye la capital de Pertual. |

De twee talen gaan in verschillende richtingen. Barranquenho verandert *s* voor een
medeklinker in *h* (*Lihboa*), laat een slot-*l* of -*r* na de beklemtoonde klinker
vallen (*capitá*) en zet een voornaamwoord voor het werkwoord (*me dissi*). Zijn *leite*
is vrouwelijk, *a lêti*, omdat het geslacht het Spaanse *la leche* volgt. Mirandees
schrijft *lh-* in traditionele woorden (*lhibro*, *lheite*), gebruikt eigen lidwoorden
(*l*, *la*) en heeft eigen woorden: *gaiar* voor "spelen".

Beide vertalers laten sjabloonplaatsen zoals `{name}` ongemoeid, zodat ze de
berichtbestanden van een applicatie kunnen omzetten:

```python
to_mirandese("Olá {name}, o alarme está ligado.")
# 'Oulá {name}, l'alarme stá ligado.'
```

## Barranquenho: regels uit twee boeken

Zonder corpus zijn de enige bronnen de twee naslagwerken van 2025, van de Universiteit
van Évora: de *Convenção Ortográfica do Barranquenho* en de *Gramática Básica de
Barranquenho*, van M. F. Gonçalves, M. V. Navas en V. M. D. Correia.

Elke regel in `pt2barranquenho` noemt het onderdeel van het boek waaruit hij komt. Een
tabel citeert dat onderdeel met paginanummer, en een test faalt als de regel en het
citaat niet overeenkomen. Waar de twee boeken elkaar tegenspreken, wint de Convenção, en
de repository somt elk geval op.

De regels beslaan spelling (*viva* → *biba*), de slotklinkers (*tempo* → *tempu*), de
sisklanken, de werkwoordsuitgangen (*-ava* → *-aba*), de plaats van het voornaamwoord, de
omschrijvingen, de bezittelijke voornaamwoorden en de gesloten woordklassen. Sommige
regels zijn grammatica, geen spelling. Barranquenho gebruikt bij sommige werkwoorden een
voornaamwoord waar het Portugees er geen heeft:

```python
to_barranquenho("O meu avô já morreu.")
# 'U mê abô já se morreu.'
```

Sommige zelfstandige naamwoorden krijgen het andere geslacht, zoals in het Spaans: *as
laranjeiras* → *uh laranjêru*. En 13 zelfstandige naamwoorden zijn een ander woord:
*cócegas* → *cohquilha*, *javali* → *jabardu*.

## Mirandees: regels, woordenlijsten en een moedertaalspreker

Voor het Mirandees is meer tekst beschikbaar, dus de vertaler gebruikt drie lagen. Een
woord gaat naar de eerste laag die het kent.

1. **Correcties van een moedertaalspreker** gaan boven alles. Sommige daarvan zijn valse
   vrienden. Het Portugese *brincar* ("spelen") is in het Mirandees *gaiar*, omdat
   Mirandees *brincar* "springen" betekent. Het Portugese *bolo* ("taart") is *bolho*,
   omdat Mirandees *bolo* "vlucht" betekent.
2. **Woordenlijsten.** 1.699 woorden die de spellingconventie van 1999 vermeldt, daarna
   10.106 woorden geleerd uit 113.593 parallelle rijen, vooral uit Wikipedia. Waar de
   schrijvers het oneens zijn (*lhéngua* en *léngua*), wint de meest frequente vorm, maar
   de vorm van de conventie gaat boven die van het corpus.
3. **Spellingregels** voor de rest: *v* → *b*, *-ção* → *-çon*, *es-* → *s-* en de
   werkwoordsuitgangen van de conventie.

Sommige regels kijken naar de woorden rondom een woord. *Não* is *nun* voor een
werkwoord en *nó* voor een pauze: *el dixo que nó*.

## Hoe goed zijn ze?

chrF2 meet hoeveel tekenreeksen een vertaling gemeen heeft met de referentie, van 0 tot
100. Het Portugees ongewijzigd kopiëren is de basislijn.

Voor Barranquenho:

| Testset | Rijen | Portugees kopiëren | pt2barranquenho |
| :--- | ---: | ---: | ---: |
| De eigen voorbeeldtekst van de Convenção | 8 | 59,1 | 94,8 |
| De voorbeelden in de twee boeken (de regels komen eruit voort) | 321 | 40,3 | 85,2 |
| Zinnen uit andere bronnen, herschreven naar de norm van 2025 | 34 | 34,2 | 61,7 |

De eerste set is de beste test voor doorlopende tekst: de regels zijn er niet op
gebaseerd. De derde is ongeziene spraak uit oudere bronnen. Die is moeilijk, omdat de
woorden en de grammatica van die sprekers van de boeken verschillen.

Voor Mirandees, tegenover MADLAD-400:

| Testset | Rijen | Portugees kopiëren | MADLAD-400 3B | Alleen regels | pt2mirandese |
| :--- | ---: | ---: | ---: | ---: | ---: |
| Wikimedia-vertalingen (testsplit) | 1.489 | 62,4 | 89,0 | 87,2 | 94,7 |
| Tatoeba, alledaagse zinnen | 35 | 35,1 | 48,0 | 50,1 | 64,3 |

"Alleen regels" zet de woordenlijsten uit. Dat is de eerlijke score op ongeziene tekst,
omdat de woordenlijsten leren van alle parallelle tekst, testsets inbegrepen. Op
encyclopedische tekst komen de regels alleen dicht bij een model met 3 miljard
parameters. Op alledaagse zinnen zijn ze beter. Met de lijsten is pt2mirandese een
Python-wheel van 408 KB dat op elke CPU draait, terwijl MADLAD ongeveer 5 GB nodig heeft.

## Wat je ermee kunt doen

- **Probeer ze in een browser.** Beide hebben een demo op Hugging Face:
  [pt2barranquenho](https://huggingface.co/spaces/TigreGotico/pt2barranquenho) en
  [pt2mirandese](https://huggingface.co/spaces/TigreGotico/pt2mirandese). De pagina
  laadt het pakket met Pyodide, dus de regels draaien in je browser en geen enkele
  server ziet je tekst.
- **Vertaal een applicatie.** Geef de Portugese berichtbestanden als invoer. De
  plaatsaanduidingen blijven intact, en een spreker corrigeert het concept, wat sneller
  gaat dan vanaf nul vertalen.
- **Maak trainingsdata.** De Mirandese vertaler bestaat deels om synthetische parallelle
  tekst te maken voor een later neuraal model.
- **Vertaal vanuit andere talen.** [linguonnx](https://github.com/TigreGotico/linguonnx)
  stuurt Portugees via pt2mirandese naar het Mirandees, zodat Engels het Mirandees via het
  Portugees kan bereiken.

## Wat ze niet kunnen

- **Geen enkele spreker heeft de Barranquenho-uitvoer beoordeeld.** De regels komen alleen
  uit de boeken.
- **Ongeziene alledaagse tekst blijft moeilijk.** De Barranquenho-score op externe zinnen
  is 61,7, en het Mirandees mist alledaagse woorden zoals *teç* voor *pele* ("huid") en
  idiomen.
- **Geslachtswisselingen zijn in het Mirandees niet volledig.** Als de woordenlijst het
  geslacht van een zelfstandig naamwoord verandert, volgt het lidwoord niet altijd.
- **Maar één richting.** Beide vertalen vanuit Europees Portugees, niet terug.

## Download ze

- [pt2barranquenho op GitHub](https://github.com/TigreGotico/pt2barranquenho) en
  [op PyPI](https://pypi.org/project/pt2barranquenho/)
- [pt2mirandese op GitHub](https://github.com/TigreGotico/pt2mirandese) en
  [op PyPI](https://pypi.org/project/pt2mirandese/)
