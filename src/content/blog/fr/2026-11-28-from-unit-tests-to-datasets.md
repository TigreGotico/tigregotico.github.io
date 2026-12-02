---
title: "Des tests unitaires aux jeux de données"
description: "Nos bibliothèques de langues ont fini par avoir des fichiers de tests contenant des milliers de phrases d'exemple. Nous avons déplacé ces lignes vers des jeux de données publics sur Hugging Face, que les tests lisent à une révision épinglée. Pourquoi nous l'avons fait, comment un test utilise un jeu de données, ce que contiennent les quatre jeux, et ce qu'ils ne sont pas."
date: 2026-11-28
lang: fr
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "datasets"
  - "testing"
  - "numtag"
  - "chronologia"
  - "orthography2ipa"
draft: false
---

Un test pour une bibliothèque de langue, c'est une phrase et la réponse que la bibliothèque doit donner. [numtag](/blog/2026-11-16-numtag-find-every-number-in-a-text) doit lire « duas dúzias » comme 24. [chronologia](/blog/2026-11-19-chronologia-dates-in-many-languages-and-calendars) doit lire « next Tuesday » comme une date exacte. orthography2ipa doit transformer « O peixe está fresco » en `u ˈpɐjʃɨ ʃˈta ˈfɾɛʃku`.

Un test par phrase fonctionne pour quelques dizaines de phrases. Nos bibliothèques en comptent des dizaines de milliers, dans de nombreuses langues. À cette taille, les fichiers de tests posent des problèmes :

- Les lignes se trouvent dans un dépôt de code, si bien que personne en dehors du projet ne les trouve ni ne les utilise.
- Chaque dépôt garde sa propre copie des lignes communes, et les copies divergent.
- Un succès ou un échec par phrase ne montre pas l'effet général d'une modification. Une correction de règle peut réparer 40 phrases et en casser 3, et une liste de 43 résultats de tests cache ce bilan.

Nous avons donc sorti les lignes des fichiers de tests pour les placer dans des jeux de données publics.

## Comment un test lit un jeu de données

Chaque jeu est un dataset sur Hugging Face, avec un fichier par langue. Un test ne lit pas la dernière version du jeu. Il lit un commit précis, désigné par son hash complet. La suite de tests de numtag conserve ce hash dans un petit fichier JSON :

```json
{
  "repo": "TigreGotico/numtag-benchmark",
  "revision": "b8295e58588483d87fe54d588fc003d8c80cd429",
  "floors": {
    "read da cardinal gold": 1.0,
    "read bn cardinal gold": 0.968
  }
}
```

Le test télécharge cette révision une seule fois et la met en cache. Il évalue ensuite la bibliothèque sur chaque groupe de lignes. Pour la lecture, un groupe correspond à une langue, un type de nombre et un niveau de source. Pour l'écriture des nombres en toutes lettres, un groupe correspond à une langue, un type de nombre et la forme canonique ou une variante. Chaque groupe a un seuil, et un score inférieur au seuil fait échouer le test.

Le hash épinglé rend le test reproductible. Une modification du jeu de données ne peut pas faire échouer un test sans qu'il y ait eu une modification dans le dépôt. Pour utiliser une nouvelle version du jeu, un développeur change le hash, mesure de nouveau les seuils et lit la différence. Cette différence est tout l'intérêt de la méthode : elle montre, groupe par groupe, ce que les nouvelles lignes apprennent sur la bibliothèque.

## Ce que contiennent les quatre jeux

