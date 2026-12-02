---
title: "numtag : pourquoi « duas dúzias » vaut 24, et non 2"
description: "Les nombres se cachent dans le texte sous forme de chiffres, de mots, d'ordinaux, de fractions et de mélanges comme « 2 milhões e meio ». numtag les trouve tous, donne leur valeur exacte sous forme de chaîne, leur type et leur position, et réécrit les valeurs en toutes lettres. Pourquoi il existe, comment il fonctionne et ce qu'on peut en faire."
date: 2026-11-16
lang: fr
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "numtag"
  - "NLP"
  - "numbers"
  - "OVOS"
  - "TTS"
draft: false
---

Un nombre dans un texte se réduit rarement à des chiffres :

| Texte | Valeur |
| :--- | :--- |
| o vigésimo terceiro lugar (« vingt-troisième place ») | 23e |
| tenho duas dúzias de ovos (« j'ai deux douzaines d'œufs ») | 24 |
| dreihundertzweiundvierzig Bücher | 342 |
| un milione e duecentomila | 1 200 000 |
| 2 milhões e meio | 2 500 000 |

Un assistant vocal doit lire ces nombres dans les commandes. Un synthétiseur vocal doit
les prononcer. Un script d'extraction de données doit les trouver dans des documents.
Chaque tâche demande la valeur exacte, et la plupart demandent aussi de savoir où se
trouve le nombre dans le texte.

## Un billion n'est pas toujours un billion

Un article de presse à Lisbonne dit « um bilião de euros ». Un article à São Paulo dit
« um bilhão de reais ». Les deux mots semblent n'en faire qu'un, et tous deux
ressemblent à l'anglais « billion ». Ce ne sont pas les mêmes nombres :

| Texte | Langue | Valeur |
| :--- | :--- | ---: |
| one billion dollars | en | 1 000 000 000 |
| um bilhão de reais | pt-BR | 1 000 000 000 |
| um bilião de euros | pt-PT | 1 000 000 000 000 |
| un milliard d'euros | fr-FR | 1 000 000 000 |
| un billion | fr-FR | 1 000 000 000 000 |
| eine Billion | de-DE | 1 000 000 000 000 |

L'anglais et le portugais brésilien utilisent l'**échelle courte** : chaque nouveau mot
(billion, trillion) vaut mille fois le précédent. Le portugais européen, le français et
l'allemand utilisent l'**échelle longue** : chaque nouveau mot vaut un *million* de fois
le précédent, et les paliers intermédiaires ont leur propre nom (milliard, Milliarde) ou
une locution (« mil milhões »). Un traducteur qui associe « bilião » à « billion » se
trompe d'un facteur 1 000.

numtag lit le mot selon l'échelle de l'étiquette de langue que vous lui donnez, et
écrit les valeurs de la même façon :

```python
from numtag import spell

for lang in ["en", "pt-BR", "pt-PT", "fr-FR", "de-DE", "es-ES", "it-IT"]:
    print(lang, spell("1" + "0" * 9, lang)[0].text, "|", spell("1" + "0" * 12, lang)[0].text)
```

```text
en one billion | one trillion
pt-BR um bilhão | um trilhão
pt-PT mil milhões | um bilião
fr-FR un milliard | un billion
de-DE eine Milliarde | eine Billion
es-ES mil millones | un billón
it-IT un miliardo | un bilione
```

Le Portugal et le Brésil montrent le problème au sein d'une même langue. Ils ne
comptent pas seulement les grands nombres différemment, ils écrivent aussi les petits
différemment :

| Valeur | pt-PT | pt-BR |
| ---: | :--- | :--- |
| 14 | catorze | quatorze |
| 16 | dezasseis | dezesseis |
| 19 | dezanove | dezenove |
| 10^9 | mil milhões | um bilhão |
| 10^12 | um bilião | um trilhão |
| 10^30 | um quintilião | um nonilhão |

Le lecteur accepte toutes les graphies des deux variétés : « dezesseis » dans un texte
européen vaut toujours 16. L'écrivain, lui, donne la forme de la variété demandée. Une
voix brésilienne dit « dezesseis » et une voix européenne dit « dezasseis ».

L'écart grandit avec la taille du nombre. 10^30 est « one nonillion » en anglais et
« um quintilião » en portugais européen. Comme numtag conserve les valeurs sous forme de
chaînes de chiffres, il n'a pas de limite supérieure : 10^39 en russe s'écrit
« дуодециллион ».

## Pourquoi nous avons écrit notre propre outil

La conception habituelle prévoit un module par langue, avec son propre lecteur et son
propre écrivain, et renvoie un `int` ou un `float`. Cette conception a trois limites :

- **Chaque langue avait ses propres bogues.** La même idée était réécrite dans chaque
  langue, si bien qu'une correction en portugais ne servait à rien pour l'italien.
- **Une seule valeur par texte.** Elle renvoyait un nombre pour tout le texte, sans
  position. « Mets un minuteur de 5 minutes et appelle maman à 6 heures » contient deux
  nombres.
