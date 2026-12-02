---
title: "text2spoken: por qué una voz dice «pound three point five zero»"
description: "Una voz de síntesis de voz lee caracteres, así que '£3.50' y '12/03/2024' suenan a disparate. text2spoken encuentra números, fechas, dinero, unidades y abreviaturas y los escribe como los dice un hablante, con el género y el caso correctos. Por qué existe, cómo funciona y dónde puedes usarlo."
date: 2026-11-22
lang: es
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "text2spoken"
  - "TTS"
  - "text normalisation"
  - "phoonnx"
  - "OVOS"
draft: false
---

Dale a una voz de síntesis de voz esta frase:

> Dr Smith paid £3.50 on 21 May.

Una persona lee «Doctor Smith paid three pounds and fifty pence on the twenty-first of
May». La voz dice otra cosa. Antes de que una voz neuronal emita un sonido, un
**fonemizador** convierte el texto en fonemas. Un fonemizador como espeak-ng lee los
caracteres que recibe, en el orden en que los recibe. Esto es lo que espeak-ng hace
con el texto sin procesar, traducido de nuevo a palabras:

> doctor Smith paid **pound three point five zero** on **twenty one** May

El símbolo de la moneda va primero porque está primero en la página. «3.50» se convierte
en un número decimal. «21 May» pierde su ordinal. Con las fechas es peor:

| Texto escrito | Lo que dice la voz sin ayuda |
| :--- | :--- |
| `12/03/2024` | "twelve slash zero three slash two thousand and twenty four" |
| `1/2 kg` | "one slash two K G" |
| `3,50 € 12/03/2024` (portugués) | "três vírgula cinquenta euro doze zero três dois mil e vinte e quatro" |

