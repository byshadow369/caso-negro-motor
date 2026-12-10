# Motor de Cuarto Oscuro: instrucciones para Claude

- **Los episodios no empiezan con una fecha:** empiezan recreando el momento más fuerte del caso, sin voz, y la voz entra cuando la escena termina (ESTILO.md §0).
- **Antes de escribir un storyboard o tocar un bloque, lee `ESTILO.md`.** Ahí está qué hacer y qué evitar: transiciones de paneo que no se tocan, mezcla de tarjetas y pantalla completa (tarjeta solo cuando hace falta), todo flotando, texto 2.5D, material real con licencia libre y variedad 2D/2.5D/3D.
- Este repo es **público**:
  - nunca subas claves (GEMINI_API_KEY, ELEVENLABS_API_KEY, RCLONE_CONF y kaggle.json van solo como secretos de GitHub; el hook de pre-commit corre `pipeline/revisar_secretos.py`);
  - no subas material con derechos de otros (videos, escenas de películas, voces de otros creadores). Las escenas de películas y series se pueden usar como en la referencia, pero solo como recurso `"youtube"` con `"usoJusto": true`, que se baja en la nube al renderizar (ESTILO.md §9 y §11.8);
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
- **Objetos 3D reales:** `src/comun/Estudio3D.tsx` (Three.js: luz, sombras, reflejos). Cada animación 3D nueva se hace encima. GSAP, HyperFrames, Theatre.js y Real SFX se descartaron (ESTILO.md §13).
- **Reglas del usuario: nada se repite en un video (ESTILO.md §12; el validador las exige):**
  - cada imagen (persona, objeto, fondo, foto o video) se usa una sola vez; las siluetas son la excepción, y `"repetir": "por qué"` en el recurso solo si no hay otra imagen;
  - cada episodio estrena sus animaciones 3D (bloque 3D, o modo de `Objeto3D`): las de episodios anteriores no se usan, se crea una nueva en el motor. Dentro del episodio cada una va una vez, salvo `"repetirAnimacion": "por qué"` en el plano, cambiando lo que muestra. `Escena25D` no cuenta.
- **Catálogo audiovisual completo (9-dic-2026):** todo lo medido en los 20 videos de la referencia está en el motor y explicado en ESTILO.md §11:
  - 25 transiciones, sin prohibidas;
  - estilos de texto (pila, descifra, teclea, fecha, cita, traduce…);
  - marcas sobre la imagen;
  - siluetas y texto 3D en Escena25D;
  - color por plano;
  - bloques `Iconos`, `Comparar`, `Chat` y `Objeto3D`;
  - sonidos de tramo y de revelación.

  Úsalo para que el video se parezca a la referencia. La prueba es `EP902_catalogo`.
