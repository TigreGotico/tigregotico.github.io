---
title: "Dos testes unitários aos conjuntos de dados"
description: "As nossas bibliotecas de línguas acumularam ficheiros de teste com milhares de frases de exemplo. Movemos essas linhas para conjuntos de dados públicos no Hugging Face, que os testes leem numa revisão fixa. Porque o fizemos, como um teste usa um conjunto de dados, o que contêm os quatro conjuntos e o que não são."
date: 2026-11-28
lang: pt
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "datasets"
  - "testing"
  - "numtag"
  - "chronologia"
  - "orthography2ipa"
draft: false
---

Um teste de uma biblioteca de línguas é uma frase e a resposta que a biblioteca tem de dar. O [numtag](/blog/2026-11-16-numtag-find-every-number-in-a-text) tem de ler "duas dúzias" como 24. A [chronologia](/blog/2026-11-19-chronologia-dates-in-many-languages-and-calendars) tem de ler "next Tuesday" como uma data exata. O orthography2ipa tem de converter "O peixe está fresco" em `u ˈpɐjʃɨ ʃˈta ˈfɾɛʃku`.

Um teste por frase funciona para dezenas de frases. As nossas bibliotecas têm dezenas de milhares de frases em muitas línguas. A esta escala, os ficheiros de teste causam problemas:

- As linhas estão dentro de um repositório de código, por isso ninguém fora do projeto as encontra ou usa.
- Cada repositório mantém a sua própria cópia das linhas partilhadas, e as cópias divergem.
- Um resultado de sucesso ou falha por frase não mostra o efeito geral de uma alteração. A correção de uma regra pode reparar 40 frases e quebrar 3, e uma lista de 43 resultados de teste esconde esse balanço.

Por isso, tirámos as linhas dos ficheiros de teste e colocámo-las em conjuntos de dados públicos.

## Como um teste lê um conjunto de dados

Cada conjunto é um dataset no Hugging Face, com um ficheiro por língua. Um teste não lê a versão mais recente do conjunto. Lê um commit exato, pelo seu hash completo. A suite de testes do numtag guarda o hash num pequeno ficheiro JSON:

```json
{
  "repo": "TigreGotico/numtag-benchmark",
  "revision": "b8295e58588483d87fe54d588fc003d8c80cd429",
  "floors": {
    "read da cardinal gold": 1.0,
    "read bn cardinal gold": 0.968
  }
}
```

O teste descarrega essa revisão uma só vez e guarda-a numa cache. Depois avalia a biblioteca em cada grupo de linhas. Na leitura, um grupo é uma língua, um tipo de número e um nível de fonte. Na escrita de números por extenso, um grupo é uma língua, um tipo de número e a forma canónica ou variante. Cada grupo tem um limiar mínimo, e uma pontuação abaixo desse limiar faz o teste falhar.

O hash fixo torna o teste repetível. Uma alteração ao conjunto de dados não pode fazer um teste falhar sem uma alteração no repositório. Para usar uma nova versão do conjunto, um programador altera o hash, volta a medir os limiares e lê a diferença. Essa diferença é o objetivo do método. Mostra, grupo a grupo, o que as novas linhas ensinam sobre a biblioteca.

## O que contêm os quatro conjuntos

