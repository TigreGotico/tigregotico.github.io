---
title: "chronologia : de « vendredi prochain à 3 h » à il y a 66 millions d'années"
description: "Un assistant vocal doit transformer « daqui a duas semanas » ou « von Juni bis August » en un intervalle sur un calendrier. chronologia y parvient avec un seul moteur, des données de langue, 18 calendriers et des dates sans limite d'année. Pourquoi, comment, et ce que vous pouvez construire avec."
date: 2026-11-19
lang: fr
updated: 2026-12-02
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "chronologia"
  - "NLP"
  - "dates"
  - "calendars"
  - "OVOS"
draft: false
---

Dites ces quatre phrases à un assistant vocal :

- « The meeting is on the second of May. » (« La réunion est le deux mai. »)
- « Daqui a duas semanas. » (« Dans deux semaines. »)
- « Tenho uma reunião às três e meia. » (« J'ai une réunion à trois heures et demie. »)
- « Von Juni bis August. » (« De juin à août. »)

Chacune désigne un moment sur un calendrier. Un assistant vocal doit le trouver avant de
pouvoir créer un rappel, répondre à « quel jour est-ce ? » ou lire la météo de ce jour.
Avec un « maintenant » fixé au 27 novembre 2026, 10:00 :

| Phrase | Sens |
| :--- | :--- |
| the meeting is on the second of may | 2 mai 2027 |
| daqui a duas semanas | 11 décembre 2026, 10:00 |
| tenho uma reunião às três e meia | aujourd'hui, 15:30 |
| von Juni bis August | du 1er juin au 1er septembre 2027 |

Ce ne sont pas des formes rares. Ce sont des phrases que l'on dit tous les jours, dans toutes les langues.

## Un seul moteur pour toutes les langues

La méthode habituelle pour lire les dates est une boucle de règles écrite à la main pour chaque
langue. Cela fonctionne pour une langue. Avec plusieurs langues, la même règle est réécrite
dans chaque boucle, et chaque copie a ses propres bogues : une correction en portugais ne
change rien pour l'allemand.

[**chronologia**](https://github.com/TigreGotico/chronologia) a un seul moteur qui lit les
données de chaque langue. Une correction dans le moteur corrige toutes les langues. Les
nombres à l'intérieur d'une date, comme « duas » dans « daqui a duas semanas », viennent de
[numtag](/blog/2026-11-16-numtag-find-every-number-in-a-text), le lecteur de nombres de l'article précédent.

```bash
uv pip install --prerelease=allow chronologia
```

```python
import datetime as dt
from chronologia import extract_timespan

anchor = dt.datetime(2026, 11, 27, 10, 0)
r = extract_timespan("tenho uma reunião às três e meia", "pt-PT", anchor)
# start 2026-11-27 15:30, end 15:31, remainder 'tenho uma reunião'
```

Tous les résultats de cet article viennent de chronologia 0.48.2a2, avec cette ancre.

## Une expression désigne une durée

Un lecteur simple renvoie un seul instant. Mais « juin » n'est pas un instant. C'est un mois.
« 15 h » est une minute. « Les années 1990 » sont dix ans. Si un lecteur renvoie un instant
pour « juin », l'appelant ne peut pas savoir s'il s'agit de la première seconde de juin ou du
mois entier.

chronologia renvoie un **intervalle semi-ouvert**, `[start, end)`. La largeur de l'intervalle
est l'incertitude. « Às três e meia » a une largeur d'une minute. « Von Juni bis August »
débute le 1er juin et se termine le 1er septembre : il contient donc tout le mois d'août.
L'intervalle connaît sa propre résolution grâce à sa largeur, donc aucune étiquette séparée
ne peut contredire la valeur.

Le texte qui n'est pas une date revient sous forme de **reste** (*remainder*). « The meeting is on the
second of may » donne l'intervalle et le reste « the meeting is ». Un skill peut utiliser le
reste comme titre du rappel.

## Des dates sans limite d'année

Le `datetime` de Python s'arrête à l'an 1 et à l'an 9999. C'est suffisant pour une application
de calendrier, mais pas pour « le Jurassique » ou « il y a 66 millions d'années ». chronologia
a son propre type de date, `AstroDate`. Il se comporte comme un `datetime`, mais sans limite
d'année. Il utilise la numérotation astronomique des années, où 1 av. J.-C. est l'an 0.

```python
extract_timespan("66 million years ago", "en", anchor)
# start year -65998050, end year -64998050: a span one million years wide
```

L'intervalle a une largeur d'un million d'années. Quand un intervalle est trop large pour
`timedelta` (environ 2,74 millions d'années), chronologia renvoie à la place une
`WideDuration`.

## 18 calendriers

Chaque calendrier de chronologia se convertit par le numéro de jour julien, un décompte de
jours que tous les calendriers partagent. Il y a 18 calendriers, parmi lesquels les
calendriers hébraïque, islamique (civil et Umm al-Qura), chinois, copte, éthiopien, bahá'í,
républicain français et le compte long maya.

```python
from datetime import date
from chronologia import CALENDARS

CALENDARS["hebrew"].from_astro(date(2026, 11, 27))       # 5787-09-17
CALENDARS["umm_al_qura"].from_astro(date(2026, 11, 27))  # 1448-06-17

extract_timespan("the 15th of Ramadan 1446", "en", anchor)
# 2025-03-15
```

Chaque intervalle porte aussi une **base** : exacte, tabulée, reconstruite ou prédite. Un mois
islamique qui débute quand on voit la nouvelle lune n'a pas de date exacte dans le futur.
chronologia le donne comme un intervalle de deux jours avec la base `predicted`. Les ides de
mars de l'an 44 av. J.-C., dans le calendrier julien proleptique, tombent le 13 mars du
calendrier grégorien.

## De la grammaire, pas seulement des mots

En hindi, कल signifie à la fois « hier » et « demain ». Une liste de mots ne peut pas décider
lequel. Le verbe décide :

```python
extract_timespan("कल की दावत कैसी थी", "hi", anchor)       # 2026-11-26
extract_timespan("कल की दावत में आना ज़रूर", "hi", anchor)  # 2026-11-28
```

Dans la première phrase, le verbe थी est une forme passée de होना (« être »), donc कल est
hier. Dans la seconde, आना est un impératif, donc कल est demain. S'il n'y a pas de verbe, ou
s'il y a des verbes aux deux temps, chronologia ne devine pas et ne renvoie aucune date,
parce que, selon un locuteur natif du hindi, le mot seul dépend du contexte. Les listes de
verbes au passé et au futur sont des fichiers de données, pas du code.

## La langue est une donnée

La plupart des langues de chronologia se résument à un fichier JSON, des listes de mots et un
jeu de tests de référence. Quelques-unes, comme le hindi, ont aussi un petit hook Python dans
le moteur pour des règles que le format de données n'exprime pas. Le dépôt a 62 dossiers de
langues, et il n'y a aucun Python dedans. Les nombres à l'intérieur des dates (« duas
semanas », « vinte e sete ») viennent de [numtag](https://github.com/TigreGotico/numtag), qui
lit les nombres dans de nombreuses langues.

Les cas difficiles sont consignés sous forme de décisions. Par exemple, « dans deux heures »
dit à 13:04 donne 15:04, et l'arrondir à 15:00 est un défaut. « Prochain » désigne la première
occurrence strictement après maintenant. Un mois sans jour (« en mars ») est ce mois-ci si
l'on y est, celui de l'année prochaine s'il est terminé, et sinon celui de cette année.

## Dire les dates

Le lecteur a un écrivain à ses côtés. Pour le portugais, `chronologia.spoken` écrit une date
ou une heure en toutes lettres, selon la norme européenne ou brésilienne :

```python
from chronologia.spoken import spoken_date
spoken_date("pt-BR", day=27, month=11, year=2026, weekday=4)
# 'sexta-feira vinte e sete de novembro de dois mil e vinte e seis'
```

[text2spoken](https://github.com/TigreGotico/text2spoken) utilise cet écrivain quand une voix
lit une date en portugais.

## Face aux autres bibliothèques de dates

Nous avons comparé chronologia 0.55.8a1 à trois paquets Python qui lisent des dates :
[dateparser](https://pypi.org/project/dateparser/) 1.5.1,
[parsedatetime](https://pypi.org/project/parsedatetime/) 2.6 et
[dateutil](https://pypi.org/project/python-dateutil/) 4.0.0. Le jeu de test compte 15 145
phrases dans 12 langues. Elles couvrent les jours de la semaine, les moments de la journée,
les heures, les jours fériés, les dates en deux parties, les formes fléchies et des mots
courants qui ressemblent seulement à des dates. Un modèle a écrit chaque phrase et un second
modèle l'a vérifiée. Python a calculé chaque date correcte à partir d'une ancre fixe. Un
modèle de langage a écrit les phrases et chronologia est ajusté sur elles : c'est donc un
jeu de régression, pas des données indépendantes. Le jeu est favorable à chronologia.

Les paquets ne font pas le même travail :

| Paquet | Entrée | Sortie | Positions |
| :--- | :--- | :--- | :--- |
| chronologia `extract_timespans` | une phrase | chaque date, sous forme d'intervalle | oui |
| dateparser `search_dates` | une phrase | chaque correspondance, sous forme d'instant | texte seulement |
| parsedatetime `nlp` | une phrase | chaque correspondance, sous forme d'instant | oui |
| dateutil `parse(fuzzy=True)` | une phrase | un instant | non |

dateutil ne lit que les noms de mois et de jours en anglais, donc le test ne l'a pas exécuté.
Le test donne à chaque paquet la phrase entière et vérifie sa première date :

<picture>
  <source srcset="/blog/chronologia/thirdparty-sentence-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/chronologia/thirdparty-sentence-light.svg" alt="Diagramme en barres de la part de phrases dont la date est lue correctement. chronologia : pt-PT 0,98, pt-BR 0,97, es-CO 0,88, fr 0,99, it 0,92, de 0,92, nl 0,97, da 0,86, hi 0,80, bn 0,80, kab 0,60, mwr 0,49. dateparser : 0,18 à 0,36, pas de kab ni de mwr. parsedatetime : 0,11 à 0,45 en pt-PT, pt-BR, es-CO, fr, de et nl." width="900" loading="lazy">
</picture>

Dans les huit langues européennes, chronologia lit 86 à 99 % des dates, dateparser 24 à
36 %, et parsedatetime 11 à 45 %. En hindi et en bengali, chronologia en lit 80 %, et
dateparser 25 % et 18 %. Pour le kabyle et le marwari, chronologia est le seul paquet. Il
lit 60 % des phrases en kabyle et 49 % des phrases en marwari.

L'autre côté compte aussi : un lecteur de dates ne doit pas trouver de dates là où il n'y en
a pas. « Verão » veut dire « été », mais dans « eles verão o filme » c'est un verbe : « ils
verront ». Un nombre seul n'est généralement pas un jour.

<picture>
  <source srcset="/blog/chronologia/thirdparty-false-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/chronologia/thirdparty-false-light.svg" alt="Diagramme en barres de la part de phrases sans date pour lesquelles un paquet donne une date ; plus bas est meilleur. chronologia : pt-PT 0,05, pt-BR 0,03, es-CO 0,30, fr 0,28, it 0,03, de 0,02, nl 0,06, da 0,15, hi 0,05, bn 0,01, kab 0,03, mwr 0,02. dateparser : pt-PT 0,14, pt-BR 0,08, es-CO 0,56, fr 0,60, it 0,00, de 0,69, nl 0,16, da 0,47, hi 0,39, bn 0,24. parsedatetime : pt-PT 0,08, pt-BR 0,03, es-CO 0,26, fr 0,29, de 0,42, nl 0,28." width="900" loading="lazy">
</picture>

Ici, chronologia donne le moins de fausses dates dans la plupart des langues, mais pas
dans toutes. En italien, il en donne 3 % contre 0 % pour dateparser. En espagnol, il en
donne 30 % contre 26 % pour parsedatetime. L'espagnol (30 %) et le français (28 %) sont
aussi ses taux les plus élevés. La plupart de ces phrases sont des pièges que nous avons
écrits exprès, mais chacune est un vrai défaut.

chronologia est aussi le plus lent : environ 12 ms par phrase sur un cœur d'ordinateur
portable, contre 1,6 ms pour dateparser et 0,2 ms pour parsedatetime. Il lit chaque date d'une
phrase comme un intervalle, avec sa grammaire. Pour une commande vocale, 12 ms est peu. Pour
des millions de lignes de journal avec des formats de date fixes, un analyseur plus simple est
plus rapide.

### Face à la bibliothèque standard

Le `datetime` de Python s'arrête à l'an 1 et à l'an 9999 :

| Entrée | `datetime` | chronologia |
| :--- | :--- | :--- |
| l'an 10000 | `date(10000, 1, 1)` : ValueError | +010000-01-01 |
| l'an 0 | `date(0, 1, 1)` : ValueError | 0000-01-01 |
| « 44 a.C. » (44 av. J.-C.) | aucune année avant 1 | année -43, en numérotation astronomique |
| « 27 de junho de 2017 » | `strptime(..., "%d de %B de %Y")` : ValueError dans la locale par défaut | 27 juin 2017 |
| « amanhã às cinco da tarde » | `fromisoformat` : ValueError | 2017-06-28 17:00 |

## Quel est son degré de certitude ?

Chaque lecture porte une `confidence`. Un assistant vocal s'en sert pour décider d'agir sur
une date ou de demander d'abord : « Demain à 15 h, c'est bien ça ? ». Le score est un rang,
pas une probabilité, et chronologia exporte deux seuils, `medium` et `high` :

```python
from datetime import datetime
from chronologia.extract import extract_candidates
from chronologia.extract.confidence import SETTINGS

print(SETTINGS)
# {'low': 0.0, 'medium': 0.4846, 'high': 0.7572}

now = datetime(2026, 12, 1, 10, 0)
for text, lang in [("le 14 juillet", "fr"), ("in two weeks", "en"), ("next summer", "en")]:
    best = extract_candidates(text, lang, now)[0]
    print(text, best.construction, round(best.confidence, 3))
# le 14 juillet holiday_ref 0.845
# in two weeks relative_offset 0.776
# next summer season_ref 0.048
```

Une politique simple : agir à `high`, confirmer entre `medium` et `high`, et redemander en
dessous de `medium`. Les lectures de saisons n'ont jamais été justes sur le jeu de référence,
parce que le début d'une saison dépend de la convention ; « next summer » obtient donc un
score bas.

Le score d'une lecture part d'un a priori sur sa construction : une date du calendrier, une
heure, une saison, etc. Ces a priori viennent de la précision mesurée de chaque construction
sur un cinquième des lignes du jeu de référence. Nous avons mesuré le résultat sur les quatre
autres cinquièmes (16 198 lignes), où rien n'a été ajusté. Avant, avec des a priori fixés à
la main, le score ne classait pas mieux que le hasard les bonnes lectures au-dessus des
mauvaises : AUROC 0,508. Maintenant l'AUROC est de 0,789. Il augmente dans les 12 langues
mesurées, et la hausse est significative dans 11 d'entre elles. En bengali, le score
classait déjà bien, et la hausse de 0,06 n'est pas significative.

<picture>
  <source srcset="/blog/chronologia-confidence/risk-coverage-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/chronologia-confidence/risk-coverage-light.svg" alt="Risque en fonction de la couverture pour les 11 312 lectures de test. Avant la correction, le risque monte et descend entre 0,07 et 0,24 et ne baisse pas quand la couverture baisse. Après la correction, il est de 0,04 à 20 % de couverture, 0,05 à 50 % et 0,08 à 80 %, et les deux courbes se rejoignent à 0,15 à couverture complète." width="900" loading="lazy">
</picture>

La courbe trie les lectures par confiance, garde la part du haut, et compte les erreurs parmi
elles. Parmi la moitié aux scores les plus élevés, 5,2 % sont fausses, contre 16,5 % avant. À
`high`, 96,2 % des lectures conservées sont justes, et `high` garde une lecture sur cinq au
lieu d'une sur douze. Le hindi (87,6 %) et le kabyle (88,3 %) restent sous l'objectif de 90 %
à `high`. Les lectures de « until Christmas » sont encore fausses avec un score élevé : l'erreur
est dans la lecture, pas dans le score. Le jeu de référence est un ensemble de régression de
phrases écrites en majorité par un modèle ; un texte réel peut donc donner d'autres chiffres.

## Ce que vous pouvez construire avec

- **Skills d'assistant vocal.** Les skills date-heure, alertes et météo d'OpenVoiceOS
  utilisent chronologia pour lire les dates et les heures dans les demandes.
- **Outils de calendrier.** Convertir une date en calendrier hébraïque ou islamique, trouver
  la date grégorienne d'une fête, ou afficher une date dans deux calendriers côte à côte.
- **Histoire et sciences.** Lire « le Jurassique », « 44 av. J.-C. » ou « il y a 66 millions
  d'années » dans un texte, et obtenir un intervalle que l'on peut trier et comparer avec des
  dates modernes.
- **Sortie vocale.** Donner à une voix portugaise une phrase correcte pour n'importe quelle date.

## Là où ça échoue

Le plus grand défaut ouvert est une fausse date dans un texte qui n'en contient pas. Un mot
courant peut aussi être un mot de temps. « I had a bad fall » donne de septembre à décembre,
parce que « fall » signifie aussi l'automne. « May I come in » donne mai.

## Essayez

Le [Space chronologia](https://huggingface.co/spaces/TigreGotico/chronologia) exécute le
paquet dans votre navigateur avec Pyodide. Aucun texte n'est envoyé à un serveur.
