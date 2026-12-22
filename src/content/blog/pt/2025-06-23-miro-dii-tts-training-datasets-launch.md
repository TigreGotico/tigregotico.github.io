---
title: "Dados de Treino de TTS Miro & Dii: 40 Datasets Públicos em 19 Locales"
description: "Publicámos 40 datasets de treino sintéticos para as vozes Miro e Dii em português, neerlandês, alemão, francês, italiano, japonês, espanhol e mais. Cada língua, exceto o hindi, ganha duas identidades de voz consistentes, construídas com clonagem de voz."
date: 2025-06-23
updated: 2026-12-22
lang: pt
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "TTS"
  - "Voice"
  - "Datasets"
  - "Miro & Dii"
  - "Multilingual"
draft: false
---

## O que estamos a lançar

Estamos a publicar 40 datasets de treino sintéticos para
o Miro e a Dii, as identidades de voz que desenvolvemos em parceria com o
OpenVoiceOS. A coleção abrange português europeu, português do Brasil, neerlandês,
alemão, francês, italiano, japonês, espanhol, romeno, polaco, sueco, hindi,
dinamarquês, farsi, inglês, basco, e mais. Cada dataset segue uma convenção de nomes
consistente: `tts-train-synthetic-miro_pt-PT`, `tts-train-synthetic-dii_pt-BR`,
`tts-train-synthetic-miro_nl-NL`, e assim por diante para cada par de línguas.

O áudio de cada dataset é totalmente sintético: texto emparelhado com fala sintetizada,
organizado no formato LJSpeech habitual para dados de treino de TTS, sem sessões de
estúdio. Cada um está publicado sob CC BY-NC-ND 4.0: pode usá-lo e partilhá-lo para
fins não comerciais, com atribuição. A utilização comercial, e os datasets ou vozes
derivados, precisam de uma licença nossa à parte. Os datasets contêm texto
simples. A fonemização acontece em tempo de treino, com o eSpeak na maioria das vozes
e com a nossa própria [investigação de G2P para 900
línguas](/pt/blog/2026-01-15-grapheme-to-ipa-for-350-languages) em algumas mais
recentes.

## Como a identidade da voz se mantém consistente entre línguas

Não treinamos um único modelo multilingue na esperança de que o sotaque se resolva
sozinho. Quase todos os modelos são monolingues, treinados para soar como um falante
nativo da sua língua. A identidade partilhada entre modelos vem da clonagem de voz:
cada modelo Miro e cada modelo Dii é clonado a partir da mesma voz de origem antes
de ser adaptado a uma nova língua. O timbre e o carácter da voz transferem-se. O
sotaque não, deliberadamente.

O resultado prático é que um falante de português, um falante de neerlandês e um
falante de basco soam todos inequivocamente como a mesma pessoa, cada um a falar
nativamente.

## Porquê publicar os dados de treino

Um checkpoint sem os seus dados de treino é uma caixa negra. Publicar os dados
permite a qualquer pessoa ver exatamente com o que o modelo aprendeu. Os termos
dos datasets não permitem datasets nem vozes derivados, pelo que precisa da nossa
autorização para estender os dados, fazer fine-tuning para um dialeto ou construir um
novo locutor por cima.

Isto importa sobretudo para as línguas de poucos recursos desta lista. Quando os
dados de treino são públicos, a comunidade que fala uma língua pode examinar a
partir de que dados a sua voz foi construída.

## Onde encontrar tudo

Os 40 datasets e a maioria dos modelos Miro e Dii estão em [OpenVoiceOS no
HuggingFace](https://huggingface.co/OpenVoiceOS). Alguns modelos estão em
[TigreGotico](https://huggingface.co/TigreGotico). O japonês, o romeno, o polaco, o
farsi e o hindi têm um dataset, mas nenhuma voz Miro ou Dii publicada.
Algumas vozes posteriores, como as de galego, catalão e frísio, foram treinadas com
outros datasets, de voz convertida.

Para o framework de inferência e treino que consome estes datasets, vê o
[phoonnx](https://github.com/TigreGotico/phoonnx).
