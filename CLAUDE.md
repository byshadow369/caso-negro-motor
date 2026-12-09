# Motor de Cuarto Oscuro: instrucciones para Claude

- **Los episodios no empiezan con una fecha:** empiezan recreando el momento más fuerte del caso, sin voz, y la voz entra cuando la escena termina (ESTILO.md §0).
- **Antes de escribir un storyboard o tocar un bloque, lee `ESTILO.md`.** Ahí está qué hacer y qué evitar: transiciones de paneo que no se tocan, mezcla de tarjetas y pantalla completa (tarjeta solo cuando hace falta), todo flotando, texto 2.5D, material real con licencia libre y variedad 2D/2.5D/3D.
- Este repo es **público**:
  - nunca subas claves (ELEVENLABS_API_KEY, RCLONE_CONF y kaggle.json van solo como secretos de GitHub; el hook de pre-commit corre `pipeline/revisar_secretos.py`);
  - no subas material con derechos de otros (videos, escenas de películas, voces de otros creadores). Las escenas de películas se usan solo como recurso `"youtube"` con `"usoJusto": true`, que se baja en la nube al renderizar (ESTILO.md §9);
  - no pongas correos personales.
- Todo el render corre en GitHub Actions (`.github/workflows/render.yml`). En la PC solo se edita texto, se valida y se revisan tipos.
- Para episodios de prueba usa `"voz": {"motor": "piper"}`, así no se gastan créditos de ElevenLabs. La voz y los efectos de los episodios reales salen de ElevenLabs (`pipeline/elevenlabs.py`); Google AI Studio (Gemini) ya no se usa.
- Los episodios viejos llevan `"legado": true` porque usan transiciones que ahora están prohibidas. No copies sus transiciones.
