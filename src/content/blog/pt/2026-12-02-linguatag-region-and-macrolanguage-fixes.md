---
title: "Uma etiqueta é mais do que uma língua: regiões e macrolínguas no linguatag"
description: "Etiquetas de língua como ar-EG, zh-HK e mwr escondem escolhas. Que língua quer dizer árabe no Egito? Que membro representa uma macrolíngua? O linguatag lê a região e a macrolíngua como dados do CLDR, do Glottolog e da IANA. Numa verificação de 13 888 etiquetas, 25 passaram da macrolíngua para o lecto falado pela maioria da região."
date: 2026-12-02
lang: pt
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Language Tags"
  - "NLP"
  - "Multilingual"
  - "FOSS"
  - "Python"
draft: false
---

## Uma etiqueta é mais do que uma língua: regiões e macrolínguas no linguatag

Um sistema de fala recebe uma etiqueta de língua e tem de agir em conformidade. Um seletor de vozes, um fonemizador e um normalizador de texto fazem todos a mesma pergunta: que língua é esta? Uma etiqueta como `ar-EG` parece simples. Diz árabe, no Egito. Mas, numa tabela de consulta, "árabe" é o árabe moderno padrão. Uma pessoa no Cairo fala árabe egípcio. Se a tabela não souber a diferença, o sistema escolhe os dados errados e ninguém vê qualquer erro.

