# Estilo de Cuarto Oscuro: qué hacer y qué evitar

Estas reglas salen de comparar cuadro por cuadro un documental de referencia con cinco versiones de un clon de estudio, y de las correcciones del dueño del canal. **Léelas antes de escribir o cambiar un storyboard, un bloque o una transición.** `pipeline/validar.py` revisa todas las que puede.

## 0. El arranque: la voz desde el segundo 0, con lugar y fecha sobre una animación
**Cambió el 10-dic-2026 (análisis 2 de los 20 videos).** La regla vieja («nunca una fecha; 8-15 s de escena muda») era errada: en la referencia **la voz arranca en el segundo 0** y casi todos los ganchos dicen primero el lugar o la fecha («Londres, 4 de julio de 2011.», «Jueves 24 de abril de 1986.»). Lo que nunca hacen es ponerla sobre una tarjeta quieta: va **sobre una animación** (piso de cuadrícula con la fecha que vuela en 3D, palabras que entran una por una, mapa que se dibuja). El usuario eligió este molde para EP005 (gancho «La nota»).
- **El molde del gancho (0-20 s):** lugar o fecha → una escena concreta en presente → una anticipación («Nadie sabe que en menos de cinco horas…») → negaciones en serie o «lo que parecía X era Y» → el nombre del caso («Esta es la historia de…») con una pausa.
- **Ritmo del gancho:** la imagen cambia cada ~0,7-2 s y entra algo nuevo cada ~1,5 s. La cámara casi no se mueve (zoom mediano 0,9 %); lo que se mueve son los elementos.
- **Personas en la recreación:** recortes de Flow o personas REALES recortadas (Commons u Openverse con `"recorte": true`; `"caja"` y `"borrar"` para quedarse con una sola), de espaldas, en sombra o en silueta.
- **Escenas de películas y series:** como en la referencia, solo como recurso `"youtube"` con `"usoJusto": true` (§9): se bajan en la nube y nunca se suben al repo.
- **EVITAR:** que el primer plano no tenga voz (`validar.py` lo marca) y que la fecha salga en una tarjeta quieta.

## 1. El escenario: tarjeta o pantalla completa
**Análisis 3 (11-dic-2026, últimos 20 videos):** la referencia va **a sangre** casi todo el tiempo (fondo plano de estudio en 0–3 % de las muestras). El collage de archivo llena el cuadro y el texto va encima. Por eso, en un episodio nuevo con `"estilo": "referencia"`, **pantalla completa es el default** y la tarjeta queda para documentos, fotos verticales y objetos que necesitan marco. El estudio gris deja de ser el escenario permanente.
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

## 11. Catálogo audiovisual (análisis 2, 10-dic-2026)

Medido de nuevo en los 20 videos de la referencia (gancho de 3 min y 4 tramos de 1 min de cada uno). Las mediciones y las notas por video están en el lab privado (`analisis_detrasdelenigma/analisis2/`), no en este repo.

### 11.1 Calidad de imagen
- La referencia sube en **4K**. El final se renderiza a 3840×2160 (`calidad: final`, escala 2, CRF 17); `final1080` queda para pruebas.
- Las fotos se piden grandes: Commons a 3840 px de ancho, Flow en «upscaled» (~2750 px), JPEG al 95 %.
- Imagen clara y contrastada (brillo mediano 56 de 255), **poco saturada** (saturación mediana 26) con acentos rojos: `"grado": {"saturacion": 0.82, "contraste": 1.06}` en el storyboard.

### 11.2 Música y sonido
- **Música:** un fondo oscuro y grave (drone o pad), **sin pulso** (fuerza 0,02-0,07), con 70 % de la energía bajo 150 Hz, casi siempre en tono menor. La más parecida de Incompetech: **«Shadowlands 5 - Antechamber»** (después «Ossuary 5» y «SCP-x2x»). «Investigations» (la de EP004) tiene pulso 0,35 y no pega.
- **Volumen:** la música va **~11,5 dB bajo la voz**. `pipeline/datos.py` mide la voz (LUFS) y calcula `musicaVol` solo; la música se normaliza a −20 LUFS con poco rango.
- **Cortes:** whoosh en ~65 % de los cortes, golpe suave en ~35 %, golpe grave en ~20 %. La tabla `sonido_tr` de `datos.py` ya reparte así (sobre todo whoosh y aire; el boom queda para los tramos y las revelaciones).

