# Estilo de Cuarto Oscuro: qué hacer y qué evitar

Estas reglas salen de comparar cuadro por cuadro un documental de referencia con cinco versiones de un clon de estudio, y de las correcciones del dueño del canal. **Léelas antes de escribir o cambiar un storyboard, un bloque o una transición.** `pipeline/validar.py` revisa todas las que puede.

## 0. El arranque: una recreación, nunca una fecha
Decisión del dueño del canal: **los videos NO empiezan con una fecha** («4 de enero de 2012…»). Empiezan **recreando lo más impactante o interesante del caso**, como una escena de película sin voz, y el guion arranca cuando esa escena termina.
- **HACER:** que los primeros 8-15 s sean la escena misma, contada solo con imagen y sonido, y que termine en un corte fuerte (pantalla que se apaga, golpe a negro, puerta que se cierra). **Recién ahí entra la voz**, con la primera frase del guion.
- **Ejemplo (EP001, You Are an Idiot):** una persona real de espaldas frente al ordenador. Quiere cerrar la página, le salen miniventanas y cada vez más, hasta que se traba y aparece la pantalla azul mientras la cámara se acerca. El tubo se apaga y, ya en negro, la voz dice «Solo tenías que abrir un enlace.». Se hace con `Ordenador3D` en modo `gancho` con `"persona": "<recorte>"` y `"apagar": true`: el motor sabe cuándo se apaga y hace esperar a la voz.
- **Personas en la recreación:** una persona REAL recortada (Commons u Openverse con `"recorte": true` y, si la foto tiene más gente, `"caja": [x0, y0, x1, y1]` para quedarse con una sola; si igual queda un pedazo de otra persona pegado, `"borrar": [[x0, y0, x1, y1], …]` lo vuelve transparente, en fracciones de la foto original), **de espaldas o en silueta**. Nada de muñecos dibujados.
- **Escenas de películas:** solo como recurso `"youtube"` (ver §9), cortas y con `"usoJusto": true`.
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
  - es el 3D (barco, ordenador);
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
- **EVITAR:** destellos blancos, glitch, iris, cubo, tinta, barrido, zoom, látigo y luz. Están prohibidas en episodios nuevos; solo los episodios marcados `"legado": true` pueden usarlas.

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

## 6. Variedad de escenas (2D, 2.5D y 3D)
Alterna los tipos para que nunca se repita el mismo bloque tres veces seguidas y haya algo en 3D por lo menos cada 90 s.

| Tipo | Bloques | Para qué sirve |
|---|---|---|
| Foto o video | `Medio` (`img` o `video`) | El material real, en tarjeta o a pantalla completa (`tarjeta`). `lado` deja sitio a una frase. |
| Recorte 2.5D | `Recorte` | Personas u objetos **sin fondo** flotando en el estudio, con sombra. `fondo` añade una foto en una tarjeta detrás. |
| Notas | `Notas` (`postit` o `libreta`) | Pistas, listas y teorías escritas a mano. |
| Mapa | `MapaRuta`, `MapaRed` | Rutas y lugares. |
| Pizarra | `Pizarra` | Personas del caso con chinchetas y sello. |
| 3D | `Barco3D`, `Ordenador3D`, `Rejilla3D`, `Titulo3D`, `FotoProfundidad` | Un respiro de volumen. |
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