O [linguatag](https://github.com/TigreGotico/linguatag) é uma pequena biblioteca Python de factos sobre línguas: análise de etiquetas, linhagem, regiões, distâncias entre línguas. Este artigo descreve três grupos de correções nela. Todas dizem respeito ao mesmo ponto fraco: o lugar onde uma etiqueta nomeia um grupo e os dados nomeiam um membro.

### Porquê: uma macrolíngua é um grupo, não uma língua

A ISO 639 tem macrolínguas. `ar` (árabe), `zh` (chinês), `ms` (malaio) e `sq` (albanês) abrangem, cada um, várias línguas individuais. `zh` abrange o mandarim (`cmn`), o cantonês (`yue`) e outras. Daqui decorrem três problemas.

1. **Um membro não tem dados.** `cmn` é o mandarim, mas uma tabela de linhagem indexada por `zh` não tem linha para `cmn`. O membro fica sem família e sem antepassados.
2. **Uma região escolhe o membro.** `zh-HK` diz chinês em Hong Kong. A maioria das pessoas em Hong Kong fala cantonês, não mandarim. Uma tabela que leia `zh-HK` como mandarim está errada para elas.
3. **Uma macrolíngua e o seu membro nunca coincidem.** `mwr` é o marwari. `rwr` é um dos seus membros. Um comparador que precise de uma voz para `mwr` e tenha uma para `rwr` devia aceitá-la. Uma comparação simples de códigos não o faz.

### Como: três regras, todas a partir de dados

**Um membro sem nó lê a sua macrolíngua.** Se uma etiqueta não tem nó de linhagem, o linguatag reduz-a com a regra de macrolíngua do CLDR e lê esse nó. A etiqueta `cmn` passa a ter família. A verificação percorreu todos os 8276 subcódigos de língua do registo da IANA. 35 mudaram, todos de nenhuma linhagem para o nó da respetiva macrolíngua, e nenhuma etiqueta que já tivesse nó foi alterada (commit `f254e0a` do linguatag, PR 211).

```python
>>> import linguatag
>>> linguatag.family("cmn")
'Sino-Tibetan > Sinitic'
>>> linguatag.standardize_lang("cmn", macro=True)
'zh'
>>> linguatag.standardize_lang("yue", macro=True)
'yue'
```

A última linha é deliberada. O CLDR não reduz `yue` a `zh`, e o linguatag também não.

**Uma região lê o membro que a maioria dela fala.** Quando uma macrolíngua vem com uma região que não tem nó próprio, o linguatag consulta os dados de territórios do CLDR. Se uma língua membro tiver uma quota de 50 por cento ou mais nessa região, a etiqueta lê esse membro. Este limiar impede que uma pequena minoria se apodere de uma etiqueta: o CLDR atribui ao árabe najdi 3 por cento da Arábia Saudita, pelo que `ar-SA` continua a ser árabe moderno padrão. O CLDR cobre 258 territórios. O ficheiro de dados indica a quota de um membro para 59 deles, e em 19 desses um membro tem 50 por cento ou mais (commit `02698ff`, PR 199).

```python
>>> linguatag.catalog_ids("ar-EG")
{'glottolog_code': 'egyp1253', 'wikidata_qid': 'Q29919'}
>>> linguatag.catalog_ids("ar-MA")
{'glottolog_code': 'moro1292', 'wikidata_qid': 'Q56426'}
>>> linguatag.catalog_ids("ar-SA")
{'glottolog_code': 'stan1318'}
>>> linguatag.catalog_ids("zh-HK")
{'glottolog_code': 'cant1236', 'wikidata_qid': 'Q9186'}
>>> linguatag.catalog_ids("zh-TW")
{'glottolog_code': 'mand1415', 'wikidata_qid': 'Q7850'}
```

`egyp1253` é o árabe egípcio, `moro1292` o árabe marroquino, `stan1318` o árabe moderno padrão, `cant1236` o cantonês e `mand1415` o mandarim. Taiwan continua a ser mandarim porque o CLDR não indica nenhuma língua membro para o território.

A verificação que esteve na origem desta regra fez cinco consultas a 13 888 etiquetas: todos os nós da genealogia, as 63 macrolínguas da IANA com todas as regiões, e três formas de `zh` e `ar` com indicação de escrita, também com todas as regiões. 25 etiquetas mudaram. As 25 passaram da macrolíngua para um lecto membro. Nove regiões árabes estão na lista, por exemplo o Egito (quota do CLDR de 64 por cento), Marrocos (87), a Argélia (83) e a Tunísia (90). Hong Kong e Macau passam para cantonês (90 e 86 por cento), e o Kosovo passa para o albanês gegue (commit `02698ff`).

**Uma macrolíngua e os seus membros coincidem.** Um comparador precisa de um membro por omissão para uma macrolíngua, e este tem de ser uma escolha fundamentada, não um palpite. O linguatag mantém uma pequena tabela com, para já, uma só entrada: `mwr` tem como membro por omissão `rwr`, segundo o Glottolog 5.4 (`marw1260`, Marwari (India) [rwr]) e o registo ISO 639-3 da SIL (commit `d4f53bb`, PR 253).

```python
>>> linguatag.default_member("mwr")
'rwr'
>>> sorted(linguatag.macrolanguage_members("mwr"))
['dhd', 'mtr', 'mve', 'rwr', 'swv', 'wry']
>>> linguatag.lang_distance("mwr", "rwr")
4
>>> linguatag.closest_lang("mwr", ["dhd", "rwr", "hi"])
'rwr'
```

Antes da alteração, a distância entre `mwr` e `rwr` era 80, e entre `mwr` e `mve` era 134. Depois da alteração, de `mwr` a `rwr` é 4 e de `mwr` a `mve` é 58. Para `closest_lang("mwr", ["dhd","rwr","hi"])`, a resposta antiga era `dhd` e a nova é `rwr`, nas 6 ordenações possíveis da lista de candidatos. A alteração deixa os outros pares de macrolínguas como estavam. O PR comparou `no`, `sq`, `ms`, `sw`, `fa`, `zh` e `ar` com os resultados anteriores (commit `d4f53bb`).

### Para quê: regiões como dados e uma primeira chamada rápida

O mesmo trabalho sobre os dados tornou pública mais uma chamada. `region_members` e `region_contains` leem a tabela de contenção de territórios do CLDR que o pacote inclui. O software que trata o espanhol latino-americano precisa das 52 regiões de `419` e costumava manter uma lista manual.

```python
>>> len(linguatag.region_members("419"))
52
>>> linguatag.region_contains("419", "MX")
True
>>> linguatag.region_contains("419", "US")
False
```

Os 52 códigos coincidem com a lista UN M.49 num ficheiro de dados independente do espeak para espanhol. Esse ficheiro também inclui `US` para es-US. O M.49 e o CLDR não o colocam em `419`, por isso o teste deixa-o de fora (commit `3b21add`, PR 252).

Uma regra de velocidade limita tudo isto. Uma comparação entre duas línguas não deve ler do disco o grande registo de línguas. A consulta de macrolínguas fazia-o na primeira chamada, e um teste detetou-o no ramo `dev`. A correção passou a ler a tabela de membros por omissão, com 395 bytes. Uma primeira comparação como `closest_lang("es-MX", ["es", "es-419"])` não lê registo nenhum, e os testes de arranque a frio, de macrolínguas e de comparação passam (1350 testes aprovados no PR, commit `8de2c8b`, PR 260).

```python
>>> linguatag.closest_lang("es-MX", ["es", "es-419"])
'es-419'
```

### Onde isto ajuda

Um front end de TTS que escolha uma voz para `ar-EG` consulta dados de árabe egípcio, não de árabe moderno padrão. Uma ferramenta que tenha uma voz de cantonês pode servir `zh-HK`. Uma ferramenta que tenha uma voz de marwari sob o código de membro `rwr` serve um pedido para `mwr`. E um pacote que precise das regiões de `419` pergunta ao linguatag e não mantém uma lista própria.

Todos os números deste artigo vêm de um pull request do repositório do linguatag, indicado com o respetivo commit. Os exemplos foram executados com o linguatag 0.23.3a1, do canal alfa. A biblioteca é software livre, e as tabelas de dados indicam as suas fontes.