- **Des flottants binaires.** Un flottant ne peut pas représenter 0,1 exactement, donc
  0,1 + 0,2 donne 0,30000000000000004, et un écrivain lit cette erreur à voix haute. Un
  flottant ne garde aussi qu'environ 16 chiffres significatifs.

[**numtag**](https://github.com/TigreGotico/numtag) part d'une conception différente.

```bash
uv pip install --prerelease=allow numtag
```

## Chaque nombre, avec sa place dans le texte

```python
from numtag import tag_numbers

text = "Chegou em vigésimo terceiro lugar, com 2 milhões e meio de votos e um quarto dos lugares."
for m in tag_numbers(text, "pt-PT"):
    print(m.text, m.char_span, m.value, m.kind)
```

```text
vigésimo terceiro  (10, 27)  '23'       ORDINAL
2 milhões e meio   (39, 55)  '2500000'  CARDINAL
um quarto          (67, 76)  '0.25'     FRACTION
```

Chaque mention a son texte, son intervalle de caractères, sa valeur, son type
(cardinal, ordinal ou fraction), sa forme (chiffres ou mots) et un indice de confiance.
« 2 milhões e meio » mêle chiffres et mots, et reste un seul nombre. Toutes les sorties
proviennent de numtag 0.50.0a1.

L'intervalle est important. [chronologia](https://github.com/TigreGotico/chronologia),
le lecteur de dates, l'utilise pour trouver les nombres dans « daqui a duas semanas » ou
« vinte e sete de novembro ». [text2spoken](https://github.com/TigreGotico/text2spoken)
appelle `spell` pour dire chaque nombre en toutes lettres.

## Les valeurs sont des chaînes

numtag donne chaque valeur sous forme de chaîne de chiffres : `"1200000"`, `"0.25"`,
`"3/4"`. Il ne convertit jamais en flottant, donc aucun arrondi binaire n'intervient.
Une chaîne n'a pas non plus de plafond.

```python
from numtag import spell

spell("0.3", "en")[0].text            # 'zero point three'
spell("1" + "0" * 30, "pt-PT")[0].text  # 'um quintilião'
spell("1" + "0" * 39, "ru")[0].text     # 'дуодециллион'
```

Si l'appelant a besoin d'un nombre, il convertit lui-même la chaîne : `int(m.value)`
ou `Decimal(m.value)`. Ce choix revient à l'appelant, pas à l'analyseur.

## L'ambiguïté est bien réelle

Les nombres se cachent dans des mots ordinaires. En portugais, « segundo » signifie
« deuxième », mais aussi « selon » :

```python
tag_numbers("segundo o jornal choveu", "pt-PT")
# []    "according to the newspaper, it rained"
```

numtag ne renvoie rien ici, et c'est la bonne réponse. Un lecteur de nombres qui voit un
nombre dans chaque « segundo » casse toutes les phrases qui citent une source.

Certaines règles semblaient correctes et ont été abandonnées avant la fusion. L'une
d'elles faisait de « só um » (« juste un ») un décompte sûr de 1. Puis « É só um
exemplo » (« ce n'est qu'un exemple ») devenait un 1 certain, et la règle a donc été
retirée. Une règle kabyle pour les fractions (« N seg M ») lisait aussi « un des trois »
comme une fraction, et a donc été retirée elle aussi. Ces deux cas ont maintenant des
tests qui doivent rester négatifs.

## La langue est une donnée

Dans numtag, chaque langue est un lexique JSON : ses mots de nombres, ses mots d'échelle,
ses ordinaux et ses fractions. Un seul moteur les lit tous, et un seul écrivain les dit.
Aucune langue n'a son propre code Python.

Chaque forme d'un lexique cite une source : une grammaire, un dictionnaire ou un
locuteur natif. Une forme qui ne fait que suivre un modèle, sans source qui l'atteste,
est marquée SILVER. Le lecteur accepte toutes les graphies que les gens écrivent.
L'écrivain donne d'abord la graphie standard, puis les variantes. Le kabyle montre
pourquoi les deux comptent. Un locuteur natif écrit 100 « mya ». Le dictionnaire de
Dallet de 1982 écrit « meyya ». numtag lit les deux, écrit « mya » et liste « meyya »
comme variante.

### Ce que nous n'avons pas fait

- **Tester contre num2words ou babel.** Une autre bibliothèque peut se tromper de la
  même façon. Les tests comparent avec des lignes citées, pas avec un autre code.

## Face aux autres bibliothèques de nombres

Comment numtag se compare-t-il aux paquets de nombres que les gens utilisent déjà ? Nous
l'avons testé contre [text2num](https://pypi.org/project/text2num/) 3.1.0 et
[number-parser](https://pypi.org/project/number-parser/) 0.3.2 sur 3 510 phrases dans
12 langues, environ 300 par langue. Un modèle a écrit chaque phrase autour d'un nombre
(cardinaux, ordinaux, décimaux et fractions), et un second modèle l'a vérifiée. C'est un
jeu de régression, pas un jeu de données réservé.

Les paquets font des tâches différentes, nous avons donc comparé ce qui est comparable :

| Paquet | Entrée | Sortie | Positions |
| :--- | :--- | :--- | :--- |
| numtag `tag_numbers` | une phrase | tous les nombres, avec leur type | oui |
| text2num `text2num` | les mots du nombre seulement | une valeur | non |
| text2num `alpha2digit` | une phrase | la phrase, avec des chiffres | non |
| number-parser `parse` | une phrase | la phrase, avec des chiffres | non |

Le test donne à chaque paquet la phrase entière et vérifie la valeur trouvée :

<picture>
  <source srcset="/blog/numtag/thirdparty-sentence-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/numtag/thirdparty-sentence-light.svg" alt="Diagramme en barres de la part de phrases lues correctement par langue. numtag : pt-PT 0,97, pt-BR 0,98, es-CO 0,95, fr 0,94, it 0,93, de 0,98, nl 0,89, da 1,00, hi 0,86, kab 0,60, bn 0,47, mwr 0,73. text2num : de 0,76 à 0,85 dans les huit langues européennes, aucune prise en charge de hi, kab, bn et mwr. number-parser : es-CO 0,34, hi 0,37." width="900" loading="lazy">
</picture>

numtag lit 93 à 100 % des phrases dans sept langues européennes, et 89 % en néerlandais.
text2num en lit 76 à 85 % dans les mêmes langues. number-parser prend en charge deux des
douze langues, et en lit environ un tiers. Pour le kabyle, le bengali et le marwari,
numtag est le seul paquet qui les lit. Ses langues les plus faibles sont le bengali
(0,47) et le kabyle (0,60).

Seul numtag donne la position de chaque nombre. Les autres paquets réécrivent la phrase
avec des chiffres, et l'appelant doit donc retrouver le nombre.

Le test d'échelle montre la différence le plus clairement :

| Texte | Valeur correcte | numtag | text2num |
| :--- | ---: | :--- | :--- |
| um bilião (pt-PT) | 10^12 | 10^12 | 10^9, faux |
| um bilhão (pt-BR) | 10^9 | 10^9 | 10^9 |
| un billion (fr) | 10^12 | 10^12 | erreur |
| eine Milliarde (de) | 10^9 | 10^9 | erreur |
| eine Billion (de) | 10^12 | 10^12 | erreur |

numtag lit correctement les 27 cas d'échelle et de graphie, et les écrit correctement.
Pour l'écriture, [num2words](https://pypi.org/project/num2words/) est aussi correct sur
tous les cas qu'il prend en charge.

Il y a un coût. numtag prend environ 2,1 ms par phrase sur un cœur d'ordinateur
portable, et text2num environ 0,02 ms. numtag cherche tous les types de nombres avec
leur position et leur type, et lit des langues que les autres ne prennent pas en
charge. Pour une commande vocale ou un document, 2 ms est peu. Pour un lot de millions
de phrases en anglais ou en français seulement, text2num est plus rapide.

### Face à la bibliothèque standard

Python lit les chaînes de chiffres avec `float` et `Decimal`. Un flottant est binaire,
il ne peut donc pas représenter exactement la plupart des valeurs décimales :

| Entrée | float | valeur numtag |
| :--- | :--- | :--- |
| « zero vírgula um », puis ajouter 0,2 | `0.1 + 0.2` = 0,30000000000000004 | "0.1", exact |
| 2,675, arrondi à 2 décimales | `round(2.675, 2)` = 2,67 | "2.675", exact |
| un nombre à 17 chiffres significatifs | le 17e chiffre est perdu | les 17 chiffres conservés |
| un nonillion (10^30) | `int(float(10**30))` = 1000000000000000019884624838656 | « 1 » suivi de 30 zéros |
| 10^309 | `float("1e309")` = inf | une chaîne de chiffres, sans limite |

`Decimal` est exact lui aussi, mais il ne lit que des chiffres. Il ne peut pas lire
« dois milhões e meio ».

## Ce qu'on peut en faire

- **Lire des commandes.** Un assistant vocal lit « mets un minuteur de vingt minutes »
  avec `tag_numbers`, et obtient la valeur et sa place dans la commande.
- **Dire des nombres.** Les skills d'alertes, de comptage et de diagnostic appellent
  `spell` directement. text2spoken utilise `spell` pour dire les nombres.
- **Lire des dates.** chronologia trouve les nombres dans les dates avec `tag_numbers`.
- **Extraire des données.** Sortir chaque quantité d'un document, avec sa position et
  une valeur exacte. Les prix, les comptes et les pourcentages gardent tous leurs
  chiffres.
- **Nettoyer des transcriptions.** Transformer « twenty-one » et « 21 » en la même
  valeur avant de comparer deux transcriptions.

## Où il échoue

Le lecteur couvre plus de langues que l'écrivain : `spell` écrit 29 lexiques (24
langues). Les fractions nommées en hindi ne sont pas encore lues. ढाई सौ (« deux cent
cinquante », littéralement « deux et demi cent ») ne donne rien.

## Essayez-le

Le [Space numtag](https://huggingface.co/spaces/TigreGotico/numtag) s'exécute dans votre
navigateur. Il installe la dernière version alpha depuis PyPI et propose des phrases
d'exemple pour environ 50 langues.
