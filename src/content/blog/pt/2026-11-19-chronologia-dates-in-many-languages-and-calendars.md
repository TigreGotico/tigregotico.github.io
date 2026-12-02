---
title: "chronologia: De “próxima sexta às 3” até há 66 milhões de anos"
description: "Um assistente de voz tem de transformar 'daqui a duas semanas' ou 'von Juni bis August' num intervalo no calendário. O chronologia fá-lo com um só motor, dados por língua, 18 calendários e datas sem limite de ano. Porquê, como e o que pode construir com ele."
date: 2026-11-19
lang: pt
updated: 2026-12-02
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "chronologia"
  - "NLP"
  - "dates"
  - "calendars"
  - "OVOS"
draft: false
---

Diga estas quatro coisas a um assistente de voz:

- "The meeting is on the second of May." ("A reunião é a dois de maio.")
- "Daqui a duas semanas." ("Dentro de duas semanas.")
- "Tenho uma reunião às três e meia." ("Tenho uma reunião às 15:30.")
- "Von Juni bis August." ("De junho a agosto.")

Cada uma indica um momento no calendário. Um assistente de voz tem de o encontrar antes de
poder criar um lembrete, responder a "que dia é esse?" ou ler a meteorologia desse dia. Com o
momento atual em 27 de novembro de 2026, 10:00:

| Frase | Significado |
| :--- | :--- |
| the meeting is on the second of may | 2 de maio de 2027 |
| daqui a duas semanas | 11 de dezembro de 2026, 10:00 |
| tenho uma reunião às três e meia | hoje, 15:30 |
| von Juni bis August | 1 de junho a 1 de setembro de 2027 |

Estas formas não são raras. São o que as pessoas dizem todos os dias, em todas as línguas.

## Um só motor para todas as línguas

A forma habitual de ler datas é um ciclo de regras escrito à mão para cada língua. Isso
funciona para uma língua. Com muitas línguas, a mesma regra é escrita de novo em cada
ciclo, e cada cópia tem os seus próprios erros: uma correção em português não faz nada
pelo alemão.

