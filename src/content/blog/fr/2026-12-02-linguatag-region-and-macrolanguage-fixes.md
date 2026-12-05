---
title: "Une balise est plus qu'une langue : régions et macrolangues dans linguatag"
description: "Les balises de langue comme ar-EG, zh-HK et mwr cachent des choix. Que désigne l'arabe en Égypte ? Quel membre représente une macrolangue ? linguatag lit la région et la macrolangue comme des données issues de CLDR, Glottolog et IANA. Sur 13 888 balises, 25 passent de la macrolangue au lecte parlé par la majorité de la région."
date: 2026-12-02
lang: fr
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Language Tags"
  - "NLP"
  - "Multilingual"
  - "FOSS"
  - "Python"
draft: false
---

## Une balise est plus qu'une langue : régions et macrolangues dans linguatag

Un système vocal reçoit une balise de langue et doit agir en conséquence. Un sélecteur de voix, un phonémiseur et un normaliseur de texte posent tous la même question : de quelle langue s'agit-il ? Une balise comme `ar-EG` semble simple. Elle dit : arabe, en Égypte. Mais dans une table de correspondance, « arabe » désigne l'arabe standard moderne. Une personne au Caire parle l'arabe égyptien. Si la table ne connaît pas la différence, le système choisit les mauvaises données et personne ne voit d'erreur.

