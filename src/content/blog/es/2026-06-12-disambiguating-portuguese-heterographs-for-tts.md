---
title: "Decirlo bien: desambiguar los heterófonos del portugués para TTS"
description: "Muchas palabras portuguesas, en Portugal y en Brasil, tienen una sola grafía y dos pronunciaciones, y el significado elige la vocal. Una vocal incorrecta hace que una voz TTS diga otra palabra. bifonia elige el significado y escribe una tilde que indica a cualquier fonemizador qué vocal debe leer. Con las tildes, tres fonemizadores leen bien la vocal tónica en el 92 al 96 % de las frases de prueba."
date: 2026-06-12
lang: es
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

## Decirlo bien: desambiguar los heterófonos del portugués para TTS

Cuando una voz de texto a voz lee "Tenho sede", un oyente portugués espera oír *sed*. Pero la misma grafía, `sede`, también puede significar *sede (oficina central)*, y las dos palabras tienen vocales diferentes. Con la vocal incorrecta, la voz no solo suena extraña. Dice otra palabra. Para una persona que usa TTS para leer la pantalla, esa es la diferencia entre un habla clara y la confusión.

Es un problema del front-end. La etapa de grafema a fonema decide qué sonidos recibe una palabra, antes de que un vocoder neuronal produzca el audio. Un vocoder mejor no lo puede corregir. Si el front-end elige la pronunciación incorrecta, la voz dice la palabra incorrecta con claridad.

### Homógrafos heterófonos: una grafía, dos sonidos, dos significados

El portugués, en Portugal y en Brasil, tiene muchas palabras con una sola grafía y dos pronunciaciones. La diferencia es una vocal *abierta* o una vocal *cerrada*, y la elige el **significado**, no solo la gramática. Algunos ejemplos:

| Palabra | Significado | Forma marcada | Vocal |
| :--- | :--- | :--- | :--- |
| `sede` | *sed* | **sêde** | e cerrada, `ˈsedɨ` |
| `sede` | *sede, oficina central* | **séde** | e abierta, `ˈsɛdɨ` |
| `forma` | *molde, molde para hornear* | **fôrma** | o cerrada, `ˈfoɾmɐ` |
| `forma` | *forma, manera* | **fórma** | o abierta, `ˈfɔɾmɐ` |
| `molho` | *salsa* | **môlho** | o cerrada, `ˈmoʎu` |
| `molho` | *manojo* | **mólho** | o abierta, `ˈmɔʎu` |
| `colher` | *recoger* (un verbo) | **colhêr** | e cerrada, `kuˈʎeɾ` |
| `colher` | *cuchara* (un sustantivo) | **colhér** | e abierta, `kuˈʎɛɾ` |

El acento circunflejo (ê, ô) marca una vocal cerrada, y el acento agudo (é, ó) marca una vocal abierta. Los dos significados de `sede`, `forma` y `molho` son sustantivos.

Un front-end TTS simple da una sola pronunciación a cada grafía. Lee *sed* con la vocal de *oficina central* cada vez, y el oyente oye la palabra incorrecta.

### Por qué la categoría gramatical no es suficiente

Un etiquetador de categorías gramaticales separa `colher` sustantivo de `colher` verbo. Pero no puede separar dos significados con la misma categoría. *Sed* y *oficina central* son sustantivos, así que el etiquetador da la misma etiqueta a los dos. El mismo problema ocurre con `forma` y `molho`. La pronunciación sigue al significado, así que el front-end debe elegir el significado.

### Qué hace bifonia

