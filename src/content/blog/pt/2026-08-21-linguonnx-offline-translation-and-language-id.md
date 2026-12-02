---
title: "linguonnx: tradução offline e identificação de idiomas em ONNX"
description: "O linguonnx traduz texto e identifica idiomas no CPU, sem torch e sem nuvem. 225 modelos de tradução int8 e 6 modelos de identificação de idioma, 592 idiomas encaminháveis e um router que encadeia modelos pequenos quando nenhum modelo cobre sozinho um par."
date: 2026-08-21
lang: pt
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "linguonnx"
  - "translation"
  - "language identification"
  - "ONNX"
  - "self-hosted"
  - "OVOS"
draft: false
---

Um assistente de voz em Bilbau recebe uma pergunta em português e a resposta tem de
ser em basco. Um investigador tem de traduzir um corpus de texto em cabila num portátil
sem GPU. Um hospital não pode enviar notas de doentes para um serviço de tradução na
nuvem. Em cada caso, as mesmas três perguntas vêm primeiro: que idioma é este texto,
que modelo o traduz, e consegue correr aqui, offline, no CPU?

A maioria dos pares de idiomas não tem um modelo próprio. Existem bons modelos para
inglês e português, e para inglês e basco, mas poucos para português e basco. Os
grandes modelos multilingues (NLLB-200, MADLAD-400) cobrem centenas de idiomas, mas
ocupam gigabytes, e alguns têm licenças que proíbem o uso comercial. Um anfitrião
pequeno precisa de uma forma de escolher: o menor modelo que faça o trabalho, uma
cadeia de modelos pequenos quando não há um direto, e uma recusa clara quando nada é
suficientemente bom.

