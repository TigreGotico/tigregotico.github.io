---
title: "text2spoken: porque é que uma voz diz “pound three point five zero”"
description: "Uma voz de síntese de fala lê caracteres, por isso '£3.50' e '12/03/2024' saem como disparates. O text2spoken encontra números, datas, moeda, unidades e abreviaturas e escreve-os como um falante os diz, com o género e o caso corretos. Porque existe, como funciona e onde o pode usar."
date: 2026-11-22
lang: pt
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "text2spoken"
  - "TTS"
  - "text normalisation"
  - "phoonnx"
  - "OVOS"
draft: false
---

Dê a uma voz de síntese de fala esta frase:

> Dr Smith paid £3.50 on 21 May.

Uma pessoa lê "Doctor Smith paid three pounds and fifty pence on the twenty-first of
May". A voz diz outra coisa. Antes de uma voz neuronal emitir qualquer som, um
**fonemizador** converte o texto em fonemas. Um fonemizador como o espeak-ng lê os
caracteres que recebe, pela ordem em que os recebe. Eis o que o espeak-ng faz do
texto em bruto, traduzido de volta para inglês:

> doctor Smith paid **pound three point five zero** on **twenty one** May

O símbolo da moeda vem primeiro porque está primeiro na página. "3.50" torna-se um
número decimal. "21 May" perde o ordinal. Com as datas é pior:

| Escrito | O que a voz diz sem ajuda |
| :--- | :--- |
| `12/03/2024` | "twelve slash zero three slash two thousand and twenty four" |
| `1/2 kg` | "one slash two K G" |
| `3,50 € 12/03/2024` (português) | "três vírgula cinquenta euro doze zero três dois mil e vinte e quatro" |

