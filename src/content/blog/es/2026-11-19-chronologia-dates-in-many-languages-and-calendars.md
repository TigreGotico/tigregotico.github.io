---
title: "chronologia: del «próximo viernes a las 3» a hace 66 millones de años"
description: "Un asistente de voz debe convertir 'daqui a duas semanas' o 'von Juni bis August' en un intervalo del calendario. chronologia lo hace con un solo motor, datos por idioma, 18 calendarios y fechas sin límite de año. Por qué, cómo y qué puedes construir con ella."
date: 2026-11-19
lang: es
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

Di estas cuatro frases a un asistente de voz:

- «La reunión es el dos de mayo.»
- «Daqui a duas semanas.» («Dentro de dos semanas.»)
- «Tenho uma reunião às três e meia.» («Tengo una reunión a las tres y media.»)
- «Von Juni bis August.» («De junio a agosto.»)

Cada una nombra un momento del calendario. Un asistente de voz debe encontrarlo antes de poder
crear un recordatorio, responder «¿qué día es ese?» o consultar el tiempo de ese día. Con la hora
actual en 27 de noviembre de 2026, 10:00:

| Frase | Significado |
| :--- | :--- |
| the meeting is on the second of may | 2 de mayo de 2027 |
| daqui a duas semanas | 11 de diciembre de 2026, 10:00 |
| tenho uma reunião às três e meia | hoy, 15:30 |
| von Juni bis August | del 1 de junio al 1 de septiembre de 2027 |

No son formas raras. Son lo que la gente dice cada día, en todos los idiomas.

## Un motor para todos los idiomas

La forma habitual de leer fechas es un bucle de reglas escrito a mano para cada idioma. Eso
funciona con un solo idioma. Con muchos idiomas, la misma regla se escribe de nuevo en cada
bucle, y cada copia tiene sus propios errores: una corrección en portugués no hace nada por el
alemán.

