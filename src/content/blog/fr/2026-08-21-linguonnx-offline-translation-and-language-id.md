---
title: "linguonnx : traduction hors ligne et identification de la langue sur ONNX"
description: "linguonnx traduit du texte et identifie les langues sur le CPU, sans torch et sans cloud. 225 modèles de traduction int8 et 6 modèles d'identification de langue, 592 langues routables, et un routeur qui enchaîne de petits modèles quand aucun modèle seul ne couvre une paire."
date: 2026-08-21
lang: fr
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "linguonnx"
  - "translation"
  - "language identification"
  - "ONNX"
  - "self-hosted"
  - "OVOS"
draft: false
---

Un assistant vocal à Bilbao reçoit une question en portugais, et la réponse doit être en
basque. Un chercheur doit traduire un corpus de textes en kabyle sur un portable sans GPU.
Un hôpital ne peut pas envoyer les notes de ses patients à un service de traduction dans le
cloud. Dans chaque cas, les trois mêmes questions se posent d'abord : quelle est la langue
de ce texte, quel modèle le traduit, et peut-il tourner ici, hors ligne, sur le CPU ?

La plupart des paires de langues n'ont pas de modèle propre. Il existe de bons modèles pour
l'anglais et le portugais, et pour l'anglais et le basque, mais peu pour le portugais et le
basque. Les grands modèles multilingues (NLLB-200, MADLAD-400) couvrent des centaines de
langues, mais ils pèsent des gigaoctets, et certains ont des licences qui interdisent
l'usage commercial. Un petit hôte a besoin d'un moyen de choisir : le plus petit modèle qui
fait le travail, une chaîne de petits modèles quand il n'y en a pas de direct, et un refus
clair quand rien n'est assez bon.