| Jeu de données | Lignes | Balises de langue | Ce qu'est une ligne |
| :--- | ---: | ---: | :--- |
| [numtag-benchmark](https://huggingface.co/datasets/TigreGotico/numtag-benchmark) | 3 510 à la révision `b8295e5` | 12 | une phrase avec un nombre en toutes lettres, sa valeur, son type et sa position |
| [chronologia-benchmark](https://huggingface.co/datasets/TigreGotico/chronologia-benchmark) | environ 96 000 | 55 | une phrase, un instant de référence et la date qu'elle donne, ou aucune date |
| [o2i-words-benchmark](https://huggingface.co/datasets/TigreGotico/o2i-words-benchmark) | 10 134 169 | 380 | un mot et sa prononciation en API |
| [o2i-sentences-benchmark](https://huggingface.co/datasets/TigreGotico/o2i-sentences-benchmark) | 5 060 | 176 | une phrase et sa prononciation, avec les règles qui agissent au-delà des frontières de mots |

Les lignes viennent de sources différentes :

- **numtag et chronologia.** Un modèle de langue a écrit les phrases, à l'exception de 1 049 lignes de chronologia qui proviennent des tests de son propre corpus. Les réponses ne viennent ni d'un modèle ni d'un analyseur. Pour les dates, la réponse est un calcul de calendrier à partir d'un instant de référence fixe. Pour numtag, une seconde passe du modèle a vérifié chaque phrase. Certaines lignes reprennent aussi les mots d'une source citée, comme les règles de nombres du CLDR, et ces lignes sont marquées `gold`.
- **orthography2ipa.** Chaque ligne provient d'une source nommée, et la colonne `tier` indique la classe de cette source. Les classes vont des prononciations publiées par des phonologues et des dialectologues, en passant par les lexiques et Wiktionnaire, jusqu'aux lignes corrigées par un modèle, puis à la sortie de machine. Le jeu de phrases compte 874 lignes d'experts et 4 186 lignes corrigées par un modèle.

## Ce qu'ils ne sont pas

Ces quatre jeux de données sont des **jeux de régression**. Ce ne sont pas des benchmarks de précision.

Nos bibliothèques sont réglées sur ces lignes. On écrit une règle parce qu'une ligne a échoué, puis la ligne réussit. Un score sur un jeu qui a façonné la bibliothèque indique dans quelle mesure la bibliothèque s'ajuste au jeu. Il n'indique pas dans quelle mesure elle lit un texte qu'elle n'a jamais vu. Les phrases écrites par un modèle sont aussi plus propres et plus régulières que le texte réel.

C'est pourquoi chaque fiche de jeu de données commence par cet avertissement, et nous n'utilisons les jeux que pour une seule tâche : voir ce que fait une modification entre deux versions. Pour affirmer une précision, nous utilisons des données que les bibliothèques n'ont jamais vues, comme les cas de test de normalisation de texte de NeMo ou le jeu de traductions NTREX.

Les jeux orthography2ipa offrent un outil de plus pour un usage honnête. La colonne `tuned_on` marque les lignes sur lesquelles les règles ont été réglées, et la colonne `split` place ces lignes dans `dev`. Calibrez un seuil sur `dev`, mesurez sur `test`, et donnez à chaque niveau son propre score.

## Ce que vous pouvez en faire

Chargez une langue avec la bibliothèque `datasets` :

```python
from datasets import load_dataset

rows = load_dataset("TigreGotico/o2i-sentences-benchmark", "pt-PT-x-porto", split="test")
print(rows[1]["text"], rows[1]["ipa"])
```

```
Viva a vida vivida ˈbibɐ ɐ ˈbidɐ biˈbidɐ
```

Les lignes de Porto montrent la fusion de /v/ et /b/ dans le nord du Portugal, l'un des 38 lectes portugais du jeu de phrases.

Quelques usages :

- **Tester votre propre bibliothèque.** Épinglez une révision, évaluez votre analyseur ou votre phonémiseur par groupe, et constatez l'effet de chaque modification.
- **Comparer des dialectes.** Les jeux o2i contiennent des configurations distinctes pour les lectes régionaux, comme les 55 lectes de l'espagnol des Amériques et d'Espagne.
- **Trouver nos erreurs.** Une ligne où la bibliothèque échoue révèle un défaut. Une ligne qui est elle-même fausse révèle un défaut dans les données. Les deux sont des signalements utiles.

numtag-benchmark et chronologia-benchmark sont sous licence Apache-2.0. Les jeux o2i indiquent la licence ligne par ligne, dans la colonne `licence`. Quelques lignes du jeu de mots portent une licence non commerciale : filtrez sur cette colonne si vous avez besoin de droits commerciaux.

Essayez-les dans votre navigateur : [numtag](https://huggingface.co/spaces/TigreGotico/numtag), [chronologia](https://huggingface.co/spaces/TigreGotico/chronologia), [orthography2ipa](https://huggingface.co/spaces/TigreGotico/orthography2ipa).
