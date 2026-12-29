---
title: "Bien le dire : lever l'ambiguïté des hétérophones portugais pour la synthèse vocale"
description: "Beaucoup de mots portugais, au Portugal et au Brésil, ont une seule graphie et deux prononciations, et le sens choisit la voyelle. Une mauvaise voyelle fait dire un autre mot à une voix TTS. bifonia choisit le sens et écrit un accent qui indique à tout phonémiseur quelle voyelle lire. Avec les accents, trois phonémiseurs lisent correctement la voyelle tonique dans 92 à 96 % des phrases de test."
date: 2026-06-12
lang: fr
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

## Bien le dire : lever l'ambiguïté des hétérophones portugais pour la synthèse vocale

Quand une voix de synthèse lit « Tenho sede », un auditeur portugais s'attend à entendre *soif*. Mais la même graphie, `sede`, peut aussi signifier *siège (d'une entreprise)*, et les deux mots ont des voyelles différentes. Avec la mauvaise voyelle, la voix ne sonne pas seulement bizarre. Elle dit un autre mot. Pour une personne qui utilise la synthèse vocale pour lire l'écran, c'est la différence entre une parole claire et la confusion.

C'est un problème de front-end. L'étape graphème-phonème décide quels sons reçoit un mot, avant qu'un vocodeur neuronal en fasse de l'audio. Un meilleur vocodeur ne peut pas le corriger. Si le front-end choisit la mauvaise prononciation, la voix dit clairement le mauvais mot.

### Homographes hétérophones : une graphie, deux sons, deux sens

Le portugais, au Portugal et au Brésil, a beaucoup de mots avec une seule graphie et deux prononciations. La différence est une voyelle *ouverte* ou une voyelle *fermée*, et c'est le **sens** qui la choisit, pas seulement la grammaire. Quelques exemples :

| Mot | Sens | Forme marquée | Voyelle |
| :--- | :--- | :--- | :--- |
| `sede` | *soif* | **sêde** | e fermé, `ˈsedɨ` |
| `sede` | *siège social* | **séde** | e ouvert, `ˈsɛdɨ` |
| `forma` | *moule, moule à gâteau* | **fôrma** | o fermé, `ˈfoɾmɐ` |
| `forma` | *forme, manière* | **fórma** | o ouvert, `ˈfɔɾmɐ` |
| `molho` | *sauce* | **môlho** | o fermé, `ˈmoʎu` |
| `molho` | *botte, bouquet* | **mólho** | o ouvert, `ˈmɔʎu` |
| `colher` | *cueillir* (un verbe) | **colhêr** | e fermé, `kuˈʎeɾ` |
| `colher` | *cuillère* (un nom) | **colhér** | e ouvert, `kuˈʎɛɾ` |

L'accent circonflexe (ê, ô) marque une voyelle fermée, et l'accent aigu (é, ó) marque une voyelle ouverte. Les deux sens de `sede`, `forma` et `molho` sont des noms.

Un front-end TTS simple donne une seule prononciation à chaque graphie. Il lit *soif* avec la voyelle de *siège social* à chaque fois, et l'auditeur entend le mauvais mot.

### Pourquoi la catégorie grammaticale ne suffit pas

Un étiqueteur morphosyntaxique sépare `colher` le nom de `colher` le verbe. Mais il ne peut pas séparer deux sens qui ont la même catégorie. *Soif* et *siège social* sont tous deux des noms, donc l'étiqueteur leur donne la même étiquette. Le même problème se pose avec `forma` et `molho`. La prononciation suit le sens, donc le front-end doit choisir le sens.

### Ce que fait bifonia

