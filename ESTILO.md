# Estilo de Cuarto Oscuro: qué hacer y qué evitar

Estas reglas salen de comparar cuadro por cuadro un documental de referencia con cinco versiones de un clon de estudio, y de las correcciones del dueño del canal. **Léelas antes de escribir o cambiar un storyboard, un bloque o una transición.** `pipeline/validar.py` revisa todas las que puede.

## 0. El arranque: una recreación, nunca una fecha
Decisión del dueño del canal: **los videos NO empiezan con una fecha** («4 de enero de 2012…»). Empiezan **recreando lo más impactante o interesante del caso**, como una escena de película sin voz, y el guion arranca cuando esa escena termina.
- **HACER:** que los primeros 8-15 s sean la escena misma, contada solo con imagen y sonido, y que termine en un corte fuerte (pantalla que se apaga, golpe a negro, puerta que se cierra). **Recién ahí entra la voz**, con la primera frase del guion.
- **Ejemplo (EP001, You Are an Idiot):** una persona real de espaldas frente al ordenador. Quiere cerrar la página, le salen miniventanas y cada vez más, hasta que se traba y aparece la pantalla azul mientras la cámara se acerca. El tubo se apaga y, ya en negro, la voz dice «Solo tenías que abrir un enlace.». En EP001 se hizo con `Ordenador3D`, que hoy está retirado porque es 3D modelado. Ahora se hace en 2.5D con `Escena25D`: un fondo con la persona de espaldas, la pantalla como capa y las ventanitas encima.
- **Personas en la recreación:** una persona REAL recortada (Commons u Openverse con `"recorte": true` y, si la foto tiene más gente, `"caja": [x0, y0, x1, y1]` para quedarse con una sola; si igual queda un pedazo de otra persona pegado, `"borrar": [[x0, y0, x1, y1], …]` lo vuelve transparente, en fracciones de la foto original), **de espaldas o en silueta**. Nada de muñecos dibujados.
- **Escenas de películas y series:** se pueden usar como en la referencia (el Zodiaco usa «Zodiac» y Chernóbil la serie de HBO), siempre como recurso `"youtube"` con `"usoJusto": true` (ver §9 y §11.8): se bajan en la nube al renderizar y nunca se suben al repo.
- **EVITAR:** abrir con `FechaGrande`, `Anios` o una frase que empiece con una fecha (`validar.py` lo marca). La fecha va después, cuando empieza la historia.

## 1. El escenario: tarjeta o pantalla completa
- **HACER:** usar un estudio gris oscuro y liso. Sobre él flotan tarjetas, recortes y textos.
- **HACER:** mezclar. **Algunas escenas van en tarjeta y otras a pantalla completa.** La tarjeta se usa **solo cuando hace falta**; no todo tiene que ser tarjetitas.
- **Tarjeta** (`Losa`, `src/comun/Losa.tsx`) cuando:
  - la foto es chica, vertical o de archivo (retratos viejos, documentos, recortes de diario);
  - hay una frase al costado (`Medio` con `lado`);
  - se presenta una pista concreta (una prueba, un objeto, un lugar puntual);
  - van varias cosas a la vez (pizarra, notas, carpeta, fecha).
- **Pantalla completa** (`"tarjeta": false`) cuando:
  - es un video de ambiente (mar, ciudad, bosque);
  - es una foto grande y horizontal que impresiona;
  - es una escena 2.5D (recortes en capas);
  - es el gancho del principio, o un momento de tensión en el que la imagen tiene que llenar todo.
- **Si el storyboard no lo dice, lo decide el motor** (`decidir_tarjeta` en `pipeline/datos.py`) con esas reglas, y nunca pone más de dos planos seguidos del mismo modo. Para forzar un modo, escribe `"tarjeta": true` o `"tarjeta": false` en los `params` del plano.
- **HACER:** que la tarjeta tenga borde blanco **apagado**, esquinas redondeadas y el canto (la profundidad) asomando **arriba y a la izquierda**, en formato **16:9, 4:3 o 3:2** (`marco` o `formato`). Las fotos verticales pueden ir en 3:4 o 1:1.
- **HACER:** que la pantalla completa lleve un Ken Burns más marcado, una viñeta y un degradado oscuro abajo para que se lea el texto.
- **EVITAR:**
  - todo en tarjeta o todo a pantalla completa;
  - una foto chica o pixelada a pantalla completa;
  - copias desenfocadas de la foto detrás;
  - tarjetas vecinas asomando al lado;
  - bordes que brillen fuerte.

## 2. Todo se mueve
- **HACER:** que todo lo que se ve se mueva un poco siempre, deslizando e inclinándose despacio (`useFlota`), y que las fotos lleven un Ken Burns lento.
- **EVITAR:** que algo quede quieto, aunque sea un segundo.

## 3. Transiciones (la regla más importante)
- **HACER:** usar los paneos `sube`, `baja`, `izquierda` y `derecha`. La tarjeta que sale se va **entera** fuera de cuadro, acelerando y con desenfoque (0,5 s). La nueva entra **desde fuera de cuadro**, frenando y con desenfoque (0,75 s), con la misma velocidad, así que se lee como un solo movimiento de cámara.
- **HACER:** cambiar la dirección: nunca tres paneos seguidos hacia el mismo lado.
- **HACER:** usar `corte` o `disuelve` solo de vez en cuando, como pausa.
- **EVITAR:** que lo que sale y lo que entra se toquen o se crucen.
- **EVITAR:** que algo se desvanezca o se corte a medio camino.
- **Desde el 9-dic-2026 no hay transiciones prohibidas:** el dueño pidió el catálogo entero de la referencia, también destello, iris, cubo y glitch. Cuál usar y cuándo está en §11.1. Los paneos siguen siendo la base entre tarjetas del estudio.

