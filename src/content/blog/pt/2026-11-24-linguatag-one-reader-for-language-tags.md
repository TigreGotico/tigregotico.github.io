---
title: "linguatag: Que língua pediu o utilizador?"
description: "pt_br, pt-BR e por-BR são uma só língua. iw é hebraico. Um 'pt' sem mais deve significar um só país. E uma voz do Porto não é o mesmo que uma voz de Lisboa. O linguatag lê, normaliza e compara etiquetas de língua, e usa subetiquetas de uso privado para modelar dialetos até ao nível de uma cidade."
date: 2026-11-24
lang: pt
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "linguatag"
  - "BCP 47"
  - "dialects"
  - "NLP"
draft: false
---

Um programa que serve pessoas em muitas línguas tem sempre a mesma pergunta.
Um utilizador pede uma língua. Há um conjunto de recursos: vozes, modelos de tradução,
listas de palavras, disposições de teclado. Qual é a melhor correspondência, ou será que não há nenhuma?

A pergunta parece simples, e uma verificação curta de texto parece responder-lhe. Não responde.

## Cinco maneiras de errar

**A mesma etiqueta tem muitas grafias.** `pt_br`, `PT-br` e `pt-BR` são uma só etiqueta. Também o é
`por-BR`, com o código de três letras.

**Alguns códigos mudaram.** `iw` é o código antigo do hebraico, `in` do indonésio e `mo`
do moldavo, que é romeno. Dados antigos ainda os usam.

**Uma etiqueta sem região deve significar um só país.** Um utilizador que peça `pt` recebe uma voz de um
só lugar. Qual?

**Um prefixo não é uma família.** Um teste comum para o árabe é `tag.startswith("ar")`. Falha
o levantino (`apc`), o mesopotâmico (`acm`) e o árabe tunisino (`aeb`), e
aceita o mapudungun (`arn`), o aragonês (`arg`) e o arabela (`arl`), que não são árabe.

**Um país não é um dialeto.** `pt-PT` abrange Lisboa, o Porto, os Açores e a Madeira.
Soam de forma diferente. A norma não tem código para uma cidade.