[bifonia](https://github.com/TigreGotico/bifonia) es una pequeña biblioteca de Python. Lee la frase, elige con reglas el significado de cada homógrafo y escribe el acento que ese significado necesita:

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

El acento es la salida. *sêde* y *séde* tienen cada una una sola pronunciación, así que un fonemizador que lee los acentos estándar del portugués lee ahora la vocal correcta. bifonia no sustituye al fonemizador. Se coloca delante de cualquier fonemizador.

bifonia también funciona para el portugués de Brasil. En la mayoría de sus 162 palabras, Brasil mantiene el mismo contraste en la misma vocal. Donde Brasil difiere, `lang="pt-BR"` aplica los acentos brasileños. Por ejemplo, el portugués de Brasil tiene una vocal cerrada en *soma* para los dos significados:

```python
add_extra_diacritics("Ele soma os números.", "pt-PT")
# 'Ele sóma os números.'
add_extra_diacritics("Ele soma os números.", "pt-BR")
# 'Ele sôma os números.'
```

### Los datos

Dos conjuntos de datos en Hugging Face prueban bifonia. Cada fila etiqueta la palabra, su significado y la pronunciación de ese significado. Agentes de modelos de lenguaje escribieron las etiquetas, y ninguna persona las etiquetó a mano:

- [`bifonia-pt-homographs-gold`](https://huggingface.co/datasets/TigreGotico/bifonia-pt-homographs-gold): 2233 frases para 40 palabras. Cada significado de una palabra tiene un número similar de frases.
- [`bifonia-pt-homographs-wild`](https://huggingface.co/datasets/TigreGotico/bifonia-pt-homographs-wild): 7628 frases reales para 135 palabras. Las puntuaciones de la sección *Qué cambian los acentos* que aparece más abajo provienen de una versión anterior de este conjunto, con 6640 frases.

Un tercer conjunto, [`bifonia-pt-homographs`](https://huggingface.co/datasets/TigreGotico/bifonia-pt-homographs), contiene 193 481 frases etiquetadas para 159 palabras, para quien quiera entrenar su propio modelo.

Son **conjuntos de regresión**. bifonia usa reglas, y ningún modelo entrenado toma sus decisiones. Pero ajustamos las reglas con estas frases mientras construíamos los conjuntos. Así que los conjuntos son en su mayor parte circulares: una puntuación alta muestra que las reglas se ajustan a estas frases. Los conjuntos muestran cómo un cambio en las reglas afecta a los resultados. No miden cómo lee bifonia otros textos.

### Qué cambian los acentos

La prueba da cada frase a tres fonemizadores dos veces: una vez tal como está escrita y otra con los acentos de bifonia. Para cada frase, compara la vocal tónica del homógrafo con la pronunciación del significado etiquetado. La prueba lee las frases como portugués europeo. Las versiones son bifonia 0.8.3a1, orthography2ipa 7.140.4a2, espeak-ng 1.52.0 y epitran 1.35.3.

<picture>
  <source srcset="/blog/bifonia/accuracy-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/bifonia/accuracy-light.svg" alt="Gráfico de barras de la proporción de frases en las que el fonemizador lee bien la vocal tónica del homógrafo, sin y con los acentos de bifonia. Conjunto gold: orthography2ipa de 0,50 a 0,96, espeak-ng de 0,77 a 0,96, epitran de 0,62 a 0,94. Conjunto wild: orthography2ipa de 0,38 a 0,95, espeak-ng de 0,64 a 0,94, epitran de 0,61 a 0,92." width="900" loading="lazy">
</picture>

| Conjunto | Fonemizador | Sin bifonia | Con bifonia |
| :--- | :--- | ---: | ---: |
| gold | orthography2ipa | 49,7 % | **96,4 %** |
| gold | espeak-ng | 77,1 % | **96,4 %** |
| gold | epitran | 61,8 % | **93,6 %** |
| wild | orthography2ipa | 38,3 % | **95,4 %** |
| wild | espeak-ng | 64,5 % | **93,6 %** |
| wild | epitran | 60,5 % | **92,3 %** |

Sin los acentos, cada fonemizador lee una sola vocal para cada grafía, así que se equivoca en uno de los significados. Con los acentos, orthography2ipa y espeak-ng leen bien las vocales acentuadas. epitran lee bien ó y ô, pero lee é como vocal cerrada, así que algunos de sus errores en `sede` y `colher` vienen de epitran y no de los acentos. Los errores restantes vienen de acentos incorrectos y de palabras que un fonemizador lee mal incluso con el acento.

Son cifras dentro de la muestra: las reglas se ajustaron con las mismas frases. La mejora de "sin" a "con" muestra que los acentos ayudan a cada fonemizador. No mide cómo lee bifonia textos con los que no se ajustó.

En el conjunto wild, el significado que elige bifonia es correcto en el 91,9 % de las frases. Si siempre se elige el significado más frecuente de cada palabra, se obtiene un 52,7 %. Las dos cifras vienen del script `scripts/benchmark_ood.py` del repositorio de bifonia.

### Por qué importa

Una pronunciación correcta es un requisito básico. Los lectores de pantalla y los asistentes de voz son la forma en que los usuarios ciegos y los usuarios que solo usan la voz leen el texto. Un front-end que pronuncia mal palabras comunes hace que cada frase sea menos clara. Cuando el front-end elige el significado correcto, la voz dice lo que el texto significa.

bifonia es pequeña, rápida y abierta. No necesita GPU, ni descargar un modelo, ni acceso a la red, y funciona delante de cualquier fonemizador del portugués.

### Pruébala

Instala la biblioteca con `pip install --pre bifonia`, o usa la [demo de bifonia](https://huggingface.co/spaces/TigreGotico/bifonia) en tu navegador. El código fuente está en [GitHub](https://github.com/TigreGotico/bifonia). bifonia es una parte del trabajo de fonética portuguesa de **[PLN clásico para el portugués](/blog/2026-02-28-classical-nlp-for-portuguese-syllables-and-phonemes)** y de la **[pila de grafema a IPA para más de 350 idiomas](/blog/2026-01-15-grapheme-to-ipa-for-350-languages)**.
