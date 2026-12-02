---
title: "text2spoken : pourquoi une voix dit « pound three point five zero »"
description: "Une voix de synthèse vocale lit des caractères, si bien que « £3.50 » et « 12/03/2024 » donnent du charabia. text2spoken repère les nombres, les dates, les montants, les unités et les abréviations, puis les écrit comme on les prononce, avec le bon genre et le bon cas. Pourquoi il existe, comment il fonctionne et où l'utiliser."
date: 2026-11-22
lang: fr
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "text2spoken"
  - "TTS"
  - "text normalisation"
  - "phoonnx"
  - "OVOS"
draft: false
---

Donnez cette phrase à une voix de synthèse vocale :

> Dr Smith paid £3.50 on 21 May.

Une personne lit « Doctor Smith paid three pounds and fifty pence on the twenty-first of
May ». La voix, elle, dit autre chose. Avant qu'une voix neuronale émette un son, un
**phonémiseur** transforme le texte en phonèmes. Un phonémiseur comme espeak-ng lit les
caractères qu'il reçoit, dans l'ordre où il les reçoit. Voici ce qu'espeak-ng fait du
texte brut, retraduit en anglais :

> doctor Smith paid **pound three point five zero** on **twenty one** May

Le symbole de la monnaie vient en premier parce qu'il est en premier sur la page.
« 3.50 » devient un nombre décimal. « 21 May » perd son ordinal. C'est pire avec les dates :

| Texte écrit | Ce que dit la voix sans aide |
| :--- | :--- |
| `12/03/2024` | "twelve slash zero three slash two thousand and twenty four" |
| `1/2 kg` | "one slash two K G" |
| `3,50 € 12/03/2024` (portugais) | "três vírgula cinquenta euro doze zero três dois mil e vinte e quatro" |

