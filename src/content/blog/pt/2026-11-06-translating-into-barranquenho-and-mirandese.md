---
title: "Traduzir para barranquenho e mirandês"
description: "Duas línguas pequenas de Portugal quase não têm texto com que treinar um modelo de tradução. O pt2barranquenho e o pt2mirandese traduzem a partir do português com regras que citam as suas fontes e funcionam num navegador, sem servidor."
date: 2026-11-06
updated: 2026-12-21
lang: pt
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Barranquenho"
  - "Mirandese"
  - "machine translation"
  - "low-resource languages"
draft: false
---

Portugal tem duas línguas além do português, e ambas são pequenas.

O **barranquenho** é a língua de Barrancos, uma vila com cerca de 1500 habitantes na
fronteira com Espanha. Tem uma base portuguesa com traços do espanhol andaluz e
extremenho. Portugal reconheceu-o como património cultural em 2021, e a sua primeira
convenção ortográfica, gramática e dicionário só surgiram em 2025.

O **mirandês** (*lhéngua mirandesa*) é uma língua asturo-leonesa da Terra de
Miranda, no nordeste. Tem menos de 4000 falantes e é cooficial com o
português na sua região.

Um modelo de tradução aprende com texto paralelo: muitas frases acompanhadas das
respetivas traduções. Para o barranquenho, não existe nenhum corpus paralelo. Para o
mirandês, há algum texto da Wikipédia, um sistema neuronal (o MADLAD-400 3B, um modelo
da Google com 3 mil milhões de parâmetros, que o serviço de tradução da Wikimedia
utiliza) e uma ferramenta mais antiga, baseada em regras, escrita em JavaScript. O Apertium, a
plataforma de tradução baseada em regras habitualmente usada para línguas pequenas, não tem par para nenhuma das duas
línguas. Pesquisámos no GitHub, no Hugging Face e na web e não encontrámos nenhum outro tradutor para
barranquenho, pelo que o `pt2barranquenho` é, tanto quanto sabemos, o primeiro.

