# Motor de Cuarto Oscuro

Convierte un `storyboard.json` en un documental con voz, música, efectos, 3D y transiciones. Todo corre en GitHub Actions; la PC solo edita texto.

**Estilo:** lee [ESTILO.md](ESTILO.md) antes de escribir un episodio (qué hacer y qué evitar). Ejemplo completo: `episodios/EP900_prueba_motor`.

## Flujo
1. Escribir `episodios/EPxxx_nombre/storyboard.json` (ver el piloto `EP000_piloto`).
2. `python pipeline/enigma.py validar EPxxx_nombre`: tiene que decir ✓.
3. `python pipeline/enigma.py datos EPxxx_nombre --estimar` + `npx tsc --noEmit`: revisa tipos sin render.
4. Subir los cambios y lanzar: `gh workflow run render.yml -f episodio=EPxxx_nombre -f calidad=borrador`.
5. Descargar: `gh run download --name EPxxx_nombre-borrador -D out/` → `final.mp4`, `hoja_control.jpg`, `creditos.json`.

## Storyboard (reglas que revisa `validar`)
- `texto`: lo que dice la voz. **Números con letras** («mil ochocientos setenta y dos»).
- `bloque`: Medio (foto o video en tarjeta), Recorte (PNG sin fondo en 2.5D), Notas (post-it o libreta), FechaGrande, MapaRuta, MapaRed, Barco3D, Archivo, TarjetasFlotantes, Contador, FotoProfundidad, Pizarra, Documento, Silueta, Rejilla3D, Ordenador3D, Carpeta, Personas, LineaTiempo, Galeria, Ventanas, Titulo3D, PantallaAzul. Fotos, videos, mapas y 3D pueden ir en tarjeta flotante (`marco`: 16:9, 4:3 o 3:2) o a pantalla completa: `"tarjeta": true/false`; si no se indica, el motor elige y alterna (ver ESTILO.md).
- `transicion`: los paneos **sube, baja, izquierda, derecha** (lo que sale se va entero, lo nuevo entra desde fuera; nunca se tocan); `corte` y `disuelve` de vez en cuando. Destello, glitch, iris, cubo, tinta, barrido, zoom, látigo y luz están prohibidas (solo en episodios `"legado": true`).
- `claves`: palabra en pantalla; `en` = palabra del texto donde aparece (sincroniza con la voz).
- `recursos`: imágenes de Wikimedia Commons (`"commons": "Nombre.jpg"`) u Openverse. Solo se aceptan dominio público, CC0 o CC BY; `"profundidad": true` calcula el relieve 2.5D; `"recorte": true` quita el fondo (rembg); `"video": "Archivo.webm", "desde": s, "dura": s` baja un trozo de video (elige videos cortos).
- Nunca tres planos seguidos con el mismo bloque; un plano 3D cada ≤ 90 s; planos de ≤ 9 s salvo Tarjetas/Pizarra/Mapa/Carpeta.

## Licencias
- Voz: Google AI Studio (Gemini TTS), secreto GEMINI_API_KEY.
- Profundidad: Depth Anything V2 Small (Apache 2.0).
- Recortes: rembg (MIT) con el modelo isnet-general-use (Apache 2.0).
- Notas a mano: fuente Caveat (OFL).
- Música, efectos y texturas: generados por código.
- Mapas: Natural Earth (dominio público).
- Fuentes: Bebas Neue, Inter y Special Elite (OFL/Apache).
- Remotion: licencia gratuita para personas y empresas de hasta 3 empleados.
