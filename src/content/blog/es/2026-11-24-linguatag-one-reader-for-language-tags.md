---
title: "linguatag: ¿qué idioma pidió el usuario?"
description: "pt_br, pt-BR y por-BR son un mismo idioma. iw es hebreo. Un «pt» sin más debe significar un solo país. Y una voz de Oporto no es lo mismo que una voz de Lisboa. linguatag lee, estandariza y compara etiquetas de idioma, y usa subetiquetas de uso privado para modelar dialectos hasta el nivel de una ciudad."
date: 2026-11-24
lang: es
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "linguatag"
  - "BCP 47"
  - "dialects"
  - "NLP"
draft: false
---

Un programa que atiende a personas en muchos idiomas se hace la misma pregunta en todas partes.
Un usuario pide un idioma. Usted tiene un conjunto de recursos: voces, modelos de traducción,
listas de palabras, distribuciones de teclado. ¿Cuál es la mejor coincidencia, o no hay ninguna?

La pregunta parece simple, y una comprobación corta de cadenas parece resolverla. No es así.

## Cinco maneras de equivocarse

**Una misma etiqueta tiene muchas grafías.** `pt_br`, `PT-br` y `pt-BR` son una sola etiqueta. También lo es
`por-BR`, con el código de tres letras.

**Algunos códigos cambiaron.** `iw` es el código antiguo del hebreo, `in` del indonesio y `mo`
del moldavo, que es rumano. Los datos antiguos todavía los usan.

**Una etiqueta sin región debe significar un solo país.** Un usuario que pide `pt` recibe una voz de un
solo lugar. ¿De cuál?

**Un prefijo no es una familia.** Una prueba habitual para el árabe es `tag.startswith("ar")`. Deja fuera
el levantino (`apc`), el mesopotámico (`acm`) y el árabe tunecino (`aeb`), y acepta el mapudungun (`arn`),
el aragonés (`arg`) y el arabela (`arl`), que no son árabe.

**Un país no es un dialecto.** `pt-PT` abarca Lisboa, Oporto, las Azores y Madeira.
Suenan distinto. El estándar no tiene un código para una ciudad.

