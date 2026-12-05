---
title: "numtag: Quão perto estão as línguas com líder da paridade total?"
description: "O numtag lê e escreve números em 56 léxicos. Doze línguas têm um líder nativo que verifica as formas. Todas as doze leem cardinais, ordinais e frações e têm um escritor. No conjunto gold leem 2720 de 2737 linhas. Num benchmark separado, 50 de 138 células ainda têm um limite mínimo abaixo de 0,95, sobretudo em formas faladas."
date: 2026-12-02
lang: pt
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "numtag"
  - "NLP"
  - "numbers"
  - "TTS"
  - "Localization"
  - "FOSS"
draft: false
---

## Porque é que uma biblioteca de números precisa de um falante nativo

Um assistente de voz tem de dizer «3500» por extenso e tem de ler «tres mil quinientos» como 3500. Em inglês, as duas direções parecem simples. Noutras línguas, não são. O francês diz 93 como «quatre-vingt-treize» (quatro vintes treze). O cabila coloca uma pequena palavra «d» entre dezenas e unidades. O hindi tem «साढ़े तीन हजार» para 3500, que significa literalmente «três e meio mil».

Uma biblioteca pode copiar estas regras de uma gramática. Mesmo assim, é um falante nativo que encontra as formas que o livro não refere. Por isso, doze línguas do numtag têm um líder nativo. O líder verifica as formas e cada forma do léxico indica a sua fonte. Este artigo faz uma só pergunta: para estas doze línguas, quão perto está o numtag da paridade total? Paridade significa que cada língua lê cardinais, ordinais, frações e decimais, e que também os escreve por extenso.

## Como medimos

Usamos duas medições.

1. **O conjunto gold.** Cada língua tem um ficheiro de linhas em `tests/gold/`. Uma linha está certa quando o numtag encontra as mesmas menções, com a mesma posição e o mesmo valor, que a linha gold. Os valores esperados vêm de fontes e de aritmética feita à mão.
2. **O conjunto de dados de benchmark.** Um conjunto de dados separado, `TigreGotico/numtag-benchmark`, fixado numa revisão, tem dois tipos de tarefa. Numa tarefa de *leitura*, o numtag tem de encontrar o número numa frase. Numa tarefa de *fala*, o numtag tem de escrever o valor tal como a frase o faz. Uma linha de fala *canónica* tem uma forma vinda de uma fonte, e a primeira grafia do numtag tem de coincidir com ela. Uma linha de fala *variante* tem uma forma natural que nenhuma fonte escolhe, e qualquer grafia pode coincidir. Cada grupo de linhas (língua, tarefa, tipo, nível) tem um limite mínimo em `tests/hf_benchmark_floor.json`. Um teste falha quando uma pontuação desce abaixo do seu limite mínimo, e um limite mínimo só pode subir.

Um limite mínimo é um limite inferior. Não é a pontuação do dia. Usamo-los aqui porque são os valores medidos que o repositório guarda.

## Cobertura: as doze têm as quatro capacidades

A tabela de línguas do numtag lista primeiro as doze línguas com líder. Todas as doze leem cardinais, ordinais e frações, e todas têm um escritor. A sua pontuação no conjunto gold:

| Língua | Linhas gold | Linhas certas | Percentagem |
|---|---|---|---|
| pt-PT | 479 | 474 | 99,0% |
| pt-BR | 470 | 465 | 98,9% |
| es-CO | 237 | 235 | 99,2% |
| fr-FR | 205 | 203 | 99,0% |
| it-IT | 194 | 191 | 98,5% |
| de-DE | 200 | 200 | 100,0% |
| nl-NL | 187 | 187 | 100,0% |
| da-DK | 181 | 181 | 100,0% |
| kab | 199 | 199 | 100,0% |
| hi-IN | 284 | 284 | 100,0% |
| bn-IN | 75 | 75 | 100,0% |
| mwr | 26 | 26 | 100,0% |

No total, as doze línguas têm 2737 linhas gold e o numtag lê 2720. Os conjuntos gold de bn-IN e mwr têm apenas 75 e 26 linhas, pelo que os seus 100% assentam em números pequenos. Há cinco linhas em aberto em pt-PT, cinco em pt-BR, três em it-IT, duas em fr-FR e duas em es-CO.

