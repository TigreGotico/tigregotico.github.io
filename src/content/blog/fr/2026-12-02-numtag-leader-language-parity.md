---
title: "numtag : les langues pilotes sont-elles proches de la pleine parité ?"
description: "numtag lit et écrit les nombres dans 56 lexiques. Douze langues ont un responsable de langue natif qui vérifie les formes. Les douze lisent cardinaux, ordinaux et fractions, et ont un module d'écriture. Sur le jeu de référence, elles lisent 2 720 lignes sur 2 737. Sur un benchmark séparé, 50 cellules sur 138 ont encore un plancher sous 0,95, surtout dans les formes parlées."
date: 2026-12-02
lang: fr
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "numtag"
  - "NLP"
  - "numbers"
  - "TTS"
  - "Localization"
  - "FOSS"
draft: false
---

## Pourquoi une bibliothèque de nombres a besoin d'un locuteur natif

Un assistant vocal doit dire « 3500 » en toutes lettres, et il doit lire « tres mil quinientos » comme 3500. Dans les deux sens, cela paraît simple en anglais. Ça ne l'est pas dans d'autres langues. Le français dit 93 « quatre-vingt-treize » (quatre fois vingt, plus treize). Le kabyle place un petit mot « d » entre les dizaines et les unités. Le hindi dit « साढ़े तीन हजार » pour 3500, ce qui signifie « trois mille et demi ».

Une bibliothèque peut copier de telles règles dans une grammaire. Mais un locuteur natif trouve encore les formes que le livre oublie. Pour cette raison, douze langues de numtag ont un responsable de langue natif. Ce responsable vérifie les formes, et chaque forme du lexique nomme sa source. Cet article pose une seule question : pour ces douze langues, numtag est-il proche de la pleine parité ? La parité signifie que chaque langue lit les cardinaux, les ordinaux, les fractions et les décimaux, et qu'elle les écrit aussi en toutes lettres.

## Comment nous mesurons

Nous utilisons deux mesures.

1. **Le jeu de référence (gold).** Chaque langue a un fichier de lignes dans `tests/gold/`. Une ligne est juste quand numtag trouve les mêmes mentions, à la même position et avec la même valeur, que la ligne de référence. Les valeurs attendues viennent de sources et de calculs faits à la main.
2. **Le jeu de données de benchmark.** Un jeu de données séparé, `TigreGotico/numtag-benchmark`, figé à une révision, contient deux types de tâches. Dans une tâche de *lecture*, numtag doit trouver le nombre dans une phrase. Dans une tâche d'*énonciation*, numtag doit écrire la valeur comme le fait la phrase. Une ligne d'énonciation *canonique* a une forme issue d'une source, et la première orthographe de numtag doit lui correspondre. Une ligne d'énonciation *variante* a une forme naturelle qu'aucune source ne choisit, et n'importe quelle orthographe peut convenir. Chaque groupe de lignes (langue, tâche, type, niveau) a un plancher dans `tests/hf_benchmark_floor.json`. Un test échoue quand un score passe sous son plancher, et un plancher ne peut que monter.

Un plancher est une borne inférieure. Ce n'est pas le score du jour. Nous utilisons les planchers ici parce que ce sont les valeurs mesurées que le dépôt conserve.

## Couverture : les douze ont les quatre capacités

Le tableau des langues de numtag liste d'abord les douze langues pilotes. Les douze lisent cardinaux, ordinaux et fractions, et les douze ont un module d'écriture. Leur score sur le jeu de référence :

| Langue | Lignes de référence | Lignes justes | Part |
|---|---|---|---|
| pt-PT | 479 | 474 | 99,0 % |
| pt-BR | 470 | 465 | 98,9 % |
| es-CO | 237 | 235 | 99,2 % |
| fr-FR | 205 | 203 | 99,0 % |
| it-IT | 194 | 191 | 98,5 % |
| de-DE | 200 | 200 | 100,0 % |
| nl-NL | 187 | 187 | 100,0 % |
| da-DK | 181 | 181 | 100,0 % |
| kab | 199 | 199 | 100,0 % |
| hi-IN | 284 | 284 | 100,0 % |
| bn-IN | 75 | 75 | 100,0 % |
| mwr | 26 | 26 | 100,0 % |

Au total, les douze langues ont 2 737 lignes de référence, et numtag en lit 2 720. Les jeux de référence de bn-IN et de mwr n'ont que 75 et 26 lignes, donc leurs 100 % reposent sur de petits nombres. Cinq lignes restent ouvertes en pt-PT, cinq en pt-BR, trois en it-IT, deux en fr-FR et deux en es-CO.

