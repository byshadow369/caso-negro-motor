"""Rutas y utilidades compartidas del pipeline de Cuarto Oscuro (solo biblioteca estándar)."""
import json
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
PUBLIC_EP = RAIZ / "public" / "ep"
DATOS_JSON = RAIZ / "src" / "datos" / "episodio.json"
CACHE = RAIZ / ".cache"

BLOQUES = {
    "FechaGrande", "MapaRuta", "Barco3D", "Archivo", "TarjetasFlotantes", "Contador",
    "FotoProfundidad", "Pizarra", "Documento", "Silueta", "Carpeta", "Rejilla3D",
    "Ordenador3D", "PantallaAzul", "Titulo3D", "Ventanas", "Galeria", "MapaRed", "Personas", "LineaTiempo",
    # estilo estudio (ver ESTILO.md): recortes sin fondo, notas a mano y foto/video en tarjeta
    "Recorte", "Notas", "Medio",
    # personaje original animado, navegador de época (Wayback) y años en serif
    "Personaje", "Navegador", "Anios",
    # escena 2.5D en capas (fondo + recortes, cámara real) y mapa con vuelo de cámara
    "Escena25D", "MapaVuelo",
    # catálogo de la misión 20: gráficos de íconos, comparación, chat y objetos 3D (ESTILO.md §11)
    "Iconos", "Comparar", "Chat", "Objeto3D",
    # EP004 (Cicada 3301): foro anónimo, esteganografía, globo y libro de runas
    "Foro", "Estego", "Globo", "Runas",
    # EP005 (D. B. Cooper, análisis 2): piso con fecha 3D, nota que se despliega, rescate, desembarco,
    # mapa del noroeste, evidencia con linterna o lupa y fotos colgadas con sello
    "PisoFecha", "NotaDoblada", "Rescate", "Desembarco", "MapaNoroeste", "Evidencia", "Colgados", "Reloj",
    # pedido del 10-dic-2026: grabadora de carretes o casete con espectro de la voz real
    "Grabacion",
    # EP006 (Illuminati): nombres reales tachados que se descifran en clave, y la pirámide del billete
    "NombresClave", "PiramideOjo",
}
# Sin animaciones 3D modeladas (decisión del usuario, 10-dic-2026, ESTILO.md §12): solo 2D y 2.5D. Estos
# bloques quedan solo para los episodios viejos ("legado": true); un episodio nuevo no los puede usar.
RETIRADOS = {"Barco3D", "Ordenador3D", "Rejilla3D"}
# Bloques con profundidad (2.5D o efecto 3D sobre algo plano): tiene que haber uno cada 90 s
BLOQUES_3D = {"FotoProfundidad", "Silueta", "Titulo3D", "MapaRed", "LineaTiempo", "Galeria", "Recorte", "Personaje",
              "Navegador", "Escena25D", "MapaVuelo", "Objeto3D", "PisoFecha", "NotaDoblada", "Colgados", "MapaNoroeste",
              "NombresClave", "PiramideOjo"}
# Bloques que son la BASE donde va el material del episodio (foto, video, recortes, documento, página):
# no son «animaciones hechas», así que la regla de no repetir animaciones no los cuenta.
BLOQUES_BASE = {"Escena25D", "Medio", "FotoProfundidad", "Recorte", "Documento", "Notas", "Archivo", "Navegador",
                "TarjetasFlotantes", "Carpeta", "Pizarra"}
# Bloques que pueden durar más de 9 s
BLOQUES_LARGOS = {"TarjetasFlotantes", "Pizarra", "Carpeta", "MapaRuta", "MapaRed", "Ordenador3D", "Galeria",
                  "LineaTiempo", "Personas", "Notas", "Medio", "Recorte", "Personaje", "Navegador",
                  "Escena25D", "MapaVuelo", "Iconos", "Chat", "Objeto3D", "Foro", "Globo"}