### 11.3 Cámara y movimiento
- **La cámara casi no se mueve:** zoom mediano de 0,7-0,9 % por plano (7 % en los más movidos). `CamaraViva` hace un push lento de ~2 % con ease-in-out, y `Escena25D` tiene movimientos chicos (`MOVS`).
- **Lo que se mueve son los elementos:** de 20 a 120 animaciones por minuto. Cada elemento tarda ~14 cuadros en entrar, frenando.
- **Rango de tiempo de cada plano:** en el gancho, la mediana va de 0,7 a 2,7 s; en el resto, de 1 a 4 s. `validar.py` pide en todo plano de más de 4 s un elemento nuevo cada 2,5 s (claves, marcas, encima o ítems con `"en"`).

### 11.4 Vocabulario visual (qué hay en pantalla)
- **Estudio gris oscuro** con tarjetas que flotan en 3D, texto blanco con **una palabra en rojo** y brillo.
- **Pantalla completa:** imágenes de IA o archivo con gradación, aberración cromática y grano; la mitad del video es **video real en movimiento** (noticieros, archivo, stock).
- **2.5D:** texto entre capas (el nombre detrás de la persona), capas delanteras desenfocadas, rack focus, siluetas blancas que brillan, la cámara que atraviesa una pantalla o un muro.
- **Motion graphics:** íconos de línea con brillo unidos por líneas que se dibujan, elipses rojas a mano, etiquetas tipo sticker, fotos colgando de hilos, fondos de semitono, UI de contorno neón, globos de diálogo, líneas de tiempo, dibujos isométricos sobre cuadrícula blanca y mapas satelitales con una ruta roja.
- **Transiciones:** sobre todo cortes (45-60 %) y mezclas cortas (4-10 cuadros), más destellos con desenfoque, light leaks naranjas, humo y tinta, whip y empuje de muro (el catálogo completo está en `src/transiciones.tsx` y `TRANSICIONES` de `pipeline/comun.py`).
- **Texto:** mayúsculas espaciadas (`espaciada`), palabra por palabra, máquina de escribir; el rojo solo para 1-3 palabras.

### 11.5 Bloques estrenados en EP005 (D. B. Cooper)
| Bloque | Qué hace | Visto en |
|---|---|---|
| `PisoFecha` | piso de cuadrícula en perspectiva que avanza y la fecha que entra volando en 3D; la última cifra del año se enciende en rojo | Redoine 0-3 s |
| `NotaDoblada` | papel doblado que cae, se abre en 3D y se escribe solo a mano; subrayado rojo en la palabra clave | cartas del Zodiaco, Habitación 1046 |
| `Rescate` | cifra en odómetro (cada dígito gira y frena) junto a un recorte que flota; paracaídas que caen y se balancean | contadores de Satoshi y Mustafa |
| `Desembarco` | plano del avión en línea neón desde arriba; los pasajeros salen uno por uno y un contador baja; el que se queda late en rojo | íconos de Mustafa y Bonzi |
| `MapaNoroeste` | estados de EE. UU. (us-atlas) con la ruta roja que se dibuja, el avión que la recorre, ciudades que caen y la ruta «plan» punteada | Chernóbil 25-32 s, Redoine 4-9 s |
| `Evidencia` | foto real sobre la mesa, inclinada en 3D: modo `linterna` (un haz la revela) o `lupa` (lupas ×2,3 con sello «✓ COINCIDE») | Kryptos, Zodiaco |
| `Colgados` | fotos reales colgando de hilos que se balancean, contador de años y un sello rojo que cae y sacude todo | Kryptos 41-44 s |
| `Reloj` | reloj de línea con las agujas que corren hasta la hora exacta, arco rojo del tiempo y lluvia con relámpago | Habitación 1046 (la hora) |

