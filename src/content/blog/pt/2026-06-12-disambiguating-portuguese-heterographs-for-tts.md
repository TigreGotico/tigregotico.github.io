---
title: "Dizer Bem: Desambiguar Heterófonos do Português para TTS"
description: "Muitas palavras portuguesas, em Portugal e no Brasil, têm uma grafia e duas pronúncias, e o significado escolhe a vogal. Uma vogal errada faz uma voz de TTS dizer outra palavra. O bifonia escolhe o significado e escreve um acento que diz a qualquer fonemizador que vogal ler. Com os acentos, três fonemizadores leem bem a vogal tónica em 92 a 96% das frases de teste."
date: 2026-06-12
lang: pt
updated: 2026-12-01
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Datasets"
  - "Portuguese"
  - "TTS"
  - "Grapheme-to-Phoneme"
  - "NLP"
  - "Accessibility"
  - "FOSS"
draft: false
---

## Dizer Bem: Desambiguar Heterófonos do Português para TTS

Quando uma voz de síntese lê "Tenho sede", quem ouve espera *vontade de beber*. Mas a mesma grafia, `sede`, também quer dizer *sede de uma empresa*, e as duas palavras têm vogais diferentes. Com a vogal errada, a voz não soa apenas estranha. Diz outra palavra. Para quem usa TTS para ler o ecrã, é a diferença entre uma fala clara e a confusão.

Este é um problema do front end. A etapa de grafema para fonema decide que sons recebe cada palavra, antes de um vocoder neural fazer o áudio. Um vocoder melhor não resolve isto. Se o front end escolhe a pronúncia errada, a voz diz a palavra errada com toda a clareza.

### Homógrafos heterófonos: uma grafia, dois sons, dois significados

O português, em Portugal e no Brasil, tem muitas palavras com uma grafia e duas pronúncias. A diferença é uma vogal *aberta* ou *fechada*, e é o **significado** que a escolhe, não só a gramática. Alguns exemplos:

| Palavra | Significado | Forma acentuada | Vogal |
| :--- | :--- | :--- | :--- |
| `sede` | *vontade de beber* | **sêde** | e fechado, `ˈsedɨ` |
| `sede` | *sede de uma empresa* | **séde** | e aberto, `ˈsɛdɨ` |
| `forma` | *molde de bolo* | **fôrma** | o fechado, `ˈfoɾmɐ` |
| `forma` | *feitio, maneira* | **fórma** | o aberto, `ˈfɔɾmɐ` |
| `molho` | *tempero, como molho de tomate* | **môlho** | o fechado, `ˈmoʎu` |
| `molho` | *conjunto, como um molho de chaves* | **mólho** | o aberto, `ˈmɔʎu` |
| `colher` | *apanhar* (verbo) | **colhêr** | e fechado, `kuˈʎeɾ` |
| `colher` | *talher* (nome) | **colhér** | e aberto, `kuˈʎɛɾ` |

O acento circunflexo (ê, ô) marca uma vogal fechada, e o acento agudo (é, ó) marca uma vogal aberta. Os dois significados de `sede`, `forma` e `molho` são nomes.

Um front end de TTS simples dá uma só pronúncia a cada grafia. Lê *vontade de beber* com a vogal de *sede de uma empresa* todas as vezes, e quem ouve ouve a palavra errada.

### Porque a classe gramatical não chega

Um etiquetador morfossintático separa `colher` nome de `colher` verbo. Mas não separa dois significados com a mesma classe gramatical. Os dois sentidos de `sede` são nomes, e por isso o etiquetador dá a mesma etiqueta aos dois. O mesmo acontece com `forma` e `molho`. A pronúncia segue o significado, e por isso o front end tem de escolher o significado.

### O que faz o bifonia

