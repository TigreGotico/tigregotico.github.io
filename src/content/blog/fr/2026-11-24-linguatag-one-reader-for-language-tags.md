---
title: "linguatag : quelle langue l'utilisateur a-t-il demandée ?"
description: "pt_br, pt-BR et por-BR désignent une même langue. iw est l'hébreu. Un simple « pt » doit désigner un seul pays. Et une voix de Porto n'est pas une voix de Lisbonne. linguatag lit, normalise et fait correspondre les étiquettes de langue, et utilise les sous-étiquettes d'usage privé pour modéliser les dialectes jusqu'à l'échelle d'une ville."
date: 2026-11-24
lang: fr
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "linguatag"
  - "BCP 47"
  - "dialects"
  - "NLP"
draft: false
---

Un programme qui sert des personnes dans de nombreuses langues se pose partout la même question.
Un utilisateur demande une langue. Vous avez un ensemble de ressources : voix, modèles de traduction,
listes de mots, dispositions de clavier. Laquelle correspond le mieux, ou bien aucune ne convient-elle ?

La question paraît simple, et un court test sur des chaînes de caractères semble y répondre. Ce n'est pas le cas.

## Cinq façons de se tromper

**Une même étiquette s'écrit de plusieurs façons.** `pt_br`, `PT-br` et `pt-BR` sont une seule étiquette. `por-BR`,
avec le code à trois lettres, en est une aussi.

**Certains codes ont changé.** `iw` est l'ancien code de l'hébreu, `in` celui de l'indonésien, et `mo`
celui du moldave, qui est du roumain. Les anciennes données les utilisent encore.

**Une étiquette sans région doit désigner un seul pays.** Un utilisateur qui demande `pt` obtient une voix
d'un seul endroit. Lequel ?

**Un préfixe n'est pas une famille.** Un test courant pour l'arabe est `tag.startswith("ar")`. Il
manque le levantin (`apc`), l'arabe mésopotamien (`acm`) et l'arabe tunisien (`aeb`), et il
accepte le mapudungun (`arn`), l'aragonais (`arg`) et l'arabela (`arl`), qui ne sont pas de l'arabe.

**Un pays n'est pas un dialecte.** `pt-PT` couvre Lisbonne, Porto, les Açores et Madère.
Ces parlers sonnent différemment. La norme n'a pas de code pour une ville.

