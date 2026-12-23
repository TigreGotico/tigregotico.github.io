---
title: "Données d'entraînement TTS Miro & Dii : 40 datasets publics pour 19 locales"
description: "Nous avons publié 40 datasets d'entraînement synthétiques pour les voix Miro et Dii en portugais, néerlandais, allemand, français, italien, japonais, espagnol et bien d'autres. Chaque langue, sauf le hindi, reçoit deux identités vocales cohérentes, construites grâce au clonage vocal."
date: 2025-06-23
updated: 2026-12-22
lang: fr
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "TTS"
  - "Voice"
  - "Datasets"
  - "Miro & Dii"
  - "Multilingual"
draft: false
---

## Ce que nous publions

Nous publions 40 datasets d'entraînement synthétiques pour Miro et Dii, les identités vocales que nous avons développées en partenariat avec OpenVoiceOS. La collection couvre le portugais européen, le portugais du Brésil, le néerlandais, l'allemand, le français, l'italien, le japonais, l'espagnol, le roumain, le polonais, le suédois, le hindi, le danois, le farsi, l'anglais, le basque, et bien plus encore. Chaque dataset suit une convention de nommage cohérente : `tts-train-synthetic-miro_pt-PT`, `tts-train-synthetic-dii_pt-BR`, `tts-train-synthetic-miro_nl-NL`, et ainsi de suite pour chaque paire de langues.

L'audio de chaque dataset est entièrement synthétique : du texte associé à de la parole synthétisée, disposé selon le format LJSpeech courant pour les données d'entraînement TTS, sans session en studio. Chacun est publié sous CC BY-NC-ND 4.0 : vous pouvez l'utiliser et le partager à des fins non commerciales, avec attribution. L'usage commercial, ainsi que les datasets ou voix dérivés, demandent une licence distincte de notre part. Les datasets contiennent du texte brut. La phonémisation a lieu au moment de l'entraînement, avec eSpeak pour la plupart des voix et avec nos propres [recherches G2P pour 900 langues](/fr/blog/2026-01-15-grapheme-to-ipa-for-350-languages) pour certaines voix plus récentes.

## Comment l'identité vocale reste cohérente d'une langue à l'autre

Nous n'entraînons pas un unique modèle multilingue en espérant que l'accent se règle de lui-même. Presque chaque modèle est monolingue, entraîné pour sonner comme un locuteur natif de sa langue. L'identité partagée entre les modèles provient du clonage vocal : pour chaque langue, nous synthétisons de la parole, nous la convertissons vers la voix de Miro ou de Dii, puis nous entraînons un modèle avec elle. Le timbre et le caractère de la voix se transfèrent. L'accent, non, délibérément.

Le résultat pratique est qu'un locuteur portugais, un locuteur néerlandais et un locuteur basque sonnent tous incontestablement comme la même personne, chacun parlant nativement.

## Pourquoi publier les données d'entraînement

Un checkpoint sans ses données d'entraînement est une boîte noire. Publier les données permet à quiconque de voir exactement à partir de quoi le modèle a appris. Les conditions des datasets n'autorisent pas les datasets ou voix dérivés : il faut donc notre autorisation pour étendre les données, faire un fine-tuning pour un dialecte ou construire un nouveau locuteur par-dessus.

Cela importe surtout pour les langues à faibles ressources de cette liste. Lorsque les données d'entraînement sont publiques, la communauté qui parle une langue peut examiner à partir de quoi sa voix a été construite.

## Où tout trouver

Les 40 datasets et la plupart des modèles Miro et Dii se trouvent sous [OpenVoiceOS sur HuggingFace](https://huggingface.co/OpenVoiceOS). Quelques modèles se trouvent sous [TigreGotico](https://huggingface.co/TigreGotico). Le japonais, le roumain, le polonais, le farsi et le hindi ont un dataset, mais aucune voix Miro ou Dii publiée. Certaines voix ultérieures, comme celles en galicien, en catalan et en frison, ont été entraînées sur d'autres datasets, à voix converties.

Pour le framework d'inférence et d'entraînement qui consomme ces datasets, voir [phoonnx](https://github.com/TigreGotico/phoonnx).
