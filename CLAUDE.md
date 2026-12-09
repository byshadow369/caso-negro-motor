# Motor de Cuarto Oscuro: instrucciones para Claude

- **Los episodios no empiezan con una fecha:** empiezan recreando el momento más fuerte del caso, sin voz, y la voz entra cuando la escena termina (ESTILO.md §0).
- **Antes de escribir un storyboard o tocar un bloque, lee `ESTILO.md`.** Ahí está qué hacer y qué evitar: transiciones de paneo que no se tocan, mezcla de tarjetas y pantalla completa (tarjeta solo cuando hace falta), todo flotando, texto 2.5D, material real con licencia libre y variedad 2D/2.5D/3D.
- Este repo es **público**:
  - nunca subas claves (ELEVENLABS_API_KEY, RCLONE_CONF y kaggle.json van solo como secretos de GitHub; el hook de pre-commit corre `pipeline/revisar_secretos.py`);
  - no subas material con derechos de otros (videos, escenas de películas, voces de otros creadores). Las escenas de películas se usan solo como recurso `"youtube"` con `"usoJusto": true`, que se baja en la nube al renderizar (ESTILO.md §9);
  - no pongas correos personales.
- Todo el render corre en GitHub Actions (`.github/workflows/render.yml`). En la PC solo se edita texto, se valida y se revisan tipos.
- **Los episodios se hacen con la skill `/cuarto-oscuro`**, en 4 pasos con el visto bueno del usuario en cada uno: idea, gancho, guion, y después imágenes, voz y render.
- **Imágenes:** recreaciones con Google Flow (recurso `"flow"`, archivos en `episodios/<EP>/flow/`) y material real de Commons u Openverse.
- **Voz de los episodios reales: VoiceStudio en la nube** (github.com/debpalash/VoiceStudio).
  - En el storyboard: `"voz": {"motor": "voicestudio", "motorVoicestudio": "voxcpm2"}`.
  - `render.yml` levanta su imagen de Docker en 6 máquinas a la vez (job `voz`). Cada una narra 1 de cada 6 trozos, y Whisper marca cada palabra.
  - Motores permitidos: `voxcpm2` (Apache-2.0; la voz sale de `"diseño"` o de una `"referencia"` propia; en CPU va 36 veces más lento que el tiempo real, unos 90 min por episodio repartido en 6 máquinas) y `supertonic3` (OpenRAIL-M; más rápido que el tiempo real; voces fijas M1-M5 y F1-F5 en `"vozVoicestudio"`).
  - **Nunca OmniVoice**, el motor por defecto de VoiceStudio: es CC-BY-NC y no deja monetizar.
  - Para probar voces sin hacer un render completo: workflow «Prueba de voz VoiceStudio».
- Plan B de voz: Flow Studio en la PC (`"motor": "estudio"`, tomas en `episodios/<EP>/voz/`).
- Para episodios de prueba usa `"voz": {"motor": "piper"}`. ElevenLabs (`pipeline/elevenlabs.py`) queda como opción; su plan gratis no permite monetizar, así que con él conviene `"efectos": "sintetizados"`.
- Los episodios viejos llevan `"legado": true` porque usan transiciones que ahora están prohibidas. No copies sus transiciones.