O [**chronologia**](https://github.com/TigreGotico/chronologia) tem um só motor que lê
dados de cada língua. Uma correção no motor corrige todas as línguas. Os números dentro de
uma data, como "duas" em "daqui a duas semanas", vêm do
[numtag](/blog/2026-11-16-numtag-find-every-number-in-a-text), o leitor de números do artigo anterior.

```bash
uv pip install --prerelease=allow chronologia
```

```python
import datetime as dt
from chronologia import extract_timespan

anchor = dt.datetime(2026, 11, 27, 10, 0)
r = extract_timespan("tenho uma reunião às três e meia", "pt-PT", anchor)
# start 2026-11-27 15:30, end 15:31, remainder 'tenho uma reunião'
```

Todos os resultados deste artigo são do chronologia 0.48.2a2, com esta âncora.

## Uma expressão designa um intervalo de tempo

Um leitor simples devolve um instante. Mas "junho" não é um instante. É um mês.
"15:00" é um minuto. "Os anos 1990" são dez anos. Se um leitor devolver um instante para
"junho", quem o chama não consegue saber se significa o primeiro segundo de junho ou o mês
inteiro.

O chronologia devolve um **intervalo semiaberto**, `[start, end)`. A largura do intervalo é
a incerteza. "Às três e meia" tem um minuto de largura. "Von Juni bis August" começa a 1 de
junho e termina a 1 de setembro, por isso contém todo o mês de agosto. O intervalo conhece a
sua própria resolução pela largura, de modo que nenhuma etiqueta separada pode contradizer o
valor.

O texto que não é data volta como **resto** (remainder). "The meeting is on the second of
may" dá o intervalo e o resto "the meeting is". Uma skill pode usar o resto como título do
lembrete.

## Datas sem limite de ano

O `datetime` do Python pára no ano 1 e no ano 9999. Chega para uma aplicação de calendário,
mas não para "o Jurássico" ou "há 66 milhões de anos". O chronologia tem o seu próprio tipo
de data, `AstroDate`. Comporta-se como um `datetime`, mas não tem limite de ano. Usa a
numeração astronómica dos anos, em que o ano 1 a.C. é o ano 0.

```python
extract_timespan("66 million years ago", "en", anchor)
# start year -65998050, end year -64998050: a span one million years wide
```

O intervalo tem um milhão de anos de largura. Quando um intervalo é demasiado largo para um
`timedelta` (cerca de 2,74 milhões de anos), o chronologia devolve, em vez disso, uma
`WideDuration`.

## 18 calendários

Todos os calendários do chronologia convertem através do Número do Dia Juliano, uma
contagem de dias que todos os calendários partilham. Há 18 calendários, entre eles o
hebraico, o islâmico (civil e Umm al-Qura), o chinês, o copta, o etíope, o bahá'í, o
republicano francês e a Contagem Longa maia.

```python
from datetime import date
from chronologia import CALENDARS

CALENDARS["hebrew"].from_astro(date(2026, 11, 27))       # 5787-09-17
CALENDARS["umm_al_qura"].from_astro(date(2026, 11, 27))  # 1448-06-17

extract_timespan("the 15th of Ramadan 1446", "en", anchor)
# 2025-03-15
```

Cada intervalo traz também uma **base**: exata, tabelada, reconstruída ou prevista. Um mês
islâmico que começa quando as pessoas veem a lua nova não tem data exata no futuro. O
chronologia dá-o como um intervalo de dois dias com a base `predicted`. Os Idos de março, de
44 a.C., no calendário juliano proléptico, correspondem a 13 de março no calendário
gregoriano.

## Gramática, não só palavras

Em hindi, कल significa "ontem" e também "amanhã". Uma lista de palavras não consegue decidir
qual dos dois. Quem decide é o verbo:

```python
extract_timespan("कल की दावत कैसी थी", "hi", anchor)       # 2026-11-26
extract_timespan("कल की दावत में आना ज़रूर", "hi", anchor)  # 2026-11-28
```

Na primeira frase, o verbo थी é uma forma do passado de होना ("ser"), por isso कल é ontem.
Na segunda, आना é um imperativo, por isso कल é amanhã. Se não houver verbo, ou se houver
verbos nos dois tempos, o chronologia não adivinha e não devolve data, porque um falante
nativo de hindi disse que a palavra isolada depende do contexto. As listas de verbos no
passado e no futuro são ficheiros de dados, não código.

## A língua são dados

A maior parte das línguas no chronologia é um ficheiro JSON, listas de palavras e um
conjunto de teste de referência. Algumas, como o hindi, têm também um pequeno gancho em
Python no motor, para regras que o formato de dados não exprime. O repositório tem 62
pastas de locale, e nelas não há Python. Os números dentro das datas ("duas semanas",
"vinte e sete") vêm do [numtag](https://github.com/TigreGotico/numtag), que lê números em
muitas línguas.

Os casos difíceis ficam escritos como decisões. Por exemplo, "dentro de duas horas" dito às
13:04 é 15:04, e arredondar para 15:00 é um defeito. "Próximo" significa a primeira
ocorrência estritamente posterior ao momento atual. Um mês sem dia ("em março") é este mês
se o momento atual estiver nele, o do ano seguinte se já tiver terminado, e caso contrário o
deste ano.

## Dizer datas em voz alta

O leitor tem um escritor ao lado. Para português, `chronologia.spoken` escreve uma data ou
uma hora do relógio por extenso, na norma europeia ou na brasileira:

```python
from chronologia.spoken import spoken_date
spoken_date("pt-BR", day=27, month=11, year=2026, weekday=4)
# 'sexta-feira vinte e sete de novembro de dois mil e vinte e seis'
```

O [text2spoken](https://github.com/TigreGotico/text2spoken) usa este escritor quando uma
voz lê uma data em português.

## Comparação com outras bibliotecas de datas

Comparámos o chronologia 0.55.8a1 com três pacotes Python que leem datas:
[dateparser](https://pypi.org/project/dateparser/) 1.5.1,
[parsedatetime](https://pypi.org/project/parsedatetime/) 2.6 e
[dateutil](https://pypi.org/project/python-dateutil/) 4.0.0. O conjunto de teste tem 15 145
frases em 12 línguas. Cobrem dias da semana, partes do dia, horas do relógio, feriados,
datas em duas partes, formas flexionadas e palavras comuns que apenas parecem datas. Um
modelo escreveu cada frase e um segundo modelo verificou-a. O Python calculou cada data
correta a partir de uma âncora fixa. Um modelo de linguagem escreveu as frases e o
chronologia está ajustado a elas, por isso este é um conjunto de regressão e não dados
independentes. O conjunto favorece o chronologia.

Os pacotes não fazem o mesmo trabalho:

| Pacote | Entrada | Saída | Posições |
| :--- | :--- | :--- | :--- |
| chronologia `extract_timespans` | uma frase | todas as datas, como intervalo | sim |
| dateparser `search_dates` | uma frase | todas as ocorrências, como momento | só o texto |
| parsedatetime `nlp` | uma frase | todas as ocorrências, como momento | sim |
| dateutil `parse(fuzzy=True)` | uma frase | um momento | não |

O dateutil só lê nomes de meses e de dias da semana em inglês, por isso o teste não o
executou. O teste dá a cada pacote a frase inteira e verifica a primeira data:

<picture>
  <source srcset="/blog/chronologia/thirdparty-sentence-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/chronologia/thirdparty-sentence-light.svg" alt="Gráfico de barras da proporção de frases com a data lida corretamente. chronologia: pt-PT 0,98, pt-BR 0,97, es-CO 0,88, fr 0,99, it 0,92, de 0,92, nl 0,97, da 0,86, hi 0,80, bn 0,80, kab 0,60, mwr 0,49. dateparser: 0,18 a 0,36, sem kab nem mwr. parsedatetime: 0,11 a 0,45 em pt-PT, pt-BR, es-CO, fr, de e nl." width="900" loading="lazy">
</picture>

Nas oito línguas europeias, o chronologia lê 86 a 99 % das datas, o dateparser 24 a 36 % e o
parsedatetime 11 a 45 %. Em hindi e bengali, o chronologia lê 80 % e o dateparser 25 % e
18 %. Para cabila e marwari, o chronologia é o único pacote. Lê 60 % das frases em cabila e
49 % das frases em marwari.

O outro lado também conta: um leitor de datas não deve encontrar datas onde não as há.
"Verão" é a estação do ano, mas em "eles verão o filme" é o verbo ver no futuro. Um número
isolado, em regra, não é um dia.

<picture>
  <source srcset="/blog/chronologia/thirdparty-false-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/chronologia/thirdparty-false-light.svg" alt="Gráfico de barras da proporção de frases sem data em que um pacote devolve uma data; quanto menor, melhor. chronologia: pt-PT 0,05, pt-BR 0,03, es-CO 0,30, fr 0,28, it 0,03, de 0,02, nl 0,06, da 0,15, hi 0,05, bn 0,01, kab 0,03, mwr 0,02. dateparser: pt-PT 0,14, pt-BR 0,08, es-CO 0,56, fr 0,60, it 0,00, de 0,69, nl 0,16, da 0,47, hi 0,39, bn 0,24. parsedatetime: pt-PT 0,08, pt-BR 0,03, es-CO 0,26, fr 0,29, de 0,42, nl 0,28." width="900" loading="lazy">
</picture>

Aqui o chronologia dá o menor número de datas falsas na maior parte das línguas, mas não
em todas. Em italiano dá 3 %, contra 0 % do dateparser. Em espanhol dá 30 %, contra 26 % do
parsedatetime. O espanhol (30 %) e o francês (28 %) são também as suas taxas mais altas. A
maior parte destas frases são armadilhas que escrevemos de propósito, mas cada uma é um
defeito real.

O chronologia é também o mais lento: cerca de 12 ms por frase num núcleo de um portátil,
contra 1,6 ms do dateparser e 0,2 ms do parsedatetime. Lê todas as datas de uma frase como
intervalo, com a sua gramática. Para um comando de voz, 12 ms é pouco. Para milhões de
linhas de registo com formatos de data fixos, um analisador mais simples é mais rápido.

### Comparação com a biblioteca padrão

O `datetime` do Python pára no ano 1 e no ano 9999:

| Entrada | `datetime` | chronologia |
| :--- | :--- | :--- |
| o ano 10000 | `date(10000, 1, 1)`: ValueError | +010000-01-01 |
| o ano 0 | `date(0, 1, 1)`: ValueError | 0000-01-01 |
| "44 a.C." | nenhum ano antes do 1 | ano -43, em numeração astronómica |
| "27 de junho de 2017" | `strptime(..., "%d de %B de %Y")`: ValueError no locale predefinido | 27 de junho de 2017 |
| "amanhã às cinco da tarde" | `fromisoformat`: ValueError | 2017-06-28 17:00 |

## Quão seguro é o resultado?

Cada leitura traz uma `confidence`. Um assistente de voz usa-a para decidir se atua sobre
uma data ou se pergunta primeiro: "Amanhã às 15:00, é isso?". A pontuação é uma
classificação, não uma probabilidade, e o chronologia exporta dois limiares, `medium` e
`high`:

```python
from datetime import datetime
from chronologia.extract import extract_candidates
from chronologia.extract.confidence import SETTINGS

print(SETTINGS)
# {'low': 0.0, 'medium': 0.4846, 'high': 0.7572}

now = datetime(2026, 12, 1, 10, 0)
for text, lang in [("le 14 juillet", "fr"), ("in two weeks", "en"), ("next summer", "en")]:
    best = extract_candidates(text, lang, now)[0]
    print(text, best.construction, round(best.confidence, 3))
# le 14 juillet holiday_ref 0.845
# in two weeks relative_offset 0.776
# next summer season_ref 0.048
```

Uma política simples: agir em `high`, confirmar entre `medium` e `high`, e voltar a
perguntar abaixo de `medium`. As leituras de estações do ano nunca estiveram certas no teste
de referência, porque o início de uma estação depende da convenção, por isso "next summer"
tem pontuação baixa.

A pontuação de uma leitura parte de um valor prévio para a sua construção: uma data de
calendário, uma hora do relógio, uma estação do ano, e assim por diante. Estes valores
prévios vêm da exatidão medida de cada construção numa quinta parte das linhas do teste de
referência. Medimos o resultado nas outras quatro quintas partes (16 198 linhas), onde nada
foi ajustado. Antes, com valores prévios definidos à mão, a pontuação não ordenava as
leituras certas acima das erradas melhor do que o acaso: AUROC 0,508. Agora o AUROC é 0,789.
Sobe em todas as 12 línguas medidas, e a subida é significativa em 11 delas. Em bengali a
pontuação já ordenava bem, e a subida de 0,06 não é significativa.

<picture>
  <source srcset="/blog/chronologia-confidence/risk-coverage-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/chronologia-confidence/risk-coverage-light.svg" alt="Risco em função da cobertura para as 11 312 leituras de teste. Antes da correção, o risco sobe e desce entre 0,07 e 0,24 e não diminui quando a cobertura diminui. Depois da correção é 0,04 com 20 % de cobertura, 0,05 com 50 % e 0,08 com 80 %, e as duas curvas encontram-se em 0,15 com cobertura total." width="900" loading="lazy">
</picture>

A curva ordena as leituras por confiança, mantém a fatia do topo e conta as erradas entre
elas. Na metade com as pontuações mais altas, 5,2 % estão erradas, contra 16,5 % antes. Em
`high`, 96,2 % das leituras mantidas estão certas, e `high` mantém uma leitura em cinco em
vez de uma em doze. O hindi (87,6 %) e o cabila (88,3 %) continuam abaixo da meta de 90 % em
`high`. As leituras de "até ao Natal" continuam erradas com pontuação alta: o erro está na
leitura, não na pontuação. O teste de referência é um conjunto de regressão de frases
escritas sobretudo por modelos, por isso o texto real pode dar outros números.

## O que pode construir com ele

- **Skills de assistentes de voz.** As skills de data e hora, alertas e meteorologia do
  OpenVoiceOS usam o chronologia para ler as datas e as horas nos pedidos.
- **Ferramentas de calendário.** Converter uma data para o calendário hebraico ou islâmico,
  encontrar a data gregoriana de uma festa, ou mostrar uma data em dois calendários lado a
  lado.
- **História e ciência.** Ler "o Jurássico", "44 a.C." ou "há 66 milhões de anos" num texto
  e obter um intervalo que se pode ordenar e comparar com datas modernas.
- **Saída falada.** Dar a uma voz portuguesa uma frase correta para qualquer data.

## Onde falha

O maior defeito em aberto é uma data falsa num texto que não tem data. Uma palavra comum
pode ser também uma palavra de tempo. "I had a bad fall" dá setembro a dezembro, porque
"fall" é também o outono. "May I come in" dá maio.

## Experimente

O [Space do chronologia](https://huggingface.co/spaces/TigreGotico/chronologia) executa o
pacote no seu navegador com Pyodide. Nenhum texto é enviado para um servidor.