Uma pontuação de 100% num conjunto gold escrito pela equipa não prova a paridade total. As linhas gold também serviram de guia para as regras. O conjunto de dados de benchmark é o teste mais exigente.

## Onde estão as lacunas

O ficheiro de benchmark tem 163 grupos de linhas. Destes, 138 pertencem às línguas com líder. Dos 138, 88 têm um limite mínimo de 0,95 ou superior e 50 têm um limite mínimo inferior. Os 50 estão todos em línguas com líder.

<picture>
  <source srcset="/blog/numtag/leader-parity-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/numtag/leader-parity-light.svg" alt="Barras horizontais de grupos de benchmark por língua com líder, divididos por limite mínimo. Grupos com limite mínimo abaixo de 0,95: pt-PT 3 de 12, pt-BR 1 de 11, es-CO 4 de 13, fr 4 de 11, it 4 de 10, de 4 de 12, nl 5 de 12, da 3 de 12, hi 4 de 12, bn 5 de 12, kab 7 de 10, mwr 6 de 11." width="900" loading="lazy">
</picture>

A lacuna não é igual entre línguas nem entre tarefas.

- **O português é o mais próximo.** O pt-BR tem um grupo abaixo de 0,95, com limite mínimo de 0,857 (fala, fração, variante). O pt-PT tem três, o mais baixo com 0,925.
- **A leitura está à frente da fala.** Os limites mínimos mais baixos estão sobretudo em grupos de fala. Um falante escreve o mesmo número de várias maneiras naturais, e o numtag ainda não oferece todas.
- **Os decimais falados são o ponto fraco comum.** O limite mínimo dos decimais variantes é 0,098 em es-CO, 0,142 em it, 0,209 em fr, 0,234 em nl e 0,5 em da. A correção para es, fr, it e nl é uma tarefa planeada: escrever o decimal falado como um só número depois da vírgula.
- **O cabila e o marwari têm mais grupos em aberto.** O kab tem 7 de 10 grupos abaixo de 0,95, e o seu limite mínimo de decimais variantes é 0,0. O mwr tem 6 de 11, e o seu limite mínimo mais baixo é 0,306. Em ambas as línguas, muitas formas estão marcadas como SILVER, o que significa que nenhuma fonte guardada indica ainda a forma. O passo seguinte planeado é enviar aos líderes a lista SILVER por ordem, para que cada resposta se torne uma entrada citada do léxico.
- **O bengali e o hindi** têm grupos baixos no nível que não tem fonte. O bengali tem três, com 0,285, 0,808 e 0,925; o mais baixo é o grupo de leitura de cardinais. O hindi tem um, com 0,911.

## O que pode executar hoje

Os exemplos abaixo funcionam na versão alfa 0.59.1a1.

```python
from numtag import spell, tag_numbers

tag_numbers("tres mil quinientos", "es-CO")[0].value        # 3500
tag_numbers("quatre-vingt-treize", "fr-FR")[0].value       # 93
tag_numbers("साढ़े तीन हजार", "hi-IN")[0].value             # 3500
tag_numbers("wis tesɛin d tlata", "kab")[0].kind           # ordinal, value 93
tag_numbers("duas dúzias e meia", "pt-PT")[0].value        # 30
spell("1500", "es-CO")[0].text                              # 'mil quinientos'
spell("1.5", "nl")                                          # 'één komma vijf', 'een komma vijf'
```

O `spell` devolve todas as grafias aceites por ordem de classificação. Para 3500 em hindi, devolve três formas, e a primeira é a forma padrão «तीन हज़ार पाँच सौ».

## Para que serve

Um front end de TTS precisa do escritor para dizer números por extenso e do leitor para converter o texto de volta em valores. Quando uma língua não tem paridade, a voz diz os dígitos um a um ou salta-os. Cada grupo com limite mínimo abaixo de 0,95 é uma lista concreta de frases em que o utilizador ainda pode ouvir um resultado errado ou estranho. Como os limites mínimos só podem subir, cada correção fornecida por um líder de língua fica corrigida.

## Fontes

- numtag `dev` no commit `e909aa8`: `docs/languages/index.md` (cobertura e tabela gold), `benchmarks/results.json` (linhas certas), `tests/hf_benchmark_floor.json` (limites mínimos, revisão do conjunto de dados `48cf2fff`).
- Alfa instalada: numtag 0.59.1a1 do índice de pacotes.