Y en `Escena25D`: `"lluvia": {fuerza, angulo, relampagos: [{en}]}` (tres capas de gotas con paralaje y relámpagos) y, en cada capa, `"sale": {"modo": "cae" | "borra", "en"}` (la silueta que se desploma girando o se esfuma parpadeando). Estilo de texto nuevo: `espaciada` (mayúsculas que se separan, con una línea fina debajo; segunda línea después de « / »).

### 11.6 Catálogo de efectos (pedido del usuario, 10-dic-2026)
La lista completa que pidió el usuario y dónde está cada cosa en el motor. Lo marcado **nuevo** se agregó ese día.

**Escena y sujetos** (`Escena25D`, ver §10):
- paralaje 2.5D, puppet pin (`pin`), cámara flotante con wiggle (`camara.temblor`, `sacudones`), rack focus (`camara.foco`);
- paper unfold con sombra: `NotaDoblada` y capas `"papel": true`;
- **nuevo** Posterize Time: `"posterizar": 12` en cualquier plano (stop-motion de 12-15 cuadros por segundo; los subtítulos siguen a 30);
- **nuevo** reflejos: `"reflejo": true | {en, cada}` en el plano (brillo diagonal sobre todo) o en una capa de `Escena25D` (solo sobre esa figura: vidrio, foto, metal); la lupa de `Evidencia` ya trae el suyo;
- **nuevo** sombra proyectada dinámica: capa `"sombra": "proyectada"`. La sombra está pegada a la pared del fondo, así que la cámara la mueve distinto que a la figura; `"luzSombra": {x, y, mueve: true}` balancea la luz.

**Documentos, mapas y gráficos** (marcas, `src/comun/Marcas.tsx`):
- **nuevo** resaltado y subrayado orgánico: `"organico": true` en cualquier marca (borde áspero, roughen edges) y la marca `subraya` (rotulador que ondula);
- trim paths: `hilo`, `flecha`, `contorno`, rutas de `MapaVuelo`/`MapaNoroeste`;
- **nuevo** barras de censura: marca `censura` con `barras: [[x, y, w, h], …]` y `texto` (sello «CLASIFICADO»);
- **nuevo** pixelado de caras que sigue la cara: capa `"pixelar": true` (las caras marcadas) o `[[x, y, w, h]]` (0-1 sobre la foto). Va pegado a la textura, así que sigue el puppet pin y la cámara;
- sello que cae con temblor: encima `"aparece": "sello"`, el sello de `Colgados`;
- máquina de escribir: estilo de texto `teclea`;
- **nuevo** boiling line: `"hierve": true` en cualquier marca (el trazo tiembla 10 veces por segundo, como dibujado a mano);
- **nuevo** carretes de cinta y espectro de audio: bloque `Grabacion` (`modo`: `carrete` | `casete`, `etiqueta`, `rotulo`, `en`), con barras que se mueven con la voz real;
- **nuevo** lupa con distorsión bulge, aro de metal pulido, mango y brillo: `Evidencia` `"modo": "lupa"`;
- vuelo satelital y mapas oscuros: `MapaVuelo`, `MapaNoroeste`, `Globo`;
- contadores de fechas y relojes: `Reloj`, `Anios`, odómetro de `Rescate`, marca `contador`.

**Transiciones** (`"transicion"` del plano, `src/transiciones.tsx`; cuadros en `pipeline/comun.py`):
- whip pan / slide: `latigo`, `barrido`, `desliza`, `empujelado`;
- film burn: `quemado`, `luz`; glitch VHS: `glitch`; ink bleed: `tinta`; out-of-focus: `desenfoque`;
- **nuevo** `pupila` (16): match cut que entra por un punto (`"punto": [x, y]` de 0 a 1) y sale por otro (`"punto2"`); `"forma": "cerradura"` para el ojo de la cerradura;
- **nuevo** `cortina` (16): parallax wipe, un objeto oscuro en primer plano cruza la pantalla (`"cortina": "<recorte>"` usa una imagen del episodio);
- **nuevo** `pagina` (18): page turn; `proyector` (12): diapositiva que salta con la luz de la lámpara;
- **nuevo** `listones` (18): venetian blinds; `crt` (16): televisor viejo que se apaga y la nueva se enciende;
- **nuevo** `flash` (8): flash de cámara antigua con la mancha en el ojo; `linterna` (16): barrido de luz o bengala que cruza.

