---
title: "Porter avec des machines, et la question de licence à laquelle nous n'avons pas pu répondre"
description: "Nous avons réécrit plusieurs programmes en C, C++ et Java (le G2P d'espeak-ng, Cotovia, AhoTTS, HermiT) en Python pur, avec une IA lisant la source originale et un humain orchestrant. Personne de notre côté n'a lu les originaux. Cela soulève deux questions distinctes : le résultat peut-il seulement être possédé, et est-il une œuvre dérivée de l'entrée ? Nous avons gardé les licences amont parce que c'était moins coûteux que d'y répondre. Nous pensons toujours que la question reste ouverte."
date: 2026-08-02
lang: fr
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "FOSS"
  - "Licensing"
  - "Open Source"
  - "Python"
  - "G2P"
draft: false
---

Nous avons réécrit quelques vieux programmes en Python, chacun lié ici à côté de
l'original dont il est issu. Le front-end G2P d'[espeak-ng](https://github.com/espeak-ng/espeak-ng)
est devenu [espyak](https://github.com/TigreGotico/espyak). Les règles de
transcription galiciennes et espagnoles de
[Cotovia](https://gtm.uvigo.es/en/transfer/software/cotovia/) sont devenues
[pycotovia](https://github.com/TigreGotico/pycotovia). Le traitement linguistique du
basque d'[AhoTTS](https://github.com/aholab/AhoTTS) est devenu
[ahotts-g2p](https://github.com/TigreGotico/ahotts-g2p) et
[pyAhoTTS-Iparrahotsa](https://github.com/TigreGotico/pyAhoTTS-Iparrahotsa). Le
raisonneur N3 [EYE](https://github.com/eyereasoner/eye) est devenu
[pyeye](https://github.com/TigreGotico/pyeye), et le raisonneur OWL 2 DL
[HermiT](http://www.hermit-reasoner.com/) est devenu
[pyhermit](https://github.com/TigreGotico/pyhermit). Du C, du C++ et du Java, pour la
plupart vieux de plus de dix ans.

Le motif était ordinaire. Un programme C qui phonémise le galicien est excellent
jusqu'à ce qu'on le veuille dans une pile vocale Python sur une carte ARM : un
compilateur, une chaîne d'outils, de la compilation croisée, une frontière de
sous-processus à franchir pour passer le texte. Un raisonneur Java demande une JVM ;
le Python pur demande `pip install`, et on peut ouvrir le fichier qui décide où tombe
l'accent et le modifier.

Les portages ont été faits de façon semi-autonome : une IA a lu le code source
original et écrit le Python, un humain a dirigé le travail et vérifié la sortie par
rapport au binaire original. Pour plusieurs d'entre eux, personne de notre côté n'a
jamais lu le code source original ; le modèle l'a lu, et nous avons lu les diffs et
les tests de parité.

Cela laisse une question à laquelle nous n'avons pas pu répondre : **le résultat
est-il une œuvre dérivée, et à qui appartient-il ?**

Nous sommes ingénieurs. Rien ici n'est un conseil juridique, et nous ne sommes pas
qualifiés pour en donner : c'est la description d'une décision que nous avons prise et
du raisonnement qui la sous-tend.

## Deux questions que l'on confond sans cesse

Réimplémenter un programme en lisant son code source n'est pas nouveau. Ce qui est
nouveau, c'est l'agencement : le lecteur est une machine, l'implémenteur est la même
machine, et les humains de la boucle n'ont jamais vu l'original.

Il y a ici deux questions indépendantes, presque toujours fondues en une seule, alors
qu'on peut répondre oui à l'une et non à l'autre.

1. **La sortie peut-elle seulement être possédée ?** Le droit d'auteur s'attache à des
   œuvres qui ont des auteurs. Si une machine a produit le code, qui en est l'auteur ?
2. **La sortie est-elle un dérivé de l'entrée ?** Quel que soit l'auteur, s'il y en a
   un, le résultat enfreint-il l'original ?

Une **œuvre dérivée** est une œuvre fondée sur une œuvre préexistante, comme une
traduction ou un portage. Les licences **copyleft** (la famille GPL) permettent
d'utiliser et de modifier le code à condition que ce que l'on distribue reste sous les
mêmes termes. Les licences **permissives** (MIT, Apache-2.0, BSD) permettent
d'intégrer le résultat à un logiciel propriétaire. La **LGPL** se situe entre les deux.

## Première question : y a-t-il un auteur ?

Le droit d'auteur exige un auteur humain. Le Bureau du droit d'auteur des États-Unis
le soutient de manière constante dans ses
[lignes directrices sur l'IA](https://copyright.gov/ai/ai_policy_guidance.pdf), et dans
[*Thaler v. Perlmutter*](https://media.cadc.uscourts.gov/opinions/docs/2025/03/23-5233.pdf)
la cour d'appel du circuit de D.C. a confirmé : le Copyright Act « exige que toute
œuvre protégeable soit créée en premier lieu par un être humain » (No. 23-5233,
D.C. Cir., 18 mars 2025). La Cour suprême a [refusé le certiorari](https://www.scotusblog.com/cases/thaler-v-perlmutter/)
le 2 mars 2026, laissant cette décision en place. Le critère européen aboutit à un
résultat voisin : la protection exige la « création intellectuelle propre à son
auteur », ce qui suppose un auteur qui crée.

Aucun des deux ne dit qu'une œuvre assistée par l'IA n'est pas protégeable ; ils
disent seulement que ce qu'une machine produit seule ne l'est pas, et l'endroit où
passe la ligne dépend de la part de contribution humaine : dans nos portages, réelle
mais mince, avec le choix de la cible, la structure du paquet et l'analyse des échecs
de parité. Il n'est pas évident que cela fasse de nous les auteurs des règles de
transcription.

Cela produit un objet gênant : une licence est l'octroi d'une permission par un
titulaire de droits, donc si personne ne détient de droits sur la sortie, le fichier
de licence à la racine du dépôt est de la décoration, et l'argument se mord la queue.
Quiconque soutient que le code généré par machine n'appartient à personne soutient que
ses propres conditions de publication sont inapplicables, avant même d'approcher
celles de l'amont.

## Deuxième question : est-ce dérivé ?

Celle-ci ne se soucie pas de savoir qui est l'auteur. La contrefaçon dépend de
l'accès à l'original et d'une similarité substantielle avec son **expression**
protégée, la manière particulière dont la chose a été écrite, et non ce qu'elle
fait. Nous avions accès : le modèle a lu le code source, et cette moitié n'est pas
contestée.

Sur la similarité, le changement de langage compte moins qu'on ne le pense. Traduire
un roman produit une œuvre dérivée ; changer de langage écarte une accusation de copie
littérale, mais pas une accusation portant sur la structure, l'ordre des
transformations, la décomposition en fonctions, la forme des tables de règles.

Un outil ne blanchit rien non plus : si vous dirigez une copie et distribuez le
résultat, c'est vous qui l'avez faite, et « le modèle l'a écrit » n'est pas une
meilleure défense que « le compilateur l'a émis ».

## Le meilleur argument de l'autre côté

Il existe un argument sérieux selon lequel une réimplémentation entre langages est
licite. Dans
[*SAS Institute v World Programming*](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62010CJ0406)
(CJUE, C-406/10, 2 mai 2012), la Cour a jugé que « ni la fonctionnalité d'un programme
d'ordinateur ni le langage de programmation et le format de fichiers de données
utilisés dans le cadre d'un programme d'ordinateur pour exploiter certaines de ses
fonctions ne constituent une forme d'expression de ce programme ». La
[directive sur les programmes d'ordinateur](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32009L0024)
dit la même chose à l'article 1, paragraphe 2 : « Les idées et principes qui sont à la
base de tout élément d'un programme d'ordinateur, y compris ceux qui sont à la base de
ses interfaces, ne sont pas protégés par le droit d'auteur en vertu de la présente
directive. » La Cour a aussi jugé qu'un licencié peut observer, étudier ou tester le
fonctionnement d'un programme pour déterminer les idées qui le sous-tendent, et les
réimplémenter.

Cela signifie que ce qu'un phonémiseur *fait*, transformer telle suite de graphèmes en
tel phonème, n'appartient à personne : les règles d'accentuation du galicien sont des
faits sur le galicien, et la sémantique directe d'OWL 2 est une spécification publiée
du W3C. Une réimplémentation qui reproduit le comportement plutôt que l'expression est
licite, et une réécriture entre langages est bien plus éloignée de la contrefaçon
qu'un copier-coller.

L'écart entre cet argument et notre situation, c'est le code source : *SAS* porte sur
l'étude du comportement, et notre modèle a lu le code.

## Le précédent qui existe déjà, et jusqu'où il va

L'argument « la sortie d'une machine n'a pas d'auteur, donc aucun droit d'auteur ne
s'y attache » n'est pas une expérience de pensée : la distillation de modèles et les
données d'entraînement synthétiques reposent toutes deux dessus, dans toute
l'industrie. La déclaration publique la plus claire est
[Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), un modèle TTS ouvert très
utilisé dont la fiche indique qu'il a été entraîné exclusivement sur de l'audio
permissif ou non protégé, et qui range parmi les sources admises :

> Synthetic audio generated by closed TTS models from large providers

avec une note renvoyant aux
[lignes directrices sur l'IA](https://copyright.gov/ai/ai_policy_guidance.pdf) du
Bureau du droit d'auteur des États-Unis : la sortie d'une machine n'a pas d'auteur
humain, donc rien ne subsiste que l'on puisse enfreindre en s'entraînant dessus. Le
modèle est publié sous Apache-2.0, et la fiche exclut aussi l'audio synthétique des
modèles TTS *ouverts* et les clones de voix sur mesure, signe que les auteurs ont
établi où l'argument s'arrête.

Ce précédent résout l'autre moitié du problème. L'argument de Kokoro porte sur
l'**entrée** : ce qu'ils ont consommé était lui-même généré par machine, donc ils
affirment que cela ne portait aucun droit d'auteur au départ. Notre situation est
l'image inverse : ce que nous avons consommé, le C d'espeak-ng, le C++ de Cotovia et le
Java de HermiT, est écrit par des humains et protégé par le droit d'auteur, au nom de
personnes précises dans des universités précises, et ce qui en est *sorti* a été écrit
par une machine ; l'argument tombe donc sur notre sortie, pas sur notre entrée, et ne
remonte pas en amont.

Il y a une autre asymétrie : l'exposition résiduelle de Kokoro, s'il y en a une, est
contractuelle plutôt que relevant du droit d'auteur, et cette obligation survit même
là où le droit d'auteur ne s'applique pas. Le copyleft ne fonctionne pas ainsi ;
personne ne clique sur « J'accepte » pour la GPL, et elle ne vous lie que si ce que
vous avez fait est une œuvre dérivée.

Tout se ramène donc à la question à laquelle personne n'a répondu. Si une
réimplémentation entre langages, écrite par une machine, n'est pas une œuvre dérivée,
la GPL n'a jamais été engagée. Si elle en est une, elle s'appliquait dès la première
ligne. Il n'y a pas de troisième état.

## Salles blanches, et deux modèles en font-ils une

La réponse classique à ce problème est le protocole de salle blanche : une équipe lit
l'original et rédige une spécification fonctionnelle de ce que fait le programme, et
une seconde équipe, qui n'a jamais vu l'original, implémente uniquement à partir de
cette spécification. C'est ainsi que le BIOS du PC a été réimplémenté, et pourquoi il
a tenu.

Le geste moderne évident fait lire et décrire par un modèle, et implémenter par un
autre modèle au contexte vierge, structurellement le même protocole. La forme est
bonne, mais une salle blanche n'est pas une construction technique, c'est une
construction **probatoire**, dont toute la valeur est de démontrer la séparation à
quelqu'un qui suppose que vous avez triché. La version à deux modèles ne signifie
quelque chose que si la discipline tient :

- Les deux côtés ne partagent jamais de contexte. Pas « nous lui avons dit
  d'oublier », mais des exécutions séparées, des transcriptions séparées.
- La spécification porte le comportement et rien d'autre. Pas de pseudocode qui
  reflète le flux de contrôle de l'original. Pas de noms d'identifiants. Pas d'ordre
  des fonctions. Cela, c'est de l'expression, et une spécification pleine de cela est
  l'original déguisé.
- Les journaux des deux côtés sont conservés, car une salle blanche que l'on ne peut
  pas prouver est une histoire.

Si le côté lecteur émet de la structure, la contamination passe tout droit, et l'on a
une œuvre dérivée avec des étapes en plus et une facture de tokens plus lourde.

Nous ne l'avons pas fait : le modèle implémenteur a lu directement le code source, ce
qui explique que le README de pycotovia dise, publiquement :

> Because the implementing AI **read the GPL source**, this is **not a
> clean-room reimplementation** and we make no such claim. It is a
> source-derived port.

Nous préférons que ce soit écrit plutôt que d'avoir à y répondre plus tard.

## Ce que nous avons fait

Nous avons gardé les licences de l'amont : copyleft en entrée, copyleft en sortie ;
permissive en entrée, permissive en sortie. `espyak` est GPL-3.0-or-later, comme
espeak-ng ; ce n'est même pas un cas difficile, puisqu'il embarque tels quels les
fichiers de données d'espeak-ng (`dictsource`, `phsource`, `lang`), et qu'aucune
théorie de la paternité ne touche des fichiers copiés sans modification. `pycotovia`
est GPL-3.0, comme Cotovia (GPL-3.0+). `ahotts-g2p` et `pyAhoTTS-Iparrahotsa` sont
GPL-3.0, comme AhoTTS. `pyeye` est MIT, comme EYE. `pyhermit` est LGPL-3.0, comme
HermiT.

Nous l'avons fait non parce que nous avions établi que c'était obligatoire, mais parce
que l'asymétrie a tranché sans qu'on ait besoin de la réponse : le copyleft ne nous
coûte presque rien ici, alors qu'une licence permissive sur ce qui aurait dû être
copyleft est la pire erreur, découverte tard et en public, après que des gens ont bâti
sur des termes que nous n'avions pas le droit d'offrir.

Cette asymétrie mérite d'être surveillée en général : personne ne se plaint quand un
portage structurel d'un original LGPL devient discrètement Apache-2.0 à la
traduction. En repassant sur tout l'ensemble, nous avons trouvé deux cas de ce genre,
sans drame : un wrapper déclarant Apache-2.0 dont l'amont est MIT, et des dépôts dont
le README nommait une licence sans fichier correspondant. On vérifie, on corrige ce
qui doit l'être, et la question intéressante reste ouverte.

Il n'est pas nécessaire de trancher le droit pour prendre cette décision ; on prend la
branche où l'erreur est supportable.

## La même question, dans l'autre sens

La même logique s'applique au code que nous recevons : quelqu'un ouvre une pull
request écrite par un modèle, et la question est ce qu'il nous accorde.

La plupart des projets règlent cela avec le
[Developer Certificate of Origin](https://developercertificate.org/) : la ligne
`Signed-off-by:` qui certifie que vous avez écrit la contribution, ou qu'elle provient
d'une source compatible que vous avez le droit de soumettre. C'est ainsi que le noyau
Linux et QEMU établissent l'origine de leur code.

Pour un correctif écrit par une machine, aucune des deux branches n'est clairement
vraie : si la sortie d'une machine ne porte aucun droit d'auteur, le contributeur n'a
aucun droit dessus ; si elle dérive plutôt des données d'entraînement, les droits
appartiennent à celui qui a écrit ces données. Dans les deux cas il ne peut pas
accorder ce qu'il ne détient pas, et la signature, sans être malhonnête, transfère
quelque chose qui n'a jamais été à lui.

Les conséquences diffèrent nettement. Dans la première branche, un matériau que
personne ne possède peut être utilisé par tous, mais le copyleft ne peut pas s'attacher
à un matériau qui ne porte aucun droit ; un projet GPL qui accepte des correctifs
écrits par machine accumule donc discrètement des parties que sa propre licence ne
couvre peut-être pas. La seconde a des dents : si un modèle reproduit mot pour mot des
données d'entraînement mémorisées, plus fréquent avec les idiomes qu'avec une logique
nouvelle, vous avez accepté le code protégé d'autrui sur l'assurance d'un contributeur
qui n'avait aucun moyen de vérifier, et cela frappe le plus durement les projets à la
provenance la plus soignée.

Debian y travaille. Une
[résolution générale sur l'usage des LLM](https://www.debian.org/vote/2026/vote_002)
est entrée en période de discussion en juillet 2026, avec des options allant de
l'interdiction pure et simple des contributions assistées par LLM à leur autorisation
sous réserve de divulgation et de responsabilité, et rien n'est décidé. Une
[tentative antérieure en 2024](https://lwn.net/Articles/972331/) s'est aussi terminée
sans résolution : l'objection n'était pas que la préoccupation fût sans fondement, mais
qu'une règle que personne ne peut faire respecter ne vaut pas d'être adoptée.

Nous sommes mal placés pour être stricts : nous publions des portages écrits par un
modèle, et un projet qui publie du code écrit par machine tout en refusant des
contributions écrites par machine tient deux positions incompatibles à la fois.

La licence n'est pas le seul axe le long duquel court cet argument, même si c'est celui
de cet article. Codeberg a adopté deux motions approuvées par ses membres en juillet
2026 et [a exposé ses raisons](https://blog.codeberg.org/protecting-our-floss-commons-from-llms.html)
presque sans mentionner les licences : coût en énergie et en matériel, trafic des
robots d'indexation, projets à usage unique non maintenus, et charge de relecture que
les correctifs faits sans effort imposent aux mainteneurs. C'est distinct de la
question de savoir si le code peut être sous licence. Debian vote sur la première et
n'a pas conclu ; Codeberg a agi sur la seconde.

## La partie que nous ne prétendrons pas réglée

Nous n'avions peut-être pas besoin de tout cela.

Prenons les trois arguments ensemble. La fonctionnalité n'est pas protégée ; la CJUE
l'a dit directement. Une sortie purement générée par machine peut n'avoir aucun auteur
humain, donc il peut n'y avoir aucun nouveau droit d'auteur à craindre et,
fâcheusement, aucun de notre côté non plus. Et un protocole à deux modèles mené avec
une vraie discipline pourrait être une véritable salle blanche, auquel cas le portage
n'aurait jamais touché d'expression protégée.

Si les trois tiennent, certains de ces portages auraient pu être placés sous licence
permissive en toute bonne conscience. Si aucun ne tient, notre choix prudent était
simplement le bon. Nous ne savons pas lequel, nous ne l'avons pas testé, et nous ne
tenons pas à être le cas qui tranchera.

La question ne disparaît pas parce qu'on l'ignore. Ce genre de portage devient
ordinaire, et il existe énormément de C non maintenu qui mérite d'être déplacé là où
il peut l'être. Chacun de ces portages affronte les deux mêmes questions, et la
plupart répondront en ne les posant pas. Il en ira de même de tout projet qui fusionne
un correctif qu'il n'a pas écrit, c'est-à-dire de tous.