Le modèle vocal peut être parfait et dire quand même les mauvais mots. Le défaut se
trouve dans le texte, avant que la voix ne démarre. Le remède s'appelle la
**normalisation de texte** : réécrire chaque forme écrite sous la forme des mots que
prononce un locuteur. C'est le rôle de
[**text2spoken**](https://github.com/TigreGotico/text2spoken). Il s'appuie sur les
deux billets précédents : [numtag](/blog/2026-11-16-numtag-find-every-number-in-a-text) écrit les nombres en toutes lettres, et
[chronologia](/blog/2026-11-19-chronologia-dates-in-many-languages-and-calendars) écrit les dates dans un nombre croissant de langues.

```bash
uv pip install --prerelease=allow "text2spoken[pt]"
```

L'extra `pt` installe [tugalex](https://github.com/TigreGotico/tugalex), le lexique
portugais qui donne le genre de chaque nom. Sans lui, les nombres portugais ne
s'accordent pas avec le nom : « Comprei 2 maçãs » devient « Comprei dois maçãs ».

## Les mêmes phrases, après text2spoken

```text
en-GB  Dr Smith paid £3.50 for 2 tickets on 21 May.
       Doctor Smith paid three pounds and fifty pence for two tickets on the twenty-first of May.

pt-PT  A reunião é a 12/03/2024 às 14h30 e custa 3,50 €.
       A reunião é a doze de março de dois mil e vinte e quatro às catorze horas
       e trinta minutos e custa três euros e cinquenta cêntimos.

de-DE  Am 3. Mai kostet es 25 €.
       Am dritten Mai kostet es fünfundzwanzig Euro.

en-GB  St. Patrick's Day, 3rd floor, 5km
       St. Patrick's Day, third floor, five kilometres
```

À la dernière ligne, « 5km » n'a pas d'espace, mais cela fait toujours cinq kilomètres,
et « 3rd » se lit « third ». Toutes les sorties viennent de text2spoken 0.0.2a172.

## La partie difficile : un nombre n'est pas un seul mot

En anglais, « 2 » se dit « two » devant n'importe quel nom. Dans la plupart des autres
langues, ce n'est pas le cas.

```text
pt-PT  Comprei 2 maçãs e 1 laranja.
       Comprei duas maçãs e uma laranja.

fr-FR  Il a 21 pages et 1 minute de retard.
       Il a vingt et une pages et une minute de retard.

ru-RU  о 3 квинтиллионах книг
       о трёх квинтиллионах книг
```

« Maçã » (pomme) est féminin, donc 2 se dit *duas*, et non *dois*. « Page » est féminin
en français, donc 21 se dit *vingt et une*. En russe, la préposition *о* (« à propos
de ») met le nom au prépositif, et le nombre doit suivre : *трёх*, et non *три*. Un
phonémiseur qui lit le chiffre brut se trompe dans tous ces cas.

text2spoken ne convertit donc pas un nombre isolément. Il lit le mot qui suit le nombre,
cherche son genre et son cas dans le fichier de langue, puis demande au générateur de
nombres la forme qui s'accorde avec lui.

## Comment il fonctionne

text2spoken procède en deux étapes : **repérer**, puis **dire**.

1. **Repérer.** Des reconnaisseurs marquent dans le texte les segments qui ne sont pas
   des mots : nombres, dates, heures, montants, unités, abréviations et émojis.
2. **Dire.** Un « speller » écrit chaque segment en toutes lettres, avec le genre et le
   cas du nom voisin.

text2spoken ne contient pas ses propres générateurs de nombres ou de dates. Les nombres
viennent de [numtag](https://github.com/TigreGotico/numtag), et les dates et heures
portugaises viennent de [chronologia](https://github.com/TigreGotico/chronologia). Ces
mêmes bibliothèques *lisent* aussi les nombres et les dates dans les commandes vocales.
Ainsi, une correction apportée à « doze de março » côté lecture vaut aussi pour la voix.
Chaque moteur lit toutes les formes que les gens écrivent et prononce la forme standard.

Chaque langue tient dans un fichier de données : ses abréviations, ses unités, le genre
et le cas de ses noms, et les bibliothèques qui l'écrivent. La suite de tests compte plus de 4 400 lignes. Chaque ligne cite une
grammaire, un dictionnaire ou un guide de style, ou bien elle est marquée *silver*
lorsqu'aucune source n'énonce la règle, pour que personne ne la prenne pour un fait
vérifié.

Une forme que text2spoken ne sait pas lire reste telle qu'elle est écrite. Il ne
devine pas. Par exemple, `1/2` en anglais britannique et la forme comptée bengalie `3টি`
restent telles quelles. Un mot faux est pire qu'un caractère brut, car l'auditeur ne peut
pas savoir qu'il est faux.

### Ce que nous n'avons pas construit

Les grands normaliseurs pour la parole reposent sur des grammaires FST.
[NeMo](https://github.com/NVIDIA/NeMo-text-processing) construit ses grammaires avec
Pynini, et elles s'exécutent en C++ via Sparrowhawk. C'est une chaîne de construction
lourde. Un fichier de langue en données Python simples est plus facile à étendre, et la
bibliothèque s'installe avec `uv pip` et rien d'autre.

## Face aux cas de test de NeMo

Comment text2spoken se comporte-t-il sur les tests d'un autre projet ? Le projet
[NeMo text processing](https://github.com/NVIDIA/NeMo-text-processing) de NVIDIA fournit
des cas de test pour son normaliseur : des formes écrites avec la forme orale attendue
par NeMo. Nous en avons pris 1 483 dans 7 langues, répartis en 8 classes : cardinaux,
ordinaux, décimaux, fractions, dates, heures, montants et mesures. Les cas portugais
sont brésiliens.

L'outil modeste habituel est [num2words](https://pypi.org/project/num2words/), associé à
une expression régulière qui trouve les chiffres. Il écrit un nombre isolé en toutes
lettres et ne fait rien d'autre. Nous avons donné chaque entrée de test aux deux outils
et comparé la sortie au texte attendu par NeMo :

<picture>
  <source srcset="/blog/text2spoken/nemo-cases-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/text2spoken/nemo-cases-light.svg" alt="Graphique en barres de la part des cas de test NeMo où la sortie est égale au texte attendu par NeMo. text2spoken 0.0.2a187 : pt-BR 0,77, fr 0,77, es 0,57, ru 0,48, de 0,43, it 0,34, en 0,33. num2words avec une regex de chiffres : pt-BR 0,38, fr 0,30, es 0,14, ru 0,17, de 0,14, it 0,23, en 0,09." width="850" loading="lazy">
</picture>

text2spoken réussit plus de cas que num2words dans chaque langue : de deux à quatre fois
plus dans six langues, et 1,5 fois plus en italien. Il est aussi plus lent : environ
1,2 ms par cas contre 0,1 ms.

Les scores paraissent faibles, alors regardons les échecs. Beaucoup relèvent d'une
convention différente, où les deux formes sont correctes :

| Entrée | NeMo attend | text2spoken écrit |
| :--- | :--- | :--- |
| `14h30` | catorze horas e trinta | quatorze horas e trinta minutos |
| `0,15` | zero vírgula um cinco | zero vírgula quinze |
| `$1,50` | un dólar cincuenta centavos | un dólar con cincuenta centavos |

En anglais, les traits d'union, les virgules et les « and » causent la plupart des
écarts. Si le test les ignore, le score anglais passe de 0,33 à 0,60.

D'autres échecs viennent d'une règle de text2spoken : il ne lit une forme que si le
contexte rend la lecture claire. Un `2.` allemand en fin de phrase est un nombre suivi
d'un point, et non « zweiter ». Un `100.` allemand n'est un ordinal qu'après un mot
comme *zum*, car un numéro de liste et le nom du club « 1. FC Köln » se ressemblent. Un
`14:30` isolé peut être un score ou une heure, il reste donc tel quel ; `Às 14:30` se
lit « Às quatorze e trinta ».

Le normaliseur NeMo lui-même ne figure pas dans le graphique : son installation n'a pas
abouti dans notre environnement de test.

## Garder le cache honnête

Un système vocal met l'audio en cache. Si la phrase « 3,50 € » a été synthétisée hier,
le cache rejoue le même audio aujourd'hui. Mais si une nouvelle version de numtag change
la façon de dire « 3,50 € », l'ancien audio est faux.

text2spoken attribue à chaque langue une **révision** : les versions exactes des
bibliothèques qui la sous-tendent. phoonnx et scriptconv placent cette révision dans
leurs clés de cache. Quand un générateur change, la clé change, et l'ancien audio n'est
plus utilisé.

## Ce que vous pouvez en faire

### Donner une entrée correcte à une voix

[phoonnx](https://github.com/TigreGotico/phoonnx) envoie chaque entrée à text2spoken
avant le phonémiseur. Au moment du basculement, 8 336 entrées de test ont donné la même
sortie que l'ancien normaliseur de phoonnx. Cet ancien normaliseur a ensuite été
déprécié. Si vous entraînez ou exécutez une voix phoonnx, text2spoken est déjà placé
devant elle.

### Faire dire correctement ses réponses à un assistant

Dans OpenVoiceOS, un skill écrit une réponse comme « O alarme toca às 7h30 ». Le
`ovos-dialog-normalizer-plugin` (à partir de la version 0.1.0a1) envoie chaque réponse à
text2spoken avant le TTS, et l'assistant dit donc « às sete horas e trinta minutos ».

### Nettoyer les données pour le TTS et l'ASR

Pour entraîner une voix, les transcriptions doivent contenir les mots que le locuteur a
prononcés. Pour évaluer un système de reconnaissance vocale, « 21 » et « twenty-one »
doivent compter comme le même mot. Passez les deux côtés dans text2spoken et comparez
des mots avec des mots.

### Le placer devant un phonémiseur

L'extra `normalize` de [scriptconv](https://github.com/TigreGotico/scriptconv) exécute
text2spoken avant chaque phonémiseur, avec la révision dans la clé de cache.

## L'utiliser

```python
from text2spoken import normalize

normalize("Comprei 2 maçãs e 1 laranja.", "pt-PT")
# 'Comprei duas maçãs e uma laranja.'
```

text2spoken compte 19 fichiers de langue. Les règles de chaque langue, les sources et
les lacunes connues se trouvent dans la
[documentation](https://github.com/TigreGotico/text2spoken/tree/dev/docs).

Essayez-le dans votre navigateur : [text2spoken](https://huggingface.co/spaces/TigreGotico/text2spoken), [numtag](https://huggingface.co/spaces/TigreGotico/numtag), [chronologia](https://huggingface.co/spaces/TigreGotico/chronologia).