Un score de 100 % sur un jeu de référence écrit par l'équipe n'est pas une preuve de pleine parité. Les lignes de référence ont aussi servi de guide pour les règles. Le jeu de données de benchmark est le test plus dur.

## Où sont les écarts

Le fichier de benchmark compte 163 groupes de lignes. 138 d'entre eux appartiennent aux langues pilotes. Parmi eux, 88 ont un plancher de 0,95 ou plus, et 50 ont un plancher plus bas. Ces 50 sont tous dans des langues pilotes.

<picture>
  <source srcset="/blog/numtag/leader-parity-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/numtag/leader-parity-light.svg" alt="Barres horizontales des groupes de benchmark par langue pilote, séparés selon le plancher. Groupes avec un plancher sous 0,95 : pt-PT 3 sur 12, pt-BR 1 sur 11, es-CO 4 sur 13, fr 4 sur 11, it 4 sur 10, de 4 sur 12, nl 5 sur 12, da 3 sur 12, hi 4 sur 12, bn 5 sur 12, kab 7 sur 10, mwr 6 sur 11." width="900" loading="lazy">
</picture>

L'écart n'est pas égal selon les langues ni selon les tâches.

- **Le portugais est le plus proche.** pt-BR a un groupe sous 0,95, et son plancher est 0,857 (énonciation, fraction, variante). pt-PT en a trois, le plus bas à 0,925.
- **La lecture est en avance sur l'énonciation.** Les planchers les plus bas sont surtout dans les groupes d'énonciation. Un locuteur écrit le même nombre de plusieurs façons naturelles, et numtag ne les propose pas encore toutes.
- **Les décimaux parlés sont le point faible commun.** Le plancher des décimaux variantes est de 0,098 en es-CO, 0,142 en it, 0,209 en fr, 0,234 en nl et 0,5 en da. Pour es, fr, it et nl, la correction est une seule tâche prévue : écrire le décimal parlé comme un seul nombre après la virgule.
- **Le kabyle et le marwari ont le plus de groupes ouverts.** kab a 7 groupes sur 10 sous 0,95, et son plancher de décimaux variantes est 0,0. mwr en a 6 sur 11, et son plancher le plus bas est 0,306. Pour ces deux langues, beaucoup de formes sont marquées SILVER, ce qui signifie qu'aucune source enregistrée ne donne encore la forme. La prochaine étape prévue est d'envoyer aux responsables la liste SILVER dans l'ordre, pour que chaque réponse devienne une entrée de lexique citée.
- **Le bengali et le hindi** ont des groupes bas dans le niveau sans source. Le bengali en a trois, à 0,285, 0,808 et 0,925 ; le plus bas est le groupe de lecture des cardinaux. Le hindi en a un, à 0,911.

## Ce que vous pouvez exécuter dès aujourd'hui

Les exemples ci-dessous fonctionnent avec l'alpha 0.59.1a1.

```python
from numtag import spell, tag_numbers

tag_numbers("tres mil quinientos", "es-CO")[0].value        # 3500
tag_numbers("quatre-vingt-treize", "fr-FR")[0].value       # 93
tag_numbers("साढ़े तीन हजार", "hi-IN")[0].value             # 3500
tag_numbers("wis tesɛin d tlata", "kab")[0].kind           # ordinal, value 93
tag_numbers("duas dúzias e meia", "pt-PT")[0].value        # 30
spell("1500", "es-CO")[0].text                              # 'mil quinientos'
spell("1.5", "nl")                                          # 'één komma vijf', 'een komma vijf'
```

`spell` renvoie toutes les orthographes acceptées, dans l'ordre de rang. Pour 3500 en hindi, elle renvoie trois formes, et la première est la forme standard « तीन हज़ार पाँच सौ ».

## À quoi cela sert

Un front-end TTS a besoin du module d'écriture pour dire les nombres en toutes lettres, et du module de lecture pour retransformer le texte en valeurs. Quand une langue n'a pas la parité, la voix dit les chiffres un par un, ou les saute. Chaque groupe dont le plancher est sous 0,95 est une liste concrète de phrases où un utilisateur peut encore entendre un résultat faux ou étrange. Comme les planchers ne peuvent que monter, chaque correction fournie par un responsable de langue reste acquise.

## Sources

- numtag `dev` au commit `e909aa8` : `docs/languages/index.md` (couverture et tableau de référence), `benchmarks/results.json` (lignes justes), `tests/hf_benchmark_floor.json` (planchers, révision du jeu de données `48cf2fff`).
- Alpha installée : numtag 0.59.1a1 depuis l'index des paquets.
