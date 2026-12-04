---
title: "Presentamos nuestros scrapers de bases de datos de música"
description: "Un recorrido por la familia de clientes Python tipados que mantenemos para fuentes de música: Bandcamp, SoundCloud, SomaFM, TuneIn, iHeartRadio y las grandes enciclopedias musicales, todos emitiendo metadatos de medios consistentes y tipados tras una única interfaz limpia y circulando sobre el mismo transporte HTTP conforme y de bajo volumen."
date: 2026-04-20
lang: es
updated: 2026-08-01
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "Scrapers"
  - "Media Metadata"
  - "Music"
  - "Python"
  - "FOSS"
draft: false
---

## Una interfaz para toda la web musical

La web de la música está fragmentada entre muchos sitios independientes. Bandcamp te vende un FLAC y una licencia Creative Commons. SoundCloud transmite un remix que nadie más aloja. SomaFM mantiene un conjunto de canales de radio financiados por los oyentes. Varios sitios gestionados por comunidades conservan enciclopedias curadas de rock progresivo, jazz, clásica y metal. Cada sitio tiene su propio marcado, sus propias manías, su propia idea de qué es siquiera una «pista».

Mantenemos una familia de clientes Python pequeños, enfocados y de código abierto que doman ese caos. Todos hacen, en esencia, lo mismo: acceden a una fuente de música y devuelven **modelos de metadatos de medios tipados**, objetos validados en lugar de diccionarios frágiles, para que el resto de tu código nunca tenga que preocuparse de qué sitio proceden los datos. Siete de los nueve están publicados en PyPI. Los otros dos se instalan directamente desde GitHub. Todos hablan el mismo vocabulario.

Este es el recorrido.

## Streaming y radio