[**linguonnx**](https://github.com/TigreGotico/linguonnx) fait ce choix. C'est une
bibliothèque Python de traduction automatique et d'identification de langue sur
`onnxruntime`, sur le CPU, hors ligne. Elle n'utilise torch à aucun moment : la boucle de
génération encodeur-décodeur, la recherche par faisceau (beam search) et le cache KV sont
écrits directement contre les graphes ONNX bruts.

```bash
uv pip install --prerelease=allow linguonnx
```

Tous les chiffres et toutes les sorties proviennent de linguonnx 0.26.5a2.

```python
from linguonnx import load_translator, load_detector

tx = load_translator()
print(tx.translate("bom dia, como estás?", src="pt", tgt="en"))
# 'Good morning, how are you?'   via opus-mt-pt-en-int8, 172 MB

det = load_detector()
print(det.detect("Egun on, zer moduz?"))    # 'eu'
```

Elle est sous licence Apache-2.0, et elle ne télécharge aucun modèle que vous n'avez pas
demandé.

## Ce qui est fourni

Le registre contient 453 entrées de traduction (fp32 et int8 de la plupart des modèles) et
12 entrées d'identification de langue. `load_translator()` utilise int8 par défaut : une
installation par défaut route donc sur 225 modèles de traduction quantifiés et 6
classifieurs quantifiés. Chacun d'eux est une conversion ONNX publiée sous
[`TigreGotico/`](https://huggingface.co/TigreGotico) sur HuggingFace.

Sur le graphe par défaut, 592 langues sont routables.

Les six classifieurs sont des exports ONNX de cinq modèles fastText (GlotLID, `lid.176` de
fastText, OpenLID, OpenLID-v2 et `lid218e` de NLLB) et d'AfroLID, un transformeur XLM-R.
GlotLID distingue 2102 *variétés* : l'arabe familier revient donc sous la forme najdi
(`ars`), et le chinois peut revenir sous la forme cantonaise. C'est de l'identification de
dialecte quand vous le voulez, et `collapse_varieties=True` quand vous ne le voulez pas.

## Une paire sans modèle devient une chaîne de modèles

La plupart des paires de langues n'ont pas de modèle bilingue. Le routeur traite un modèle
comme un ensemble de capacités plutôt que comme une arête fixe, et enchaîne des étapes
quand il le faut :

```python
tx = load_translator(prefer="dedicated", max_model_mb=500, oversize_fallback=True)

route = tx.route("pt", "eu")
print(route.model_ids)   # ('opus-mt-pt-en-int8', 'mt-hitz-en-eu-int8')
print(route.pivots)      # ('en',) — it went through English
```

Avec cette politique, le portugais vers le basque passe par l'anglais, via deux petits
modèles : un modèle OPUS-MT et un modèle HiTZ. Le pivot n'est jamais silencieux : le
`Route` est renvoyé avec la traduction et indique quels modèles ont été utilisés et par
quelles langues le texte est passé.

Une route n'est pas un fait fixe d'une paire de langues. C'est ce que les contraintes de
l'appelant font du registre : changez le budget de taille ou la préférence de nombre
d'étapes, et la même paire peut passer par une autre langue pivot, ou se réduire à une seule
étape via un grand modèle multilingue. Le `Route` indique laquelle vous avez obtenue.

Le classement privilégie l'institution qui porte la langue. HiTZ entraîne le basque,
Proxecto Nós le galicien, Projecte AINA le catalan, AI4Bharat les paires indiennes,
Masakhane les paires d'Afrique de l'Ouest, TartuNLP les paires finno-ougriennes. Un modèle
du spécialiste l'emporte à égalité sur un modèle multilingue généraliste.

## La politique à l'exécution, jamais à l'indexation

C'est la règle de conception du registre : il liste tous les modèles publiés, quels que
soient leur taille, leur licence ou leur score. Le filtrage et le classement se font à
l'exécution, dans le processus de l'appelant, selon les règles de l'appelant. Un modèle que
l'index omet ne peut pas du tout être activé, donc l'index n'omet rien.

L'appelant définit la politique via `load_translator` : `max_model_mb`,
`oversize_fallback`, `count_cached_as_free`, `prefer`, `max_hops`, `precision`,
`model_cache_size`, `exclude_flagged` et `min_chrf`. Chacun d'eux peut aussi être remplacé
à chaque appel.

## Un plafond de taille favorise les petits modèles, il ne supprime pas de langues

Un budget de taille est le réglage évident pour un petit hôte, et l'implémentation évidente
est fausse. Utilisé comme filtre, `max_model_mb=500` fait passer 592 langues routables à 235
sur une installation neuve, parce que la longue traîne vit dans les grands modèles
multilingues et qu'aucune chaîne de petits modèles ne les remplace.

Un modèle déjà présent dans le cache local compte pour 0 Mo dans le budget
(`count_cached_as_free=True`, la valeur par défaut) : un hôte qui a des modèles en cache
route donc plus de langues avec le même budget.

`oversize_fallback=True` transforme le budget en préférence :

```python
tx = load_translator(max_model_mb=500, oversize_fallback=True)

print(tx.route("en", "ca").model_ids)        # ('opus-mt-en-ca-int8',)    157 MB
print(tx.route("en", "tt").model_ids)        # ('madlad400-3b-mt-int8',) 4945 MB
print(tx.route("en", "tt").waived_size_cap)  # 500
print(len(tx.available_languages))           # 592, not 235
```

L'anglais vers le catalan reste sur le petit modèle, car il en existe un. L'anglais vers le
tatar passe à MADLAD, car aucun petit modèle ni aucune chaîne de petits modèles
n'atteint le tatar, et l'alternative n'est pas une route moins chère mais l'absence de
route. `waived_size_cap` indique quel plafond la route a été autorisée à dépasser, de sorte
qu'un hôte qui avait prévu 500 Mo découvre qu'il en a récupéré 4945.

Quatre règles garantissent l'honnêteté du mécanisme. La recherche élargie ne s'exécute que
pour la paire qui est revenue vide. Le plafond monte d'une taille de modèle à la fois : une
paire servie à la fois par NLLB-200 et par MADLAD obtient NLLB-200. Le plafond borne un
modèle, pas une route : une chaîne de deux étapes avec des modèles de 237 Mo est donc
trouvée par la recherche plafonnée ordinaire. Et l'escalade ne dépasse jamais le budget de
téléchargement.

## Routable ne veut pas dire utilisable

`madlad400-3b-mt` couvre le tchouvache. Demandez-lui `en -> cv` et il répond en russe :
`"Good day, my friend."` devient `"Добрый день, мой друг."`. Le routage est correct (la
balise tchouvache est un jeton SentencePiece distinct), et pourtant le modèle écrit dans la
mauvaise langue.

Une entrée du registre porte donc des `language_flags`, une langue à la fois, avec
l'observation qui les justifie : l'entrée, la sortie, le verdict du détecteur
(`glotlid=ru`), la date et la méthode. Le tchouvache est routable et n'est pas utilisable,
et le registre dit les deux. Le routeur agit sur le drapeau : `route("en", "cv")` lève
`NoRouteError`, et le message nomme le drapeau : `madlad400-3b-mt-int8 covers cv
but is flagged: answers in ru`.

La qualité d'un modèle entier est consignée de la même façon. Un champ `quality` porte un
score chrF mesuré contre la référence **humaine** du devtest FLORES-200, avec à côté le
corpus, le mode de décodage et la taille de l'échantillon, car un score sans taille
d'échantillon ne veut rien dire. L'absence du champ signifie non mesuré, ce qui n'est pas
le même état que mauvais, et rien n'invente de chiffre pour un modèle non mesuré. Deux
vérifications lèvent un drapeau : un chrF inférieur à 40 dans l'une ou l'autre précision,
et un int8 en retard de plus de 2 points de chrF sur fp32.

Un drapeau ne retire rien du registre. Il donne à `exclude_flagged=True` et à `min_chrf=`
quelque chose sur quoi agir, et il donne à un humain une raison de lire :

```python
for reason in tx.quality_flag_reasons("opus-mt-az-en"):
    print(reason)
# chrF-vs-reference 25.9 is below the 40 floor (flores200-devtest, n=20)
```

Un balayage de tout le registre fait passer une vraie phrase dans chaque modèle enregistré
et échoue sur une sortie vide, une sortie composée uniquement d'espaces, ou une sortie
identique à l'entrée. Les phrases d'exemple sont propres à chaque langue source et
vérifiées à la main ; une langue sans exemple est ignorée plutôt que testée avec du texte
d'une autre langue.

## Face à d'autres paquets

Nous avons comparé linguonnx 0.26.5a2 aux paquets Python usuels sur NTREX-128 : 1 997
phrases de presse, traduites par des humains dans 128 langues.

**Identification de langue.** 300 phrases dans chacune de 39 langues :

| Paquet | 39 langues | 30 langues couvertes par tous les paquets | Taille du modèle |
| :--- | ---: | ---: | ---: |
| linguonnx, GlotLID (par défaut) | 0,958 | 0,994 | 405 Mo |
| linguonnx, OpenLID-v2 | 0,951 | 0,987 | 292 Mo |
| linguonnx, lid.176 | 0,906 | 0,979 | 32 Mo |
| [lingua-py](https://pypi.org/project/lingua-language-detector/) 2.2.0 | 0,862 | 0,974 | 292 Mo |
| [langdetect](https://pypi.org/project/langdetect/) 1.0.9 | 0,784 | 0,986 | 2,5 Mo |

Sur les langues courantes, tous les paquets sont bons. La différence se situe dans la
longue traîne : langdetect ne donne jamais la bonne réponse pour le basque, le galicien,
l'islandais, le féroïen ou le malais, et lingua-py jamais pour le féroïen, le galicien, le
népalais ou le serbe. GlotLID lit le galicien, le féroïen, l'islandais et le basque entre
0,98 et 1,00. Tous les paquets sont faibles sur le bosniaque, le croate et le serbe en
alphabet latin, et sur le malais par rapport à l'indonésien.

**Traduction.** 100 phrases dans chaque sens entre l'anglais et 9 langues, évaluées en chrF
contre la traduction humaine, face à
[argos-translate](https://pypi.org/project/argostranslate/) 1.11.0 :

| Langue | linguonnx en→x | argos en→x | linguonnx x→en | argos x→en |
| :--- | ---: | ---: | ---: | ---: |
| Portugais | 58,6 | 57,7 | 63,6 | 63,6 |
| Espagnol | 62,5 | 58,5 | 64,5 | 60,9 |
| Français | 49,8 | 49,9 | 52,2 | 51,7 |
| Italien | 59,0 | 58,1 | 64,4 | 63,0 |
| Allemand | 55,6 | 57,3 | 61,4 | 61,8 |
| Néerlandais | 53,9 | 53,6 | 58,3 | 58,3 |
| Danois | 62,5 | 61,5 | 66,0 | 65,1 |
| Hindi | 28,0 | 39,6 | 39,8 | 49,3 |
| Bengali | 31,0 | 31,6 | 44,2 | 0,0 |

Sur les langues européennes, les deux sont à moins de 2 points l'un de l'autre, sauf
l'espagnol, où linguonnx mène de 4. Sur le hindi, argos-translate est nettement meilleur,
de 10 à 12 points. Le bengali vers l'anglais d'argos échoue sur chaque phrase, car son
découpeur de phrases échoue sur le bengali.

argos-translate est aussi 5 à 10 fois plus rapide. linguonnx demande environ 75 Mo de
runtime (onnxruntime) et pas de torch. argos-translate demande CTranslate2, stanza et
torch, environ 1,3 Go.

## Ce que vous pouvez en faire

- **Traduire hors ligne.** Installez la bibliothèque, choisissez un budget de taille et
  traduisez sur un portable ou sur un serveur sans accès réseau. Les modèles se
  téléchargent une fois, puis tournent depuis le cache local.
- **Trouver d'abord la langue.** Lancez `detect` avant d'acheminer un texte, une commande
  vocale ou un document vers un outil propre à une langue. Avec GlotLID, la réponse peut
  être un dialecte : l'arabe najdi, et pas seulement « arabe ».
- **Montrer à l'utilisateur comment la réponse a été produite.**
  `translate(..., return_route=True)` donne chaque étape, son modèle et sa licence. Un
  assistant peut dire qu'une réponse du portugais vers le basque est passée par le
  catalan.
- **Refuser plutôt que deviner.** Quand les seuls modèles d'une paire sont non commerciaux,
  le routeur par défaut lève `NoRouteError` et les nomme :

  ```python
  tx.route("en", "kab")
  # NoRouteError: ... excluded non-commercial model(s) cover this pair:
  #   nllb-600M, nllb-600M-int8; pass include_noncommercial
  ```

  L'appelant décide, avec la licence sous les yeux.
- **Traduire un jeu de données.** Passez un corpus par lots dans le même routeur, et
  conservez la route de chaque ligne, pour savoir quelles lignes sont passées par une
  langue pivot.

## Depuis OpenVoiceOS

[`ovos-plugin-linguonnx`](https://github.com/OpenVoiceOS/ovos-plugin-linguonnx)
enveloppe la bibliothèque sous la forme de deux plugins issus d'une seule installation : un
détecteur de langue (`opm.lang.detect`, id `ovos-lang-detect-plugin-linguonnx`) et un
traducteur (`opm.lang.translate`, id `ovos-translate-plugin-linguonnx`). Tous deux chargent
leurs modèles à la première utilisation, et chaque argument de `load_detector` et de
`load_translator` est accessible depuis `mycroft.conf`.

La bibliothèque documente le reste : le [routage](https://github.com/TigreGotico/linguonnx/blob/dev/docs/routing.md)
pour les politiques et le budget de taille, les [modèles](https://github.com/TigreGotico/linguonnx/blob/dev/docs/models.md)
pour le registre, et les [licences](https://github.com/TigreGotico/linguonnx/blob/dev/docs/licences.md)
pour les niveaux : des modèles GPL-3.0 et CC-BY-NC-4.0 existent dans l'index et doivent
être demandés par leur nom.