**Atmósfera global** (`"atmosfera"` en el storyboard, `src/comun/Atmosfera.tsx`). Sin el dato se usa `{polvo: 1, vineta: 0.45, flicker: 0.025, aberracion: 4}`, y `false` la apaga. Cada plano puede sumar `niebla`, `polvo3d`, `flicker`, `archivo` o `trama` en sus params.
- polvo 3D a distintas distancias (`polvo`): las motas vienen hacia la cámara; las cercanas son bokeh;
- humo o niebla baja (`niebla`);
- film grain: `Grano`, siempre activo;
- viñeta dinámica (`vineta`): respira y late con el parpadeo;
- aberración cromática de lente (`aberracion`, px): cero en el centro, más fuerte en las esquinas;
- halftone: `trama` (en el plano es una trama de puntos de verdad, como un diario viejo);
- flicker (`flicker`): luz de proyector con alguna caída;
- textura de papel, rayones y motas (`archivo`); en un plano suma dos manchas de café fijas.

**Cuándo usar cada cosa:**
- con mesura: una transición «de material» cada 3-4 cortes; el resto, cortes y whoosh (§11.2);
- `posterizar` solo en papel y recortes;
- `trama` y `archivo` solo en material de época;
- `censura` en documentos.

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

## 14. Análisis 3: los últimos 20 videos (11-dic-2026)
Medición completa de los 20 videos más recientes del canal real (`UCYr9BpHaw0vKjUPE4dZl1UA`): 10 fps en todo el video, 15 fps en los primeros 180 s, audio EBU R128, espectro por minuto y fotogramas a 1080p. El informe con todas las tablas está en `analisis_detrasdelenigma/ultimos20_2026/informe/INFORME_FINAL.md`.

### 14.1 Números que mandan
| métrica | referencia | lo que significa para el storyboard |
|---|---|---|
| cambios visuales | **~22/min** (mediana de plano **1,7 s**; p10 0,3 s; p90 5,2 s) | una imagen nueva cada 2–3 s; el gancho, cada 1,4 s |
| cámara | zoom mediano **0,9 %**; paneo mediano **15 px** | base casi quieta y picos puntuales, no Ken Burns en todo |
| transiciones | **58 % corte**; 14 % destello; 15 % desenfoque; 19 % mezcla/glitch/CRT | el corte es la base; los efectos, acentos |
| color | brillo **48/255**, saturación **91/255**, rojo como único acento | negros aplastados, medios grises, rojo saturado |
| miniaturas | **95 % de los píxeles saturados son rojos**; 43 % casi negro | negro + rojo + sujeto a contraluz |
| música | **15 dB bajo la voz**; LUFS −18,5 | la voz manda; la música es aire grave |
| sonido de corte | whoosh **59 %**, golpe **38 %**, grave **25 %** | whoosh corto antes del corte, no en todos |
| guion | **167 palabras/min**; gancho **157**; 18/20 abren con fecha y hora | hablar más lento en el gancho; fecha exacta primero |

