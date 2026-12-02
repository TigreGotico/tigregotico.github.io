---
title: "numtag: porque é que “duas dúzias” são 24 e não 2"
description: "Os números escondem-se nos textos como dígitos, palavras, ordinais, frações e misturas como '2 milhões e meio'. O numtag encontra todos, dá o valor exato como cadeia de texto, o tipo e a posição, e escreve os valores por extenso. Porque existe, como funciona e o que se pode fazer com ele."
date: 2026-11-16
lang: pt
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "numtag"
  - "NLP"
  - "numbers"
  - "OVOS"
  - "TTS"
draft: false
---

Um número num texto raramente é só dígitos:

| Texto | Valor |
| :--- | :--- |
| o vigésimo terceiro lugar | 23.º |
| tenho duas dúzias de ovos | 24 |
| dreihundertzweiundvierzig Bücher | 342 |
| un milione e duecentomila | 1 200 000 |
| 2 milhões e meio | 2 500 000 |

Um assistente de voz tem de ler estes números nos comandos. Um sintetizador de voz
tem de os dizer em voz alta. Um script que extrai dados tem de os encontrar nos
documentos. Cada tarefa precisa do valor exato e, quase sempre, de saber onde o
número está no texto.

## Um “billion” nem sempre é um “billion”

Uma notícia em Lisboa diz "um bilião de euros". Uma notícia em São Paulo diz "um
bilhão de reais". As duas palavras parecem a mesma e ambas parecem o "billion" do
inglês. Não são o mesmo número:

| Texto | Língua | Valor |
| :--- | :--- | ---: |
| one billion dollars | en | 1 000 000 000 |
| um bilhão de reais | pt-BR | 1 000 000 000 |
| um bilião de euros | pt-PT | 1 000 000 000 000 |
| un milliard d'euros | fr-FR | 1 000 000 000 |
| un billion | fr-FR | 1 000 000 000 000 |
| eine Billion | de-DE | 1 000 000 000 000 |

O inglês e o português do Brasil usam a **escala curta**: cada palavra nova
(billion, trillion) vale mil vezes a anterior. O português europeu, o francês e o
alemão usam a **escala longa**: cada palavra nova vale um *milhão* de vezes a
anterior, e os passos intermédios têm nome próprio (milliard, Milliarde) ou uma
expressão ("mil milhões"). Um tradutor que faça corresponder "bilião" a "billion"
comete um erro de um fator de 1000.

O numtag lê a palavra segundo a escala da etiqueta de língua que lhe for dada, e
escreve os valores da mesma forma:

```python
from numtag import spell

for lang in ["en", "pt-BR", "pt-PT", "fr-FR", "de-DE", "es-ES", "it-IT"]:
    print(lang, spell("1" + "0" * 9, lang)[0].text, "|", spell("1" + "0" * 12, lang)[0].text)
```

```text
en one billion | one trillion
pt-BR um bilhão | um trilhão
pt-PT mil milhões | um bilião
fr-FR un milliard | un billion
de-DE eine Milliarde | eine Billion
es-ES mil millones | un billón
it-IT un miliardo | un bilione
```

Portugal e o Brasil mostram o problema dentro de uma só língua. Não contam apenas
os números grandes de forma diferente, também escrevem os pequenos de forma
diferente:

| Valor | pt-PT | pt-BR |
| ---: | :--- | :--- |
| 14 | catorze | quatorze |
| 16 | dezasseis | dezesseis |
| 19 | dezanove | dezenove |
| 10^9 | mil milhões | um bilhão |
| 10^12 | um bilião | um trilhão |
| 10^30 | um quintilião | um nonilhão |

O leitor aceita todas as grafias de ambas as variedades: "dezesseis" num texto
europeu continua a ser 16. O escritor dá a forma da variedade pedida. Uma voz
brasileira diz "dezesseis" e uma voz europeia diz "dezasseis".

A diferença cresce com o tamanho do número. 10^30 é "one nonillion" em inglês e
"um quintilião" em português europeu. Como o numtag guarda os valores como cadeias
de dígitos, não tem limite máximo: 10^39 em russo é "дуодециллион".

## Porque escrevemos a nossa

O desenho habitual tem um módulo por língua, cada um com o seu leitor e o seu
escritor, e devolve um `int` ou um `float`. Esse desenho tem três limites:

- **Cada língua tinha os seus próprios erros.** A mesma ideia era escrita de novo
  em cada língua, por isso uma correção em português não ajudava em nada o italiano.
- **Um valor por texto.** Devolvia um só número para o texto inteiro, sem posição.
  "Define um temporizador de 5 minutos e liga à mãe às 6" tem dois números.
