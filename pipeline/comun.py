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
}
BLOQUES_3D = {"Barco3D", "FotoProfundidad", "Silueta", "Rejilla3D", "Ordenador3D", "Titulo3D", "MapaRed",
              "LineaTiempo", "Galeria", "Recorte", "Personaje", "Navegador", "Escena25D", "MapaVuelo"}
# Bloques que pueden durar más de 9 s
BLOQUES_LARGOS = {"TarjetasFlotantes", "Pizarra", "Carpeta", "MapaRuta", "MapaRed", "Ordenador3D", "Galeria",
                  "LineaTiempo", "Personas", "Notas", "Medio", "Recorte", "Personaje", "Navegador",
                  "Escena25D", "MapaVuelo"}
# Transición -> cuadros que dura (0 = corte seco)
TRANSICIONES = {
    # PANEOS (lo aprendido en el clon, ver ESTILO.md): lo que sale se va ENTERO por un lado acelerando
    # y con desenfoque; lo nuevo entra desde fuera de cuadro frenando. Nunca se tocan. Usar estos.
    "sube": 36, "baja": 36, "izquierda": 36, "derecha": 36,
    # estilo Detrás del Enigma (medido): corte seco por defecto; movimientos cortos con desenfoque
    "corte": 0, "empuje": 10, "empujelado": 10, "desliza": 10, "golpe": 6, "disuelve": 14,
    "zoomradial": 10, "luz": 12,
    # antiguas (episodio piloto): ahora se dibujan como fundido. PROHIBIDAS en episodios nuevos
    "barrido": 14, "destello": 12, "tinta": 18, "glitch": 10, "zoom": 14, "iris": 16,
    "fundido": 16, "cubo": 18, "latigo": 10}
# Transiciones que validar rechaza (destellos blancos, efectos baratos o cosas que se cruzan)
TRANSICIONES_PROHIBIDAS = {"destello", "glitch", "iris", "cubo", "tinta", "barrido", "zoom", "latigo", "luz"}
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