El modelo de voz puede ser perfecto y aun así decir las palabras equivocadas. El defecto
está en el texto, antes de que la voz empiece. La solución se llama **normalización de
texto**: reescribir cada forma escrita como las palabras que dice un hablante. Ese es el
trabajo de [**text2spoken**](https://github.com/TigreGotico/text2spoken). Se apoya en
las dos entradas anteriores: [numtag](/blog/2026-11-16-numtag-find-every-number-in-a-text) escribe los números con letras, y
[chronologia](/blog/2026-11-19-chronologia-dates-in-many-languages-and-calendars) escribe las fechas en un conjunto creciente de idiomas.

```bash
uv pip install --prerelease=allow "text2spoken[pt]"
```

El extra `pt` instala [tugalex](https://github.com/TigreGotico/tugalex), el léxico
portugués que da el género de cada sustantivo. Sin él, los números en portugués no
concuerdan con el sustantivo: «Comprei 2 maçãs» se convierte en «Comprei dois maçãs».

## Las mismas frases, después de text2spoken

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

En la última línea, «5km» no lleva espacio, pero sigue siendo cinco kilómetros, y «3rd»
es «third». Todas las salidas son de text2spoken 0.0.2a172.

## La parte difícil: un número no es una sola palabra

En inglés, «2» es «two» ante cualquier sustantivo. En la mayoría de los demás idiomas no.

```text
pt-PT  Comprei 2 maçãs e 1 laranja.
       Comprei duas maçãs e uma laranja.

fr-FR  Il a 21 pages et 1 minute de retard.
       Il a vingt et une pages et une minute de retard.

ru-RU  о 3 квинтиллионах книг
       о трёх квинтиллионах книг
```

«Maçã» (manzana) es femenino, así que 2 es *duas*, no *dois*. «Page» es femenino en
francés, así que 21 es *vingt et une*. En ruso, la preposición *о* («sobre») pone el
sustantivo en caso preposicional, y el número debe seguirlo: *трёх*, no *три*. Un
fonemizador que lee el dígito sin procesar se equivoca en todos estos casos.

Por eso text2spoken no convierte un número aislado. Lee la palabra que va después del
número, busca su género y su caso en el archivo del idioma, y le pide al escritor de
números la forma que concuerda con ella.

## Cómo funciona

text2spoken trabaja en dos pasos: **encontrar** y después **decir**.

1. **Encontrar.** Unos reconocedores marcan en el texto los tramos que no son palabras:
   números, fechas, horas, dinero, unidades, abreviaturas y emoji.
2. **Decir.** Un deletreador escribe cada tramo con palabras, con el género y el caso
   del sustantivo que lo acompaña.

text2spoken no contiene sus propios escritores de números ni de fechas. Los números
vienen de [numtag](https://github.com/TigreGotico/numtag), y las fechas y las horas en
portugués vienen de [chronologia](https://github.com/TigreGotico/chronologia). Las
mismas bibliotecas también *leen* números y fechas en comandos de voz. Así, una
corrección de «doze de março» en el lector es también la corrección para la voz. Cada
motor lee todas las formas que escribe la gente y dice la forma estándar.

Cada idioma es un archivo de datos: sus abreviaturas, sus unidades, el género y el caso
de sus sustantivos, y las bibliotecas que lo escriben. El conjunto de pruebas tiene más
de 4400 filas. Cada fila cita una gramática, un diccionario o una guía de estilo, o se
marca como *silver* cuando ninguna fuente enuncia la regla, para que nadie la confunda
con un hecho comprobado.

Una forma que text2spoken no sabe leer se queda como está escrita. No adivina. Por
ejemplo, `1/2` en inglés británico y la forma contada bengalí `3টি` se quedan como
están. Una palabra equivocada es peor que un carácter sin procesar, porque el oyente no
puede saber que está mal.

### Lo que no construimos

Los grandes normalizadores para voz son gramáticas FST.
[NeMo](https://github.com/NVIDIA/NeMo-text-processing) construye sus gramáticas con
Pynini, y se ejecutan en C++ mediante Sparrowhawk. Es una compilación pesada. Un
archivo de idioma con datos en Python plano es más fácil de ampliar, y la biblioteca se
instala con `uv pip` y nada más.

## Frente a los casos de prueba de NeMo

¿Cómo le va a text2spoken con las pruebas de otros? El
[procesamiento de texto de NeMo](https://github.com/NVIDIA/NeMo-text-processing) de
NVIDIA incluye casos de prueba para su normalizador: formas escritas con la forma
hablada que NeMo espera. Tomamos 1483 de ellos en 7 idiomas, de 8 clases: cardinales,
ordinales, decimales, fracciones, fechas, horas, dinero y medidas. Los casos en
portugués son brasileños.

La pequeña herramienta habitual es [num2words](https://pypi.org/project/num2words/),
con una expresión regular que encuentra los dígitos. Escribe con palabras un número
suelto y nada más. Dimos cada entrada de prueba a ambas y comparamos la salida con el
texto esperado por NeMo:

<picture>
  <source srcset="/blog/text2spoken/nemo-cases-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/text2spoken/nemo-cases-light.svg" alt="Gráfico de barras con la proporción de casos de prueba de NeMo en los que la salida coincide con el texto esperado por NeMo. text2spoken 0.0.2a187: pt-BR 0,77, fr 0,77, es 0,57, ru 0,48, de 0,43, it 0,34, en 0,33. num2words con una expresión regular de dígitos: pt-BR 0,38, fr 0,30, es 0,14, ru 0,17, de 0,14, it 0,23, en 0,09." width="850" loading="lazy">
</picture>

text2spoken acierta más casos que num2words en todos los idiomas: de dos a cuatro veces
más en seis idiomas, y 1,5 veces más en italiano. También tarda más: unos 1,2 ms por
caso frente a 0,1 ms.

Las puntuaciones parecen bajas, así que conviene leer los fallos. Muchos son una
convención distinta, en la que ambas formas son correctas:

| Entrada | NeMo espera | text2spoken escribe |
| :--- | :--- | :--- |
| `14h30` | catorze horas e trinta | quatorze horas e trinta minutos |
| `0,15` | zero vírgula um cinco | zero vírgula quinze |
| `$1,50` | un dólar cincuenta centavos | un dólar con cincuenta centavos |

En inglés, los guiones, las comas y el «and» causan la mayoría de las diferencias. Si la
prueba los ignora, la puntuación en inglés pasa de 0,33 a 0,60.

Otros fallos vienen de una regla de text2spoken: lee una forma solo cuando el contexto
deja clara la lectura. Un `2.` alemán al final de una frase es un número y un punto
final, no «zweiter». Un `100.` alemán es un ordinal solo después de una palabra como
*zum*, porque el número de una lista y el nombre del club «1. FC Köln» se ven igual. Un
`14:30` suelto puede ser un resultado o una hora, así que se queda como está escrito;
`Às 14:30` se lee «Às quatorze e trinta».

El propio normalizador de NeMo no aparece en el gráfico: su instalación no se completó
en nuestro entorno de pruebas.

## Mantener la caché honesta

Un sistema de voz guarda audio en caché. Si la frase «3,50 €» se sintetizó ayer, la
caché reproduce hoy el mismo audio. Pero si una nueva versión de numtag cambia cómo se
dice «3,50 €», el audio antiguo es incorrecto.

text2spoken da a cada idioma una **revisión**: las versiones exactas de las bibliotecas
que hay detrás. phoonnx y scriptconv ponen esta revisión en sus claves de caché.
Cuando cambia un escritor, cambia la clave, y no se usa el audio antiguo.

## Qué puedes hacer con ella

### Dar a una voz una entrada correcta

[phoonnx](https://github.com/TigreGotico/phoonnx) envía cada entrada por text2spoken
antes del fonemizador. Cuando se hizo el cambio, 8336 entradas de prueba dieron la misma
salida que el antiguo normalizador de phoonnx. Después, el antiguo normalizador quedó
obsoleto. Si entrenas o ejecutas una voz de phoonnx, text2spoken ya está delante de
ella.

### Hacer que un asistente diga bien sus respuestas

En OpenVoiceOS, una skill escribe una respuesta como «O alarme toca às 7h30». El
`ovos-dialog-normalizer-plugin` (desde la 0.1.0a1) envía cada respuesta por
text2spoken antes del TTS, de modo que el asistente dice «às sete horas e trinta
minutos».

### Limpiar datos para TTS y ASR

Para entrenar una voz, las transcripciones deben contener las palabras que dijo el
hablante. Para evaluar un reconocedor de voz, «21» y «twenty-one» deben contar como la
misma palabra. Pasa ambos lados por text2spoken y compara palabras con palabras.

### Ponerla delante de un fonemizador

El extra `normalize` de [scriptconv](https://github.com/TigreGotico/scriptconv) ejecuta
text2spoken antes de cada fonemizador, con la revisión en la clave de caché.

## Úsala

```python
from text2spoken import normalize

normalize("Comprei 2 maçãs e 1 laranja.", "pt-PT")
# 'Comprei duas maçãs e uma laranja.'
```

text2spoken tiene 19 archivos de idioma. Las reglas de cada idioma, las fuentes y las
lagunas conocidas están en la
[documentación](https://github.com/TigreGotico/text2spoken/tree/dev/docs).

Pruébalo en tu navegador: [text2spoken](https://huggingface.co/spaces/TigreGotico/text2spoken), [numtag](https://huggingface.co/spaces/TigreGotico/numtag), [chronologia](https://huggingface.co/spaces/TigreGotico/chronologia).