[**linguatag**](https://github.com/TigreGotico/linguatag) résout chacun de ces problèmes avec
des données, et non avec des astuces sur les chaînes.

```bash
uv pip install --prerelease=allow linguatag
```

Toutes les sorties ci-dessous proviennent de linguatag 0.13.5a1.

## Une seule forme pour chaque étiquette

```python
from linguatag import standardize_lang

standardize_lang("pt_br")   # 'pt-BR'
standardize_lang("por-BR")  # 'pt-BR'
standardize_lang("iw")      # 'he'
standardize_lang("mo")      # 'ro'
standardize_lang("sh")      # 'sr-Latn'
```

Les règles viennent du IANA Language Subtag Registry et du CLDR, les données de
paramètres régionaux d'Unicode. linguatag embarque les deux dans le paquet : il n'a donc pas besoin de réseau et n'a
aucune dépendance.

## Une étiquette sans région et la meilleure correspondance

Une étiquette sans région reçoit une région par défaut et une écriture probable :

```python
from linguatag import with_default_region, likely_script

with_default_region("pt")  # 'pt-PT'
with_default_region("en")  # 'en-GB'
likely_script("zh-TW")     # 'Hant'
```

linguatag donne à une étiquette sans région le pays où la langue est née et où elle est encore parlée :
`pt` est le Portugal et `en` est la Grande-Bretagne. C'est un choix, pas une norme.
[langcodes](https://pypi.org/project/langcodes/), la bibliothèque Python la plus connue pour les
étiquettes, fait l'autre choix : `pt` est le Brésil et `en` les États-Unis. Les deux sont
raisonnables. Un programme doit savoir lequel il obtient.

Pour choisir une ressource, demandez l'étiquette la plus proche dans votre liste :

```python
from linguatag import closest_lang

closest_lang("pt-AO", ["pt-BR", "pt-PT"])                # 'pt-PT'
closest_lang("zh-HK-HiuMaanNeural", ["zh-CN", "zh-HK"])  # 'zh-HK'
closest_lang("de", ["fr", "it"])                         # None
```

Le portugais d'Angola suit la norme européenne, il reçoit donc la voix `pt-PT`. Un nom de voix
placé après l'étiquette est ignoré. Quand rien n'est assez proche, la réponse est `None`, et non
une mauvaise langue.

## L'arabe est une famille

L'arabe est une macrolangue : un seul nom pour environ 30 langues, de l'arabe marocain à l'arabe
du Golfe. L'ISO 639-3 énumère ses membres, et linguatag lit cette liste :

```python
from linguatag import is_arabic_variety

[is_arabic_variety(t) for t in ["apc", "acm", "aeb", "arz"]]  # [True, True, True, True]
[is_arabic_variety(t) for t in ["arn", "arg", "arl"]]         # [False, False, False]
```

## Les dialectes avec des étiquettes d'usage privé

La norme des étiquettes de langue, BCP 47, s'arrête au pays. Pour tout ce qui est en dessous, elle
offre la sous-étiquette d'usage privé `-x-` : tout ce qui suit `x` est à vous de le définir. La plupart des
bibliothèques l'ignorent.

linguatag donne un sens à ces sous-étiquettes. Il embarque un arbre de 189 dialectes (lectes),
tiré des spécifications de langue de notre phonémiseur
[orthography2ipa](https://github.com/TigreGotico/orthography2ipa). Chaque lecte a
un parent :

```python
from linguatag import parent, ancestors, family

parent("pt-PT-x-porto")         # 'pt-PT-x-minho'
ancestors("pt-PT-x-porto")[:3]  # ['pt-PT-x-minho', 'pt-PT', 'pt-PT-x-medieval']
family("pt-PT-x-porto")         # 'Indo-European > Italic > Romance > Ibero-Romance'
ancestors("ars-SA-x-qassim")[:2]  # ['ars-SA', 'ar-x-peninsul']
```

Le parler de Porto appartient au groupe du Minho, dans le nord du Portugal, sous le portugais
européen, qui descend du portugais médiéval. Le parler du Qassim appartient à l'arabe
najdi d'Arabie saoudite (`ars-SA`), qui est un arabe péninsulaire.

L'arbre rend possible la correspondance entre dialectes. Supposons que vous ayez cinq voix portugaises :

```python
voices = ["pt-PT", "pt-BR", "pt-PT-x-porto", "pt-PT-x-lisbon", "pt-PT-x-acores"]
```

Un utilisateur de Braga demande son propre parler. Il n'existe pas de voix de Braga. Quelle voix est la
plus proche ? Cela dépend de ce que veut l'utilisateur, alors linguatag pose la question :

```python
closest_lang("pt-PT-x-braga", voices)                     # 'pt-PT'
closest_lang("pt-PT-x-braga", voices, lects="dialect")    # 'pt-PT-x-porto'
closest_lang("pt-PT-x-braga", voices, lects="standard")   # 'pt-PT'
```

Avec `lects="dialect"`, le dialecte le plus proche l'emporte : Braga et Porto sont tous deux dans le groupe
du Minho, à deux pas l'un de l'autre dans l'arbre. Avec `lects="standard"`, la langue
standard l'emporte. Sans l'argument, la partie d'usage privé n'a aucun poids, comme le prévoit la
norme.

Une étiquette peut aussi porter une partie que l'arbre ne connaît pas, comme le nom d'un
locuteur. linguatag retire alors une sous-étiquette à la fois en partant de la fin, comme le fait la méthode de
recherche (lookup) de la RFC 4647 :

```python
from linguatag import lookup_tags

lookup_tags("pt-PT-x-porto-miro")
# ['pt-PT-x-porto-miro', 'pt-PT-x-porto', 'pt-PT', 'pt']
closest_lang("pt-PT-x-porto-miro", voices, lects="standard")  # 'pt-PT-x-porto'
```

Vous pouvez donc nommer une ressource aussi précisément que vous le voulez : la langue, le pays, le
dialecte, la ville, le locuteur. Une requête trouve toujours la ressource existante la plus proche.

Les mêmes étiquettes fonctionnent dans toutes nos bibliothèques. orthography2ipa a des règles de prononciation pour
`pt-PT-x-porto`, et une voix peut être entraînée dessus. Un outil de texte peut demander les conventions
orthographiques de Lisbonne. Tous lisent l'étiquette de la même façon.

## linguatag et langcodes

langcodes est une bonne bibliothèque, et sur les cas courants les deux bibliothèques s'accordent. Nous avons testé les deux
sur des cas disposant d'une source (le registre IANA, le CLDR et la table des macrolangues
de l'ISO 639-3) :

| Tâche | linguatag 0.13.1a1 | langcodes 3.5.1 | `startswith("ar")` |
| :--- | ---: | ---: | ---: |
| Normaliser `pt_br`, `iw`, `in`, `mo`, `sh` | 5 sur 5 | 5 sur 5 | — |
| `zh-TW` correspond à `zh-Hant` | oui | oui | — |
| Est-ce de l'arabe ? 7 cas | 7 sur 7 | 6 sur 7 | 1 sur 7 |

langcodes place l'arabe mésopotamien (`acm`) à une distance de 64 de l'arabe, au-delà de sa propre
limite de correspondance de 25. Il ne rattache donc pas un utilisateur irakien à une ressource en arabe.

La différence tient aux dialectes. langcodes, comme la norme, ne donne aucun sens aux
sous-étiquettes `-x-`. linguatag, si.

## Ce qui n'est pas fait

- **La plus grande partie de l'arbre est maigre.** Beaucoup de lectes n'ont qu'un parent et aucun groupe plus fin. Les
  îles des Açores, par exemple, ne sont pas encore regroupées sous un nœud Açores, de sorte que
  `pt-PT-x-sao-miguel` ne correspond pas d'abord à `pt-PT-x-acores`.
- **Les noms de lectes sont les nôtres.** Les sous-étiquettes d'usage privé ne forment pas un registre. Un autre
  programme peut utiliser `-x-porto` pour autre chose.
- **La région par défaut est un choix.** Si vos utilisateurs s'attendent à ce que `pt` désigne le Brésil, indiquez
  la région explicitement.

## Pour l'obtenir

- [linguatag sur GitHub](https://github.com/TigreGotico/linguatag), avec la
  [documentation](https://github.com/TigreGotico/linguatag/tree/dev/docs)
- [Essayer dans le navigateur](https://huggingface.co/spaces/TigreGotico/linguatag)