[linguatag](https://github.com/TigreGotico/linguatag) est une petite bibliothèque Python de faits sur les langues : analyse des balises, lignée, régions, distances entre langues. Cet article décrit trois groupes de correctifs. Ils touchent tous le même point faible : l'endroit où une balise nomme un groupe et où les données nomment un membre.

### Pourquoi : une macrolangue est un groupe, pas une langue

L'ISO 639 contient des macrolangues. `ar` (arabe), `zh` (chinois), `ms` (malais) et `sq` (albanais) couvrent chacune plusieurs langues individuelles. `zh` couvre le mandarin (`cmn`), le cantonais (`yue`) et d'autres. Trois problèmes en découlent.

1. **Un membre n'a pas de données.** `cmn` est le mandarin, mais une table de lignée indexée sur `zh` n'a pas de ligne pour `cmn`. Le membre n'obtient ni famille ni ancêtres.
2. **Une région désigne le membre.** `zh-HK` signifie chinois à Hong Kong. La plupart des habitants de Hong Kong parlent cantonais, pas mandarin. Une table qui lit `zh-HK` comme du mandarin se trompe pour eux.
3. **Une macrolangue et son membre ne correspondent jamais.** `mwr` est le marwari. `rwr` en est l'un des membres. Un algorithme d'appariement qui cherche une voix pour `mwr` et en possède une pour `rwr` devrait l'accepter. Une simple comparaison de codes ne le fait pas.

### Comment : trois règles, toutes issues des données

**Un membre sans nœud lit sa macrolangue.** Si une balise n'a pas de nœud de lignée, linguatag la ramène à la macrolangue avec la règle CLDR et lit ce nœud. La balise `cmn` a donc une famille. Le balayage a porté sur les 8 276 sous-balises de langue du registre IANA. 35 ont changé, chacune passant de l'absence de lignée au nœud de sa macrolangue, et aucune balise qui avait déjà un nœud n'a bougé (commit `f254e0a` de linguatag, PR 211).

```python
>>> import linguatag
>>> linguatag.family("cmn")
'Sino-Tibetan > Sinitic'
>>> linguatag.standardize_lang("cmn", macro=True)
'zh'
>>> linguatag.standardize_lang("yue", macro=True)
'yue'
```

La dernière ligne est voulue. CLDR ne ramène pas `yue` à `zh`, linguatag non plus.

**Une région lit le membre que la majorité de ses habitants parle.** Lorsqu'une macrolangue arrive avec une région qui n'a pas de nœud propre, linguatag lit les données de territoire CLDR. Si une langue membre y a une part de 50 % ou plus, la balise lit ce membre. Ce seuil empêche une petite minorité de s'approprier une balise : CLDR attribue à l'arabe najdi 3 % de l'Arabie saoudite, donc `ar-SA` reste de l'arabe standard moderne. CLDR couvre 258 territoires. Le fichier de données indique une part de membre pour 59 d'entre eux, et dans 19 de ces cas un membre atteint 50 % ou plus (commit `02698ff`, PR 199).

```python
>>> linguatag.catalog_ids("ar-EG")
{'glottolog_code': 'egyp1253', 'wikidata_qid': 'Q29919'}
>>> linguatag.catalog_ids("ar-MA")
{'glottolog_code': 'moro1292', 'wikidata_qid': 'Q56426'}
>>> linguatag.catalog_ids("ar-SA")
{'glottolog_code': 'stan1318'}
>>> linguatag.catalog_ids("zh-HK")
{'glottolog_code': 'cant1236', 'wikidata_qid': 'Q9186'}
>>> linguatag.catalog_ids("zh-TW")
{'glottolog_code': 'mand1415', 'wikidata_qid': 'Q7850'}
```

`egyp1253` est l'arabe égyptien, `moro1292` l'arabe marocain, `stan1318` l'arabe standard moderne, `cant1236` le cantonais et `mand1415` le mandarin. Taïwan reste en mandarin parce que CLDR n'y nomme aucune langue membre.

Le balayage derrière cette règle a exécuté cinq recherches sur 13 888 balises : chaque nœud de généalogie, les 63 macrolangues IANA avec chaque région, et trois formes de `zh` et `ar` qualifiées par une écriture, avec chaque région. 25 balises ont changé. Les 25 sont passées de la macrolangue à un lecte membre. Neuf régions arabophones figurent dans la liste, par exemple l'Égypte (part CLDR de 64 %), le Maroc (87), l'Algérie (83) et la Tunisie (90). Hong Kong et Macao passent au cantonais (90 et 86 %), et le Kosovo passe à l'albanais guègue (commit `02698ff`).

**Une macrolangue et ses membres correspondent.** Un algorithme d'appariement a besoin d'un membre par défaut pour une macrolangue, et ce choix doit être sourcé, pas deviné. linguatag conserve une petite table qui n'a pour l'instant qu'une entrée : `mwr` a pour membre par défaut `rwr`, d'après Glottolog 5.4 (`marw1260`, Marwari (India) [rwr]) et la fiche ISO 639-3 de SIL (commit `d4f53bb`, PR 253).

```python
>>> linguatag.default_member("mwr")
'rwr'
>>> sorted(linguatag.macrolanguage_members("mwr"))
['dhd', 'mtr', 'mve', 'rwr', 'swv', 'wry']
>>> linguatag.lang_distance("mwr", "rwr")
4
>>> linguatag.closest_lang("mwr", ["dhd", "rwr", "hi"])
'rwr'
```

Avant le changement, la distance entre `mwr` et `rwr` était de 80, et entre `mwr` et `mve` de 134. Après, `mwr` à `rwr` vaut 4 et `mwr` à `mve` vaut 58. Pour `closest_lang("mwr", ["dhd","rwr","hi"])`, l'ancienne réponse était `dhd` et la nouvelle est `rwr`, dans les 6 ordres possibles de la liste de candidats. Le changement laisse les autres paires de macrolangues comme avant. La PR a comparé `no`, `sq`, `ms`, `sw`, `fa`, `zh` et `ar` à leurs anciens résultats (commit `d4f53bb`).

### À quoi ça sert : des régions comme données, et un premier appel rapide

Le même travail sur les données a rendu publics deux appels de plus. `region_members` et `region_contains` lisent la table d'inclusion des territoires CLDR que le paquet embarque. Un logiciel qui gère l'espagnol d'Amérique latine a besoin des 52 régions de `419` et tenait jusqu'ici une liste à la main.

```python
>>> len(linguatag.region_members("419"))
52
>>> linguatag.region_contains("419", "MX")
True
>>> linguatag.region_contains("419", "US")
False
```

Les 52 codes correspondent à la liste UN M.49 d'un fichier de données espagnoles espeak indépendant. Ce fichier liste aussi `US` pour es-US. M.49 et CLDR ne le placent pas dans `419`, donc le test l'écarte (commit `3b21add`, PR 252).

Une règle de vitesse encadre tout cela. Un appariement entre deux langues ne doit pas lire sur disque le gros registre des langues. La recherche de macrolangue le faisait d'abord au premier appel, et un test l'a détecté sur `dev`. Le correctif lit à la place la table de 395 octets des membres par défaut. Un premier appariement comme `closest_lang("es-MX", ["es", "es-419"])` ne lit aucun registre, et les tests de démarrage à froid, de macrolangue et d'appariement passent (1 350 réussis dans la PR, commit `8de2c8b`, PR 260).

```python
>>> linguatag.closest_lang("es-MX", ["es", "es-419"])
'es-419'
```

### Où cela aide

Un frontal TTS qui choisit une voix pour `ar-EG` regarde les données de l'arabe égyptien, pas celles de l'arabe standard moderne. Un outil qui dispose d'une voix cantonaise peut servir `zh-HK`. Un outil qui dispose d'une voix marwari sous le code de membre `rwr` répond à une demande pour `mwr`. Et un paquet qui a besoin des régions de `419` interroge linguatag et ne garde aucune liste propre.

Chaque nombre de cet article provient d'une pull request du dépôt linguatag, citée avec son commit. Les exemples ont été exécutés avec linguatag 0.23.3a1, issu du canal alpha. La bibliothèque est un logiciel libre, et les tables de données indiquent leurs sources.