## 4. Texto
- **HACER:** usar pocas frases en pantalla, solo en los momentos clave, con la palabra importante en rojo (`rojo`).
- **HACER:** que cada palabra aparezca en 2.5D **cuando la voz la dice**: se levanta desde atrás, girada, con desenfoque (`aparece25`).
- **HACER:** cuidar que un número y su texto formen **un solo bloque** que entra y sale a la vez, y que el número entre recién cuando lo anterior ya salió.
- **HACER:** poner la frase con `pos: "derecha"` cuando la tarjeta está corrida a un lado (`Medio` con `lado: "izquierda"`).
- **EVITAR:** los subtítulos completos, el texto que aparece de golpe y escribir cifras en la voz (van con letras).

## 5. Material real, no dibujado
- **HACER:** usar fotos y videos **reales** de Wikimedia Commons u Openverse con licencia PD, CC0 o CC BY.
- **HACER:** dibujar en código solo el texto, los números, las líneas, los mapas y la pizarra.
- **EVITAR:** dibujar a mano sitios web, ventanas, logos, personas o caritas, porque se ve falso. Una rosa de los vientos dibujada tampoco sirve: busca un objeto real fotografiado.
- **EVITAR:** usar material con licencia NC, ND o SA (`recursos.py` lo rechaza).
- **EVITAR:** subir al repo material de otros (videos, voces). Las escenas de películas solo entran como recurso `"youtube"` de uso justo, que se baja al renderizar (§9).

## 6. Variedad de escenas (solo 2D y 2.5D)
El canal usa **solo 2D y 2.5D**: no hay objetos modelados en 3D (decisión del usuario del 10-dic-2026, §12). Sí vale el **efecto 3D sobre algo plano**: fotos, recortes, textos y papeles que se inclinan, flotan y tienen profundidad y paralaje. Alterna los tipos para que nunca se repita el mismo bloque tres veces seguidas, y que haya algo con profundidad (2.5D) por lo menos cada 90 s.

| Tipo | Bloques | Para qué sirve |
|---|---|---|
| Foto o video | `Medio` (`img` o `video`) | El material real, en tarjeta o a pantalla completa (`tarjeta`). `lado` deja sitio a una frase. |
| Recorte 2.5D | `Recorte` | Personas u objetos **sin fondo** flotando en el estudio, con sombra. `fondo` añade una foto en una tarjeta detrás. |
| Notas | `Notas` (`postit` o `libreta`) | Pistas, listas y teorías escritas a mano. |
| Mapa | `MapaRuta`, `MapaRed` | Rutas y lugares. |
| Pizarra | `Pizarra` | Personas del caso con chinchetas y sello. |
| Profundidad | `Titulo3D`, `FotoProfundidad` | Un respiro de volumen: texto o foto con efecto 3D. (`Barco3D`, `Ordenador3D` y `Rejilla3D` se retiraron: eran 3D modelado.) |
| Escena 2.5D | `Escena25D` | **Toda recreación:** fondo + personas y objetos en capas, con cámara real (§10). |
| Mapa en vuelo | `MapaVuelo` | Lugares y rutas: la cámara vuela sobre el mapa de un punto a otro (§10). |
| 2D | `FechaGrande`, `Contador`, `LineaTiempo`, `Documento` | Fechas, cifras y documentos. |

### Recursos nuevos (en `storyboard.json`, sección `recursos`)
- **Recorte sin fondo:** `{"commons": "Foto.jpg", "recorte": true}`. Se recorta en la nube con rembg (isnet-general-use). Funciona bien con retratos sobre fondo liso y objetos de museo. Un PNG de Commons que ya viene transparente se usa tal cual.
- **Hecho con Google Flow:** `{"flow": "pasillo_hotel.jpg"}` (o un clip `.mp4` con `"desde"` y `"dura"`). El archivo va en `episodios/<EP>/flow/` y se sube con el episodio: es nuestro. Sirve para recrear lo que no tiene foto real: escenas, lugares, objetos y **personas de espaldas, en silueta o con la cara en sombra** (nunca la cara reconocible de una persona real). Estilo de las peticiones: foto real cinematográfica 16:9, documental de crimen, luz baja, grano de película, la época del caso, sin textos ni logos ni sangre. Acepta `"recorte"`, `"caja"` y `"borrar"` igual que las fotos. Lo que existe de verdad (documentos, fotos de archivo, mapas) sigue saliendo de Commons y Openverse.
- **Video:** `{"video": "Archivo.webm", "desde": 18, "dura": 12}`. Se baja el archivo entero y se recorta a un mp4 sin audio. **Elige videos cortos** (menos de 2 min): Commons limita las descargas y no deja saltar dentro de un webm por HTTP.

## 7. Sonido
- **HACER:** usar pocos efectos, bajos y graves; la voz siempre por encima. Cada paneo lleva solo un «aire» suave.
- **EVITAR:** un golpe o un «whoosh» fuerte en cada cambio y que los efectos se pisen.

## 8. Antes de gastar nube
1. Corre `python pipeline/enigma.py validar EPxxx`; tiene que dar ✓.
2. Corre `python pipeline/enigma.py datos EPxxx --estimar` y luego `npx tsc --noEmit -p .`.
3. Lanza un render con `calidad=fotos` y revisa la hoja de cuadros antes de pedir el `final`.

