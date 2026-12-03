---
title: "Una etiqueta es más que una lengua: regiones y macrolenguas en linguatag"
description: "Etiquetas como ar-EG, zh-HK y mwr esconden decisiones. ¿Qué lengua significa árabe en Egipto? ¿A qué miembro representa una macrolengua? linguatag lee la región y la macrolengua como datos de CLDR, Glottolog e IANA. En un barrido de 13.888 etiquetas, 25 pasaron de la macrolengua al lecto que habla la mayor parte de la región."
date: 2026-12-02
lang: es
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Language Tags"
  - "NLP"
  - "Multilingual"
  - "FOSS"
  - "Python"
draft: false
---

## Una etiqueta es más que una lengua: regiones y macrolenguas en linguatag

Un sistema de voz recibe una etiqueta de idioma y tiene que actuar en consecuencia. Un selector de voces, un fonemizador y un normalizador de texto se hacen la misma pregunta: ¿qué lengua es esta? Una etiqueta como `ar-EG` parece sencilla. Dice árabe, en Egipto. Pero en una tabla de búsqueda «árabe» es el árabe estándar moderno, y una persona de El Cairo habla árabe egipcio. Si la tabla no conoce la diferencia, el sistema elige los datos equivocados y nadie ve un error.

[linguatag](https://github.com/TigreGotico/linguatag) es una pequeña biblioteca de Python con datos sobre lenguas: análisis de etiquetas, linaje, regiones y distancias entre lenguas. Este artículo describe tres grupos de correcciones en ella. Todas tocan el mismo punto débil: el lugar donde una etiqueta nombra un grupo y los datos nombran un miembro.

### Por qué: una macrolengua es un grupo, no una lengua

ISO 639 tiene macrolenguas. `ar` (árabe), `zh` (chino), `ms` (malayo) y `sq` (albanés) abarcan cada una varias lenguas individuales. `zh` abarca el mandarín (`cmn`), el cantonés (`yue`) y otras. De ahí surgen tres problemas.

1. **Un miembro no tiene datos.** `cmn` es mandarín, pero una tabla de linaje con clave `zh` no tiene fila para `cmn`. El miembro se queda sin familia y sin ancestros.
2. **Una región elige el miembro.** `zh-HK` dice chino en Hong Kong. La mayoría de la gente en Hong Kong habla cantonés, no mandarín. Una tabla que lee `zh-HK` como mandarín se equivoca para ellos.
3. **Una macrolengua y su miembro nunca coinciden.** `mwr` es el marwari. `rwr` es uno de sus miembros. Un emparejador que necesita una voz para `mwr` y tiene una para `rwr` debería aceptarla. Una comparación simple de códigos no lo hace.

### Cómo: tres reglas, todas a partir de datos

**Un miembro sin nodo lee su macrolengua.** Si una etiqueta no tiene nodo de linaje, linguatag la reduce con la regla de macrolenguas de CLDR y lee ese nodo. La etiqueta `cmn` ahora tiene familia. El barrido recorrió los 8276 subtags de lengua del registro de IANA. Cambiaron 35, todos de «sin linaje» al nodo de su macrolengua, y ninguna etiqueta que ya tuviera nodo se movió (commit `f254e0a` de linguatag, PR 211).

```python
>>> import linguatag
>>> linguatag.family("cmn")
'Sino-Tibetan > Sinitic'
>>> linguatag.standardize_lang("cmn", macro=True)
'zh'
>>> linguatag.standardize_lang("yue", macro=True)
'yue'
```

La última línea es deliberada. CLDR no integra `yue` en `zh`, y linguatag tampoco.

**Una región lee el miembro que habla la mayor parte de ella.** Cuando una macrolengua viene con una región que no tiene nodo propio, linguatag lee los datos de territorios de CLDR. Si una lengua miembro tiene una cuota del 50 por ciento o más en esa región, la etiqueta lee ese miembro. Ese umbral evita que una minoría pequeña se quede con la etiqueta: CLDR da al árabe najdí el 3 por ciento de Arabia Saudí, así que `ar-SA` sigue siendo árabe estándar moderno. CLDR cubre 258 territorios. El archivo de datos lista la cuota de un miembro para 59 de ellos, y en 19 de esos un miembro tiene el 50 por ciento o más (commit `02698ff`, PR 199).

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

`egyp1253` es el árabe egipcio, `moro1292` el árabe marroquí, `stan1318` el árabe estándar moderno, `cant1236` el cantonés y `mand1415` el mandarín. Taiwán sigue siendo mandarín porque CLDR no nombra ninguna lengua miembro para él.

El barrido detrás de esta regla hizo cinco búsquedas sobre 13.888 etiquetas: cada nodo de la genealogía, las 63 macrolenguas de IANA con todas las regiones, y tres formas de `zh` y `ar` con escritura explícita, también con todas las regiones. Cambiaron 25 etiquetas. Las 25 pasaron de la macrolengua a un lecto miembro. En la lista hay nueve regiones árabes, por ejemplo Egipto (cuota CLDR del 64 por ciento), Marruecos (87), Argelia (83) y Túnez (90). Hong Kong y Macao pasan al cantonés (90 y 86 por ciento), y Kosovo pasa al albanés gego (commit `02698ff`).

**Una macrolengua y sus miembros coinciden.** Un emparejador necesita un miembro por defecto para cada macrolengua, y debe ser una elección citada, no una conjetura. linguatag mantiene una pequeña tabla con una sola entrada por ahora: `mwr` tiene el miembro por defecto `rwr`, según Glottolog 5.4 (`marw1260`, Marwari (India) [rwr]) y el registro ISO 639-3 de SIL (commit `d4f53bb`, PR 253).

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

Antes del cambio, la distancia entre `mwr` y `rwr` era 80, y entre `mwr` y `mve` era 134. Después del cambio, de `mwr` a `rwr` es 4 y de `mwr` a `mve` es 58. Para `closest_lang("mwr", ["dhd","rwr","hi"])`, la respuesta anterior era `dhd` y la nueva es `rwr`, en los 6 órdenes posibles de la lista de candidatos. El cambio deja igual los demás pares de macrolenguas. El PR comprobó `no`, `sq`, `ms`, `sw`, `fa`, `zh` y `ar` contra sus resultados anteriores (commit `d4f53bb`).

### Para qué: regiones como datos y una primera llamada rápida

El mismo trabajo con datos hizo públicas dos funciones más. `region_members` y `region_contains` leen la tabla de contención de territorios de CLDR que incluye el paquete. El software que trata el español de América Latina necesita las 52 regiones de `419` y antes mantenía una lista manual.

```python
>>> len(linguatag.region_members("419"))
52
>>> linguatag.region_contains("419", "MX")
True
>>> linguatag.region_contains("419", "US")
False
```

Los 52 códigos coinciden con la lista UN M.49 de un archivo de datos independiente de espeak para el español. Ese archivo también lista `US` para es-US. M.49 y CLDR no lo incluyen en `419`, así que la prueba lo deja fuera (commit `3b21add`, PR 252).

Una regla de velocidad limita todo esto. Emparejar dos lenguas no debe leer del disco el gran registro de lenguas. La búsqueda de macrolenguas lo hacía en la primera llamada, y una prueba lo detectó en `dev`. La corrección lee en su lugar la tabla de miembros por defecto, de 395 bytes. Una primera comparación como `closest_lang("es-MX", ["es", "es-419"])` no lee ningún registro, y pasan las pruebas de arranque en frío, de macrolenguas y de emparejamiento (1350 pasaron en el PR, commit `8de2c8b`, PR 260).

```python
>>> linguatag.closest_lang("es-MX", ["es", "es-419"])
'es-419'
```

### Dónde ayuda

Un front end de TTS que elige una voz para `ar-EG` mira datos de árabe egipcio, no de árabe estándar moderno. Una herramienta que tiene una voz cantonesa puede atender `zh-HK`. Una herramienta que tiene una voz marwari bajo el código de miembro `rwr` atiende una petición de `mwr`. Y un paquete que necesita las regiones de `419` se las pide a linguatag y no mantiene una lista propia.

Todas las cifras de este artículo provienen de un pull request del repositorio de linguatag, citado con su commit. Los ejemplos se ejecutaron con linguatag 0.23.3a1, del canal alfa. La biblioteca es software libre y las tablas de datos indican sus fuentes.