[**chronologia**](https://github.com/TigreGotico/chronologia) tiene un único motor que lee
datos de cada idioma. Una corrección en el motor arregla todos los idiomas. Los números dentro
de una fecha, como «duas» en «daqui a duas semanas», vienen de
[numtag](/blog/2026-11-16-numtag-find-every-number-in-a-text), el lector de números de la entrada anterior.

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

Todos los resultados de esta entrada son de chronologia 0.48.2a2, con ese ancla.

## Una frase nombra un tramo de tiempo

Un lector simple devuelve un instante. Pero «junio» no es un instante. Es un mes. «Las 3 de la
tarde» es un minuto. «Los años noventa» son diez años. Si un lector devuelve un instante para
«junio», quien lo llama no puede saber si se trata del primer segundo de junio o del mes entero.

chronologia devuelve un **intervalo semiabierto**, `[start, end)`. El ancho del intervalo es la
incertidumbre. «Às três e meia» tiene un minuto de ancho. «Von Juni bis August» empieza el 1 de
junio y termina el 1 de septiembre, así que contiene todo agosto. El intervalo conoce su propia
resolución por su ancho, de modo que ninguna etiqueta aparte puede contradecir el valor.

El texto que no es fecha vuelve como el **resto**. «The meeting is on the second of may» da el
intervalo y el resto «the meeting is». Una skill puede usar el resto como título del recordatorio.

## Fechas sin límite de año

El `datetime` de Python se detiene en el año 1 y el año 9999. Basta para una aplicación de
calendario, pero no para «el Jurásico» ni para «hace 66 millones de años». chronologia tiene su
propio tipo de fecha, `AstroDate`. Se comporta como un `datetime`, pero no tiene límite de año.
Usa la numeración astronómica de años, en la que el 1 a. C. es el año 0.

```python
extract_timespan("66 million years ago", "en", anchor)
# start year -65998050, end year -64998050: a span one million years wide
```

El intervalo tiene un millón de años de ancho. Cuando un intervalo es demasiado ancho para
`timedelta` (unos 2,74 millones de años), chronologia da en su lugar una `WideDuration`.

## 18 calendarios

Todos los calendarios de chronologia se convierten a través del número de día juliano, una
cuenta de días que comparten todos los calendarios. Hay 18 calendarios, entre ellos el hebreo, el
islámico (civil y Umm al-Qura), el chino, el copto, el etíope, el bahaí, el republicano francés y
la Cuenta Larga maya.

```python
from datetime import date
from chronologia import CALENDARS

CALENDARS["hebrew"].from_astro(date(2026, 11, 27))       # 5787-09-17
CALENDARS["umm_al_qura"].from_astro(date(2026, 11, 27))  # 1448-06-17

extract_timespan("the 15th of Ramadan 1446", "en", anchor)
# 2025-03-15
```

Cada intervalo lleva también una **base**: exacta, tabulada, reconstruida o predicha. Un mes
islámico que empieza cuando la gente ve la luna nueva no tiene una fecha exacta en el futuro.
chronologia lo da como un intervalo de dos días con la base `predicted`. Los idus de marzo del
44 a. C., en el calendario juliano proléptico, son el 13 de marzo en el calendario gregoriano.

## Gramática, no solo palabras

En hindi, कल significa a la vez «ayer» y «mañana». Una lista de palabras no puede decidir cuál.
Lo decide el verbo:

```python
extract_timespan("कल की दावत कैसी थी", "hi", anchor)       # 2026-11-26
extract_timespan("कल की दावत में आना ज़रूर", "hi", anchor)  # 2026-11-28
```

En la primera frase el verbo थी es una forma de pasado de होना («ser/estar»), así que कल es
ayer. En la segunda, आना es un imperativo, así que कल es mañana. Si no hay verbo, o si hay
verbos en ambos tiempos, chronologia no adivina y no devuelve ninguna fecha, porque un hablante
nativo de hindi dijo que la palabra suelta depende del contexto. Las listas de verbos de pasado
y de futuro son archivos de datos, no código.

## El idioma son datos

La mayoría de los idiomas de chronologia son un archivo JSON, listas de palabras y un conjunto de
pruebas de referencia. Unos pocos, como el hindi, tienen además un pequeño gancho de Python en el
motor para reglas que el formato de datos no puede expresar. El repositorio tiene 62 carpetas de
idioma, y no hay Python en ellas. Los números dentro de las fechas («duas semanas», «vinte e
sete») vienen de [numtag](https://github.com/TigreGotico/numtag), que lee números en muchos
idiomas.

Los casos difíciles están escritos como dictámenes. Por ejemplo, «in two hours» dicho a las 13:04
es las 15:04, y redondearlo a las 15:00 es un defecto. «Next» (próximo) significa la primera
aparición estrictamente posterior al momento actual. Un mes sin día («in March») es este mes si
estamos en él, el del año que viene si ya terminó, y en otro caso el de este año.

## Decir las fechas en voz alta

El lector tiene un escritor a su lado. Para el portugués, `chronologia.spoken` escribe una fecha
o una hora en palabras, en la norma europea o en la brasileña:

```python
from chronologia.spoken import spoken_date
spoken_date("pt-BR", day=27, month=11, year=2026, weekday=4)
# 'sexta-feira vinte e sete de novembro de dois mil e vinte e seis'
```

[text2spoken](https://github.com/TigreGotico/text2spoken) usa este escritor cuando una voz lee
una fecha en portugués.

## Frente a otras bibliotecas de fechas

Comparamos chronologia 0.55.8a1 con tres paquetes de Python que leen fechas:
[dateparser](https://pypi.org/project/dateparser/) 1.5.1,
[parsedatetime](https://pypi.org/project/parsedatetime/) 2.6 y
[dateutil](https://pypi.org/project/python-dateutil/) 4.0.0. El conjunto de pruebas tiene 15 145
frases en 12 idiomas. Cubren días de la semana, partes del día, horas, festivos, fechas de dos
partes, formas flexionadas y palabras comunes que solo parecen fechas. Un modelo escribió cada
frase y un segundo modelo la revisó. Python calculó cada fecha correcta a partir de un ancla
fija. Un modelo de lenguaje escribió las frases y chronologia está ajustada con ellas, así que
es un conjunto de regresión y no datos reservados. El conjunto favorece a chronologia.

Los paquetes no hacen el mismo trabajo:

| Paquete | Entrada | Salida | Posiciones |
| :--- | :--- | :--- | :--- |
| chronologia `extract_timespans` | una frase | cada fecha, como intervalo | sí |
| dateparser `search_dates` | una frase | cada coincidencia, como momento | solo texto |
| parsedatetime `nlp` | una frase | cada coincidencia, como momento | sí |
| dateutil `parse(fuzzy=True)` | una frase | un momento | no |

dateutil solo lee nombres ingleses de meses y días de la semana, así que la prueba no lo
ejecutó. La prueba da a cada paquete la frase entera y comprueba su primera fecha:

<picture>
  <source srcset="/blog/chronologia/thirdparty-sentence-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/chronologia/thirdparty-sentence-light.svg" alt="Gráfico de barras de la proporción de frases con la fecha leída correctamente. chronologia: pt-PT 0,98, pt-BR 0,97, es-CO 0,88, fr 0,99, it 0,92, de 0,92, nl 0,97, da 0,86, hi 0,80, bn 0,80, kab 0,60, mwr 0,49. dateparser: de 0,18 a 0,36, sin kab ni mwr. parsedatetime: de 0,11 a 0,45 en pt-PT, pt-BR, es-CO, fr, de y nl." width="900" loading="lazy">
</picture>

En los ocho idiomas europeos, chronologia lee del 86 al 99 % de las fechas, dateparser del 24 al
36 % y parsedatetime del 11 al 45 %. En hindi y bengalí, chronologia lee el 80 % y dateparser el
25 % y el 18 %. Para el cabilio y el marwari, chronologia es el único paquete. Lee el 60 % de las
frases en cabilio y el 49 % de las frases en marwari.

El otro lado también importa: un lector de fechas no debe encontrar fechas donde no las hay.
«Verão» significa «verano», pero en «eles verão o filme» es un verbo: «ellos verán». Un número
suelto casi nunca es un día.

<picture>
  <source srcset="/blog/chronologia/thirdparty-false-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/chronologia/thirdparty-false-light.svg" alt="Gráfico de barras de la proporción de frases sin fecha en las que un paquete da una fecha; cuanto menos, mejor. chronologia: pt-PT 0,05, pt-BR 0,03, es-CO 0,30, fr 0,28, it 0,03, de 0,02, nl 0,06, da 0,15, hi 0,05, bn 0,01, kab 0,03, mwr 0,02. dateparser: pt-PT 0,14, pt-BR 0,08, es-CO 0,56, fr 0,60, it 0,00, de 0,69, nl 0,16, da 0,47, hi 0,39, bn 0,24. parsedatetime: pt-PT 0,08, pt-BR 0,03, es-CO 0,26, fr 0,29, de 0,42, nl 0,28." width="900" loading="lazy">
</picture>

Aquí chronologia da menos fechas falsas en la mayoría de los idiomas, pero no en todos. En
italiano da un 3 % frente al 0 % de dateparser. En español da un 30 % frente al 26 % de
parsedatetime. El español (30 %) y el francés (28 %) son también sus tasas más altas. La mayoría
de estas frases son trampas que escribimos a propósito, pero cada una es un defecto real.

chronologia es también la más lenta: unos 12 ms por frase en un núcleo de portátil, frente a
1,6 ms de dateparser y 0,2 ms de parsedatetime. Lee cada fecha de una frase como intervalo, con
su gramática. Para una orden de voz, 12 ms es poco. Para millones de líneas de registro con
formatos de fecha fijos, un analizador más simple es más rápido.

### Frente a la biblioteca estándar

El `datetime` de Python se detiene en el año 1 y el año 9999:

| Entrada | `datetime` | chronologia |
| :--- | :--- | :--- |
| el año 10000 | `date(10000, 1, 1)`: ValueError | +010000-01-01 |
| el año 0 | `date(0, 1, 1)`: ValueError | 0000-01-01 |
| "44 a.C." (44 a. C.) | ningún año anterior a 1 | año -43, en numeración astronómica |
| "27 de junho de 2017" | `strptime(..., "%d de %B de %Y")`: ValueError en la configuración regional por defecto | 27 de junio de 2017 |
| "amanhã às cinco da tarde" | `fromisoformat`: ValueError | 2017-06-28 17:00 |

## ¿Qué tan segura está?

Cada lectura lleva una `confidence`. Un asistente de voz la usa para decidir si actúa sobre una
fecha o si pregunta antes: «Mañana a las 15:00, ¿es correcto?». La puntuación es un rango, no una
probabilidad, y chronologia exporta dos umbrales, `medium` y `high`:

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

Una política simple: actuar en `high`, confirmar entre `medium` y `high`, y volver a preguntar
por debajo de `medium`. Las lecturas de estaciones nunca acertaron en el conjunto de referencia,
porque el momento en que empieza una estación depende de la convención, así que «next summer»
puntúa bajo.

La puntuación de una lectura parte de una probabilidad previa para su construcción: una fecha de
calendario, una hora, una estación, etc. Estas previas salen de la precisión medida de cada
construcción en una quinta parte de las filas del conjunto de referencia. Medimos el resultado en
las otras cuatro quintas partes (16 198 filas), donde no se ajustó nada. Antes, con previas
fijadas a mano, la puntuación ordenaba las lecturas correctas por encima de las erróneas no mejor
que el azar: AUROC 0,508. Ahora el AUROC es 0,789. Sube en los 12 idiomas medidos, y el aumento es
significativo en 11 de ellos. En bengalí la puntuación ya ordenaba bien, y el aumento de 0,06 no
es significativo.

<picture>
  <source srcset="/blog/chronologia-confidence/risk-coverage-dark.svg" media="(prefers-color-scheme: dark)">
  <img src="/blog/chronologia-confidence/risk-coverage-light.svg" alt="Riesgo frente a cobertura para las 11 312 lecturas de prueba. Antes de la corrección el riesgo sube y baja entre 0,07 y 0,24 y no cae cuando baja la cobertura. Después de la corrección es 0,04 con 20 % de cobertura, 0,05 con 50 % y 0,08 con 80 %, y ambas curvas se encuentran en 0,15 con cobertura total." width="900" loading="lazy">
</picture>

La curva ordena las lecturas por confianza, conserva la parte superior y cuenta las erróneas
entre ellas. En la mitad con las puntuaciones más altas, el 5,2 % es erróneo, frente al 16,5 %
de antes. En `high`, el 96,2 % de las lecturas conservadas es correcto, y `high` conserva una
lectura de cada cinco en lugar de una de cada doce. El hindi (87,6 %) y el cabilio (88,3 %)
siguen por debajo del objetivo del 90 % en `high`. Las lecturas de «until Christmas» siguen
siendo erróneas con una puntuación alta: el error está en la lectura, no en la puntuación. El
conjunto de referencia es un conjunto de regresión de frases escritas en su mayoría por un
modelo, así que el texto real puede dar otras cifras.

## Qué puedes construir con ella

- **Skills de asistentes de voz.** Las skills de fecha y hora, alertas y tiempo de OpenVoiceOS
  usan chronologia para leer las fechas y las horas de las peticiones.
- **Herramientas de calendario.** Convertir una fecha al calendario hebreo o islámico, hallar la
  fecha gregoriana de una fiesta, o mostrar una fecha en dos calendarios lado a lado.
- **Historia y ciencia.** Leer «el Jurásico», «44 a. C.» o «hace 66 millones de años» en un
  texto, y obtener un intervalo que puedes ordenar y comparar con fechas modernas.
- **Salida hablada.** Dar a una voz portuguesa una frase correcta para cualquier fecha.

## Dónde falla

El mayor defecto abierto es una fecha falsa en un texto que no tiene ninguna. Una palabra común
puede ser también una palabra de tiempo. «I had a bad fall» da de septiembre a diciembre, porque
«fall» es también el otoño. «May I come in» da mayo.

## Pruébala

El [Space de chronologia](https://huggingface.co/spaces/TigreGotico/chronologia) ejecuta el
paquete en tu navegador con Pyodide. Ningún texto va a un servidor.