## 9. Lo que se ve «rancio» y cómo evitarlo (lección del EP002, BonziBuddy)
La primera versión de BonziBuddy se veía rancia: imágenes de stock que no eran el tema, gráficos de plantilla, una voz plana y música sintetizada. La referencia, en cambio, muestra **el objeto real del caso todo el tiempo**.
- **Mostrar el tema de verdad.** Si el caso es un programa, una página o un personaje, hay que verlos: capturas de época, el personaje original y su página. Para eso están los recursos de **uso justo** (`"usoJusto": true`). Se bajan en la nube al renderizar, nunca se suben al repo, y quedan en `creditos.json`. Úsalos cortos y siempre con la voz comentando.
  - `"web": "http://sitio.com/", "fecha": "AAAAMMDD…"`: captura de la página en Wayback Machine. Se muestra con el bloque **Navegador** (Internet Explorer de XP), que puede sumar un diálogo de descarga o una alerta falsa.
  - `"youtube": "ID o URL", "desde": 83, "dura": 6, "titulo": "Película (año)"`: **escena de una película o de un video, siempre sacada de YouTube** (no de otro lado). Se baja solo ese trozo, a 720p y sin audio, en la nube al renderizar. Se usa con `Medio` (`"video": "<clave>"`) como cualquier video. Máximo 20 s por recurso; mejor 3-8 s y con la voz encima. Si YouTube bloquea a la nube («confirma que no eres un bot»), corre en la PC `python pipeline/clip_youtube.py EPxxx <clave>`: deja el trozo en Drive (`CuartoOscuro/clips/EPxxx/`) y el render lo toma de ahí. **Ojo:** las escenas de películas pueden traer reclamos de Content ID (la ganancia del video se va al dueño); cuanto más cortas y comentadas, menos riesgo.
  - `"agente": "Bonzi"`: los sprites y animaciones ORIGINALES de un personaje de Microsoft Agent (Bonzi, Peedy, Clippy, Merlin, Genie…), con el bloque **Personaje**: silueta que se revela, rótulo enorme detrás y desintegración.
- **Nada de stock genérico** (manos tecleando, gente cualquiera) cuando el tema tiene su propio material.
- **Abrir con la recreación del momento más fuerte** (ver §0), no con años ni fechas. **Anios** queda para más adelante, cuando la historia salta en el tiempo.
- **Música real:** `"musica": {"pista": ["Investigations"]}` baja pistas de Kevin MacLeod (incompetech, CC BY 4.0, se acredita sola). No uses la música sintetizada en episodios nuevos.
- **Voz de Google AI Studio (Gemini):** `"voz": {"motor": "gemini", "gemini": "Charon", "estilo": "…"}`. El tono sale de la voz elegida y de la nota de `estilo`. Escribe el guion como un buen canal de YouTube: cercano, como contando un secreto, con frases cortas antes de las revelaciones. Mide la duración con la voz real, no con la estimación. Es la única voz del canal.
## 10. Escenas 2.5D en capas (la técnica del canal de referencia)
Decisión del dueño del canal (9-dic-2026): **nada de una sola imagen plana con todo adentro.** Cada recreación se arma por capas, como en After Effects, y la cámara se mueve dentro de ella.
- **HACER: separar las piezas en Google Flow.** Por cada escena:
  - un **fondo** (plano del lugar) **sin personas**, 16:9. Lleva `"profundidad": true` para el camera mapping;
  - cada **persona** u **objeto** en su **propia imagen**, sobre fondo liso gris claro y con la misma luz que la escena. Lleva `"recorte": true`, porque rembg le quita el fondo en la nube.
- **HACER: componerlas con `Escena25D`** (`fondo` + `capas` a distintas distancias `z`):
  - **paralaje y camera mapping:** lo cercano se mueve más que el fondo, y el fondo tiene relieve;
  - **push-in / pull-out** (`camara.mov`): acercarse en una revelación y alejarse para mostrar el contexto;
  - **speed ramps** (`camara.rampa`): `golpe` (rápido y después lento) para un impacto; `lenta-rapida` para la tensión;
  - **camera shake / wiggle** (`camara.temblor`, `camara.sacudones` en la palabra fuerte);
  - **rack focus** (`camara.foco`): el foco pasa de un objeto cercano a la persona, o al revés, cuando la voz lo nombra;
  - **puppet pin** (`capa.pin: "persona"`): toda persona respira y se mueve un poco;
  - **motion graphics y composición:** polvo en el aire, la luz de una pantalla que parpadea (`luz`), la viñeta y el texto 2.5D encima.
- **HACER: archivos y documentos en papel (paper cut-out).** Usa `Escena25D` con un fondo de escritorio o de corcho. Las fotos reales, recortes de diario y documentos van como capas con `"papel": true`: llevan borde rasgado, sombra y un giro leve.
- **HACER: mapas animados con `MapaVuelo`.** La cámara vuela de una parada a otra; en los viajes largos sube y vuelve a bajar. También dibuja rutas, países resaltados y arcos de contagio.
- **HACER: pizarra de detective con `Pizarra` y `"hilo": "rojo"`.** Las líneas conectan a las personas del caso: fotos reales de Commons cuando existen y siluetas cuando no.
- **HACER: usar imágenes reales y personas reales** (Commons u Openverse, PD, CC0 o CC BY) para los lugares, los documentos y las personas públicas del caso. Van como capas de papel o en la pizarra.
- **EVITAR:**
  - una imagen de Flow con personas adentro puesta en `Medio` o `FotoProfundidad`. `validar.py` lo rechaza: las imágenes de Flow van en `Escena25D`;
  - pedirle a Flow la escena completa «con todo».

- **Efectos de ElevenLabs:** boom, aire, pop, clic, error, golpe, subida… se generan una vez con ElevenLabs y quedan en caché (`EFECTOS` en `pipeline/elevenlabs.py`). Para volver a los sintetizados: `"efectos": "sintetizados"`.

## 11. Catálogo audiovisual completo (todo lo medido en los 20 videos de la referencia)
Pedido del dueño (9-dic-2026): **que el motor tenga todo lo que usa la referencia**, para que los videos salgan parecidos, con calidad y fluidez. Las medidas están en `analisis_detrasdelenigma/6_MISION20.md`. Para cada pieza va qué es, cómo se pide en el storyboard y cuándo se usa. La prueba con una pieza por plano es `episodios/EP902_catalogo`.