| Dataset | Linhas | Etiquetas de língua | O que é uma linha |
| :--- | ---: | ---: | :--- |
| [numtag-benchmark](https://huggingface.co/datasets/TigreGotico/numtag-benchmark) | 3510 na revisão `b8295e5` | 12 | uma frase com um número por extenso, o seu valor, tipo e posição |
| [chronologia-benchmark](https://huggingface.co/datasets/TigreGotico/chronologia-benchmark) | cerca de 96 000 | 55 | uma frase, um instante de referência e a data que ela indica, ou nenhuma data |
| [o2i-words-benchmark](https://huggingface.co/datasets/TigreGotico/o2i-words-benchmark) | 10 134 169 | 380 | uma palavra e a sua pronúncia em IPA |
| [o2i-sentences-benchmark](https://huggingface.co/datasets/TigreGotico/o2i-sentences-benchmark) | 5060 | 176 | uma frase e a sua pronúncia, com as regras que atuam entre fronteiras de palavras |

As linhas vêm de origens diferentes:

- **numtag e chronologia.** Um modelo de linguagem escreveu as frases, exceto 1049 linhas da chronologia que vêm dos testes do seu próprio corpus. As respostas não vêm de um modelo nem de um analisador. No caso das datas, a resposta é aritmética de calendário a partir de um instante de referência fixo. No caso do numtag, uma segunda passagem do modelo verificou cada frase. Algumas linhas também coincidem com as palavras de uma fonte citada, como as regras de números do CLDR, e essas linhas estão marcadas como `gold`.
- **orthography2ipa.** Cada linha vem de uma fonte identificada, e a coluna `tier` indica a classe dessa fonte. As classes vão das pronúncias publicadas por fonólogos e dialetólogos, passando por léxicos e pelo Wiktionary, até às linhas corrigidas por um modelo e, por fim, à saída automática. O conjunto de frases tem 874 linhas de especialistas e 4186 linhas corrigidas por um modelo.

## O que não são

Estes quatro conjuntos de dados são **conjuntos de regressão**. Não são benchmarks de exatidão.

As nossas bibliotecas são ajustadas com base nestas linhas. Uma regra é escrita porque uma linha falhou, e depois a linha passa. Uma pontuação num conjunto que moldou a biblioteca diz quão bem a biblioteca se ajusta ao conjunto. Não diz quão bem a biblioteca lê texto que nunca viu. As frases escritas por modelos são também mais limpas e mais regulares do que o texto real.

Por isso, cada ficha de dataset começa com esse aviso, e usamos os conjuntos para uma só tarefa: ver o que uma alteração faz entre duas versões. Para afirmações de exatidão, usamos dados que as bibliotecas nunca viram, como os casos de teste de normalização de texto do NeMo ou o conjunto de traduções NTREX.

Os conjuntos do orthography2ipa trazem mais uma ferramenta para uma utilização honesta. A coluna `tuned_on` marca as linhas com que as regras foram ajustadas, e a coluna `split` coloca essas linhas em `dev`. Calibre um limiar em `dev`, meça em `test` e dê a cada nível a sua própria pontuação.

## O que pode fazer com eles

Carregue uma língua com a biblioteca `datasets`:

```python
from datasets import load_dataset

rows = load_dataset("TigreGotico/o2i-sentences-benchmark", "pt-PT-x-porto", split="test")
print(rows[1]["text"], rows[1]["ipa"])
```

```
Viva a vida vivida ˈbibɐ ɐ ˈbidɐ biˈbidɐ
```

As linhas do Porto mostram a fusão de /v/ e /b/ no norte de Portugal, uma das 38 variedades do português no conjunto de frases.

Algumas utilizações:

- **Testar a sua própria biblioteca.** Fixe uma revisão, avalie o seu analisador ou fonemizador por grupo e veja o efeito de cada alteração.
- **Comparar dialetos.** Os conjuntos o2i têm configurações separadas para variedades regionais, como 55 variedades do espanhol nas Américas e em Espanha.
- **Encontrar os nossos erros.** Uma linha em que a biblioteca falha revela um defeito. Uma linha que está ela própria errada revela um defeito nos dados. Ambos são relatórios úteis.

O numtag-benchmark e o chronologia-benchmark estão sob a licença Apache-2.0. Os conjuntos o2i indicam a licença por linha, na coluna `licence`. Algumas linhas do conjunto de palavras têm uma licença não comercial: filtre por essa coluna quando precisar de direitos comerciais.

Experimente no navegador: [numtag](https://huggingface.co/spaces/TigreGotico/numtag), [chronologia](https://huggingface.co/spaces/TigreGotico/chronologia), [orthography2ipa](https://huggingface.co/spaces/TigreGotico/orthography2ipa).
