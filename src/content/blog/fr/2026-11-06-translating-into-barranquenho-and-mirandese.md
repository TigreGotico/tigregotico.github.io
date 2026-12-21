---
title: "Traduire vers le barranquenho et le mirandais"
description: "Deux petites langues du Portugal disposent de presque aucun texte pour entraîner un modèle de traduction. pt2barranquenho et pt2mirandese traduisent depuis le portugais avec des règles qui citent leurs sources, et ils fonctionnent dans un navigateur, sans serveur."
date: 2026-11-06
updated: 2026-12-21
lang: fr
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Barranquenho"
  - "Mirandese"
  - "machine translation"
  - "low-resource languages"
draft: false
---

Le Portugal possède deux langues en plus du portugais, et toutes deux sont petites.

Le **barranquenho** est la langue de Barrancos, une ville d'environ 1 500 habitants à la
frontière avec l'Espagne. Il repose sur une base portugaise, avec des traits de
l'espagnol andalou et estrémègne. Le Portugal l'a reconnu comme patrimoine culturel en
2021, et sa première convention orthographique, sa grammaire et son dictionnaire ne
sont apparus qu'en 2025.

Le **mirandais** (*lhéngua mirandesa*) est une langue asturo-léonaise de la Terra de
Miranda, dans le nord-est. Il compte moins de 4 000 locuteurs et est co-officiel avec
le portugais dans sa région.

Un modèle de traduction apprend à partir de textes parallèles : de nombreuses phrases
accompagnées de leurs traductions. Pour le barranquenho, il n'existe aucun corpus
parallèle. Pour le mirandais, il existe un peu de texte sur Wikipédia, un système
neuronal (MADLAD-400 3B, un modèle de Google de 3 milliards de paramètres que le
service de traduction de Wikimedia utilise) et un ancien outil à base de règles en
JavaScript. Apertium, la plateforme à base de règles habituelle pour les petites
langues, n'a de paire pour aucune des deux langues. Nous avons cherché sur GitHub, Hugging Face et le web et n'avons trouvé aucun autre traducteur vers le
barranquenho ; `pt2barranquenho` est donc, à notre connaissance, le premier.