**Ritmo de la referencia (para elegir bien):**
- un plano mediano dura **1,6 s**;
- hay **20-28 cambios por minuto** en el cuerpo y **unos 27 en el primer minuto**;
- **la mitad de los cambios son cortes secos**;
- **nada queda quieto**: la cámara deriva un 1 % del ancho por segundo, casi siempre hacia arriba o hacia abajo, o empujando hacia adentro.

### 11.1 Transiciones (`"transicion"` del plano: es la que lleva al plano siguiente)
| Nombre | Cuadros | Cómo se ve | Cuándo | Sonido |
|---|---|---|---|---|
| `corte` | 0 | corte seco | **la mitad de los cambios**; ráfagas de 0,4-0,8 s en las enumeraciones | ninguno (`"golpeCorte": true` suma un golpe suave) |
| `desenfoque` | 11 | sale desenfocándose y empujando hacia adentro; la nueva llega borrosa y se enfoca | la «suave» del canal, entre escenas del mismo tramo | aire suave |
| `disolvencia` | 4 | fundido muy corto | cambio tranquilo dentro de una idea | ninguno |
| `adentro` | 8 | la cámara entra en la imagen y corta en el punto más cercano | ir al detalle, «miremos más de cerca» | aire |
| `negro` | 8 | baja a negro y sube la siguiente | **antes de una fecha** o de una frase sobre negro | ninguno |
| `desliza` | 10 | la nueva entra de lado, inclinada, encima de la anterior | sumar una pieza más (otra prueba, otra captura) | aire |
| `cae` | 14 | la tarjeta nueva cae desde arriba y se apila | armar un collage de documentos de a uno | aire + papel |
| `volteo` | 8 | la tarjeta gira de canto y del otro lado está la siguiente | «la otra cara»: apariencia contra realidad | aire |
| `empuje` / `empujelado` | 10 | lo que sale sube (o se va de lado) y lo nuevo frena | cambio con energía | boom + aire |
| `golpe` | 6 | lo nuevo aparece grande y desenfocado y se asienta | un golpe de impacto (pantalla azul, la revelación) | boom |
| `zoomradial` | 10 | zoom con colores corridos | salto brusco de lugar o de época | aire + boom |
| `zoom` | 12 | la cámara atraviesa la imagen y se acerca a la siguiente | pasar «a través» a otro lugar | whoosh |
| `atraviesa` | 24 | la cámara atraviesa un **texto gigante** (`params.atraviesa`: `"4 DE ENERO"`) | salto a una fecha clave | whoosh + boom |
| `barrido` | 12 | una cortina de borde suave cruza la pantalla | cambio de tema dentro del tramo | whoosh corto |
| `latigo` | 10 | paneo rapidísimo con mucho desenfoque | «mientras tanto, en otro lado…» | látigo |
| `humo` | 20 | una nube de humo llena la pantalla y deja la escena nueva | transición «de material»: fuego, niebla, misterio | soplo largo |
| `luz` | 14 | quemado de película cálido: bandas ámbar que cruzan y un resto de luz en el borde (§11.10) | **cambio de sección** (Kryptos, Satoshi, Jonathan James, Pirate Bay, Marcus) | aire |
| `quemado` · `gira` · `tapa` · `persiana` · `lente` · `pared` · `cruza` | 8-24 | ver §11.10 | | |
| `tinta` | 18 | una mancha de tinta con gotas crece y revela la nueva | pasar a una ilustración o a un recuerdo | «shhh» húmedo |
| `tunel` | 16 | la cámara cruza anillos rojos | entrar al «mundo oscuro» (red, virus, internet profundo) | zumbido + boom |
| `destello` | 6 | se sobreexpone a blanco y la nueva entra quemada | **un solo golpe** fuerte (la foto, el disparo, el flash) | golpe |
| `iris` | 16 | un círculo se abre desde el centro | revelar algo escondido (estética retro o VHS) | aire |
| `cubo` | 18 | las dos imágenes giran como caras de un cubo | pasar de un sistema a otro, comparar | whoosh corto |
| `glitch` | 10 | franjas que se corren y colores separados | hackeo, error, señal que se corta | glitch |
| `sube` / `baja` / `izquierda` / `derecha` | 36 | el paneo del estudio (§3) | la base entre tarjetas del estudio | aire suave |

**Proporción recomendada en un episodio:**
- un 50 % de cortes;
- un 20 % de `desenfoque`;
- un 15 % entre `disolvencia` y `adentro`;
- `negro` antes de cada fecha;
- el resto, paneos y una de impacto por tramo (`destello`, `glitch`, `tunel`, `humo`, `tinta`, `iris` o `cubo`).

Nunca dos de impacto seguidas.

### 11.2 Cambios de tramo y revelaciones (sonido medido en los espectrogramas)
- **`"tramo": true`** en el plano que **empieza** un tramo nuevo: un **riser de 0,8 s muere justo en el corte**, y la música se calla 1,2 s antes y vuelve con el plano nuevo (en la referencia la música «cambia de sección» en el corte).
- **`"revela": true`** en el plano de una revelación: **golpe grave** en el corte, y la voz entra un instante después.
- **El resto de los cortes no lleva efecto:** la voz sigue y la imagen cambia sola.