- **Floats binários.** Um float não consegue guardar 0.1 de forma exata, por isso
  0.1 + 0.2 dá 0,30000000000000004, e um escritor lê esse erro em voz alta. Um float
  também só guarda cerca de 16 dígitos significativos.

O [**numtag**](https://github.com/TigreGotico/numtag) parte de um desenho diferente.

```bash
uv pip install --prerelease=allow numtag
```

## Todos os números, com o seu lugar no texto

```python
from numtag import tag_numbers

text = "Chegou em vigésimo terceiro lugar, com 2 milhões e meio de votos e um quarto dos lugares."
for m in tag_numbers(text, "pt-PT"):
    print(m.text, m.char_span, m.value, m.kind)
```

```text
vigésimo terceiro  (10, 27)  '23'       ORDINAL
2 milhões e meio   (39, 55)  '2500000'  CARDINAL
um quarto          (67, 76)  '0.25'     FRACTION
```

Cada ocorrência tem o seu texto, o intervalo de caracteres, o valor, o tipo
(cardinal, ordinal ou fração), a forma (dígitos ou palavras) e um grau de
confiança. "2 milhões e meio" mistura dígitos e palavras e continua a ser um só
número. Todos os resultados são do numtag 0.50.0a1.

O intervalo é importante. O [chronologia](https://github.com/TigreGotico/chronologia),
o leitor de datas, usa-o para encontrar os números dentro de "daqui a duas semanas"
ou "vinte e sete de novembro". O [text2spoken](https://github.com/TigreGotico/text2spoken)
chama `spell` para dizer cada número por extenso.

## Os valores são cadeias de texto

O numtag dá cada valor como uma cadeia de dígitos: `"1200000"`, `"0.25"`, `"3/4"`.
Nunca converte para float, por isso não entra qualquer arredondamento binário. Uma
cadeia de texto também não tem limite máximo.

```python
from numtag import spell

spell("0.3", "en")[0].text            # 'zero point three'
spell("1" + "0" * 30, "pt-PT")[0].text  # 'um quintilião'
spell("1" + "0" * 39, "ru")[0].text     # 'дуодециллион'
```

Se quem chama precisar de um número, converte a cadeia por si: `int(m.value)` ou
`Decimal(m.value)`. Essa escolha pertence a quem chama, não ao analisador.

## A ambiguidade é real

Os números escondem-se em palavras comuns. Em português, "segundo" é "second", mas
também é "according to":

```python
tag_numbers("segundo o jornal choveu", "pt-PT")
# []    "according to the newspaper, it rained"
```

O numtag não devolve nada aqui, e essa é a resposta correta. Um leitor de números
que veja um número em cada "segundo" estraga todas as frases que citam uma fonte.

Algumas regras pareciam corretas e foram retiradas antes de serem integradas. Uma
regra fazia de "só um" uma contagem segura de 1. Depois, "É só um exemplo" passou a
ser um 1 certo, e a regra foi removida. Uma regra do cabila para frações ("N seg M")
também lia "um dos três" como uma fração, e também foi removida. Ambos os casos têm
agora testes que têm de continuar negativos.

## A língua são dados

No numtag, cada língua é um léxico JSON: as palavras de número, as palavras de
escala, os ordinais e as frações. Um só motor lê todos e um só escritor fala-os.
Nenhuma língua tem código Python próprio.

Cada forma de um léxico cita uma fonte: uma gramática, um dicionário ou um falante
nativo. Uma forma que apenas segue um padrão, sem fonte que a mostre, é marcada como
SILVER. O leitor aceita todas as grafias que as pessoas escrevem. O escritor dá
primeiro a grafia padrão e depois as variantes. O cabila mostra porque ambas
importam. Um falante nativo escreve 100 como "mya". O dicionário de Dallet, de 1982,
escreve "meyya". O numtag lê as duas, escreve "mya" e lista "meyya" como variante.

### O que não fizemos

- **Testar contra o num2words ou o babel.** Outra biblioteca pode errar da mesma
  maneira. Os testes comparam com linhas citadas, não com outro código.

## Comparação com outras bibliotecas de números

Como se compara o numtag com os pacotes de números que as pessoas já usam? Testámo-lo
contra o [text2num](https://pypi.org/project/text2num/) 3.1.0 e o
[number-parser](https://pypi.org/project/number-parser/) 0.3.2 em 3510 frases em 12
línguas, cerca de 300 por língua. Um modelo escreveu cada frase à volta de um número
(cardinais, ordinais, decimais e frações) e um segundo modelo verificou-a. É um
conjunto de regressão, não dados reservados.

Os pacotes fazem tarefas diferentes, por isso comparámos o que é comparável:

| Pacote | Entrada | Saída | Posições |
| :--- | :--- | :--- | :--- |
| numtag `tag_numbers` | uma frase | todos os números, com o tipo | sim |
| text2num `text2num` | só as palavras do número | um valor | não |
| text2num `alpha2digit` | uma frase | a frase, com dígitos | não |
| number-parser `parse` | uma frase | a frase, com dígitos | não |

O teste dá a cada pacote a frase inteira e verifica o valor que encontra:

<picture>
  <source srcset="/blog/numtag/thirdparty-sentence-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/numtag/thirdparty-sentence-light.svg" alt="Gráfico de barras da percentagem de frases lidas corretamente por língua. numtag: pt-PT 0,97, pt-BR 0,98, es-CO 0,95, fr 0,94, it 0,93, de 0,98, nl 0,89, da 1,00, hi 0,86, kab 0,60, bn 0,47, mwr 0,73. text2num: 0,76 a 0,85 nas oito línguas europeias, sem suporte para hi, kab, bn e mwr. number-parser: es-CO 0,34, hi 0,37." width="900" loading="lazy">
</picture>

O numtag lê 93 a 100 % das frases em sete línguas europeias e 89 % em neerlandês. O
text2num lê 76 a 85 % nas mesmas línguas. O number-parser suporta duas das doze
línguas e lê cerca de um terço das frases. Para cabila, bengali e marata (marwari),
o numtag é o único pacote que as lê. As suas línguas mais fracas são o bengali
(0,47) e o cabila (0,60).

Só o numtag dá a posição de cada número. Os outros pacotes reescrevem a frase com
dígitos, por isso quem chama tem de voltar a encontrar o número.

O teste de escalas mostra a diferença com mais clareza:

| Texto | Valor correto | numtag | text2num |
| :--- | ---: | :--- | :--- |
| um bilião (pt-PT) | 10^12 | 10^12 | 10^9, errado |
| um bilhão (pt-BR) | 10^9 | 10^9 | 10^9 |
| un billion (fr) | 10^12 | 10^12 | erro |
| eine Milliarde (de) | 10^9 | 10^9 | erro |
| eine Billion (de) | 10^12 | 10^12 | erro |

O numtag lê corretamente os 27 casos de escala e grafia, e escreve-os corretamente.
Na escrita, o [num2words](https://pypi.org/project/num2words/) também está correto
em todos os casos que suporta.

Há um custo. O numtag demora cerca de 2,1 ms por frase num núcleo de um portátil, e
o text2num cerca de 0,02 ms. O numtag procura todos os tipos de número, com posição
e tipo, e lê línguas que os outros não suportam. Para um comando de voz ou um
documento, 2 ms é pouco. Para um lote de milhões de frases só em inglês ou francês,
o text2num é mais rápido.

### Comparação com a biblioteca padrão

O Python lê cadeias de dígitos com `float` e `Decimal`. Um float é binário, por isso
não consegue guardar a maioria dos valores decimais de forma exata:

| Entrada | float | valor do numtag |
| :--- | :--- | :--- |
| "zero vírgula um" e depois somar 0,2 | `0.1 + 0.2` = 0,30000000000000004 | "0.1", exato |
| 2,675, arredondado a 2 casas | `round(2.675, 2)` = 2,67 | "2.675", exato |
| um número com 17 dígitos significativos | o 17.º dígito perde-se | os 17 dígitos mantêm-se |
| 10^30 (um quintilião) | `int(float(10**30))` = 1000000000000000019884624838656 | "1" seguido de 30 zeros |
| 10^309 | `float("1e309")` = inf | uma cadeia de dígitos, sem limite |

O `Decimal` também é exato, mas só lê dígitos. Não consegue ler "dois milhões e
meio".

## O que se pode fazer com ele

- **Ler comandos.** Um assistente de voz lê "define um temporizador de vinte
  minutos" com `tag_numbers` e obtém o valor e o seu lugar no comando.
- **Dizer números.** As skills de alertas, contagem e diagnóstico chamam `spell`
  diretamente. O text2spoken usa `spell` para dizer os números.
- **Ler datas.** O chronologia encontra os números nas datas com `tag_numbers`.
- **Extrair dados.** Retirar todas as quantidades de um documento, com a posição e
  um valor exato. Preços, contagens e percentagens mantêm todos os dígitos.
- **Limpar transcrições.** Transformar "vinte e um" e "21" no mesmo valor antes de
  comparar duas transcrições.

## Onde falha

O leitor cobre mais línguas do que o escritor: o `spell` escreve 29 léxicos (24
línguas). As frações nomeadas em hindi ainda não são lidas. ढाई सौ ("duzentos e
cinquenta", literalmente "duas centenas e meia") não devolve nada.

## Experimente

O [Space do numtag](https://huggingface.co/spaces/TigreGotico/numtag) corre no
navegador. Instala a alfa mais recente a partir do PyPI e dá frases de exemplo para
cerca de 50 línguas.
