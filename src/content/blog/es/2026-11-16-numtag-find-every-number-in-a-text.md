---
title: "numtag: por qué “Duas Dúzias” es 24, no 2"
description: "Los números se esconden en el texto como cifras, palabras, ordinales, fracciones y mezclas como '2 milhões e meio'. numtag encuentra todos, da su valor exacto como cadena, su tipo y su posición, y vuelve a escribir los valores con palabras. Por qué existe, cómo funciona y qué se puede hacer con él."
date: 2026-11-16
lang: es
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "numtag"
  - "NLP"
  - "numbers"
  - "OVOS"
  - "TTS"
draft: false
---

Un número en un texto rara vez es solo dígitos:

| Texto | Valor |
| :--- | :--- |
| o vigésimo terceiro lugar («vigésimo tercer puesto») | 23.º |
| tenho duas dúzias de ovos («tengo dos docenas de huevos») | 24 |
| dreihundertzweiundvierzig Bücher | 342 |
| un milione e duecentomila | 1 200 000 |
| 2 milhões e meio | 2 500 000 |

Un asistente de voz debe leer estos números en las órdenes. Un sintetizador de voz
debe decirlos en voz alta. Un script que extrae datos debe encontrarlos en los
documentos. Cada tarea necesita el valor exacto, y la mayoría necesita saber dónde
está el número dentro del texto.

## Un billón no siempre es un billón

Una noticia de Lisboa dice "um bilião de euros". Una de São Paulo dice "um bilhão de
reais". Las dos palabras parecen la misma, y ambas se parecen al inglés "billion". No
son el mismo número:

| Texto | Idioma | Valor |
| :--- | :--- | ---: |
| one billion dollars | en | 1 000 000 000 |
| um bilhão de reais | pt-BR | 1 000 000 000 |
| um bilião de euros | pt-PT | 1 000 000 000 000 |
| un milliard d'euros | fr-FR | 1 000 000 000 |
| un billion | fr-FR | 1 000 000 000 000 |
| eine Billion | de-DE | 1 000 000 000 000 |

El inglés y el portugués de Brasil usan la **escala corta**: cada palabra nueva
(billion, trillion) vale mil veces la anterior. El portugués europeo, el francés y el
alemán usan la **escala larga**: cada palabra nueva vale un *millón* de veces la
anterior, y los pasos intermedios tienen nombre propio (milliard, Milliarde) o se
expresan con una frase ("mil milhões"). Un traductor que asigne "bilião" a "billion"
comete un error de un factor de 1000.

numtag lee la palabra con la escala de la etiqueta de idioma que le das, y escribe
los valores de la misma manera:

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

Portugal y Brasil muestran el problema dentro de un mismo idioma. No solo cuentan de
forma distinta los números grandes, también escriben de forma distinta los pequeños:

| Valor | pt-PT | pt-BR |
| ---: | :--- | :--- |
| 14 | catorze | quatorze |
| 16 | dezasseis | dezesseis |
| 19 | dezanove | dezenove |
| 10^9 | mil milhões | um bilhão |
| 10^12 | um bilião | um trilhão |
| 10^30 | um quintilião | um nonilhão |

El lector acepta todas las grafías de ambas variedades: "dezesseis" en un texto
europeo sigue siendo 16. El escritor da la forma de la variedad que se le pide. Una
voz brasileña dice "dezesseis" y una voz europea dice "dezasseis".

La diferencia crece con el tamaño del número. 10^30 es «one nonillion» en inglés y
«um quintilião» en portugués europeo. Como numtag guarda los valores como cadenas de
dígitos, no tiene límite superior: 10^39 en ruso es "дуодециллион".

## Por qué escribimos el nuestro

El diseño habitual tiene un módulo por idioma, con su propio lector y su propio
escritor, y devuelve un `int` o un `float`. Ese diseño tiene tres límites:

- **Cada idioma tenía sus propios errores.** La misma idea se escribía de nuevo en
  cada idioma, así que una corrección en portugués no servía de nada para el italiano.
- **Un valor por texto.** Devolvía un número para todo el texto, sin posición. "Pon un
  temporizador de 5 minutos y llama a mamá a las 6" contiene dos números.
- **Floats binarios.** Un float no puede guardar 0,1 de forma exacta, así que 0,1 +
  0,2 es 0,30000000000000004, y un escritor lee ese error en voz alta. Además, un
  float conserva solo unos 16 dígitos significativos.