### 11.3 Texto en pantalla (`"claves"` del plano: `{"texto", "en", "estilo", …}`)
| Estilo | Cómo se ve | Ejemplo y cuándo |
|---|---|---|
| `frase` | blanco con brillo, palabra por palabra con la voz; la palabra clave va en `"rojo": [...]` | la frase de la voz en pantalla. `"ultimaGris": true` = la última palabra entra gris y se aclara |
| `pila` | líneas separadas con ` / ` que se apilan cuando la voz dice la primera palabra de cada una; las de arriba suben | **la triple negación**: `"NO SIGUE NORMAS / NO EXIGE REGISTRO / NO GUARDA MEMORIA"`. `"color": "blanco"` o `"fuente": "pixel"` |
| `rojo` | frase corta grande en rojo con brillo | preguntas y cifras: «¿Quién lo creó?» |
| `titulo` | letras blancas con relieve | «Esta es la historia de…» |
| `fecha` | negrita cursiva enorme, letra por letra; lo que va entre `*` sale en cursiva fina | `"30 DE *Junio* DE 1999"` |
| `descifra` | letras al azar que se ordenan | `"LONDRES 4 DE JULIO 2011"`, códigos, contraseñas |
| `teclea` | máquina de escribir con cursor | `"NADA TE SIGUE"` (`"color": "rojo"`, `"fuente": "pixel"`) |
| `lugar` | rótulo de noticiero arriba a la izquierda | `"NUEVA YORK, 2008"` sobre material de archivo |
| `pegatina` | etiqueta blanca con letra a mano que se escribe sola | `"Once de la mañana, Francia"` sobre un mapa o una foto |
| `resaltador` | tira de papel a máquina con resaltador amarillo (`"color": "azul"`) | la frase clave de un documento |
| `cita` | serif cursiva fina sobre un velo oscuro, palabra por palabra | **citas reales** de cartas, correos o mensajes |
| `traduce` | el original (`"de"`) se convierte en español letra por letra mientras la voz lo lee | mensajes en inglés: nunca dejar un texto en inglés sin traducir |

Posiciones (`"pos"`): `abajo`, `centro`, `arriba`, `izquierda`, `derecha`, `arribaizq` y `abajoizq`.

### 11.4 Marcas sobre la imagen (`params.marcas` en cualquier bloque)
Coordenadas en px desde el centro de la pantalla. En `Escena25D` llevan además `"z"` (la capa sobre la que están) y **siguen a la cámara**. Cada una puede llevar `"en"`.

| Tipo | Para qué (en la referencia) |
|---|---|
| `recuadro` `{x, y, w, h, texto?}` | recuadros rojos sobre capturas: «esto es lo importante» (A858, Silk Road) |
| `circulo` `{x, y, r}` | círculo rojo a mano alrededor de alguien o de algo |
| `anillo` `{x, y, r, texto?}` | anillo rojo punteado que gira, con una palabra en cursiva («por Estocolmo») |
| `etiqueta` `{x, y, tx, ty, texto, color?}` | punto + línea roja hasta una etiqueta negra (Chernóbil); `"amarilla"` (Kryptos) o `"blanca"` = pegatina a mano |
| `mide` `{x1, y1, x2, y2, texto?}` | línea roja que mide un objeto («3 metros») |
| `contorno` `{puntos: [[x, y], …]}` | línea blanca punteada que dibuja el contorno de un edificio en la foto satelital: «aquí» |
| `hilo` `{desde, hasta}` | hilo rojo con chinchetas entre dos pruebas (tablero de investigación) |
| `flecha` `{x1, y1, x2, y2}` | flecha roja que se dibuja |
| `contador` `{x, y, de, a, sufijo?}` | **contador dentro de un objeto** (la pantalla del cajero que cuenta) |
| `foco` `{x, y, r}` | reflector: todo se oscurece menos un círculo (siluetas bajo un foco) |

### 11.5 Escena 2.5D: lo nuevo de `Escena25D` (además de §10)
- **Texto 3D dentro de la escena:** una capa `{"texto": "MUSTAFA", "z": 0.8, "tam": 300, "fuente": "impacto"}`.
  - Con **z menor que la persona** queda **detrás de ella**: el nombre gigante detrás del personaje.
  - Con **z mayor** queda delante y desenfocado: «tres hombres encapuchados».
  - Tiene paralaje y rack focus como cualquier capa.
- **Ícono metido en la escena:** `{"icono": "carpeta", "color": "amarillo", "z": 3}`, por ejemplo la carpeta en las manos del hacker.
- **Siluetas:** en una capa de persona, `"silueta": "blanca"` (brilla), `"roja"` o `"negra"`. Sirven para **recrear sin caras** dentro de fotos reales (Ricky McCormick) o una silueta bajo un foco (Zodiaco).
- **`"sinFondo": true`** con `"fondoColor": "#000"`: siluetas o textos sobre negro con estrellas o polvo.

### 11.6 Color y textura del plano (cualquier bloque, en `params`)
- **`"color"`:**
  - `"rojo"`: monocromo rojo, el **mundo oscuro** de Silk Road;
  - `"verde"`: visión nocturna y vigilancia;
  - `"sepia"`: época;
  - `"bn"`: archivo;
  - `"frio"`: verde azulado de hacker;
  - `"calido"`;
  - `"vhs"`: líneas, colores corridos y una banda que pasa.
- **`"colorEn": "palabra"`:** el color entra en esa palabra (antes se ve natural). Por ejemplo, Redoine: «la imagen se tiñe de rojo».
- **Regla de los dos mundos:** lo normal va a color natural y lo oscuro en `"color": "rojo"`.
- **`"aberracion": 4`:** colores corridos en los bordes (Habitación 1046).
- **`"congelar": {"en": "traba", "dura": 4.5, "cada": 6}`:** la imagen se traba (el sistema que se cuelga).
- **`"parpadeo": {"en": "…", "dura": 2}`:** parpadeo a pantalla completa, nunca más de 3 por segundo.
- **`"encuadre": "arriba"`** (bloque `Medio`): qué parte de la foto se ve cuando no entra entera. Los retratos en tarjeta 16:9 van con `"arriba"`, para no cortar la cabeza.
- **Paleta del episodio:** `"paleta": {"tinte": "#1d3a48", "fuerza": 0.2, "vineta": 0.3}` en el storyboard. Es un tinte y una viñeta comunes, para que material de fuentes distintas parezca uno solo.