O [**linguonnx**](https://github.com/TigreGotico/linguonnx) faz essa escolha. É uma
biblioteca Python de tradução automática e identificação de idiomas sobre
`onnxruntime`, no CPU, offline. Não usa torch em momento algum: o ciclo de geração
encoder-decoder, a pesquisa em feixe (beam search) e a cache KV estão escritos
diretamente sobre os grafos ONNX.

```bash
uv pip install --prerelease=allow linguonnx
```

Todos os números e resultados são do linguonnx 0.26.5a2.

```python
from linguonnx import load_translator, load_detector

tx = load_translator()
print(tx.translate("bom dia, como estás?", src="pt", tgt="en"))
# 'Good morning, how are you?'   via opus-mt-pt-en-int8, 172 MB

det = load_detector()
print(det.detect("Egun on, zer moduz?"))    # 'eu'
```

É Apache-2.0 e não descarrega nenhum modelo que não tenha sido pedido.

## O que inclui

O registo contém 453 entradas de tradução — fp32 e int8 da maioria dos modelos — e 12
entradas de identificação de idioma. O `load_translator()` usa int8 por predefinição,
pelo que 225 modelos de tradução quantizados e 6 classificadores quantizados são o que
uma instalação por omissão encaminha. Cada um deles é uma conversão ONNX publicada em
[`TigreGotico/`](https://huggingface.co/TigreGotico) no HuggingFace.

Sobre o grafo por omissão, 592 idiomas são encaminháveis.

Os seis classificadores são exportações ONNX de cinco modelos fastText (GlotLID, o
`lid.176` do fastText, OpenLID, OpenLID-v2 e o `lid218e` do NLLB) e do AfroLID, um
transformer XLM-R. O GlotLID etiqueta 2102 *variedades*, pelo que o árabe coloquial
volta como najdi (`ars`) e o chinês pode voltar como cantonês. Isso é identificação de
dialetos quando se quer, e `collapse_varieties=True` quando não se quer.

## Um par sem modelo é uma cadeia de modelos

A maioria dos pares de idiomas não tem um modelo bilingue. O router trata um modelo
como um conjunto de capacidades e não como uma aresta fixa, e encadeia saltos quando
é preciso:

```python
tx = load_translator(prefer="dedicated", max_model_mb=500, oversize_fallback=True)

route = tx.route("pt", "eu")
print(route.model_ids)   # ('opus-mt-pt-en-int8', 'mt-hitz-en-eu-int8')
print(route.pivots)      # ('en',) — it went through English
```

Com esta política, de português para basco passa-se por inglês, através de dois
modelos pequenos: um modelo OPUS-MT e um modelo HiTZ. O pivô nunca é silencioso: a
`Route` devolve-se com a tradução e indica que modelos usou e por que idiomas passou.

Uma rota não é um facto fixo sobre um par de idiomas. É o que as restrições do
chamador fazem do registo: mude o orçamento de tamanho ou a preferência de saltos e o
mesmo par pode passar por outro idioma, ou reduzir-se a um único salto através de um
grande modelo multilingue. A `Route` diz qual obteve.

A classificação dá preferência à instituição que é dona do idioma. O HiTZ treina o
basco, o Proxecto Nós treina o galego, o Projecte AINA treina o catalão, a AI4Bharat
treina os pares indianos, a Masakhane treina os pares da África Ocidental, a TartuNLP
treina os fino-úgricos. Um modelo do especialista ganha um empate contra um modelo
multilingue genérico.

## A política é aplicada em tempo de execução, nunca na indexação

Esta é a lei de desenho do registo: lista todos os modelos publicados, qualquer que
seja o seu tamanho, a sua licença ou a sua pontuação. A filtragem e a classificação
acontecem em tempo de execução, no processo do chamador, segundo as regras do
chamador. Um modelo que o índice deixe de fora não pode ser ativado de todo, por isso
o índice não deixa nada de fora.

O chamador define a política através de `load_translator`: `max_model_mb`,
`oversize_fallback`, `count_cached_as_free`, `prefer`, `max_hops`, `precision`,
`model_cache_size`, `exclude_flagged` e `min_chrf`. Todos eles podem também ser
substituídos em cada chamada.

## Um limite de tamanho prefere modelos pequenos, não apaga idiomas

Um orçamento de tamanho é o botão óbvio para um anfitrião pequeno, e a implementação
óbvia está errada. Usado como filtro, `max_model_mb=500` reduz 592 idiomas
encaminháveis para 235 numa instalação nova, porque a cauda longa vive dentro dos
grandes modelos multilingues e nenhuma cadeia de modelos pequenos os substitui.

Um modelo que já está na cache local conta como 0 MB para o orçamento
(`count_cached_as_free=True`, a predefinição), pelo que um anfitrião com modelos em
cache encaminha mais idiomas com o mesmo orçamento.

`oversize_fallback=True` faz do orçamento uma preferência:

```python
tx = load_translator(max_model_mb=500, oversize_fallback=True)

print(tx.route("en", "ca").model_ids)        # ('opus-mt-en-ca-int8',)    157 MB
print(tx.route("en", "tt").model_ids)        # ('madlad400-3b-mt-int8',) 4945 MB
print(tx.route("en", "tt").waived_size_cap)  # 500
print(len(tx.available_languages))           # 592, not 235
```

De inglês para catalão fica-se no modelo pequeno, porque existe um modelo pequeno. De
inglês para tatar escala-se para o MADLAD, porque nenhum modelo pequeno nem cadeia de
modelos pequenos chega ao tatar, e a alternativa não é uma rota mais barata mas
nenhuma rota. `waived_size_cap` indica que limite a rota foi autorizada a ultrapassar,
de modo que um anfitrião que orçamentou 500 MB fica a saber que descarregou 4945 MB.

Quatro regras mantêm isto honesto. A pesquisa alargada só corre para o par que voltou
vazio. O limite sobe um tamanho de modelo de cada vez, pelo que um par servido tanto
pelo NLLB-200 como pelo MADLAD fica com o NLLB-200. O limite delimita um modelo, não
uma rota, pelo que uma cadeia de dois saltos com modelos de 237 MB é encontrada pela
pesquisa normal com limite. E a escalada nunca ultrapassa o orçamento de descarga.

## Encaminhável não é utilizável

O `madlad400-3b-mt` cobre o chuvache. Peça-lhe `en -> cv` e responde em russo:
`"Good day, my friend."` volta como `"Добрый день, мой друг."`. O encaminhamento está
correto — a etiqueta do chuvache é uma peça SentencePiece distinta — e mesmo assim o
modelo escreve no idioma errado.

Por isso, uma entrada do registo traz `language_flags`, um idioma de cada vez, com a
observação que lhe está por trás: a entrada, a saída, o veredicto do detetor
(`glotlid=ru`), a data e o método. O chuvache é encaminhável e não é utilizável, e o
registo diz ambas as coisas. O router age sobre a marca: `route("en", "cv")` levanta
`NoRouteError`, e a mensagem nomeia a marca: `madlad400-3b-mt-int8 covers cv
but is flagged: answers in ru`.

A qualidade de um modelo inteiro é registada da mesma forma. Um campo `quality` traz
uma pontuação chrF contra a referência **humana** do devtest FLORES-200, com o corpus,
o modo de descodificação e o tamanho da amostra ao lado, porque uma pontuação sem o
tamanho da amostra não significa nada. A ausência do campo significa não medido, o que
não é o mesmo estado que mau, e nada inventa um número para um modelo não medido. Duas
verificações levantam uma marca: chrF abaixo de 40 em qualquer das precisões, e o int8
a ficar atrás do fp32 em mais de 2 chrF.

Uma marca não remove nada do registo. Dá ao `exclude_flagged=True` e ao `min_chrf=`
algo sobre o que atuar, e dá a um humano uma razão para ler:

```python
for reason in tx.quality_flag_reasons("opus-mt-az-en"):
    print(reason)
# chrF-vs-reference 25.9 is below the 40 floor (flores200-devtest, n=20)
```

Uma varredura sobre todo o registo faz passar uma frase real por cada modelo
registado e falha perante saída vazia, saída só com espaços em branco ou saída
idêntica à entrada. As frases de amostra são por idioma de origem e verificadas à mão;
um idioma sem amostra é ignorado em vez de ser testado com texto de outro idioma.

## Comparação com outros pacotes

Comparámos o linguonnx 0.26.5a2 com os pacotes Python habituais no NTREX-128: 1997
frases de notícias, traduzidas por humanos para 128 idiomas.

**Identificação de idioma.** 300 frases em cada um de 39 idiomas:

| Pacote | 39 idiomas | 30 idiomas cobertos por todos os pacotes | Tamanho do modelo |
| :--- | ---: | ---: | ---: |
| linguonnx, GlotLID (predefinição) | 0,958 | 0,994 | 405 MB |
| linguonnx, OpenLID-v2 | 0,951 | 0,987 | 292 MB |
| linguonnx, lid.176 | 0,906 | 0,979 | 32 MB |
| [lingua-py](https://pypi.org/project/lingua-language-detector/) 2.2.0 | 0,862 | 0,974 | 292 MB |
| [langdetect](https://pypi.org/project/langdetect/) 1.0.9 | 0,784 | 0,986 | 2,5 MB |

Nos idiomas comuns, todos os pacotes são bons. A diferença está na cauda longa: o
langdetect nunca acerta no basco, no galego, no islandês, no feroês nem no malaio, e o
lingua-py nunca no feroês, no galego, no nepalês nem no sérvio. O GlotLID lê galego,
feroês, islandês e basco com 0,98 a 1,00. Todos os pacotes são fracos em bósnio,
croata e sérvio em alfabeto latino, e em malaio face a indonésio.

**Tradução.** 100 frases em cada direção entre o inglês e 9 idiomas, pontuadas com
chrF contra a tradução humana, face ao
[argos-translate](https://pypi.org/project/argostranslate/) 1.11.0:

| Idioma | linguonnx en→x | argos en→x | linguonnx x→en | argos x→en |
| :--- | ---: | ---: | ---: | ---: |
| Português | 58,6 | 57,7 | 63,6 | 63,6 |
| Espanhol | 62,5 | 58,5 | 64,5 | 60,9 |
| Francês | 49,8 | 49,9 | 52,2 | 51,7 |
| Italiano | 59,0 | 58,1 | 64,4 | 63,0 |
| Alemão | 55,6 | 57,3 | 61,4 | 61,8 |
| Neerlandês | 53,9 | 53,6 | 58,3 | 58,3 |
| Dinamarquês | 62,5 | 61,5 | 66,0 | 65,1 |
| Hindi | 28,0 | 39,6 | 39,8 | 49,3 |
| Bengali | 31,0 | 31,6 | 44,2 | 0,0 |

Nos idiomas europeus os dois ficam a menos de 2 pontos, exceto no espanhol, onde o
linguonnx lidera por 4. No hindi, o argos-translate é claramente melhor, por 10 a 12
pontos. O argos de bengali para inglês falha em todas as frases, porque o seu
divisor de frases falha no bengali.

O argos-translate é também 5 a 10 vezes mais rápido. O linguonnx precisa de cerca de
75 MB de runtime (onnxruntime) e de nenhum torch. O argos-translate precisa de
CTranslate2, stanza e torch, cerca de 1,3 GB.

## O que pode fazer com ele

- **Traduzir offline.** Instale a biblioteca, escolha um orçamento de tamanho e
  traduza num portátil ou num servidor sem acesso à rede. Os modelos são
  descarregados uma vez e depois correm a partir da cache local.
- **Descobrir primeiro o idioma.** Execute `detect` antes de encaminhar um texto, um
  comando de voz ou um documento para uma ferramenta específica de um idioma. Com o
  GlotLID, a resposta pode ser um dialeto: árabe najdi, e não apenas «árabe».
- **Mostrar ao utilizador como a resposta foi obtida.** `translate(..., return_route=True)`
  devolve cada salto, o seu modelo e a sua licença. Um assistente pode dizer que uma
  resposta de português para basco passou pelo catalão.
- **Recusar em vez de adivinhar.** Quando os únicos modelos de um par são
  não comerciais, o router por omissão levanta `NoRouteError` e nomeia-os:

  ```python
  tx.route("en", "kab")
  # NoRouteError: ... excluded non-commercial model(s) cover this pair:
  #   nllb-600M, nllb-600M-int8; pass include_noncommercial
  ```

  Quem decide é o chamador, com a licença à sua frente.
- **Traduzir um conjunto de dados.** Passe um corpus em lote pelo mesmo router e
  guarde a rota de cada linha, para saber que linhas passaram por um idioma pivô.

## A partir do OpenVoiceOS

O [`ovos-plugin-linguonnx`](https://github.com/OpenVoiceOS/ovos-plugin-linguonnx)
envolve a biblioteca em dois plugins a partir de uma única instalação: um detetor de
idioma (`opm.lang.detect`, id `ovos-lang-detect-plugin-linguonnx`) e um tradutor
(`opm.lang.translate`, id `ovos-translate-plugin-linguonnx`). Ambos carregam os
modelos na primeira utilização, e todos os argumentos de `load_detector` e
`load_translator` são acessíveis a partir de `mycroft.conf`.

A biblioteca documenta o resto: [encaminhamento](https://github.com/TigreGotico/linguonnx/blob/dev/docs/routing.md)
para as políticas e o orçamento de tamanho, [modelos](https://github.com/TigreGotico/linguonnx/blob/dev/docs/models.md)
para o registo, e [licenças](https://github.com/TigreGotico/linguonnx/blob/dev/docs/licences.md)
para os escalões — existem modelos GPL-3.0 e CC-BY-NC-4.0 no índice, que têm de ser
pedidos pelo nome.