O [bifonia](https://github.com/TigreGotico/bifonia) é uma pequena biblioteca Python. Lê a frase, escolhe o significado de cada homógrafo com regras e escreve o acento que esse significado pede:

```python
from bifonia import add_extra_diacritics

add_extra_diacritics("Depois da corrida tinha tanta sede.", "pt-PT")
# 'Depois da corrida tinha tanta sêde.'
add_extra_diacritics("A sede da empresa fica em Lisboa.", "pt-PT")
# 'A séde da empresa fica em Lisboa.'
add_extra_diacritics("O molho de tomate.", "pt-PT")
# 'O môlho de tomate.'
add_extra_diacritics("Dá-me uma colher.", "pt-PT")
# 'Dá-me uma colhér.'
```

O acento é o resultado. *sêde* e *séde* têm cada uma uma só pronúncia, e assim um fonemizador que lê os acentos normais do português lê a vogal certa. O bifonia não substitui o fonemizador. Vai à frente de qualquer fonemizador.

O bifonia também funciona para o português do Brasil. Na maior parte das suas 162 palavras, o Brasil mantém o mesmo contraste na mesma vogal. Onde o Brasil é diferente, `lang="pt-BR"` aplica os acentos brasileiros. Por exemplo, no português do Brasil *soma* tem vogal fechada nos dois significados:

```python
add_extra_diacritics("Ele soma os números.", "pt-PT")
# 'Ele sóma os números.'
add_extra_diacritics("Ele soma os números.", "pt-BR")
# 'Ele sôma os números.'
```

### Os dados

Dois datasets no Hugging Face testam o bifonia. Cada linha indica a palavra, o significado e a pronúncia desse significado. Agentes de modelos de linguagem escreveram as etiquetas, e nenhuma pessoa as etiquetou à mão:

- [`bifonia-pt-homographs-gold`](https://huggingface.co/datasets/TigreGotico/bifonia-pt-homographs-gold): 2.233 frases para 40 palavras. Cada significado de uma palavra tem um número de frases parecido.
- [`bifonia-pt-homographs-wild`](https://huggingface.co/datasets/TigreGotico/bifonia-pt-homographs-wild): 7.628 frases reais para 135 palavras. As pontuações na secção *O que os acentos mudam* mais abaixo vêm de uma versão anterior deste conjunto, com 6.640 frases.

Um terceiro conjunto, [`bifonia-pt-homographs`](https://huggingface.co/datasets/TigreGotico/bifonia-pt-homographs), tem 193.481 frases etiquetadas para 159 palavras, para quem quiser treinar o seu próprio modelo.

Estes são **conjuntos de regressão**. O bifonia usa regras, e nenhum modelo treinado faz as suas escolhas. Mas afinámos as regras nestas frases enquanto construíamos os conjuntos. Por isso, os conjuntos são em grande parte circulares: um resultado alto mostra que as regras se ajustam a estas frases. Os conjuntos mostram o efeito de uma mudança nas regras. Não medem quão bem o bifonia lê outro texto.

### O que os acentos mudam

O benchmark dá cada frase a três fonemizadores duas vezes: uma vez como está escrita e outra com os acentos do bifonia. Em cada frase, compara a vogal tónica do homógrafo com a pronúncia do significado etiquetado. O benchmark lê as frases como português europeu. As versões são bifonia 0.8.3a1, orthography2ipa 7.140.4a2, espeak-ng 1.52.0 e epitran 1.35.3.

<picture>
  <source srcset="/blog/bifonia/accuracy-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/bifonia/accuracy-light.svg" alt="Gráfico de barras da percentagem de frases em que o fonemizador lê bem a vogal tónica do homógrafo, sem e com os acentos do bifonia. Conjunto gold: orthography2ipa 0,50 para 0,96, espeak-ng 0,77 para 0,96, epitran 0,62 para 0,94. Conjunto wild: orthography2ipa 0,38 para 0,95, espeak-ng 0,64 para 0,94, epitran 0,61 para 0,92." width="900" loading="lazy">
</picture>

| Conjunto | Fonemizador | Sem bifonia | Com bifonia |
| :--- | :--- | ---: | ---: |
| gold | orthography2ipa | 49,7% | **96,4%** |
| gold | espeak-ng | 77,1% | **96,4%** |
| gold | epitran | 61,8% | **93,6%** |
| wild | orthography2ipa | 38,3% | **95,4%** |
| wild | espeak-ng | 64,5% | **93,6%** |
| wild | epitran | 60,5% | **92,3%** |

Sem os acentos, cada fonemizador lê uma só vogal para cada grafia, e erra num dos significados. Com os acentos, o orthography2ipa e o espeak-ng leem bem as vogais acentuadas. O epitran lê bem ó e ô, mas lê é como vogal fechada, e por isso parte dos seus erros em `sede` e `colher` vêm do epitran e não dos acentos. Os restantes erros vêm de acentos errados e de palavras que um fonemizador lê mal mesmo com o acento.

Estes números são dentro da amostra: as regras foram afinadas nas mesmas frases. O ganho de "sem" para "com" mostra que os acentos ajudam cada fonemizador. Não mede quão bem o bifonia lê texto em que não foi afinado.

No conjunto wild, o significado que o bifonia escolhe está certo em 91,9% das frases. Escolher sempre o significado mais frequente de cada palavra dá 52,7%. Os dois números vêm do script `scripts/benchmark_ood.py` do repositório do bifonia.

### Porque importa

A pronúncia certa é um requisito de base. Os leitores de ecrã e os assistentes de voz são a forma como pessoas cegas e quem só usa a voz leem texto. Um front end que diz mal palavras comuns torna cada frase menos clara. Quando o front end escolhe o significado certo, a voz diz o que o texto quer dizer.

O bifonia é pequeno, rápido e aberto. Não precisa de GPU, de descarregar modelos nem de rede, e funciona à frente de qualquer fonemizador de português.

### Experimente

Instale a biblioteca com `pip install --pre bifonia`, ou use a [demo do bifonia](https://huggingface.co/spaces/TigreGotico/bifonia) no navegador. O código está no [GitHub](https://github.com/TigreGotico/bifonia). O bifonia é uma parte do trabalho de fonética do português em **[NLP Clássico para Português](/blog/2026-02-28-classical-nlp-for-portuguese-syllables-and-phonemes)** e na **[pilha de grafema para IPA para mais de 350 línguas](/blog/2026-01-15-grapheme-to-ipa-for-350-languages)**.
