---
title: "Portar con Máquinas, y la Pregunta de Licencia que No Pudimos Responder"
description: "Reescribimos varios programas en C, C++ y Java — el G2P de espeak-ng, Cotovía, AhoTTS, HermiT — como Python puro, con una IA leyendo el código fuente original y un humano orquestando el trabajo. Nadie de nuestro lado leyó los originales. Eso plantea dos preguntas separadas: ¿puede el resultado ser propiedad de alguien siquiera, y es una obra derivada de la entrada? Mantuvimos las licencias originales porque era más barato que responder. Seguimos pensando que la pregunta está abierta."
date: 2026-08-02
lang: es
authors: ["Casimiro Ferreira", "Claude"]
tags:
  - "FOSS"
  - "Licensing"
  - "Open Source"
  - "Python"
  - "G2P"
draft: false
---

Reescribimos unos cuantos programas antiguos en Python, cada uno enlazado aquí junto
al original del que salió. El front-end de G2P de
[espeak-ng](https://github.com/espeak-ng/espeak-ng) se convirtió en
[espyak](https://github.com/TigreGotico/espyak). Las reglas de transcripción
gallegas y españolas de [Cotovia](https://gtm.uvigo.es/en/transfer/software/cotovia/)
se convirtieron en [pycotovia](https://github.com/TigreGotico/pycotovia). El
procesamiento lingüístico del euskera de [AhoTTS](https://github.com/aholab/AhoTTS)
se convirtió en [ahotts-g2p](https://github.com/TigreGotico/ahotts-g2p) y
[pyAhoTTS-Iparrahotsa](https://github.com/TigreGotico/pyAhoTTS-Iparrahotsa). El
razonador N3 [EYE](https://github.com/eyereasoner/eye) se convirtió en
[pyeye](https://github.com/TigreGotico/pyeye), y el razonador OWL 2 DL
[HermiT](http://www.hermit-reasoner.com/) se convirtió en
[pyhermit](https://github.com/TigreGotico/pyhermit). C, C++ y Java, la mayoría con
más de una década.

El motivo era corriente. Un programa en C que fonemiza gallego es excelente hasta que
lo quieres dentro de una pila de voz en Python sobre una placa ARM: un compilador, una
cadena de herramientas, compilación cruzada, una frontera de subproceso para pasar el
texto. Un razonador en Java necesita una JVM; el Python puro necesita
`pip install`, y puedes abrir el archivo que decide dónde va el acento y cambiarlo.

Los ports se hicieron de forma semiautónoma: una IA leyó el código fuente original y
escribió el Python, y un humano dirigió el trabajo y comprobó la salida contra el
binario original. En varios de ellos nadie de nuestro lado leyó nunca el código
fuente original; lo leyó el modelo, y nosotros leímos los diffs y las pruebas de
paridad.

Eso deja una pregunta que no pudimos responder: **¿es el resultado una obra
derivada, y de quién es?**

Somos ingenieros. Nada de esto es asesoramiento jurídico, y no estamos cualificados
para darlo: es la descripción de una decisión que tomamos y del razonamiento que hay
detrás.

## Dos preguntas que se confunden una y otra vez

Reimplementar un programa leyendo su código fuente no es nuevo. Lo nuevo es la
disposición: el lector es una máquina, el implementador es la misma máquina, y los
humanos del proceso nunca vieron el original.

Hay aquí dos preguntas independientes, casi siempre fundidas en una, aunque se puede
responder que sí a una y que no a la otra.

1. **¿Puede la salida ser propiedad de alguien?** El derecho de autor se aplica a
   obras con autores. Si una máquina produjo el código, ¿quién es el autor?
2. **¿Es la salida un derivado de la entrada?** Sea quien sea el autor, si lo hay,
   ¿infringe el resultado el original?

Una **obra derivada** es una obra basada en otra preexistente, como una traducción o
un port. Las licencias **copyleft** (la familia GPL) permiten usar y modificar el
código a condición de que lo que distribuyas siga bajo los mismos términos. Las
licencias **permisivas** (MIT, Apache-2.0, BSD) permiten incluir el resultado en
software propietario. La **LGPL** queda entre las dos.

## Primera pregunta: ¿hay un autor?

El derecho de autor exige un autor humano. La Oficina de Derechos de Autor de EE. UU.
lo ha sostenido de forma coherente en su
[guía sobre política de IA](https://copyright.gov/ai/ai_policy_guidance.pdf), y en
[*Thaler v. Perlmutter*](https://media.cadc.uscourts.gov/opinions/docs/2025/03/23-5233.pdf)
el Circuito de D.C. coincidió: la Ley de Derechos de Autor «exige que toda obra
protegible sea creada en primera instancia por un ser humano» (No. 23-5233, D.C. Cir.,
18 de marzo de 2025). El Tribunal Supremo [denegó el certiorari](https://www.scotusblog.com/cases/thaler-v-perlmutter/)
el 2 de marzo de 2026, dejando esa doctrina en pie. El criterio europeo llega a un
punto parecido: la protección exige la «creación intelectual propia del autor», que
presupone un autor que crea.

Ninguno dice que la obra asistida por IA no sea protegible, solo que lo que una
máquina genera por sí sola no lo es, y dónde cae la línea depende de cuánto aportó un
humano: en nuestros ports, algo real pero escaso, como elegir el destino, estructurar
el paquete y juzgar los fallos de paridad. No es obvio que eso nos haga autores de las
reglas de transcripción.

Eso produce un objeto incómodo: una licencia es una concesión de permiso por parte de
un titular de derechos, así que si nadie tiene derechos sobre la salida, el archivo de
licencia en la raíz del repositorio es decoración, y el argumento se muerde la cola.
Quien sostiene que el código generado por máquina no es de nadie sostiene que sus
propios términos de publicación son inaplicables, antes siquiera de acercarse a los
del original.

## Segunda pregunta: ¿es derivado?

A esta no le importa quién es el autor. La infracción depende del acceso al original y
de una similitud sustancial con su **expresión** protegida, la manera particular en
que la cosa fue escrita, no lo que hace, y nosotros tuvimos acceso: el modelo leyó el
código fuente, y esa mitad no se discute.

En la mitad de la similitud, el cambio de lenguaje pesa menos de lo que la gente
espera. Traducir una novela produce una obra derivada; cambiar de lenguaje desactiva
una reclamación de copia literal, pero no una reclamación sobre la estructura, el
orden de las transformaciones, la descomposición en funciones, la forma de las tablas
de reglas.

Una herramienta tampoco blanquea nada: si diriges una copia y distribuyes el
resultado, la hiciste tú, y «lo escribió el modelo» no es mejor defensa que «lo
emitió el compilador».

## El argumento más fuerte del otro lado

Hay un caso serio de que una reimplementación entre lenguajes es lícita. En
[*SAS Institute v World Programming*](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62010CJ0406)
(TJUE, C-406/10, 2 de mayo de 2012), el Tribunal sostuvo que «ni la funcionalidad de
un programa de ordenador ni el lenguaje de programación y el formato de los archivos
de datos utilizados en un programa de ordenador para explotar determinadas
funciones de este constituyen una forma de expresión de dicho programa». La
[Directiva sobre programas de ordenador](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32009L0024)
dice lo mismo en el artículo 1, apartado 2: «Las ideas y principios en los que se
basan los elementos de un programa de ordenador, incluidos los que sirven de base a
sus interfaces, no están protegidos mediante derechos de autor con arreglo a la
presente Directiva». El Tribunal también sostuvo que un licenciatario puede observar,
estudiar o probar el funcionamiento de un programa para determinar las ideas que lo
sustentan, y reimplementarlas.

Eso significa que lo que un fonemizador *hace*, convertir esta secuencia de grafemas
en aquel fonema, no es de nadie: las reglas de acentuación del gallego son hechos
sobre el gallego, y la semántica directa de OWL 2 es una especificación publicada del
W3C. Una reimplementación que reproduce comportamiento y no expresión es lícita, y
una reescritura entre lenguajes queda mucho más lejos de la infracción que un
copiar y pegar.

La distancia entre ese argumento y nuestra situación es el código fuente: *SAS*
trata de estudiar el comportamiento, y nuestro modelo leyó el código.

## El precedente que ya existe, y hasta dónde llega

El argumento de que «la salida de una máquina no tiene autor, así que no hay derecho
de autor» no es un experimento mental: la destilación de modelos y los datos de
entrenamiento sintéticos se apoyan ambos en él, en todo el sector. La declaración
pública más clara es [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), un
modelo TTS abierto muy usado cuya ficha dice que se entrenó exclusivamente con audio
permisivo o no protegido por derechos de autor, y que entre las fuentes admisibles
lista:

> Synthetic audio generated by closed TTS models from large providers

con una nota al pie que remite a la
[guía sobre política de IA](https://copyright.gov/ai/ai_policy_guidance.pdf) de la
Oficina de Derechos de Autor de EE. UU.: la salida de una máquina no tiene autor
humano, así que no subsiste nada que infringir al entrenar con ella. El modelo se
publica bajo Apache-2.0, y la ficha también excluye el audio sintético de modelos
TTS *abiertos* y los clones de voz a medida, señal de que los autores calcularon dónde
se detiene el argumento.

Ese precedente resuelve la otra mitad del problema. El argumento de Kokoro trata de
la **entrada**: lo que consumieron era ya generado por máquina, así que sostienen que
no tenía derechos de autor desde el principio. Nuestra situación es la imagen
especular: lo que consumimos, el C de espeak-ng, el C++ de Cotovia y el Java de
HermiT, está escrito por humanos y protegido por derechos de autor de personas con
nombre en universidades con nombre, y lo que *salió* fue escrito por una máquina, así
que el argumento cae sobre nuestra salida, no sobre nuestra entrada, y no viaja
aguas arriba.

Hay otra asimetría: la exposición residual de Kokoro, si la hay, es contractual y no
de derecho de autor, y esa obligación sobrevive incluso donde el derecho de autor no.
El copyleft no funciona así; nadie hace clic en «Acepto» ante la GPL, y solo te
obliga si lo que hiciste es una obra derivada.

Así que todo vuelve a la pregunta que nadie ha respondido. Si una reimplementación
entre lenguajes, escrita por una máquina, no es una obra derivada, la GPL nunca entró
en juego. Si lo es, se aplicó desde la primera línea. No hay un tercer estado.

## Salas limpias, y si dos modelos hacen una

La respuesta clásica a este problema es el protocolo de sala limpia: un equipo lee el
original y escribe una especificación funcional de lo que hace el programa, y un
segundo equipo, que nunca ha visto el original, implementa solo a partir de esa
especificación. Así se reimplementó la BIOS del PC, y por eso resistió.

El movimiento moderno obvio hace que un modelo lea y describa, y que otro modelo con
contexto nuevo implemente, estructuralmente el mismo protocolo. Tiene la forma
correcta, pero una sala limpia no es una construcción técnica, es una construcción
**probatoria**, cuyo valor entero consiste en demostrar la separación a alguien que
supone que hiciste trampa. La versión de dos modelos significa algo solo si se
mantiene la disciplina:

- Los dos lados no comparten nunca contexto. No «le dijimos que lo olvidara», sino
  ejecuciones separadas, transcripciones separadas.
- La especificación contiene comportamiento y nada más. Nada de pseudocódigo que
  refleje el flujo de control del original. Nada de nombres de identificadores. Nada
  del orden de las funciones. Eso es expresión, y una especificación llena de eso es
  el original con disfraz.
- Se conservan los registros de ambos lados, porque una sala limpia que no puedes
  probar es un cuento.

Si el lado lector emite estructura, la contaminación pasa de largo, y tienes una obra
derivada con pasos adicionales y una factura de tokens mayor.

Nosotros no hicimos esto: el modelo implementador leyó el código fuente directamente,
y por eso el README de pycotovia dice, en público:

> Because the implementing AI **read the GPL source**, this is **not a
> clean-room reimplementation** and we make no such claim. It is a
> source-derived port.

Preferimos tenerlo por escrito a tener que responder más tarde.

## Lo que hicimos

Mantuvimos las licencias de origen: copyleft de entrada, copyleft de salida;
permisiva de entrada, permisiva de salida. `espyak` es GPL-3.0-or-later, igual que
espeak-ng; ni siquiera es un caso difícil, porque incluye los archivos de datos
propios de espeak-ng tal cual (`dictsource`, `phsource`, `lang`), y ninguna teoría de
autoría toca archivos copiados sin cambios. `pycotovia` es GPL-3.0, igual que Cotovia
(GPL-3.0+). `ahotts-g2p` y `pyAhoTTS-Iparrahotsa` son GPL-3.0, igual que AhoTTS.
`pyeye` es MIT, igual que EYE. `pyhermit` es LGPL-3.0, igual que HermiT.

Lo hicimos no porque hubiéramos establecido que era obligatorio, sino porque la
asimetría tomó la decisión sin necesitar la respuesta: aquí el copyleft nos cuesta
casi nada, mientras que una licencia permisiva sobre algo que debió ser copyleft es
el error peor, descubierto tarde y en público, cuando la gente ya ha construido sobre
términos que no teníamos derecho a ofrecer.

Conviene vigilar esa asimetría en general: nadie protesta cuando un port estructural
de un original LGPL pasa silenciosamente a Apache-2.0 en la traducción. Al revisar
todo el conjunto aparecieron dos casos así, ambos sin dramatismo: un wrapper que
declaraba Apache-2.0 cuyo original es MIT, y repositorios cuyo README nombraba una
licencia sin archivo correspondiente. Compruebas, corriges lo que haya que corregir,
y la pregunta interesante sigue abierta.

No hace falta resolver el derecho para tomar esta decisión; se toma la rama donde
equivocarse es sobrevivible.

## La misma pregunta, apuntando al otro lado

La misma lógica se aplica al código que recibimos: alguien abre un pull request
escrito por un modelo, y la pregunta es qué nos está concediendo.

La mayoría de los proyectos lo resuelve con el
[Developer Certificate of Origin](https://developercertificate.org/): la línea
`Signed-off-by:` que certifica que escribiste la contribución, o que viene de una
fuente compatible que tienes derecho a aportar. Así establecen el kernel de Linux y
QEMU de dónde viene su código.

Para un parche escrito por una máquina, ninguna de las dos ramas es claramente
cierta: si la salida de una máquina no tiene derecho de autor, el contribuyente no
tiene derechos sobre ella; si en cambio deriva de los datos de entrenamiento, los
derechos son de quien escribió esos datos. En ambos casos no puede conceder lo que no
tiene, y la firma, aunque no sea deshonesta, transfiere algo que nunca fue suyo para
transferir.

Las consecuencias difieren mucho. En la primera rama, el material que nadie posee
puede ser usado por cualquiera, pero el copyleft no puede adherirse a material que no
tiene derechos, así que un proyecto GPL que acepta parches escritos por máquina va
acumulando discretamente partes que su propia licencia quizá no alcance. La segunda
tiene dientes: si un modelo reproduce literalmente datos de entrenamiento
memorizados, más habitual con modismos que con lógica nueva, has aceptado código con
derechos de autor ajeno por la garantía de un contribuyente que no tenía manera de
comprobarlo, y eso golpea más a los proyectos con la procedencia más cuidada.

Debian está trabajando en ello. Una
[resolución general sobre el uso de LLM](https://www.debian.org/vote/2026/vote_002)
llegó a su periodo de discusión en julio de 2026, con opciones que van de prohibir
por completo las contribuciones asistidas por LLM a permitirlas con divulgación y
responsabilidad, y nada está decidido. Un
[intento anterior en 2024](https://lwn.net/Articles/972331/) también terminó sin
resolución: la objeción no era que la preocupación fuera infundada, sino que una regla
que nadie puede hacer cumplir no vale la pena adoptarla.

Estamos mal situados para ser estrictos: distribuimos ports escritos por un modelo, y
un proyecto que publica código escrito por máquina y rechaza contribuciones escritas
por máquina sostiene dos posiciones incompatibles a la vez.

El licenciamiento no es el único eje por el que corre este argumento, aunque es el de
esta entrada. Codeberg adoptó dos mociones aprobadas por sus miembros en julio de 2026
y [expuso sus razones](https://blog.codeberg.org/protecting-our-floss-commons-from-llms.html)
casi sin mencionar licencias: el coste de energía y hardware, el tráfico de
rastreadores, los proyectos de un solo uso sin mantenimiento y la carga de revisión
que los parches de poco esfuerzo imponen a los mantenedores. Eso es independiente de
si el código puede licenciarse. Debian vota sobre lo primero y no ha concluido;
Codeberg actuó sobre lo segundo.

## La parte que no vamos a fingir que está resuelta

Puede que no hiciera falta hacer nada de eso.

Tomemos los tres argumentos juntos. La funcionalidad no está protegida; el TJUE lo
dijo directamente. La salida puramente generada por máquina puede no tener autor
humano, así que puede no haber un derecho de autor nuevo del que preocuparse y,
incómodamente, ninguno nuestro tampoco. Y un protocolo de dos modelos ejecutado con
disciplina real podría ser una sala limpia genuina, en cuyo caso el port nunca tocó
expresión protegida.

Si los tres se cumplen, algunos de estos ports podrían haberse licenciado de forma
permisiva con la conciencia tranquila. Si ninguno se cumple, nuestra elección
conservadora fue simplemente la correcta. No sabemos cuál, no lo probamos, y no nos
interesa ser el caso que lo resuelva.

La pregunta no desaparece por ignorarla. Este tipo de port se está volviendo
corriente, y hay muchísimo C sin mantenimiento que vale la pena llevar a un lugar
donde se pueda mantener. Cada uno de esos ports se enfrenta a las mismas dos
preguntas, y la mayoría responderá no preguntando. Lo mismo hará cada proyecto que
fusiona un parche que no escribió, es decir, todos.