Já tínhamos escrito o [g2p_barranquenho](https://github.com/TigreGotico/g2p_barranquenho), um
modelo de pronúncia para a língua. Estes dois tradutores são o passo seguinte:
escrevem o texto.

## O que fazem

```bash
uv pip install --prerelease=allow pt2barranquenho pt2mirandese
```

```python
from pt2barranquenho import translate as to_barranquenho
from pt2mirandese import translate as to_mirandese

to_barranquenho("Ontem fomos à feira e comprámos três quilos de feijão.")
# 'Onten fomu à fêra i compramu trêh quilu de fejãu.'

to_mirandese("Ela foi com o irmão para a escola e começou a escrever um poema.")
# 'Eilha fui cul armano pa la scola i ampeçou a screbir un poema.'
```

As mesmas frases em português, nas duas línguas (pt2barranquenho 1.0.4a1,
pt2mirandese 0.5.2a1):

| Português | Barranquenho | Mirandês |
| :--- | :--- | :--- |
| A minha mãe disse-me que o leite estava frio. | A minha mãi me dissi que a lêti ehtaba friu. | La mie mai dixo-me que l lheite staba friu. |
| O livro do meu pai está na mesa. | U libru du mê pai ehtá na mesa. | L lhibro de l miu pai stá na mesa. |
| As meninas brincavam. | Ah menina brincabon. | Las ninas gaiában. |
| Ele disse que não. | Eli dissi que nãu. | El dixo que nó. |
| Lisboa é a capital de Portugal. | Lihboa é a capitá de Portugá. | Lisboua ye la capital de Pertual. |

As duas línguas seguem caminhos diferentes. O barranquenho muda o *s* antes de
consoante em *h* (*Lihboa*), perde o *-l* ou *-r* final depois da vogal tónica
(*capitá*) e coloca o pronome antes do verbo (*me dissi*). O seu *leite* é feminino,
*a lêti*, porque o género segue o espanhol *la leche*. O mirandês escreve *lh-* nas
palavras tradicionais (*lhibro*, *lheite*), usa artigos próprios (*l*, *la*) e tem
palavras suas: *gaiar* para «brincar».

Ambos os tradutores mantêm intactos os marcadores de modelo, como `{name}`, pelo que
podem converter os ficheiros de mensagens de uma aplicação:

```python
to_mirandese("Olá {name}, o alarme está ligado.")
# 'Oulá {name}, l'alarme stá ligado.'
```

## Barranquenho: regras tiradas de dois livros

Sem corpus, as únicas fontes são as duas obras de referência de 2025, da
Universidade de Évora: a *Convenção Ortográfica do Barranquenho* e a *Gramática
Básica de Barranquenho*, de M. F. Gonçalves, M. V. Navas e
V. M. D. Correia.

Cada regra do `pt2barranquenho` indica a secção do livro de onde provém. Uma tabela
cita essa secção com a respetiva página, e um teste falha se a regra e a citação
não coincidirem. Quando os dois livros divergem, prevalece a Convenção, e o repositório
lista cada caso.

As regras abrangem a ortografia (*viva* → *biba*), as vogais finais (*tempo* → *tempu*),
as sibilantes, as terminações verbais (*-ava* → *-aba*), a posição do pronome, as
perífrases, os possessivos e as classes de palavras fechadas. Algumas regras são de
gramática, não de ortografia. O barranquenho usa um pronome com alguns verbos em que o
português não usa nenhum:

```python
to_barranquenho("O meu avô já morreu.")
# 'U mê abô já se morreu.'
```

Alguns nomes passam para o outro género, como em espanhol: *as laranjeiras* → *uh laranjêru*.
E 13 nomes são uma palavra diferente: *cócegas* → *cohquilha*, *javali* → *jabardu*.

## Mirandês: regras, listas de palavras e um falante nativo

O mirandês tem mais texto, por isso o seu tradutor usa três camadas. Cada palavra
segue para a primeira camada que a tiver.

1. **As correções de um falante nativo** prevalecem sobre tudo o resto. Algumas são falsos
   amigos. O português *brincar* é o mirandês *gaiar*, porque o mirandês
   *brincar* significa «saltar». O português *bolo* é *bolho*, porque o mirandês
   *bolo* significa «voo».
2. **Listas de palavras.** 1699 palavras que a convenção ortográfica de 1999 regista,
   depois 10 106 palavras aprendidas a partir de 113 593 linhas paralelas, sobretudo da
   Wikipédia. Quando os autores divergem (*lhéngua* e *léngua*), vence a forma mais
   frequente, mas a forma da convenção vence a do corpus.
3. **Regras de ortografia** para as restantes: *v* → *b*, *-ção* → *-çon*, *es-* → *s-*, e as
   terminações verbais da convenção.

Algumas regras olham para as palavras em redor. *Não* é *nun* antes de um verbo e *nó*
antes de uma pausa: *el dixo que nó*.

## Que qualidade têm?

A métrica chrF2 mede quantas sequências de caracteres uma tradução partilha com a
referência, de 0 a 100. Copiar o português sem alterações serve de referência de base.

Para o barranquenho:

| Conjunto de teste | Linhas | Copiar o português | pt2barranquenho |
| :--- | ---: | ---: | ---: |
| O texto de amostra da própria Convenção | 8 | 59,1 | 94,8 |
| Os exemplos dos dois livros (as regras vêm deles) | 321 | 40,3 | 85,2 |
| Frases de outras fontes, regrafadas segundo a norma de 2025 | 34 | 34,2 | 61,7 |

O primeiro conjunto é o melhor teste de texto corrido: as regras não foram escritas a
partir dele. O terceiro é fala não vista, de fontes mais antigas. É difícil, porque as
palavras e a gramática desses falantes diferem das dos livros.

Para o mirandês, em comparação com o MADLAD-400:

| Conjunto de teste | Linhas | Copiar o português | MADLAD-400 3B | Só regras | pt2mirandese |
| :--- | ---: | ---: | ---: | ---: | ---: |
| Traduções da Wikimedia (partição de teste) | 1489 | 62,4 | 89,0 | 87,2 | 94,7 |
| Tatoeba, frases do dia a dia | 35 | 35,1 | 48,0 | 50,1 | 64,3 |

«Só regras» desliga as listas de palavras. É a pontuação honesta em texto não visto,
porque as listas de palavras aprendem com todo o texto paralelo, incluindo os conjuntos
de teste. Em texto enciclopédico, só as regras chegam perto de um modelo de 3 mil milhões
de parâmetros. Em frases do dia a dia, são melhores. Com as listas, o pt2mirandese é um
pacote *wheel* de Python com 408 KB que corre em qualquer CPU, e o MADLAD precisa de cerca de 5 GB.

## O que se pode fazer com eles

- **Experimentá-los num navegador.** Ambos têm uma demonstração no Hugging Face:
  [pt2barranquenho](https://huggingface.co/spaces/TigreGotico/pt2barranquenho) e
  [pt2mirandese](https://huggingface.co/spaces/TigreGotico/pt2mirandese). A página
  carrega o pacote com o Pyodide, pelo que as regras correm no navegador e nenhum servidor vê
  o seu texto.
- **Traduzir uma aplicação.** Basta fornecer-lhe os ficheiros de mensagens em português. Os marcadores
  mantêm-se intactos, e um falante corrige o rascunho, o que é mais rápido do que traduzir
  de raiz.
- **Gerar dados de treino.** O tradutor de mirandês existe em parte para gerar texto
  paralelo sintético para um futuro modelo neuronal.
- **Traduzir a partir de outras línguas.** O [linguonnx](https://github.com/TigreGotico/linguonnx)
  encaminha o português para o mirandês através do pt2mirandese, pelo que o inglês pode chegar ao
  mirandês via português.

## O que não conseguem fazer

- **Nenhum falante reviu o resultado em barranquenho.** As suas regras vêm
  apenas dos livros.
- **O texto corrente não visto continua a ser difícil.** A pontuação do barranquenho em frases
  externas é 61,7, e o mirandês falha palavras do dia a dia, como *teç* para *pele*, e
  expressões idiomáticas.
- **As mudanças de género não estão completas em mirandês.** Quando a lista de palavras muda o
  género de um nome, o artigo nem sempre acompanha.
- **Só num sentido.** Ambos traduzem a partir do português europeu, e não no sentido inverso.

## Onde obtê-los

- [pt2barranquenho no GitHub](https://github.com/TigreGotico/pt2barranquenho) e
  [no PyPI](https://pypi.org/project/pt2barranquenho/)
- [pt2mirandese no GitHub](https://github.com/TigreGotico/pt2mirandese) e
  [no PyPI](https://pypi.org/project/pt2mirandese/)