# Transición -> cuadros que dura (0 = corte seco). Catálogo completo medido en la referencia
# (analisis_detrasdelenigma/6_MISION20.md §3.1); cuándo usar cada una: ESTILO.md §11.
TRANSICIONES = {
    # PANEOS (lo aprendido en el clon, ver ESTILO.md §3): lo que sale se va ENTERO por un lado acelerando
    # y con desenfoque; lo nuevo entra desde fuera de cuadro frenando. Nunca se tocan.
    "sube": 36, "baja": 36, "izquierda": 36, "derecha": 36,
    # la gramática de la referencia (cuadros medidos a 30 fps)
    "corte": 0, "desenfoque": 11, "disolvencia": 4, "adentro": 8, "negro": 8, "desliza": 10,
    "empuje": 10, "empujelado": 10, "golpe": 6, "disuelve": 14, "volteo": 8, "cae": 14,
    "zoomradial": 10, "zoom": 12, "atraviesa": 24, "barrido": 12, "latigo": 10,
    # de material y de impacto
    "luz": 14, "quemado": 8, "gira": 12, "tapa": 18, "persiana": 18, "lente": 14, "pared": 24, "cruza": 16, "humo": 20, "tinta": 18, "tunel": 16, "destello": 6, "iris": 16, "cubo": 18, "glitch": 10,
    # pedido del 10-dic-2026: page turn, slide projector, CRT, flash antiguo, barrido de linterna,
    # venetian blinds, match cut por la pupila/cerradura y parallax wipe con objeto en primer plano
    "pagina": 18, "proyector": 12, "crt": 16, "flash": 8, "linterna": 16, "listones": 18, "pupila": 16, "cortina": 16,
    "fundido": 16}
# Antes había transiciones prohibidas; el 9-dic-2026 el dueño pidió el catálogo entero de la referencia.
TRANSICIONES_PROHIBIDAS: set = set()

# PRESETS DE ESTILO (medidos en los últimos 20 videos del canal de referencia, 11-dic-2026).
# El storyboard escribe "estilo": "referencia" y el pipeline rellena todo lo que no esté escrito a mano.
# Números de la referencia (mediana de los 20): 23,3 planos/min · plano mediano 1,55 s · gancho 1,15 s ·
# zoom mediano 0,65 % · 20,5 elementos/min · 58 % corte seco · 12,5 % destello · 20 % mezcla/glitch ·
# música 15,1 dB bajo la voz · whoosh en 60 % de los cortes · golpe 41 % · grave/sub 29 %.
ESTILOS = {
    "referencia": {
        # gradación: la referencia es oscura, poco saturada y con contraste firme (brillo 34-48 de 255,
        # saturación 93-96 de 255). brightness() se aplica en src/Episodio.tsx sobre todo el episodio.
        "grado": {"saturacion": 0.86, "contraste": 1.1, "brillo": 0.98},
        # atmósfera: polvo y viñeta de la casa + textura de archivo y trama de imprenta suaves (la
        # referencia tiene grano de compresión y manchas de película en todos los planos).
        "atmosfera": {"polvo": 1, "niebla": 0.3, "vineta": 0.5, "flicker": 0.03, "aberracion": 3,
                      "archivo": 0.55, "trama": 0.35},
        # ritmo: el motor no puede cortar más rápido que la voz, pero sí quitar aire entre planos y
        # bajar el mínimo para que los planos cortos no se estiren.
        "ritmo": {"durMin": 1.15, "pausa": 0.1, "adelanto": 0.1},
        # la referencia es un collage a pantalla completa: la tarjeta flotante queda para documentos,
        # fotos verticales o cuando el storyboard la pida a mano ("tarjeta": true).
        "pantallaCompleta": True,
        # música: 15,1 dB bajo la voz en las pausas (antes 11,5 dB, sonaba demasiado presente).
        "musicaBajoVozDb": 15.0,
        # reparto de transiciones cuando el storyboard no elige una: 60 % corte, 8 % destello,
        # 8 % glitch, 6 % disuelve, 5 % desenfoque, 4 % CRT, 3 % desliza, 3 % zoom, 3 % barrido.
        "transiciones": {"corte": 60, "destello": 8, "glitch": 8, "disuelve": 6, "desenfoque": 5,
                         "crt": 4, "desliza": 3, "zoom": 3, "barrido": 3},
    }
}
# Marcos (formato de la tarjeta) que se aceptan
FORMATOS = {"16:9", "4:3", "3:2", "1:1", "3:4", "9:16"}


def carpeta_episodio(arg: str) -> Path:
    p = Path(arg)
    if not p.exists():
        p = RAIZ / "episodios" / arg
    if not (p / "storyboard.json").exists():
        sys.exit(f"No encuentro storyboard.json en {p}")
    return p


def leer_storyboard(ep: Path) -> dict:
    return json.loads((ep / "storyboard.json").read_text(encoding="utf-8-sig"))


def escribir_json(ruta: Path, datos) -> None:
    ruta.parent.mkdir(parents=True, exist_ok=True)
    ruta.write_text(json.dumps(datos, ensure_ascii=False, indent=1), encoding="utf-8")


def palabras(texto: str) -> int:
    return len(re.findall(r"\w+", texto))


def buscar_ancla(texto: str, ancla: str) -> float:
    """Posición relativa (0..1) de la palabra ancla dentro del texto; -1 si no está."""
    i = texto.lower().find(ancla.lower())
    return -1 if i < 0 else i / max(1, len(texto))