### 14.2 El molde visual
1. **Abre con fecha y hora exactas** («Son las 12:40 de la tarde del 6 de mayo de 2010») sobre una imagen en movimiento, no sobre una tarjeta quieta.
2. **La imagen manda:** material real de archivo, televisión, capturas de webs y juegos, documentos, entrevistas. Las recreaciones cubren lo que no existe; no sustituyen al archivo.
3. **Cada frase tiene una imagen:** si el guion dice «el mercado se descontrola», se ve el tablero rojo; si dice «nadie lo mira», se ve al hombre solo. No hay planos de relleno.
4. **El texto condensa, no transcribe:** 3–7 palabras, dos líneas como mucho. Dos familias: **condensada sans** blanca para la frase narrativa y **slab serif pesada** blanca con borde cromático para el golpe dramático; la palabra clave va en rojo o dentro de un bloque rojo. Entra palabra por palabra cuando la voz la dice. Los años y las cifras van enormes, en blanco desgastado, como dato visual.
5. **Anotaciones de investigación:** círculos, flechas, subrayados y marcos rojos sobre documentos y capturas. Es el gesto visual del canal.
6. **Rótulos de época:** fechas en monoespaciada/pixel, terminales, CRT, VHS, scanlines. Se usan cuando el tema lo pide.
7. **Lower third de entrevista:** barra roja, nombre en mayúsculas, cargo en gris. Solo con fuentes reales.
8. **Reencuadre del mismo material:** la referencia repite la misma foto o clip con otro zoom y otro desplazamiento, y eso cuenta como plano nuevo. El motor lo hace con `params.reencuadre` (ver 14.4).

### 14.3 Cómo pedir el preset
En la raíz del `storyboard.json`:
```json
"estilo": "referencia"
```
El pipeline (`pipeline/comun.py` → `ESTILOS`, resuelto en `pipeline/datos.py`) aplica:
- `grado`: saturación 0,86 · contraste 1,10 · brillo 0,98 (se puede pisar con `"grado"` propio).
- `atmosfera`: polvo, niebla 0,3, viñeta 0,5, flicker 0,03, aberración 3 px, archivo 0,55, trama 0,35.
- `ritmo`: `durMin` 1,15 s · `pausa` 0,10 s · `adelanto` 0,10 s.
- `pantallaCompleta`: los bloques elegibles van a sangre salvo que el plano diga `"tarjeta": true`.
- `musicaBajoVozDb`: 15,0 dB.
- Transiciones automáticas deterministas: 60 % corte, 8 % destello, 8 % glitch, 6 % disuelve, 5 % desenfoque, 4 % CRT, 3 % desliza, 3 % zoom, 3 % barrido. Destello obligatorio en `revela` y `tramo`. Nunca dos efectos especiales seguidos.
- Whoosh en el 40 % de los cortes secos y aire en otro 20 % (el resto, silencio).
- Reencuadre automático en planos de `Medio` de más de 3,2 s (60 % de ellos).

### 14.4 Reglas nuevas para escribir el storyboard
- **Una imagen por cláusula, no por frase.** Si una frase tiene dos imágenes («entra al banco» / «nadie lo mira»), son dos planos. El motor no puede cortar más rápido que la voz, pero el storyboard sí puede darle dos planos a una misma frase larga.
- **Los planos de `Medio` largos (> 3,2 s) llevan `reencuadre`** o se parten en dos. Un plano de 5 s con una sola foto quieta es lo más contrario a la referencia.
- **No abuses de la tarjeta:** úsala para documentos, fotos verticales o cuando haya una frase al costado. Todo lo demás, a sangre.
- **El texto no repite la voz:** escribe la idea en 2–4 palabras, no la transcripción.
- **La fecha/hora del gancho va en el primer plano**, no en un cartel separado.
- **Los efectos se eligen por función, no por gusto:** corte para avanzar, destello para revelar, mezcla/CRT para cambiar de época, barrido para viajar.
- **Respeta los silencios:** la referencia deja respirar la imagen en los cambios de tramo; no hace falta whoosh en cada corte.

### 14.5 Lo que el motor todavía no alcanza
- **Volumen de archivo real:** la referencia muestra decenas de fotos, capturas y clips por minuto; el motor depende de los recursos que se descarguen. Sin banco de archivo, el ritmo se llena con reencuadres y texto, y se nota.
- **Entrevistas reales:** los lower thirds y las voces de expertos no se pueden inventar. Si el caso no tiene entrevistas, no se simulan.
- **Variedad de material:** Flow y las fotos de Commons no cubren todo. La regla sigue siendo: material real para lo real, recreación solo para lo que no existe.
- **El detector de planos no es un editor:** sus 22 cambios/min incluyen flashes y texto; el objetivo no es cortar 22 veces, es que nunca haya 3 s sin algo nuevo.