### 11.7 Bloques nuevos
- **`Iconos`:** motion graphics 2D de íconos de línea blancos con brillo sobre negro. Los íconos están en `src/comun/Iconos.tsx`: usuario, hacker, monitor, laptop, calavera, candado, globo, sobre, documento, carpeta, teléfono, pistola, dinero, bitcoin, servidor, wifi, bicho, escudo, alerta, reloj, ojo, llave, red, edificio, cárcel y más. Modos:
  - `diagrama`: nodos y enlaces con flechas;
  - `transforma`: un sobre que se abre en 9 documentos;
  - `fila`: uno se pone rojo y lo rodea un círculo a mano;
  - `multiplica`: uno que se vuelve muchos;
  - `red`: una silueta con líneas a muchos usuarios y un contador que sube;
  - `circulos`: íconos dentro de círculos rojos;
  - `choque`: dos íconos que chocan.
- **`Comparar`:** «Apariencia» contra «Realidad» lado a lado, con foto y líneas. El lado derecho va en rojo.
- **`Chat`:** comentarios reales como burbujas que se apilan. `final` los desenfoca bajo una palabra roja («INDIGNACIÓN»).
- **`Objeto3D`** (objetos planos con efecto 3D; la moneda, la laptop, la maqueta y la bóveda se retiraron porque eran 3D modelado):
  - `sello`: péndulo con línea punteada;
  - `muro`: pared de fotos flotando;
  - `chapa`: chapa perforada con datos en etiquetas amarillas;
  - `reproductor`: reproductor de líneas con comentarios en código;
  - `reloj`: digital, «08:00»;
  - `calendario`: en la pared, con la luz de la persiana. **La fecha va dentro de la escena**, no en una tarjeta sola, como en los videos más nuevos.

### 11.8 Material: películas y series
Como en la referencia (Zodiaco, Chernóbil), se pueden usar escenas de películas o series para recrear lo que no tiene foto.
- Van siempre como recurso `"youtube"` con `"usoJusto": true` y `"titulo"` (§9). Se bajan en la nube al renderizar y **nunca se suben al repo** (es público).
- **Ojo:** traen riesgo de **Content ID**, porque la ganancia del video se le puede ir al dueño. Cuanto más cortas (3-8 s), con la voz encima y comentadas, menos riesgo.
- La alternativa sin riesgo es la recreación en capas con Flow (§10).

### 11.9 Voz y mezcla (lo medido)
- **Voz:**
  - unas 170 palabras por minuto, con frases de 10-16 palabras;
  - el énfasis lo hace el guion (frase corta + palabra final fuerte), no el volumen;
  - una **pausa de unos 1,9 s después de «Esta es la historia de…»**: en el storyboard, `"pausa": 1.9` en ese plano.
- **Mezcla:**
  - a −16 LUFS, con la voz comprimida y la música unos 15 dB por debajo;
  - efectos graves y pocos: nada de sonidos de caricatura.

### 11.10 Lo nuevo del re-análisis cuadro a cuadro (10-dic-2026)
El dueño pidió copiar **todas** las transiciones, efectos y animaciones de los 20 videos. Se volvieron a mirar los ganchos (0-40 s) a 30 cuadros por segundo; las notas están en `analisis_detrasdelenigma/mision20/notas_reanalisis.md`. La prueba con una pieza por plano es `episodios/EP903_reanalisis`.

**Transiciones nuevas o corregidas** (`"transicion"`):
| Nombre | Cuadros | Cómo se ve (medido) | Dónde |
|---|---|---|---|
| `luz` | 14 | **corregida**: quemado de película cálido. Bandas verticales ámbar y crema entran por la izquierda con el canto oscuro de la película, todo queda ámbar 2-3 cuadros y queda un resto de luz en el borde derecho | Kryptos, Jonathan James, Satoshi, Pirate Bay, Marcus (la más usada del canal entre secciones) |
| `quemado` | 8 | quemado frío: banda crema con bordes rojo y cian sobre negro; la nueva aparece en un óvalo con viñeta | Silk Road (de la fecha a la primera escena) |
| `gira` | 12 | la nueva llega grande, girada 40° y desenfocada, y frena derecha | Kryptos (después de una `luz`) |
| `tapa` | 18 | la nueva sube desde abajo con desenfoque vertical; la anterior queda atrás, chica y oscura | Kryptos, Satoshi (Wikipedia → titular) |
| `persiana` | 18 | la nueva baja como una persiana de garaje, con listones | Kryptos |
| `lente` | 14 | un círculo chico aparece a un costado, viaja al centro y crece hasta llenar la pantalla (lupa) | Pirate Bay, Marcus, Chernóbil |
| `pared` | 24 | la cámara pasa por detrás de una pared de piedra en primer plano que cambia la escena | Mustafa |
| `cruza` | 16 | la cámara atraviesa: la escena vieja crece y se va a la derecha con borde rojo y cian; la nueva aparece oscura por la izquierda | Habitación 1046 |

**Fotos, capturas e íconos que aparecen ENCIMA** (`params.encima`, en cualquier bloque; lo de atrás sigue):
`[{"img" | "icono", "x", "y", "w", "h", "aparece", "marco", "giro", "pie", "dato", "silueta", "recorre", "desplaza", "atras", "en"}]`
- `aparece`:
  - `linea`: **el marco a mano que se abre desde una línea**. Es lo más repetido del canal (Jonathan James 2 veces, Satoshi, Pirate Bay, Pirámides): una línea blanca crece del centro y se abre en alto;
  - `sube`: el documento que sube y tapa;
  - `gira`;
  - `persiana`: la bandera que baja;
  - `rueda`: la moneda que entra rodando;
  - `vuela`: las miniaturas en fila;
  - `cae`: el banco rojo;
  - `brota`: los árboles del paisaje de siluetas;
  - `sello`: la mano roja;
  - `aterriza`: la página de 4chan que cae encima, enorme y transparente, como doble exposición, y se asienta en 8 cuadros (Cicada 3301);
  - `funde`.
