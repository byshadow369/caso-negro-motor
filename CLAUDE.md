# Motor de Cuarto Oscuro: instrucciones para Claude

- **El arranque (cambió el 10-dic-2026, análisis 2):** la voz entra en el segundo 0 y casi siempre dice primero el lugar o la fecha, sobre una animación (nunca una tarjeta quieta); después, escena en presente, anticipación y el nombre del caso (ESTILO.md §0). El primer plano sin voz es un error del validador.
- **Antes de escribir un storyboard o tocar un bloque, lee `ESTILO.md`.** Ahí está qué hacer y qué evitar: transiciones de paneo que no se tocan, mezcla de tarjetas y pantalla completa (tarjeta solo cuando hace falta), todo flotando, texto 2.5D, material real con licencia libre y variedad de 2D y 2.5D (sin 3D modelado).
- Este repo es **público**:
  - nunca subas claves (GEMINI_API_KEY, ELEVENLABS_API_KEY, RCLONE_CONF y kaggle.json van solo como secretos de GitHub; el hook de pre-commit corre `pipeline/revisar_secretos.py`);
  - no subas material con derechos de otros (videos, escenas de películas, voces de otros creadores). Las escenas de películas y series se pueden usar como en la referencia, pero solo como recurso `"youtube"` con `"usoJusto": true`, que se baja en la nube al renderizar (ESTILO.md §9);
  - no pongas correos personales.
- Todo el render corre en GitHub Actions (`.github/workflows/render.yml`). En la PC solo se edita texto, se valida y se revisan tipos.
- **Los episodios se hacen con la skill `/cuarto-oscuro`**, en 6 pasos: idea → gancho → guion → voz e imágenes → video → publicar.
  - Cada decisión se le pregunta al usuario con botones y alternativas virales.
  - El proceso, explicado para personas, está en `COMO_HACER_UN_VIDEO.md`.
  - Cada episodio tiene su `ESTADO.md`, que dice en qué paso va y qué se decidió. Léelo antes de tocar un episodio y actualízalo después.
- **Imágenes:** recreaciones con Google Flow (recurso `"flow"`, archivos en `episodios/<EP>/flow/`) y material real de Commons u Openverse.
  - **Nunca una imagen plana con todo adentro** (pedido del usuario, 9-dic-2026). Cada escena se hace en capas: un fondo de Flow sin personas (`"profundidad": true`) y cada persona u objeto aparte, sobre fondo liso (`"recorte": true`). Se componen con `Escena25D`: paralaje, camera mapping, push-in/pull-out, speed ramps, shake, rack focus y puppet pin.
  - Lugares con `MapaVuelo`, documentos en papel recortado (`"papel": true`) y conexiones en `Pizarra` con `"hilo": "rojo"`. Ver ESTILO.md §10.
- **Voz de los episodios reales: Google AI Studio (Gemini TTS)** (`pipeline/gemini.py`, secreto GEMINI_API_KEY). Lo eligió el usuario el 9-dic-2026, después de descartar VoiceStudio, Edge TTS y ElevenLabs.
  - En el storyboard: `"voz": {"motor": "gemini", "gemini": "Charon", "estilo": "…"}`. Es el motor por defecto.
  - Narra en trozos de ~2 min con caché. Si se acaba la cuota gratis del día, el render se detiene con un aviso; al otro día se relanza y sigue donde quedó.
  - Muestras de voces: workflow «Voces Google AI Studio» (`voces.yml`).
  - **Es la única voz del canal:** Piper, ElevenLabs, VoiceStudio y Edge se quitaron el 9-dic-2026. De ElevenLabs solo quedan los efectos de sonido (`pipeline/elevenlabs.py`).
- Plan B de voz: Flow Studio en la PC (`"motor": "estudio"`, tomas en `episodios/<EP>/voz/`).
- **Efectos y sonidos: earshot y Openverse (ESTILO.md §13).**
  - `"efectos": "earshot"` es el valor por defecto: grabaciones de dominio público, monetizables.
  - Sonidos propios en `"sonidos"` (earshot u Openverse; ids con `python pipeline/enigma.py buscar-sonido "…"`), con `"ambiente"` y `"sfx"` en el plano.
  - Los efectos de ElevenLabs (`"elevenlabs"`) no se pueden monetizar con el plan gratis.
- **Herramientas descartadas:** GSAP, HyperFrames, Theatre.js y Real SFX (ESTILO.md §13). Three.js queda solo para el 2.5D.
- **Reglas del usuario: nada se repite en un video (ESTILO.md §12; el validador las exige):**
  - cada imagen (persona, objeto, fondo, foto o video) se usa una sola vez; las siluetas son la excepción, y `"repetir": "por qué"` en el recurso solo si no hay otra imagen;
  - **solo 2D y 2.5D** (10-dic-2026): sin objetos modelados en 3D (`RETIRADOS` en `pipeline/comun.py`, y la moneda, la laptop, la maqueta y la bóveda de `Objeto3D`). El efecto 3D sobre algo plano sí vale: tarjetas que se inclinan, recortes con paralaje, texto 2.5D;
  - cada episodio estrena sus animaciones 2D y 2.5D (cada bloque, o modo de `Iconos`/`Objeto3D`): las de episodios anteriores no se usan, se crea una nueva en el motor. Dentro del episodio cada una va una vez, salvo `"repetirAnimacion": "por qué"` en el plano, cambiando lo que muestra. Los bloques BASE (`Escena25D`, `Medio`, `Recorte`…) no cuentan.
- **Catálogo audiovisual (análisis 2, 10-dic-2026):** ESTILO.md §11 resume lo medido de nuevo en los 20 videos:
  - calidad 4K;
  - música sin pulso, ~11,5 dB bajo la voz (`musicaVol` automático), con «Shadowlands 5 - Antechamber» como la más parecida;
  - whoosh en ~65 % de los cortes;
  - cámara casi quieta y elementos que entran cada ~1,5 s;
  - gradación poco saturada (`"grado"`);
  - los bloques estrenados en EP005 (`PisoFecha`, `NotaDoblada`, `Rescate`, `Desembarco`, `MapaNoroeste`, `Evidencia`, `Colgados`, `Reloj`), lluvia y capas que caen o se borran en `Escena25D`, y el estilo de texto `espaciada`.

  Las 33 transiciones, los estilos de texto, las marcas y los fondos de antes siguen en el motor (`src/transiciones.tsx`, `src/comun/`).
