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
}
# Sin animaciones 3D modeladas (decisión del usuario, 10-dic-2026, ESTILO.md §12): solo 2D y 2.5D. Estos
# bloques quedan solo para los episodios viejos ("legado": true); un episodio nuevo no los puede usar.
RETIRADOS = {"Barco3D", "Ordenador3D", "Rejilla3D"}
# Bloques con profundidad (2.5D o efecto 3D sobre algo plano): tiene que haber uno cada 90 s
BLOQUES_3D = {"FotoProfundidad", "Silueta", "Titulo3D", "MapaRed", "LineaTiempo", "Galeria", "Recorte", "Personaje",
              "Navegador", "Escena25D", "MapaVuelo", "Objeto3D", "PisoFecha", "NotaDoblada", "Colgados", "MapaNoroeste"}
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