- `marco`: `mano`, `blanco`, `redondo`, `perfil` (perfil anónimo de 4chan), `vidrio` (baldosa de vidrio de BonziBuddy) o `ninguno`.
- `pie`: el nombre debajo del retrato («BETTY LOU JENSEN»). `dato`: el texto al costado («16 años»).
- `silueta`: `"blanca"`, `"roja"` o `"negra"` sobre un recorte. **Las siluetas sí pueden repetirse.**
- `recorre`: px que se mueve mientras está (el auto que cruza).
- `desplaza`: px que la captura se desliza hacia arriba adentro del marco (se lee).
- `atras`: `"desenfoca"` u `"oscurece"`, para que lo que ya estaba se aparte.

**Marcas nuevas** (`params.marcas`):
- `resalta` `{x, y, w, h, color}`: el resaltador que pasa sobre la frase de la imagen. Rojo en Satoshi (Wikipedia, el titular) y amarillo en las cartas.
- `cinta` `{texto?, dura?}`: dos cintas de «escena del crimen» cruzadas en primer plano y la escena desenfocada; a los `dura` segundos hacen rack focus y se van (Ricky McCormick).
- `etiqueta` con `"color": "linea"` y `tx, ty`: línea blanca recta que sale del borde y un número blanco que entra desenfocado, sin caja («64», «128», «256» al lado de los posts de A858).
- `lapso` `{fechas, texto, y?, x1?, x2?}`: la regla de tiempo de Habitación 1046. Una línea blanca cruza, crece la etiqueta roja («TRES DÍAS DESPUÉS»), salen dos topes y las fechas encima. Va bien antes de `cruza`.
- `flecha` con `curva` (la flecha roja curva de BonziBuddy).
- `contorno` con `"cerrado": false, "solido": true`: ruta gruesa que brilla (el río de Chernóbil, la ruta del ejército en Pirámides).

**Textos nuevos** (`"claves"`):
- `marcador`: líneas con « / ». Las palabras suben con desenfoque. Las líneas sin barra van amarillas con brillo; con `"barras": ["", "azul"]` llevan un resaltador que crece detrás.
  - `"fuente": "serif"`: la fecha negra sobre la tira amarilla de Marcus.
  - `"entra": "derecha"`: «Inaugurada en 1990» entra de costado.
  - Kryptos y Marcus.
- `caligrafia`: «Es viernes.» en caligrafía enorme. Con `"color": "rojo"` y chica, es el «St. Charles» de Ricky.
- `rasgado`: tiras de papel rasgado con letra de marcador que se apilan («Pero no hay violencia / No hay resistencia», Mustafa).

**Efectos de plano** (`params`):
- `"cine": true`: franjas negras de cine sobre material de época (Pirámides).
- `"ondea": true` (o 0,4): la imagen flamea como una tela (la bandera de Francia, Redoine).

### 11.11 Fondos propios (10-dic-2026)
El estudio gris con foco al centro es el de la referencia. Para que el canal tenga cara propia hay 7 fondos más de la misma familia (neutros y oscuros, para que el texto blanco y las tarjetas resalten), todos con movimiento lento:

| Fondo | Qué es |
|---|---|
| `estudio` | el gris con foco al centro (por defecto) |
| `grafito` | gris carbón con textura de concreto y una luz que barre de costado |
| `cuadricula` | piso de cuadrícula en perspectiva (2.5D) que avanza y se pierde en la niebla |
| `baldosas` | pared de cuadrados de tonos distintos; algunos se encienden y apagan |
| `puntos` | trama de puntos en dos capas con paralaje (2.5D) |
| `niebla` | casi negro con bancos de niebla que pasan |
| `rayas` | rayas diagonales finas que se deslizan |
| `foco` | negro con un cono de luz desde arriba que se balancea y polvo en el aire |

- Para todo el episodio: `"estudio": "grafito"` en el storyboard.
- Para un plano: `"estudio": "foco"` en `params`. Solo se ve en los planos con tarjeta.
- Elige uno por episodio como base y cambia solo en los momentos fuertes (el `foco` para una revelación, la `niebla` para lo que no se sabe).

### 11.12 Animaciones estrenadas en EP004 (Cicada 3301)
- `Foro`: hilo de un foro anónimo con diseño propio, inclinado en 2.5D. La cámara baja y el mensaje clave (texto blanco sobre negro) se escribe solo. `params.posts`, `params.clave {lineas, firma, en}`.
- `Estego`: la imagen (o un `mensaje` de texto sobre negro) se parte en una grilla de píxeles que se levantan y se dan vuelta (ceros y unos). En el medio queda el texto escondido, que se descifra.
- `Globo`: la Tierra como esfera (mapa proyectado, no modelado) que gira hacia cada ciudad cuando la voz la nombra, con pulso rojo, línea entre ciudades y contador (`contador`, `total`).
- `Runas`: página de un libro en runas que se entinta. Una franja de luz la lee y un grupo de runas se pone rojo con su traducción encima (`texto`).

## 12. Reglas del usuario: nada se repite en un video (9-dic-2026)
El validador las revisa (`pipeline/validar.py`, `_sin_repetir`) y no deja renderizar si no se cumplen.