**[py_bandcamp](https://github.com/LeMetadatarr/py_bandcamp)** hace scraping de Bandcamp. Busca pistas, álbumes, artistas y sellos, navega por etiqueta de género, obtiene recomendaciones y artistas relacionados a partir de una semilla, y extrae una URL de MP3 reproducible. Las búsquedas devuelven objetos `Release` tipados que llevan título, portada, géneros, créditos y un campo de licencia al estilo SPDX con una comprobación `is_open()`, para que puedas distinguir un lanzamiento Creative Commons de uno con todos los derechos reservados. Una conversión de álbum de fidelidad total rellena la lista de pistas ordenada bajo demanda.

**[nuvem_de_som](https://github.com/LeMetadatarr/nuvem_de_som)** es nuestro cliente de SoundCloud. Tres backends independientes, un backend de API rico en metadatos, un scraper de HTML sin dependencias y un backend yt-dlp, se asientan tras un orquestador que retrocede de uno al siguiente. Busca pistas y personas, resuelve URLs de stream directas (progresivas o HLS), descarga pistas y listas de reproducción enteras, e incluye una aplicación de terminal, `nds`, para buscar y reproducir desde la línea de comandos. Los lanzamientos vuelven con códec, tasa de bits, géneros, país, licencia SPDX y listas de pistas completas de los sets.

**[radiosoma](https://github.com/LeMetadatarr/radiosoma)** envuelve la API pública de canales de SomaFM. SomaFM tiene una API abierta, y el cliente lo modela de forma directa: cada canal es una obra, y cada codificación de stream (AAC a 130 kbps, MP3 a 256 kbps, HE-AAC a 64 y 32 kbps) se convierte en su propio `Release` de ese canal, para que un consumidor pueda elegir el mejor ajuste y desduplicar por identidad. El feed de pistas recientes muestra un horario de lo que ha estado sonando.

**[tunein](https://github.com/LeMetadatarr/tunein)** es un cliente TuneIn no oficial para las emisoras de radio lineal e IPTV del mundo. Un camino rápido devuelve solo la carga útil de la búsqueda. Una llamada de enriquecimiento opcional rellena género, idioma, país, indicativo y eslogan. TuneIn devuelve múltiples URLs de stream por emisora (distintas tasas de bits, réplicas y protocolos), así que cada una se convierte en su propio `Release`, dejando que el consumidor elija en el momento de la reproducción. Una pequeña CLI te da salida en tabla o JSON.

**[pyheartradio](https://github.com/LeMetadatarr/pyheartradio)** habla con la API pública de iHeartRadio, sin necesidad de clave ni de cuenta. Busca emisoras, podcasts, artistas, pistas y listas de reproducción, obtiene episodios de podcast con URLs de stream de audio directas, y ejecuta las búsquedas de emisora y artista de forma concurrente mediante obtenciones de detalles en paralelo. Cada modelo ofrece los auxiliares `to_external_ids()` y `to_signals()` para encajar directamente en una pipeline de metadatos tipada.

## Enciclopedias y archivos de música

La segunda mitad de la familia apunta a los grandes catálogos comunitarios.

**[pyprogarchives](https://github.com/LeMetadatarr/pyprogarchives)** (Prog Archives), **[pyjazzmusicarchives](https://github.com/LeMetadatarr/pyjazzmusicarchives)** (Jazz Music Archives) y **[pyclassicalarchives](https://github.com/LeMetadatarr/pyclassicalarchives)** (Classical Archives) comparten una forma casi idéntica. Tanto pyprogarchives como pyjazzmusicarchives se instalan directamente desde sus repositorios de GitHub en lugar de PyPI. Los tres navegan el índice A–Z, buscan por nombre y obtienen una página completa de artista o compositor con biografía, país y una discografía valorada por los miembros. Prog y Jazz Archives hacen scraping de HTML. Classical Archives envuelve una API JSON pública y expone los álbumes de un compositor *y* un árbol de obras aplanado recursivamente. Cada modelo lleva el id canónico estable del sitio vía `to_external_ids_dict()`, que es exactamente lo que necesitas para cruzar un catálogo con otro.

**[pymetal](https://github.com/LeMetadatarr/pymetal)** es nuestro cliente para la Encyclopaedia Metallum, los Metal Archives, y el más ambicioso del conjunto. La mayoría de los scrapers aplana una pista a `(id, title, band, album)`. pymetal mantiene lo que Metal Archives mantiene separado: una pista puede acreditar a varias bandas (splits, colaboraciones), la formación de una banda cambia a lo largo del tiempo, y una pista puede aparecer en muchos lanzamientos (recopilatorios, reediciones, sencillos). Modela cada uno como una entidad diferenciada indexada por el id del archivo, para que los re-scrapes sean idempotentes. La superficie de endpoints es amplia: búsqueda avanzada de banda/álbum/canción, páginas completas de lanzamiento con atribución por banda en los splits, formaciones particionadas por estado con rangos de fechas de función, reseñas, recomendaciones, enlaces externos y letras, todo como modelos Pydantic v2 que hacen round-trip a través de JSON.

Más allá de la música, **[tutubo](https://github.com/LeMetadatarr/tutubo)** hace scraping de YouTube y YouTube Music, y **[pymal](https://github.com/LeMetadatarr/pymal)** cubre MyAnimeList, extendiendo los mismos patrones de metadatos tipados a categorías de medios más amplias. Todos emiten el mismo vocabulario, para que un único consumidor aguas abajo lo maneje todo de forma uniforme.

## Construidos para un acceso conforme y de bajo volumen

Estos clientes obtienen únicamente páginas de catálogo públicas, con volúmenes de petición bajos, y comprueban el `robots.txt` de cada sitio antes de hacer scraping. Véase la
**[entrada sobre robots.txt y sitemaps](/es/blog/2026-03-01-robot-txt-sitemaps-ethical-web-scraping)**
para saber cómo funciona ese paso de reconocimiento. En toda la familia la capa HTTP es enchufable. Por defecto los clientes usan un transporte cuyo handshake TLS coincide con el de un navegador real (`curl_cffi` emulando el TLS/JA3 de Chrome), para que un cliente que se comporta bien no sea clasificado erróneamente como automatización maliciosa por sistemas de detección ajustados para el abuso programado. Las enciclopedias tras Cloudflare también pueden enrutar a través de una instancia FlareSolverr para datos en directo, o leer desde la Wayback Machine del Internet Archive como respaldo. La capa de parsing es independiente de cómo llega el HTML, así que el mismo código funciona sea cual sea el transporte que elijas.

## Un catálogo de música multifuente

La verdadera recompensa es lo que ocurre cuando dejas de pensar en esto como nueve herramientas separadas. Todos emiten el mismo vocabulario de metadatos tipado y todos exponen ids externos canónicos. Eso significa que puedes desplegar un único artista por Bandcamp, SoundCloud, los directorios de radio y las enciclopedias, y luego plegar los resultados en un catálogo: desduplicado por identidad, consciente de las licencias y listo para alimentar un motor de recomendación, un servidor de medios o un dataset de investigación.

Cada uno de estos clientes es software libre, autoalojable, y se ejecuta en tu propio hardware, sin necesidad de clave de API. Elige la fuente que te interese: haz `pip install` si está en PyPI, o `pip install git+https://github.com/LeMetadatarr/<repo>` para pyprogarchives y pyjazzmusicarchives, que son solo de GitHub. Luego empieza a construir.

Todos los scrapers circulan sobre nuestras **[sesiones requests componibles y directas](/es/blog/2026-03-15-beating-bot-walls-with-drop-in-requests-sessions)**. Los clientes de streaming y radio emiten el esquema **[mediavocab](https://github.com/TigreGotico/mediavocab)** directamente, y cada cliente expone ids externos canónicos, para que los metadatos de música se integren con **[media-archivist](https://github.com/LeMetadatarr/media-archivist)**, nuestro indexador multifuente y servidor de metadatos desduplicador.