O [**linguatag**](https://github.com/TigreGotico/linguatag) resolve cada um destes problemas com
dados, e não com truques de texto.

```bash
uv pip install --prerelease=allow linguatag
```

Todos os resultados abaixo são do linguatag 0.13.5a1.

## Uma só forma para todas as etiquetas

```python
from linguatag import standardize_lang

standardize_lang("pt_br")   # 'pt-BR'
standardize_lang("por-BR")  # 'pt-BR'
standardize_lang("iw")      # 'he'
standardize_lang("mo")      # 'ro'
standardize_lang("sh")      # 'sr-Latn'
```

As regras vêm do IANA Language Subtag Registry e do CLDR, os dados de locale do
Unicode. O linguatag traz ambos no pacote, por isso não precisa de rede e não tem
dependências.

## Uma etiqueta sem região e a correspondência mais próxima

Uma etiqueta sem região recebe uma região por omissão e uma escrita provável:

```python
from linguatag import with_default_region, likely_script

with_default_region("pt")  # 'pt-PT'
with_default_region("en")  # 'en-GB'
likely_script("zh-TW")     # 'Hant'
```

O linguatag dá a uma etiqueta sem região o território onde a língua nasceu e onde ainda se fala:
`pt` é Portugal e `en` é a Grã-Bretanha. Isto é uma escolha, não uma norma.
O [langcodes](https://pypi.org/project/langcodes/), a biblioteca Python mais conhecida para
etiquetas, faz a escolha oposta: `pt` é o Brasil e `en` são os Estados Unidos. Ambas são
razoáveis. Um programa tem de saber qual delas recebe.

Para escolher um recurso, peça a etiqueta mais próxima na sua lista:

```python
from linguatag import closest_lang

closest_lang("pt-AO", ["pt-BR", "pt-PT"])                # 'pt-PT'
closest_lang("zh-HK-HiuMaanNeural", ["zh-CN", "zh-HK"])  # 'zh-HK'
closest_lang("de", ["fr", "it"])                         # None
```

O português de Angola segue a norma europeia, por isso recebe a voz `pt-PT`. O nome de uma voz
depois da etiqueta é ignorado. Quando nada está suficientemente perto, a resposta é `None`, e não
uma língua errada.

## O árabe é uma família

O árabe é uma macrolíngua: um nome para cerca de 30 línguas, do marroquino ao
árabe do Golfo. A ISO 639-3 enumera os seus membros, e o linguatag lê essa lista:

```python
from linguatag import is_arabic_variety

[is_arabic_variety(t) for t in ["apc", "acm", "aeb", "arz"]]  # [True, True, True, True]
[is_arabic_variety(t) for t in ["arn", "arg", "arl"]]         # [False, False, False]
```

## Dialetos com etiquetas de uso privado

A norma de etiquetas de língua, a BCP 47, pára no país. Para tudo o que está abaixo, oferece
a subetiqueta de uso privado `-x-`: tudo o que vem depois de `x` é definido por si. A maioria
das bibliotecas ignora-a.

O linguatag dá significado a estas subetiquetas. Inclui uma árvore de 189 dialetos (lects),
obtida das especificações de língua do nosso fonemizador
[orthography2ipa](https://github.com/TigreGotico/orthography2ipa). Cada lect tem
um pai:

```python
from linguatag import parent, ancestors, family

parent("pt-PT-x-porto")         # 'pt-PT-x-minho'
ancestors("pt-PT-x-porto")[:3]  # ['pt-PT-x-minho', 'pt-PT', 'pt-PT-x-medieval']
family("pt-PT-x-porto")         # 'Indo-European > Italic > Romance > Ibero-Romance'
ancestors("ars-SA-x-qassim")[:2]  # ['ars-SA', 'ar-x-peninsul']
```

O falar do Porto pertence ao grupo minhoto do norte de Portugal, sob o português
europeu, que descende do português medieval. O falar de Qassim pertence ao árabe
négede da Arábia Saudita (`ars-SA`), que é um árabe peninsular.

A árvore torna possível a correspondência de dialetos. Imagine que tem cinco vozes portuguesas:

```python
voices = ["pt-PT", "pt-BR", "pt-PT-x-porto", "pt-PT-x-lisbon", "pt-PT-x-acores"]
```

Um utilizador de Braga pede o seu próprio falar. Não existe voz de Braga. Qual é a voz
mais próxima? Depende do que o utilizador quer, por isso o linguatag pergunta:

```python
closest_lang("pt-PT-x-braga", voices)                     # 'pt-PT'
closest_lang("pt-PT-x-braga", voices, lects="dialect")    # 'pt-PT-x-porto'
closest_lang("pt-PT-x-braga", voices, lects="standard")   # 'pt-PT'
```

Com `lects="dialect"`, ganha o dialeto mais próximo: Braga e o Porto estão ambos no grupo
minhoto, a dois passos de distância na árvore. Com `lects="standard"`, ganha a língua
padrão. Sem o argumento, a parte de uso privado não tem peso, como determina a
norma.

Uma etiqueta pode ainda trazer uma parte que a árvore não conhece, como o nome de um
locutor. O linguatag retira então uma subetiqueta de cada vez, a partir do fim, como faz o
método de pesquisa (lookup) da RFC 4647:

```python
from linguatag import lookup_tags

lookup_tags("pt-PT-x-porto-miro")
# ['pt-PT-x-porto-miro', 'pt-PT-x-porto', 'pt-PT', 'pt']
closest_lang("pt-PT-x-porto-miro", voices, lects="standard")  # 'pt-PT-x-porto'
```

Assim, pode designar um recurso com a precisão que quiser: a língua, o país, o
dialeto, a cidade, o locutor. Um pedido continua a encontrar o recurso mais próximo que
exista.

As mesmas etiquetas funcionam nas nossas bibliotecas. O orthography2ipa tem regras de pronúncia para
`pt-PT-x-porto`, e uma voz pode ser treinada com elas. Uma ferramenta de texto pode pedir as
convenções ortográficas de Lisboa. Todas leem a etiqueta da mesma maneira.

## linguatag e langcodes

O langcodes é bom, e nos casos comuns as duas bibliotecas concordam. Testámos ambas
em casos com fonte (o registo IANA, o CLDR e a tabela de macrolínguas
da ISO 639-3):

| Tarefa | linguatag 0.13.1a1 | langcodes 3.5.1 | `startswith("ar")` |
| :--- | ---: | ---: | ---: |
| Normalizar `pt_br`, `iw`, `in`, `mo`, `sh` | 5 de 5 | 5 de 5 | — |
| `zh-TW` corresponde a `zh-Hant` | sim | sim | — |
| É árabe? 7 casos | 7 de 7 | 6 de 7 | 1 de 7 |

O langcodes coloca o árabe mesopotâmico (`acm`) a uma distância de 64 do árabe, acima do seu
próprio limite de correspondência, que é 25. Assim, não faz corresponder um utilizador iraquiano a um recurso
de árabe.

A diferença está nos dialetos. O langcodes, tal como a norma, não dá significado às
subetiquetas `-x-`. O linguatag dá.

## O que não está feito

- **A maior parte da árvore é escassa.** Muitos lects têm apenas um pai e nenhum grupo mais fino. As
  ilhas dos Açores, por exemplo, ainda não estão sob um único nó dos Açores, por isso
  `pt-PT-x-sao-miguel` não corresponde primeiro a `pt-PT-x-acores`.
- **Os nomes dos lects são nossos.** As subetiquetas de uso privado não são um registo. Outro
  programa pode usar `-x-porto` para outra coisa.
- **A região por omissão é uma escolha.** Se os seus utilizadores esperam que `pt` signifique Brasil, indique
  a região explicitamente.

## Experimente

- [linguatag no GitHub](https://github.com/TigreGotico/linguatag), com a
  [documentação](https://github.com/TigreGotico/linguatag/tree/dev/docs)
- [Experimente no navegador](https://huggingface.co/spaces/TigreGotico/linguatag)
