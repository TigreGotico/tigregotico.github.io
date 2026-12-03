---
title: "Vérifier chaque citation d'une bibliothèque d'articles"
description: "Nos règles de langue citent des dictionnaires, grammaires et articles enregistrés sous forme de fichiers. Une citation ne vaut que par la phrase qu'elle porte. Nous avons cherché chaque citation vérifiée dans son fichier : 164 chaînes de contrôle sur 164 y figuraient, et l'audit a aussi montré où la bibliothèque et son index se trompaient."
date: 2026-12-02
lang: fr
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Linguistics"
  - "Citations"
  - "Datasets"
  - "Quality"
  - "FOSS"
draft: false
---

## Vérifier chaque citation d'une bibliothèque d'articles

Une règle de langue dit, par exemple, comment on accentue un mot ou comment on lit un nombre à voix haute. Nous ne faisons pas confiance à une telle règle tant qu'elle n'a pas de source. La source est une page d'un dictionnaire, d'une grammaire ou d'un article. Nous enregistrons cette page sous forme de fichier dans une bibliothèque d'articles, puis nous ajoutons une ligne d'index avec la citation et son emplacement.

La bibliothèque n'est utile que si les citations sont exactes. Une citation fausse envoie une règle dans la mauvaise direction, et personne ne s'en aperçoit, parce que la référence a l'air complète. Nous avons donc audité la bibliothèque, ainsi que les verdicts envoyés aux responsables des règles.

### Comment fonctionne la vérification

La vérification est une recherche, pas un jugement. Chaque citation est recherchée dans le fichier enregistré.

- **Pages HTML.** Nous retirons les blocs de script et de style, puis les balises, nous décodons les entités et nous réduisons les espaces. Ensuite, nous cherchons. Une seconde recherche ignore l'espace avant la ponctuation et le type d'apostrophe.
- **Pages de dictionnaire avec onglets.** Un site de dictionnaire français garde tous ses onglets sous forme de données dans un bloc de script. Une recherche dans le texte nettoyé les manque, nous cherchons donc aussi dans le fichier brut.
- **Fichiers PDF.** Nous extrayons le texte page par page. Cela donne à la fois la page du PDF et le numéro de page imprimé, et les deux sont souvent différents.
- **Images de pages.** Une personne lit l'image enregistrée.
- **L'index.** Nous associons chaque lien de chaque note de dossier à un fichier.

### Ce que disent les chiffres

Le tableau donne l'état de la bibliothèque le jour de l'audit. Des corrections ultérieures modifient les chiffres : le lint donne donc aujourd'hui d'autres nombres.

| Vérification | Éléments | Résultat |
| :--- | :--- | :--- |
| Chaînes de contrôle des messages de verdict | 164 | 164 trouvées dans le fichier enregistré |
| Numéros de page des citations PDF dans les verdicts | 16 | 13 corrects, 3 faux |
| Citations et pages dans un tableau de sources | 15 | 15 citations trouvées ; 2 lignes donnent une page du PDF comme page imprimée |
| Verdicts lus sur des images de pages | 6 | 4 corrects, 1 non étayé, 1 non tranché |
| Citations entre «» dans les lignes d'index | 537 | 467 trouvées ; 31 de plus trouvées en ignorant la ponctuation et le balisage ; 39 non trouvées par le script |
| Liens dans les notes de dossier | 3305 | 8 sans fichier, 2 vers un fichier d'un autre dossier |
| Fichiers sans ligne d'index | 124 | à corriger |

Les citations elles-mêmes tiennent bien. Les 164 chaînes de contrôle figurent dans les fichiers enregistrés. Sur les 39 citations d'index que le script n'a pas trouvées, nous en avons lu 15 à la main. L'une est une vraie citation erronée. Les autres sont du texte issu de l'OCR, des étiquettes ou des énoncés négatifs. Au moment de l'audit, les 24 autres n'avaient pas été lues.

Les points faibles se trouvent autour des citations. Trois numéros de page sur 16 étaient faux, car une page de PDF n'est pas la page imprimée. Un verdict sur six, fondé sur une image de page, affirmait plus que ce que montre la page. Parmi 2936 lignes d'index, 523 ne contiennent qu'un lien, sans référence, sans URL ni affirmation.

L'audit a trouvé quatre défauts graves. Le premier est un verdict qui disait qu'une citation n'était pas sur une page, alors qu'elle y était : elle se trouvait dans les données brutes des onglets, que le texte nettoyé cache. Le deuxième est une citation, dans une ligne d'index, qui ne figure pas dans son fichier. Le troisième est une page d'erreur (« 403 - Forbidden ») qui a été indexée comme preuve qu'un mot n'a pas d'entrée. Le quatrième est un verdict de conflit que la page enregistrée n'étaye qu'en partie.

### À quoi cela sert

L'audit donne à chaque défaut un chemin, la chaîne recherchée et le résultat, de sorte qu'un responsable peut refaire la recherche en une minute. Chaque constat est devenu une tâche pour le travail sur les `citations`. Après chaque modification de la bibliothèque, nous lançons le lint `papers_lint.py --quotes`. Il affiche les citations qu'il ne trouve pas.

La règle qui sous-tend l'audit est simple. Une citation est une affirmation qu'une personne peut tester. Quand le test échoue, nous corrigeons le verdict, pas la citation.