[bifonia](https://github.com/TigreGotico/bifonia) est une petite bibliothèque Python. Elle lit la phrase, choisit le sens de chaque homographe avec des règles, et écrit l'accent dont ce sens a besoin :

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

L'accent est la sortie. *sêde* et *séde* n'ont chacun qu'une seule prononciation, donc un phonémiseur qui lit les accents standard du portugais lit alors la bonne voyelle. bifonia ne remplace pas le phonémiseur. Elle se place devant n'importe quel phonémiseur.

bifonia fonctionne aussi pour le portugais du Brésil. Pour la plupart de ses 162 mots, le Brésil garde le même contraste sur la même voyelle. Là où le Brésil diffère, `lang="pt-BR"` applique les accents brésiliens. Par exemple, le portugais du Brésil a une voyelle fermée dans *soma* pour les deux sens :

```python
add_extra_diacritics("Ele soma os números.", "pt-PT")
# 'Ele sóma os números.'
add_extra_diacritics("Ele soma os números.", "pt-BR")
# 'Ele sôma os números.'
```

### Les données

Deux jeux de données sur Hugging Face testent bifonia. Chaque ligne indique le mot, son sens et la prononciation de ce sens. Des agents à base de modèles de langage ont écrit les étiquettes, et aucune personne ne les a étiquetées à la main :

- [`bifonia-pt-homographs-gold`](https://huggingface.co/datasets/TigreGotico/bifonia-pt-homographs-gold) : 2 233 phrases pour 40 mots. Chaque sens d'un mot a un nombre de phrases similaire.
- [`bifonia-pt-homographs-wild`](https://huggingface.co/datasets/TigreGotico/bifonia-pt-homographs-wild) : 7 628 phrases réelles pour 135 mots. Les scores de la section *Ce que changent les accents* ci-dessous proviennent d'une version antérieure de ce jeu, avec 6 640 phrases.

Un troisième jeu, [`bifonia-pt-homographs`](https://huggingface.co/datasets/TigreGotico/bifonia-pt-homographs), contient 193 481 phrases étiquetées pour 159 mots, pour ceux qui veulent entraîner leur propre modèle.

Ce sont des **jeux de régression**. bifonia utilise des règles, et aucun modèle entraîné ne fait ses choix. Mais nous avons ajusté les règles sur ces phrases pendant la construction des jeux. Les jeux sont donc en grande partie circulaires : un score élevé montre que les règles conviennent à ces phrases. Les jeux montrent comment un changement des règles modifie les résultats. Ils ne mesurent pas comment bifonia lit d'autres textes.

### Ce que changent les accents

Le banc d'essai donne chaque phrase deux fois à trois phonémiseurs : une fois telle qu'elle est écrite, et une fois avec les accents de bifonia. Pour chaque phrase, il compare la voyelle tonique de l'homographe à la prononciation du sens étiqueté. Le banc d'essai lit les phrases comme du portugais européen. Les versions sont bifonia 0.8.3a1, orthography2ipa 7.140.4a2, espeak-ng 1.52.0 et epitran 1.35.3.

<picture>
  <source srcset="/blog/bifonia/accuracy-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/bifonia/accuracy-light.svg" alt="Diagramme en barres de la part des phrases où le phonémiseur lit correctement la voyelle tonique de l'homographe, sans et avec les accents de bifonia. Jeu gold : orthography2ipa de 0,50 à 0,96, espeak-ng de 0,77 à 0,96, epitran de 0,62 à 0,94. Jeu wild : orthography2ipa de 0,38 à 0,95, espeak-ng de 0,64 à 0,94, epitran de 0,61 à 0,92." width="900" loading="lazy">
</picture>

| Jeu | Phonémiseur | Sans bifonia | Avec bifonia |
| :--- | :--- | ---: | ---: |
| gold | orthography2ipa | 49,7 % | **96,4 %** |
| gold | espeak-ng | 77,1 % | **96,4 %** |
| gold | epitran | 61,8 % | **93,6 %** |
| wild | orthography2ipa | 38,3 % | **95,4 %** |
| wild | espeak-ng | 64,5 % | **93,6 %** |
| wild | epitran | 60,5 % | **92,3 %** |

Sans les accents, chaque phonémiseur lit une seule voyelle pour chaque graphie, donc il se trompe pour l'un des sens. Avec les accents, orthography2ipa et espeak-ng lisent correctement les voyelles accentuées. epitran lit correctement ó et ô, mais il lit é comme une voyelle fermée, donc une partie de ses erreurs sur `sede` et `colher` vient d'epitran et non des accents. Les erreurs restantes viennent d'accents incorrects et de mots qu'un phonémiseur lit mal même avec l'accent.

Ce sont des chiffres internes à l'échantillon : les règles ont été ajustées sur les mêmes phrases. Le gain de « sans » à « avec » montre que les accents aident chaque phonémiseur. Il ne mesure pas comment bifonia lit un texte sur lequel elle n'a pas été ajustée.

Sur le jeu wild, le sens que choisit bifonia est correct dans 91,9 % des phrases. Si l'on choisit toujours le sens le plus fréquent de chaque mot, on obtient 52,7 %. Les deux chiffres viennent du script `scripts/benchmark_ood.py` du dépôt bifonia.

### Pourquoi c'est important

Une prononciation correcte est une exigence de base. Les lecteurs d'écran et les assistants vocaux sont le moyen par lequel les utilisateurs aveugles et les utilisateurs qui n'utilisent que la voix lisent du texte. Un front-end qui prononce mal des mots courants rend chaque phrase moins claire. Quand le front-end choisit le bon sens, la voix dit ce que le texte veut dire.

bifonia est petite, rapide et ouverte. Elle n'a besoin ni de GPU, ni de télécharger un modèle, ni d'accès réseau, et elle fonctionne devant n'importe quel phonémiseur portugais.

### Essayez-la

Installez la bibliothèque avec `pip install --pre bifonia`, ou utilisez la [démo de bifonia](https://huggingface.co/spaces/TigreGotico/bifonia) dans votre navigateur. Le code source est sur [GitHub](https://github.com/TigreGotico/bifonia). bifonia est une partie du travail de phonétique portugaise de **[TAL classique pour le portugais](/blog/2026-02-28-classical-nlp-for-portuguese-syllables-and-phonemes)** et de la **[pile graphème-API pour plus de 350 langues](/blog/2026-01-15-grapheme-to-ipa-for-350-languages)**.