[**numtag**](https://github.com/TigreGotico/numtag) parte de un diseño distinto.

```bash
uv pip install --prerelease=allow numtag
```

## Cada número, con su lugar en el texto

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

Cada mención tiene su texto, su intervalo de caracteres, su valor, su tipo (cardinal,
ordinal o fracción), su forma (dígitos o palabras) y una confianza. "2 milhões e
meio" mezcla dígitos y palabras, y sigue siendo un solo número. Todas las salidas
son de numtag 0.50.0a1.

El intervalo importa. [chronologia](https://github.com/TigreGotico/chronologia), el
lector de fechas, lo usa para encontrar los números dentro de "daqui a duas semanas"
o "vinte e sete de novembro". [text2spoken](https://github.com/TigreGotico/text2spoken)
llama a `spell` para decir cada número con palabras.

## Los valores son cadenas

numtag da cada valor como una cadena de dígitos: `"1200000"`, `"0.25"`, `"3/4"`.
Nunca convierte a float, así que no entra ningún redondeo binario. Una cadena
tampoco tiene techo.

```python
from numtag import spell

spell("0.3", "en")[0].text            # 'zero point three'
spell("1" + "0" * 30, "pt-PT")[0].text  # 'um quintilião'
spell("1" + "0" * 39, "ru")[0].text     # 'дуодециллион'
```

Si quien llama necesita un número, convierte la cadena por su cuenta: `int(m.value)`
o `Decimal(m.value)`. Esa decisión es de quien llama, no del analizador.

## La ambigüedad es real

Los números se esconden en palabras corrientes. En portugués, "segundo" es "second"
(segundo, en el orden), pero también es "según":

```python
tag_numbers("segundo o jornal choveu", "pt-PT")
# []    "according to the newspaper, it rained"
```

Aquí numtag no devuelve nada, y esa es la respuesta correcta. Un lector de números
que ve un número en cada "segundo" rompe todas las frases que citan una fuente.

Algunas reglas parecían correctas y se descartaron antes de integrarse. Una regla
convertía "só um" («solo uno») en un 1 seguro. Entonces "É só um exemplo" («es solo un
ejemplo») pasaba a ser un 1 cierto, así que se quitó la regla. Una regla del cabilio
para fracciones ("N seg M") también leía "uno de los tres" como una fracción, y
también se quitó. Ambos casos tienen ahora pruebas que deben seguir dando negativo.

## El idioma son datos

En numtag, cada idioma es un léxico JSON: sus palabras de número, sus palabras de
escala, sus ordinales y sus fracciones. Un solo motor los lee todos, y un solo
escritor los dice. Ningún idioma tiene código Python propio.

Cada forma de un léxico cita una fuente: una gramática, un diccionario o un hablante
nativo. Una forma que solo sigue un patrón, sin una fuente que lo demuestre, se marca
como SILVER. El lector acepta todas las grafías que escribe la gente. El escritor da
primero la grafía estándar y después las variantes. El cabilio muestra por qué
importan ambas cosas. Un hablante nativo escribe 100 como "mya". El diccionario de
Dallet de 1982 lo escribe "meyya". numtag lee las dos, escribe "mya" y lista "meyya"
como variante.

### Lo que no hicimos

- **Probar contra num2words o babel.** Otra biblioteca puede equivocarse de la misma
  manera. Las pruebas comparan con filas citadas, no con otro código.

## Frente a otras bibliotecas de números

¿Cómo se compara numtag con los paquetes de números que ya se usan? Lo probamos
contra [text2num](https://pypi.org/project/text2num/) 3.1.0 y
[number-parser](https://pypi.org/project/number-parser/) 0.3.2 con 3510 frases en 12
idiomas, unas 300 por idioma. Un modelo escribió cada frase en torno a un número
(cardinales, ordinales, decimales y fracciones), y un segundo modelo la revisó. Es un
conjunto de regresión, no datos reservados.

Los paquetes hacen trabajos distintos, así que comparamos cosas equivalentes:

| Paquete | Entrada | Salida | Posiciones |
| :--- | :--- | :--- | :--- |
| numtag `tag_numbers` | una frase | cada número, con su tipo | sí |
| text2num `text2num` | solo las palabras del número | un valor | no |
| text2num `alpha2digit` | una frase | la frase, con cifras | no |
| number-parser `parse` | una frase | la frase, con cifras | no |

La prueba da a cada paquete la frase entera y comprueba el valor que encuentra:

<picture>
  <source srcset="/blog/numtag/thirdparty-sentence-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/numtag/thirdparty-sentence-light.svg" alt="Gráfico de barras con la proporción de frases leídas correctamente por idioma. numtag: pt-PT 0,97, pt-BR 0,98, es-CO 0,95, fr 0,94, it 0,93, de 0,98, nl 0,89, da 1,00, hi 0,86, kab 0,60, bn 0,47, mwr 0,73. text2num: de 0,76 a 0,85 en los ocho idiomas europeos, sin soporte para hi, kab, bn y mwr. number-parser: es-CO 0,34, hi 0,37." width="900" loading="lazy">
</picture>

numtag lee del 93 al 100 % de las frases en siete idiomas europeos, y el 89 % en
neerlandés. text2num lee del 76 al 85 % en los mismos idiomas. number-parser admite
dos de los doce idiomas, y lee cerca de un tercio de las frases. En cabilio, bengalí
y marwari, numtag es el único paquete que las lee. Sus idiomas más débiles son el
bengalí (0,47) y el cabilio (0,60).

Solo numtag da la posición de cada número. Los otros paquetes reescriben la frase con
cifras, así que quien llama debe volver a encontrar el número.

La prueba de escalas muestra la diferencia con más claridad:

| Texto | Valor correcto | numtag | text2num |
| :--- | ---: | :--- | :--- |
| um bilião (pt-PT) | 10^12 | 10^12 | 10^9, incorrecto |
| um bilhão (pt-BR) | 10^9 | 10^9 | 10^9 |
| un billion (fr) | 10^12 | 10^12 | error |
| eine Milliarde (de) | 10^9 | 10^9 | error |
| eine Billion (de) | 10^12 | 10^12 | error |

numtag lee correctamente los 27 casos de escala y de grafía, y también los escribe
correctamente. Para escribir, [num2words](https://pypi.org/project/num2words/) también
acierta en todos los casos que admite.

Tiene un coste. numtag tarda unos 2,1 ms por frase en un núcleo de portátil, y
text2num unos 0,02 ms. numtag busca todos los tipos de número con su posición y su
tipo, y lee idiomas que los otros no admiten. Para una orden de voz o un documento,
2 ms es poco. Para un lote de millones de frases solo en inglés o en francés,
text2num es más rápido.

### Frente a la biblioteca estándar

Python lee cadenas de dígitos con `float` y `Decimal`. Un float es binario, así que
no puede guardar de forma exacta la mayoría de los valores decimales:

| Entrada | float | valor de numtag |
| :--- | :--- | :--- |
| "zero vírgula um", y luego sumar 0,2 | `0.1 + 0.2` = 0.30000000000000004 | "0.1", exacto |
| 2,675, redondeado a 2 decimales | `round(2.675, 2)` = 2.67 | "2.675", exacto |
| un número con 17 dígitos significativos | se pierde el dígito 17 | se conservan los 17 dígitos |
| un nonillón (10^30) | `int(float(10**30))` = 1000000000000000019884624838656 | "1" seguido de 30 ceros |
| 10^309 | `float("1e309")` = inf | una cadena de dígitos, sin límite |

`Decimal` también es exacto, pero solo lee dígitos. No puede leer "dois milhões e
meio".

## Qué se puede hacer con él

- **Leer órdenes.** Un asistente de voz lee "pon un temporizador de veinte minutos"
  con `tag_numbers`, y obtiene el valor y su lugar en la orden.
- **Decir números.** Las skills de alertas, de conteo y de diagnóstico llaman
  directamente a `spell`. text2spoken usa `spell` para decir los números.
- **Leer fechas.** chronologia encuentra los números de las fechas con `tag_numbers`.
- **Extraer datos.** Saca todas las cantidades de un documento, con su posición y un
  valor exacto. Los precios, los recuentos y los porcentajes conservan todos sus
  dígitos.
- **Limpiar transcripciones.** Convierte "twenty-one" y "21" en el mismo valor antes
  de comparar dos transcripciones.

## Dónde falla

El lector cubre más idiomas que el escritor: `spell` escribe 29 léxicos (24 idiomas).
Las fracciones con nombre del hindi todavía no se leen. ढाई सौ («doscientos
cincuenta», literalmente «dos y medio cien») no devuelve nada.

## Pruébalo

El [Space de numtag](https://huggingface.co/spaces/TigreGotico/numtag) funciona en tu
navegador. Instala la alfa más reciente desde PyPI y ofrece frases de ejemplo para
unos 50 idiomas.
