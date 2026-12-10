"""Sonidos reales y libres para el canal (ESTILO.md §13). Todos se pueden monetizar.

1. earshot (MIT, https://github.com/Leonxlnx/earshot). Toma grabaciones de dominio público y las rehace en
   código: whooshes, golpes, risers, papel, clics, ambientes. Lo que rinde es nuestro, para cualquier uso, sin
   dar crédito. No usa IA ni clave y corre en la CPU de la nube. Reemplaza a los efectos sintetizados que tienen
   un buen equivalente grabado (mismo nombre de archivo, así datos.py no cambia).
2. Openverse audio (https://openverse.org). Grabaciones reales de Freesound, Wikimedia y Jamendo, solo con
   licencia CC0, dominio público o CC BY (esta última se acredita sola en creditos.json). Sirve para lo que
   earshot no tiene: una sirena de policía, una multitud, un teléfono antiguo.

En el storyboard:
    "efectos": "earshot"   (por defecto; "sintetizados" deja los de código y "elevenlabs" los de ElevenLabs)
    "sonidos": {
        "lluvia":  {"earshot": "rain on a window", "dura": 8},
        "sirena":  {"openverse": "<id de Openverse>", "desde": 1.5, "dura": 4},
        "pasos":   {"earshot": "footsteps on concrete", "sonido": "step/concrete", "dura": 3}
    }
y en un plano:
    "sfx": [{"s": "sirena", "en": "policía", "vol": 0.5}]    (un sonido en una palabra)
    "ambiente": {"s": "lluvia", "vol": 0.22}                 (de fondo durante todo el plano)
Para elegir un id de Openverse: python pipeline/enigma.py buscar-sonido "police siren"
"""
import json
import shutil
import subprocess
import tempfile
import urllib.parse
from pathlib import Path

import numpy as np

# nombre de nuestro archivo -> (diseño de earshot, duración pedida o None, cómo alinearlo)
#   "golpe":  el punto más fuerte cae en la palabra (se corta lo de antes del pico, salvo 30 ms)
#   "inicio": empieza a sonar en la palabra (se quita el silencio del principio)
#   "final":  termina en el corte (riser): se quita el silencio del final
# Los que no tienen un equivalente grabado (pitidos de computadora, módem, zumbidos, la canción, el sello
# de goma, la chincheta, el rotulador, el error) siguen siendo los sintetizados.
EARSHOT = {
    "boom": ("boom/deep", None, "golpe"),
    "impacto": ("boom/wide", None, "golpe"),
    "golpe": ("slam/title", None, "golpe"),
    "golpe_suave": ("thump/soft", None, "golpe"),
    "aire": ("whoosh/soft", 0.55, "inicio"),
    "whoosh": ("pass/air", 0.9, "inicio"),
    "latigo": ("flick/thin", None, "inicio"),
    "subida": ("rise/tension", 2.2, "final"),
    "riser": ("rise/air", 0.8, "final"),
    "reversa": ("suck/in", 0.6, "final"),
    "humo": ("whoosh/long", 1.3, "inicio"),
    "tinta": ("whoosh/deep", 0.9, "inicio"),
    "tunel": ("rise/reverse", 0.9, "final"),
    "pop": ("pop/soft", None, "inicio"),
    "ventana": ("pop/bubble", None, "inicio"),
    "tic": ("tick/soft", None, "inicio"),
    "tick": ("tick/soft", None, "inicio"),
    "clic": ("click/mouse", None, "inicio"),
    "tecla": ("keyboard/mechanical", None, "inicio"),
    "obturador": ("camera/shutter", None, "inicio"),
    "papel": ("flick/paper", 0.35, "inicio"),
    "flash": ("shine/air", None, "inicio"),
    "glitch": ("glitch/short", None, "inicio"),
    "blip": ("blip/soft", None, "inicio"),
}


def hay_earshot() -> bool:
    return shutil.which("earshot") is not None


def _leer(ruta: Path, sr: int) -> np.ndarray:
    """Cualquier archivo de audio -> estéreo float32 a sr."""
    crudo = subprocess.run(["ffmpeg", "-v", "error", "-i", str(ruta), "-f", "f32le", "-ac", "2", "-ar", str(sr), "-"],
                           capture_output=True, check=True).stdout
    return np.frombuffer(crudo, np.float32).reshape(-1, 2).copy()


def _alinear(x: np.ndarray, sr: int, modo: str, pico_s=None) -> np.ndarray:
    nivel = np.abs(x).max(1)
    if not len(nivel) or nivel.max() <= 0:
        return x
    umbral = nivel.max() * 0.02
    sonando = np.where(nivel > umbral)[0]
    if modo == "golpe":
        p = int(pico_s * sr) if pico_s is not None else int(np.argmax(nivel))
        return x[max(0, p - int(sr * 0.03)):]
    if modo == "final":
        return x[: sonando[-1] + int(sr * 0.004)]
    return x[max(0, sonando[0] - int(sr * 0.004)):]


def _earshot(pedido: str, salida: Path, sonido=None, dura=None, semilla=1, bucle=False) -> dict:
    cmd = ["earshot", "make", pedido, "-o", str(salida), "--seed", str(semilla), "--json"]
    if sonido:
        cmd += ["--sound", sonido]
    if dura:
        cmd += ["--dur", str(dura)]
    if dura and not bucle:
        cmd += ["--no-loop"]
    r = subprocess.run(cmd, capture_output=True, text=True, timeout=600)
    if r.returncode != 0 or not salida.exists():
        raise RuntimeError((r.stderr or r.stdout).strip()[-300:])
    try:
        info = json.loads(r.stdout)
    except ValueError:
        info = {}
    toma = (info.get("takes") or [{}])[0] if isinstance(info, dict) else {}
    return {"sonido": info.get("sound") if isinstance(info, dict) else None, "pico_s": toma.get("peak_s")}


