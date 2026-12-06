# Motor de Caso Negro

Convierte un `storyboard.json` en un documental con voz, música, efectos, 3D y transiciones. Todo corre en GitHub Actions; la PC solo edita texto.

## Flujo
1. Escribir `episodios/EPxxx_nombre/storyboard.json` (ver el piloto `EP000_piloto`).
2. `python pipeline/enigma.py validar EPxxx_nombre`: tiene que decir ✓.
3. `python pipeline/enigma.py datos EPxxx_nombre --estimar` + `npx tsc --noEmit`: revisa tipos sin render.
4. Subir los cambios y lanzar: `gh workflow run render.yml -f episodio=EPxxx_nombre -f calidad=borrador`.
5. Descargar: `gh run download --name EPxxx_nombre-borrador -D out/` → `final.mp4`, `hoja_control.jpg`, `creditos.json`.

## Storyboard (reglas que revisa `validar`)
- `texto`: lo que dice la voz. **Números con letras** («mil ochocientos setenta y dos»).
- `bloque`: FechaGrande, MapaRuta, Barco3D, Archivo, TarjetasFlotantes, Contador, FotoProfundidad, Pizarra, Documento, Silueta, Rejilla3D, Carpeta.
- `transicion`: corte, barrido, destello, tinta, glitch, zoom, iris, empuje, fundido.
- `claves`: palabra en pantalla; `en` = palabra del texto donde aparece (sincroniza con la voz).
- `recursos`: imágenes de Wikimedia Commons (`"commons": "Nombre.jpg"`). Solo se aceptan dominio público, CC0 o CC BY; `"profundidad": true` calcula el relieve 2.5D.
- Nunca tres planos seguidos con el mismo bloque; un plano 3D cada ≤ 90 s; planos de ≤ 9 s salvo Tarjetas/Pizarra/Mapa/Carpeta.

## Licencias
- Voz: Piper (MIT) con `es_MX-claude-high` (Apache 2.0).
- Profundidad: Depth Anything V2 Small (Apache 2.0).
- Música, efectos y texturas: generados por código.
- Mapas: Natural Earth (dominio público).
- Fuentes: Bebas Neue, Inter y Special Elite (OFL/Apache).
- Remotion: licencia gratuita para personas y empresas de hasta 3 empleados.