O modelo de voz pode ser perfeito e, ainda assim, dizer as palavras erradas. O defeito
está no texto, antes de a voz começar. A solução chama-se **normalização de texto**:
reescrever cada forma escrita como as palavras que um falante diz. É esse o trabalho
do [**text2spoken**](https://github.com/TigreGotico/text2spoken). Assenta nos dois
artigos anteriores: o [numtag](/blog/2026-11-16-numtag-find-every-number-in-a-text) escreve os números por extenso e o
[chronologia](/blog/2026-11-19-chronologia-dates-in-many-languages-and-calendars) escreve as datas num conjunto crescente de línguas.

```bash
uv pip install --prerelease=allow "text2spoken[pt]"
```

A extra `pt` instala o [tugalex](https://github.com/TigreGotico/tugalex), o léxico
de português que indica o género de cada nome. Sem ele, os números em português não
concordam com o nome: "Comprei 2 maçãs" fica "Comprei dois maçãs".

## As mesmas frases, depois do text2spoken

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

Na última linha, "5km" não tem espaço, mas continua a ser cinco quilómetros, e "3rd"
é "third". Todos os resultados são do text2spoken 0.0.2a172.

## A parte difícil: um número não é uma só palavra

Em inglês, "2" é "two" antes de qualquer nome. Na maioria das outras línguas, não é.

```text
pt-PT  Comprei 2 maçãs e 1 laranja.
       Comprei duas maçãs e uma laranja.

fr-FR  Il a 21 pages et 1 minute de retard.
       Il a vingt et une pages et une minute de retard.

ru-RU  о 3 квинтиллионах книг
       о трёх квинтиллионах книг
```

"Maçã" é feminino, por isso 2 é *duas*, e não *dois*. Em francês, "page" é feminino,
por isso 21 é *vingt et une*. Em russo, a preposição *о* ("sobre") põe o nome no caso
preposicional, e o número tem de a acompanhar: *трёх*, e não *три*. Um fonemizador que
lê o dígito em bruto erra todos estes casos.

Por isso, o text2spoken não converte um número isoladamente. Lê a palavra que vem a
seguir ao número, procura o género e o caso dessa palavra no ficheiro da língua e pede
ao escritor de números a forma que concorda com ela.

## Como funciona

O text2spoken trabalha em dois passos: **encontrar** e depois **dizer**.

1. **Encontrar.** Os reconhecedores marcam no texto os trechos que não são palavras:
   números, datas, horas, moeda, unidades, abreviaturas e emojis.
2. **Dizer.** Um escritor por extenso escreve cada trecho em palavras, com o género e
   o caso do nome que o acompanha.

O text2spoken não contém escritores próprios de números ou datas. Os números vêm do
[numtag](https://github.com/TigreGotico/numtag), e as datas e horas em português vêm
do [chronologia](https://github.com/TigreGotico/chronologia). As mesmas bibliotecas
também *leem* números e datas em comandos de voz. Assim, uma correção a "doze de
março" no leitor é também uma correção para a voz. Cada motor lê todas as formas que
as pessoas escrevem e diz a forma padrão.

Cada língua é um ficheiro de dados: as suas abreviaturas, as suas unidades, o género e
o caso dos seus nomes e as bibliotecas que a escrevem. O conjunto de testes tem mais
de 4400 linhas. Cada linha cita uma gramática, um dicionário ou um guia de estilo, ou
é marcada como *silver* quando nenhuma fonte enuncia a regra, para que ninguém a tome
por um facto verificado.

Uma forma que o text2spoken não consegue ler fica como está escrita. Não adivinha.
Por exemplo, `1/2` em inglês britânico e a forma contada em bengali `3টি` ficam como
estão escritas. Uma palavra errada é pior do que um carácter em bruto, porque o
ouvinte não consegue perceber que está errada.

### O que não construímos

Os grandes normalizadores de fala são gramáticas FST.
O [NeMo](https://github.com/NVIDIA/NeMo-text-processing) constrói as suas gramáticas
com o Pynini, e estas correm em C++ através do Sparrowhawk. É uma compilação pesada.
Um ficheiro de língua em dados Python simples é mais fácil de estender, e a biblioteca
instala-se com `uv pip` e mais nada.

## Contra os casos de teste do NeMo

Como se sai o text2spoken nos testes de outros? O
[NeMo text processing](https://github.com/NVIDIA/NeMo-text-processing) da NVIDIA inclui
casos de teste para o seu normalizador: formas escritas com a forma falada que o NeMo
espera. Tirámos 1483 desses casos, em 7 línguas, de 8 classes: cardinais, ordinais,
decimais, frações, datas, horas, moeda e medidas. Os casos de português são brasileiros.

A ferramenta pequena habitual é o [num2words](https://pypi.org/project/num2words/),
com uma expressão regular que encontra os dígitos. Escreve um número isolado por
extenso e não faz mais nada. Demos cada entrada de teste a ambos e comparámos o
resultado com o texto esperado do NeMo:

<picture>
  <source srcset="/blog/text2spoken/nemo-cases-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/text2spoken/nemo-cases-light.svg" alt="Gráfico de barras com a proporção de casos de teste do NeMo em que o resultado é igual ao texto esperado pelo NeMo. text2spoken 0.0.2a187: pt-BR 0,77, fr 0,77, es 0,57, ru 0,48, de 0,43, it 0,34, en 0,33. num2words com uma regex de dígitos: pt-BR 0,38, fr 0,30, es 0,14, ru 0,17, de 0,14, it 0,23, en 0,09." width="850" loading="lazy">
</picture>

O text2spoken acerta em mais casos do que o num2words em todas as línguas: o dobro a
quatro vezes mais em seis línguas, e 1,5 vezes mais em italiano. Também demora mais:
cerca de 1,2 ms por caso contra 0,1 ms.

As pontuações parecem baixas, por isso leia-se as falhas. Muitas são uma convenção
diferente, em que ambas as formas estão corretas:

| Entrada | O NeMo espera | O text2spoken escreve |
| :--- | :--- | :--- |
| `14h30` | catorze horas e trinta | quatorze horas e trinta minutos |
| `0,15` | zero vírgula um cinco | zero vírgula quinze |
| `$1,50` | un dólar cincuenta centavos | un dólar con cincuenta centavos |

Em inglês, os hífenes, as vírgulas e o "and" causam a maior parte das diferenças. Se o
teste os ignorar, a pontuação do inglês sobe de 0,33 para 0,60.

Outras falhas vêm de uma regra do text2spoken: só lê uma forma quando o contexto torna
a leitura clara. Em alemão, um `2.` no fim de uma frase é um número e um ponto final,
e não "zweiter". Um `100.` alemão só é ordinal depois de uma palavra como *zum*, porque
um número de lista e o nome do clube "1. FC Köln" têm o mesmo aspeto. Um `14:30` isolado
pode ser um resultado ou uma hora, por isso fica como está escrito; `Às 14:30` lê-se
"Às quatorze e trinta".

O próprio normalizador do NeMo não consta do gráfico: a sua instalação não ficou
concluída no nosso ambiente de teste.

## Manter a cache fiável

Um sistema de voz guarda o áudio em cache. Se a frase "3,50 €" foi sintetizada ontem,
a cache reproduz hoje o mesmo áudio. Mas se uma nova versão do numtag mudar a forma
como "3,50 €" é dita, o áudio antigo está errado.

O text2spoken atribui a cada língua uma **revisão**: as versões exatas das bibliotecas
que lhe estão por trás. O phoonnx e o scriptconv põem esta revisão nas suas chaves de
cache. Quando um escritor muda, a chave muda, e o áudio antigo deixa de ser usado.

## O que pode fazer com ele

### Dar a uma voz a entrada correta

O [phoonnx](https://github.com/TigreGotico/phoonnx) envia toda a entrada pelo
text2spoken antes do fonemizador. Quando se fez a troca, 8336 entradas de teste deram
o mesmo resultado que o antigo normalizador do phoonnx. O antigo normalizador foi então
descontinuado. Se treinar ou executar uma voz phoonnx, o text2spoken já está à frente
dela.

### Fazer um assistente dizer corretamente as suas respostas

No OpenVoiceOS, uma skill escreve uma resposta como "O alarme toca às 7h30". O
`ovos-dialog-normalizer-plugin` (a partir da 0.1.0a1) envia cada resposta pelo
text2spoken antes do TTS, e assim o assistente diz "às sete horas e trinta minutos".

### Limpar dados para TTS e ASR

Para treinar uma voz, as transcrições têm de conter as palavras que o falante disse.
Para avaliar um reconhecedor de fala, "21" e "twenty-one" têm de contar como a mesma
palavra. Envie os dois lados pelo text2spoken e compare palavras com palavras.

### Pô-lo à frente de um fonemizador

A extra `normalize` do [scriptconv](https://github.com/TigreGotico/scriptconv) executa
o text2spoken antes de cada fonemizador, com a revisão na chave de cache.

## Utilização

```python
from text2spoken import normalize

normalize("Comprei 2 maçãs e 1 laranja.", "pt-PT")
# 'Comprei duas maçãs e uma laranja.'
```

O text2spoken tem 19 ficheiros de língua. As regras de cada língua, as fontes e as
lacunas conhecidas estão na
[documentação](https://github.com/TigreGotico/text2spoken/tree/dev/docs).

Experimente no navegador: [text2spoken](https://huggingface.co/spaces/TigreGotico/text2spoken), [numtag](https://huggingface.co/spaces/TigreGotico/numtag), [chronologia](https://huggingface.co/spaces/TigreGotico/chronologia).