def efectos_earshot(guardar, sr: int) -> bool:
    """Cambia los efectos sintetizados que tienen equivalente grabado por tomas de earshot.
    Si earshot no está o falla un sonido, queda el sintetizado: el render nunca se cae por esto."""
    if not hay_earshot():
        print("efectos: sintetizados (earshot no está instalado)")
        return False
    hechos = []
    with tempfile.TemporaryDirectory() as tmp:
        for nombre, (diseno, dura, modo) in EARSHOT.items():
            f = Path(tmp) / f"{nombre}.wav"
            try:
                info = _earshot(diseno, f, sonido=diseno, dura=dura)
                x = _alinear(_leer(f, sr), sr, modo, info.get("pico_s"))
                guardar(f"{nombre}.wav", x[:, 0].copy(), x[:, 1].copy())
                hechos.append(nombre)
            except Exception as e:  # noqa: BLE001
                print(f"  ⚠ earshot {nombre} ({diseno}): {e}; queda el sintetizado")
    print(f"efectos: {len(hechos)} de earshot ({', '.join(hechos)})")
    return bool(hechos)


# ---------- Openverse audio ----------
OPENVERSE_AUDIO = "https://api.openverse.org/v1/audio"
LICENCIAS_OK = {"cc0", "pdm", "by"}


def _get(url: str) -> bytes:
    import urllib.request
    req = urllib.request.Request(url, headers={"User-Agent": "cuarto-oscuro-motor/1.0"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def info_openverse(ident: str) -> dict:
    d = json.loads(_get(f"{OPENVERSE_AUDIO}/{ident}/"))
    lic, ver = d.get("license", ""), d.get("license_version") or ""
    if lic not in LICENCIAS_OK:
        raise SystemExit(f"Openverse {ident}: licencia '{lic}' no sirve para monetizar (solo CC0, dominio público o CC BY)")
    nombre = {"cc0": "CC0", "pdm": "Dominio público", "by": f"CC BY {ver}".strip()}[lic]
    return {"url": d["url"], "pagina": d.get("foreign_landing_url") or d.get("detail_url"), "licencia": nombre,
            "autor": d.get("creator") or "Desconocido", "titulo": d.get("title") or ident,
            "dur": (d.get("duration") or 0) / 1000}


def buscar(q: str, n: int = 12) -> list:
    """Candidatos de Openverse con licencia que sirve para monetizar (para elegir un id a mano)."""
    url = f"{OPENVERSE_AUDIO}/?" + urllib.parse.urlencode({"q": q, "license": ",".join(sorted(LICENCIAS_OK)),
                                                            "page_size": n, "category": "sound_effect"})
    res = json.loads(_get(url)).get("results", [])
    if not res:  # algunas fuentes no marcan la categoría
        url = url.replace("&category=sound_effect", "")
        res = json.loads(_get(url)).get("results", [])
    return [{"id": r["id"], "titulo": r.get("title"), "licencia": r.get("license"), "fuente": r.get("source"),
             "segundos": round((r.get("duration") or 0) / 1000, 1), "autor": r.get("creator")} for r in res]


# ---------- los sonidos propios del episodio ----------
def sonidos_episodio(sb: dict, guardar, sr: int) -> list:
    """Hace los sonidos de sb["sonidos"] (earshot u Openverse) como ep/sonido/<clave>.wav.
    Devuelve los créditos de los de Openverse."""
    creditos = []
    for clave, s in (sb.get("sonidos") or {}).items():
        with tempfile.TemporaryDirectory() as tmp:
            f = Path(tmp) / "x.wav"
            try:
                if "openverse" in s:
                    info = info_openverse(s["openverse"])
                    f = Path(tmp) / ("x" + (Path(urllib.parse.urlparse(info["url"]).path).suffix or ".mp3"))
                    f.write_bytes(_get(info["url"]))
                    creditos.append({"recurso": f"sonido {clave}", "archivo": info["titulo"], "autor": info["autor"],
                                     "licencia": info["licencia"], "fuente": info["pagina"]})
                    x = _alinear(_leer(f, sr), sr, "inicio")
                    print(f"sonido {clave}: Openverse «{info['titulo']}» · {info['licencia']}")
                elif "earshot" in s:
                    if not hay_earshot():
                        print(f"  ⚠ sonido {clave}: earshot no está instalado; se omite")
                        continue
                    info = _earshot(s["earshot"], f, sonido=s.get("sonido"), dura=s.get("dura"),
                                    semilla=s.get("semilla", 1), bucle=bool(s.get("bucle")))
                    x = _alinear(_leer(f, sr), sr, "golpe" if s.get("golpe") else "inicio", info.get("pico_s"))
                    print(f"sonido {clave}: earshot {info.get('sonido') or s['earshot']}")
                else:
                    continue
            except SystemExit:
                raise
            except Exception as e:  # noqa: BLE001
                print(f"  ⚠ sonido {clave}: {e}; se omite")
                continue
        a = int(s.get("desde", 0) * sr)
        b = a + int(s["dura"] * sr) if s.get("dura") and "openverse" in s else len(x)
        x = x[a:b]
        guardar(f"{clave}.wav", x[:, 0].copy(), x[:, 1].copy())
    return creditos