[**linguatag**](https://github.com/TigreGotico/linguatag) resuelve cada uno de estos problemas con
datos, no con trucos de cadenas.

```bash
uv pip install --prerelease=allow linguatag
```

Todos los resultados siguientes son de linguatag 0.13.5a1.

## Una sola forma para cada etiqueta

```python
from linguatag import standardize_lang

standardize_lang("pt_br")   # 'pt-BR'
standardize_lang("por-BR")  # 'pt-BR'
standardize_lang("iw")      # 'he'
standardize_lang("mo")      # 'ro'
standardize_lang("sh")      # 'sr-Latn'
```

Las reglas provienen del IANA Language Subtag Registry y de CLDR, los datos de configuración regional de
Unicode. linguatag incluye ambos en el paquete, así que no necesita red ni tiene
dependencias.

## Una etiqueta sin región y la coincidencia más cercana

A una etiqueta sin región se le asigna una región por defecto y una escritura probable:

```python
from linguatag import with_default_region, likely_script

with_default_region("pt")  # 'pt-PT'
with_default_region("en")  # 'en-GB'
likely_script("zh-TW")     # 'Hant'
```

linguatag asigna a una etiqueta sin región el lugar donde el idioma nació y donde aún se habla:
`pt` es Portugal y `en` es Gran Bretaña. Es una decisión, no un estándar.
[langcodes](https://pypi.org/project/langcodes/), la biblioteca de Python más conocida para
etiquetas, toma la decisión contraria: `pt` es Brasil y `en` es Estados Unidos. Ambas son
razonables. Un programa debe saber cuál recibe.

Para elegir un recurso, pida la etiqueta más cercana de su lista:

```python
from linguatag import closest_lang

closest_lang("pt-AO", ["pt-BR", "pt-PT"])                # 'pt-PT'
closest_lang("zh-HK-HiuMaanNeural", ["zh-CN", "zh-HK"])  # 'zh-HK'
closest_lang("de", ["fr", "it"])                         # None
```

El portugués de Angola sigue la norma europea, así que recibe la voz `pt-PT`. El nombre de una voz
tras la etiqueta se ignora. Cuando nada está lo bastante cerca, la respuesta es `None`, no
un idioma equivocado.

## El árabe es una familia

El árabe es una macrolengua: un nombre para unas 30 lenguas, desde el árabe marroquí hasta el
del Golfo. ISO 639-3 enumera sus miembros, y linguatag lee esa lista:

```python
from linguatag import is_arabic_variety

[is_arabic_variety(t) for t in ["apc", "acm", "aeb", "arz"]]  # [True, True, True, True]
[is_arabic_variety(t) for t in ["arn", "arg", "arl"]]         # [False, False, False]
```

## Dialectos con etiquetas de uso privado

El estándar de etiquetas de idioma, BCP 47, se detiene en el país. Para todo lo que está por debajo,
ofrece la subetiqueta de uso privado `-x-`: lo que sigue a `x` lo define usted. La mayoría de las
bibliotecas la ignoran.

linguatag da sentido a estas subetiquetas. Incluye un árbol de 189 dialectos (lectos),
tomado de las especificaciones de idioma de nuestro fonemizador
[orthography2ipa](https://github.com/TigreGotico/orthography2ipa). Cada lecto tiene
un padre:

```python
from linguatag import parent, ancestors, family

parent("pt-PT-x-porto")         # 'pt-PT-x-minho'
ancestors("pt-PT-x-porto")[:3]  # ['pt-PT-x-minho', 'pt-PT', 'pt-PT-x-medieval']
family("pt-PT-x-porto")         # 'Indo-European > Italic > Romance > Ibero-Romance'
ancestors("ars-SA-x-qassim")[:2]  # ['ars-SA', 'ar-x-peninsul']
```

El habla de Oporto pertenece al grupo del Miño, en el norte de Portugal, bajo el portugués
europeo, que desciende del portugués medieval. El habla de Qassim pertenece al árabe najdí
de Arabia Saudita (`ars-SA`), que es un árabe peninsular.

El árbol hace posible la coincidencia de dialectos. Supongamos que tiene cinco voces en portugués:

```python
voices = ["pt-PT", "pt-BR", "pt-PT-x-porto", "pt-PT-x-lisbon", "pt-PT-x-acores"]
```

Un usuario de Braga pide su propia habla. No hay una voz de Braga. ¿Qué voz es la más
cercana? Depende de lo que quiera el usuario, así que linguatag lo pregunta:

```python
closest_lang("pt-PT-x-braga", voices)                     # 'pt-PT'
closest_lang("pt-PT-x-braga", voices, lects="dialect")    # 'pt-PT-x-porto'
closest_lang("pt-PT-x-braga", voices, lects="standard")   # 'pt-PT'
```

Con `lects="dialect"` gana el dialecto más cercano: Braga y Oporto están ambas en el grupo del
Miño, a dos pasos de distancia en el árbol. Con `lects="standard"` gana el idioma estándar.
Sin el argumento, la parte de uso privado no tiene peso, como dice el estándar.

Una etiqueta también puede llevar una parte que el árbol no conoce, como el nombre de un
hablante. linguatag entonces descarta una subetiqueta por vez desde el final, como hace el método
de búsqueda (lookup) de la RFC 4647:

```python
from linguatag import lookup_tags

lookup_tags("pt-PT-x-porto-miro")
# ['pt-PT-x-porto-miro', 'pt-PT-x-porto', 'pt-PT', 'pt']
closest_lang("pt-PT-x-porto-miro", voices, lects="standard")  # 'pt-PT-x-porto'
```

Así puede nombrar un recurso con tanta precisión como quiera: el idioma, el país, el
dialecto, la ciudad, el hablante. Una solicitud siempre encuentra el recurso más cercano que
exista.

Las mismas etiquetas funcionan en todas nuestras bibliotecas. orthography2ipa tiene reglas de pronunciación para
`pt-PT-x-porto`, y se puede entrenar una voz con ellas. Una herramienta de texto puede pedir las convenciones
ortográficas de Lisboa. Todas leen la etiqueta de la misma manera.

## linguatag y langcodes

langcodes es buena, y en los casos comunes las dos bibliotecas coinciden. Probamos ambas
con casos que tienen una fuente (el registro de IANA, CLDR y la tabla de macrolenguas
de ISO 639-3):

| Tarea | linguatag 0.13.1a1 | langcodes 3.5.1 | `startswith("ar")` |
| :--- | ---: | ---: | ---: |
| Estandarizar `pt_br`, `iw`, `in`, `mo`, `sh` | 5 de 5 | 5 de 5 | — |
| `zh-TW` coincide con `zh-Hant` | sí | sí | — |
| ¿Es árabe? 7 casos | 7 de 7 | 6 de 7 | 1 de 7 |

langcodes sitúa el árabe mesopotámico (`acm`) a una distancia de 64 del árabe, por encima de su propio
límite de coincidencia de 25. Por eso no hace coincidir a un usuario iraquí con un recurso en árabe.

La diferencia está en los dialectos. langcodes, como el estándar, no da sentido a las
subetiquetas `-x-`. linguatag sí.

## Lo que no se hace

- **La mayor parte del árbol es poco profunda.** Muchos lectos tienen solo un padre y ningún grupo más fino. Las
  islas Azores, por ejemplo, aún no están bajo un único nodo de las Azores, así que
  `pt-PT-x-sao-miguel` no coincide primero con `pt-PT-x-acores`.
- **Los nombres de los lectos son nuestros.** Las subetiquetas de uso privado no son un registro. Otro
  programa puede usar `-x-porto` para otra cosa.
- **La región por defecto es una decisión.** Si sus usuarios esperan que `pt` signifique Brasil, indique
  la región de forma explícita.

## Cómo obtenerlo

- [linguatag en GitHub](https://github.com/TigreGotico/linguatag), con la
  [documentación](https://github.com/TigreGotico/linguatag/tree/dev/docs)
- [Pruébelo en el navegador](https://huggingface.co/spaces/TigreGotico/linguatag)