Nous avons écrit plus tôt [g2p_barranquenho](https://github.com/TigreGotico/g2p_barranquenho), un
modèle de prononciation pour cette langue. Ces deux traducteurs sont l'étape suivante :
ils écrivent le texte.

## Ce qu'ils font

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

Les mêmes phrases portugaises, dans les deux langues (pt2barranquenho 1.0.4a1,
pt2mirandese 0.5.2a1) :

| Portugais | Barranquenho | Mirandais |
| :--- | :--- | :--- |
| A minha mãe disse-me que o leite estava frio. | A minha mãi me dissi que a lêti ehtaba friu. | La mie mai dixo-me que l lheite staba friu. |
| O livro do meu pai está na mesa. | U libru du mê pai ehtá na mesa. | L lhibro de l miu pai stá na mesa. |
| As meninas brincavam. | Ah menina brincabon. | Las ninas gaiában. |
| Ele disse que não. | Eli dissi que nãu. | El dixo que nó. |
| Lisboa é a capital de Portugal. | Lihboa é a capitá de Portugá. | Lisboua ye la capital de Pertual. |

Les deux langues vont dans des directions différentes. Le barranquenho transforme le *s*
devant une consonne en *h* (*Lihboa*), supprime un *-l* ou un *-r* final après la voyelle
accentuée (*capitá*) et place le pronom avant le verbe (*me dissi*). Son *leite* est
féminin, *a lêti*, car le genre suit l'espagnol *la leche*. Le mirandais écrit *lh-* dans
les mots traditionnels (*lhibro*, *lheite*), utilise ses propres articles (*l*, *la*) et
possède ses propres mots : *gaiar* pour « jouer ».

Les deux traducteurs conservent tels quels les emplacements de gabarit comme `{name}`,
ce qui leur permet de convertir les fichiers de messages d'une application :

```python
to_mirandese("Olá {name}, o alarme está ligado.")
# 'Oulá {name}, l'alarme stá ligado.'
```

## Barranquenho : des règles tirées de deux livres

Faute de corpus, les seules sources sont les deux ouvrages de référence de 2025, publiés
par l'Université d'Évora : la *Convenção Ortográfica do Barranquenho* et la *Gramática
Básica de Barranquenho*, de M. F. Gonçalves, M. V. Navas et
V. M. D. Correia.

Chaque règle de `pt2barranquenho` nomme la section du livre dont elle provient. Un
tableau cite cette section avec sa page, et un test échoue si la règle et la citation
divergent. Lorsque les deux livres se contredisent, la Convenção l'emporte, et le dépôt
liste chaque cas.

Les règles couvrent l'orthographe (*viva* → *biba*), les voyelles finales
(*tempo* → *tempu*), les sifflantes, les terminaisons verbales (*-ava* → *-aba*), la
place du pronom, les périphrases, les possessifs et les classes de mots fermées.
Certaines règles relèvent de la grammaire, pas de l'orthographe. Le barranquenho emploie
un pronom avec certains verbes là où le portugais n'en utilise aucun :

```python
to_barranquenho("O meu avô já morreu.")
# 'U mê abô já se morreu.'
```

Certains noms prennent l'autre genre, comme en espagnol : *as laranjeiras* → *uh laranjêru*.
Et 13 noms sont un mot différent : *cócegas* → *cohquilha*, *javali* → *jabardu*.

## Mirandais : des règles, des listes de mots et un locuteur natif

Le mirandais dispose de plus de texte, son traducteur utilise donc trois couches. Un mot
va à la première couche qui le contient.

1. **Les corrections d'un locuteur natif** l'emportent sur tout. Certaines sont de faux
   amis. Le portugais *brincar* (« jouer ») correspond au mirandais *gaiar*, car le
   *brincar* mirandais signifie « sauter ». Le portugais *bolo* (« gâteau ») devient
   *bolho*, car le *bolo* mirandais signifie « vol ».
2. **Les listes de mots.** 1 699 mots que la convention orthographique de 1999 imprime,
   puis 10 106 mots appris à partir de 113 593 lignes parallèles, surtout issues de
   Wikipédia. Lorsque les auteurs divergent (*lhéngua* et *léngua*), la forme la plus
   fréquente l'emporte, mais la forme de la convention prime sur celle du corpus.
3. **Des règles d'orthographe** pour le reste : *v* → *b*, *-ção* → *-çon*, *es-* → *s-*,
   et les terminaisons verbales de la convention.

Certaines règles regardent les mots qui entourent un mot. *Não* devient *nun* devant un
verbe et *nó* devant une pause : *el dixo que nó*.

## Quelle est leur qualité ?

Le chrF2 mesure combien de séquences de caractères une traduction partage avec la
référence, de 0 à 100. La base de comparaison consiste à copier le portugais sans le
modifier.

Pour le barranquenho :

| Jeu de test | Lignes | Copie du portugais | pt2barranquenho |
| :--- | ---: | ---: | ---: |
| Le texte d'exemple de la Convenção | 8 | 59,1 | 94,8 |
| Les exemples des deux livres (les règles en sont tirées) | 321 | 40,3 | 85,2 |
| Phrases d'autres sources, réécrites selon la norme de 2025 | 34 | 34,2 | 61,7 |

Le premier jeu est le meilleur test sur du texte courant : les règles n'ont pas été
écrites à partir de lui. Le troisième est de la parole inédite issue de sources plus
anciennes. Il est difficile, car les mots et la grammaire de ces locuteurs diffèrent de
ceux des livres.

Pour le mirandais, face à MADLAD-400 :

| Jeu de test | Lignes | Copie du portugais | MADLAD-400 3B | Règles seules | pt2mirandese |
| :--- | ---: | ---: | ---: | ---: | ---: |
| Traductions de Wikimedia (partition de test) | 1 489 | 62,4 | 89,0 | 87,2 | 94,7 |
| Tatoeba, phrases du quotidien | 35 | 35,1 | 48,0 | 50,1 | 64,3 |

« Règles seules » désactive les listes de mots. C'est le score honnête sur du texte
inédit, car les listes de mots apprennent de tout le texte parallèle, jeux de test
compris. Sur du texte encyclopédique, les règles seules s'approchent d'un modèle de
3 milliards de paramètres. Sur les phrases du quotidien, elles font mieux. Avec les
listes, pt2mirandese est un paquet Python (wheel) de 408 Ko qui fonctionne sur
n'importe quel processeur, alors que MADLAD demande environ 5 Go.

## Ce que vous pouvez en faire

- **Les essayer dans un navigateur.** Les deux ont une démo sur Hugging Face :
  [pt2barranquenho](https://huggingface.co/spaces/TigreGotico/pt2barranquenho) et
  [pt2mirandese](https://huggingface.co/spaces/TigreGotico/pt2mirandese). La page
  charge le paquet avec Pyodide : les règles s'exécutent dans votre navigateur et aucun
  serveur ne voit votre texte.
- **Traduire une application.** Donnez-leur les fichiers de messages en portugais. Les
  emplacements restent intacts, et un locuteur corrige le brouillon, ce qui est plus
  rapide que de traduire à partir de zéro.
- **Produire des données d'entraînement.** Le traducteur mirandais existe en partie pour
  produire du texte parallèle synthétique destiné à un futur modèle neuronal.
- **Traduire depuis d'autres langues.** [linguonnx](https://github.com/TigreGotico/linguonnx)
  fait passer le portugais vers le mirandais par pt2mirandese, de sorte que l'anglais
  peut atteindre le mirandais en passant par le portugais.

## Ce qu'ils ne savent pas faire

- **Aucun locuteur n'a relu la sortie en barranquenho.** Ses règles proviennent
  uniquement des livres.
- **Le texte quotidien inédit reste difficile.** Le score du barranquenho sur les
  phrases externes est de 61,7, et le mirandais rate des mots courants comme *teç* pour
  *pele* (« peau ») ainsi que des expressions idiomatiques.
- **Les changements de genre sont incomplets en mirandais.** Quand la liste de mots
  change le genre d'un nom, l'article ne suit pas toujours.
- **Un seul sens.** Les deux traduisent depuis le portugais européen, pas dans l'autre
  sens.

## Les obtenir

- [pt2barranquenho sur GitHub](https://github.com/TigreGotico/pt2barranquenho) et
  [sur PyPI](https://pypi.org/project/pt2barranquenho/)
- [pt2mirandese sur GitHub](https://github.com/TigreGotico/pt2mirandese) et
  [sur PyPI](https://pypi.org/project/pt2mirandese/)