**Regla 1. Cada imagen se usa una sola vez en el video.** Personas, objetos, fondos, fotos y videos: si una imagen ya apareció, la siguiente vez va otra. Vale también dentro de un mismo plano: el muro de fotos de `Objeto3D` pone una tarjeta por imagen y no las repite.
- **Excepción automática: las siluetas.** Una capa con `"silueta"` no muestra la foto, así que puede volver a usar el mismo recorte de una persona u objeto.
- **Excepción a mano, solo si es necesario:** si de verdad no existe otra imagen (por ejemplo, la única foto real del acusado), pon `"repetir": "por qué"` en el recurso.
- **Al planear el paso 4 (imágenes):** cada escena pide a Flow su propio fondo y sus propios recortes. Si la historia vuelve a un lugar, se usa otro ángulo, otro momento del día u otro encuadre, no la misma imagen. Cuenta cuántas imágenes necesita el guion antes de pedirlas.

**Regla 2. Solo 2D y 2.5D, y cada episodio estrena sus animaciones (10-dic-2026).**
- **No hay animaciones 3D modeladas.** Se retiraron `Barco3D`, `Ordenador3D` y `Rejilla3D`, y la moneda, la laptop, la maqueta y la bóveda de `Objeto3D`. El validador no las deja usar (solo siguen para los episodios viejos con `"legado": true`).
- **El efecto 3D sí se queda, porque es aparte:** fotos y tarjetas que se inclinan, recortes con profundidad y paralaje (`Escena25D`), texto 2.5D, el sello que cuelga, el reloj, el calendario, el mapa inclinado, y las transiciones `cubo` y `volteo`.
- **«Animación»** es cada bloque, y en `Iconos` y `Objeto3D` cada modo por separado (por ejemplo `Iconos (red)`). No cuentan los bloques BASE, donde el material del episodio da el aspecto: `Escena25D`, `Medio`, `FotoProfundidad`, `Recorte`, `Documento`, `Notas`, `Archivo`, `Navegador`, `TarjetasFlotantes`, `Carpeta` y `Pizarra` (`BLOQUES_BASE` en `pipeline/comun.py`). Igual conviene variar su cámara y su armado.
- **Cada episodio estrena sus animaciones.** Las que ya usó un episodio anterior (de número menor y sin `"prueba"`) no se vuelven a usar. Para el episodio nuevo se crea en el motor una animación 2D o 2.5D nueva: un bloque nuevo o un modo nuevo. En el paso 4 hay que planear qué animaciones nuevas necesita el guion y hacerlas antes del render. Esto incluye el mapa: si un episodio ya usó `MapaVuelo`, el siguiente necesita un mapa con otra animación.
- **Dentro del episodio, cada animación va una vez.** Solo si de verdad hace falta se repite, con el mismo estilo pero mostrando otra cosa (otro texto, otra imagen, otro lugar). Para eso, el plano que repite lleva `"repetirAnimacion": "por qué"`. El validador no deja repetirla idéntica.

Los storyboards de prueba (`"prueba": true`) y los viejos (`"legado": true`) no pasan por estas dos reglas.

## 13. Herramientas del motor (9-dic-2026)
Evaluadas a pedido del usuario. Quedaron las que mejoran la calidad o hacen el render más rápido.

| herramienta | estado | para qué |
|---|---|---|
| Remotion | ✅ es la base | arma el video cuadro a cuadro |
| Three.js | ✅ solo para 2.5D | las capas de `Escena25D` y `FotoProfundidad` (profundidad y paralaje). Los objetos modelados en 3D se probaron y se retiraron el 10-dic-2026: el canal es 2D y 2.5D |
| earshot | ✅ nuevo | efectos grabados de dominio público, monetizables y sin crédito |
| Openverse (audio) | ✅ nuevo | grabaciones reales con licencia libre: sirenas, multitudes, teléfonos |
| GSAP | ❌ descartado | Remotion ya hace las mismas curvas; dentro de Remotion GSAP recalcula toda la línea de tiempo en cada cuadro |
| HyperFrames | ❌ descartado | es otro motor completo; dos motores duplican todo. Sirve solo como idea de efectos |
| Theatre.js | ❌ descartado | es un editor para animar a mano con el mouse, y está sin actualizar desde 2023 |
| Real SFX | ❌ descartado | es una skill que no trae sonidos: hay que darle una biblioteca propia |

### 13.1 Sonido real
- **`"efectos": "earshot"`** (por defecto): los efectos del motor (boom, golpe, aire, whoosh, riser, papel, clic, obturador, pop…) salen de earshot.
  - Son tomas nuevas de grabaciones reales en dominio público, no sonidos de sintetizador.
  - El golpe se alinea con la palabra, y el riser termina justo en el corte.
  - Lo que earshot no tiene sigue sintetizado: pitidos de computadora, módem, zumbidos y la canción.
  - Si earshot falla en la nube, quedan los sintetizados y el render sigue.
- **`"sonidos"`** del storyboard: los sonidos propios del episodio.
  - `{"earshot": "rain on a window", "dura": 8}`: el pedido va en inglés, diciendo qué suena.
  - `{"openverse": "<id>", "desde": 1.5, "dura": 4}`: una grabación real. El id se elige con `python pipeline/enigma.py buscar-sonido "police siren"`, que muestra solo licencias CC0, dominio público o CC BY. Las CC BY se acreditan solas en `creditos.json`.
- **En el plano:**
  - `"sfx": [{"s": "sirena", "en": "policía", "vol": 0.5}]` hace sonar un sonido en una palabra;
  - `"ambiente": {"s": "lluvia", "vol": 0.22}` deja un fondo durante todo el plano. Se repite si es corto y entra y sale suave.
  - **Regla de mezcla:** la voz siempre encima. Un ambiente va de 0.15 a 0.3 y un efecto puntual de 0.3 a 0.6.

### 13.2 Render más rápido
- **Video:** se reparte solo en máquinas de GitHub según el largo, unos 80 s de video por máquina, de 2 a 16. Después se une con el audio.
- **Fotos de prueba:** un solo navegador para todos los cuadros (`pipeline/fotos.mjs`), en vez de abrir uno por cuadro.

