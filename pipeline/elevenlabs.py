"""ElevenLabs: solo EFECTOS DE SONIDO (la voz del canal es Google AI Studio, ver pipeline/gemini.py).

Necesita el secreto de GitHub ELEVENLABS_API_KEY (nunca en el repo).
- Efectos: POST /v1/sound-generation (40 créditos por segundo con duración fija).
Todo se guarda en .cache/sfx con un hash de lo pedido: otro render no gasta créditos.
El plan gratis NO incluye licencia comercial: con él, el storyboard lleva "efectos": "sintetizados"."""
import hashlib
import json
import os
import time
import urllib.error
import urllib.parse
import urllib.request

from comun import CACHE

API = "https://api.elevenlabs.io"


def disponible() -> bool:
    return bool(os.environ.get("ELEVENLABS_API_KEY", "").strip())


def _pedir(ruta: str, cuerpo: dict | None = None, query: dict | None = None) -> bytes:
    clave = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    if not clave:
        raise RuntimeError("sin ELEVENLABS_API_KEY")
    url = API + ruta + ("?" + urllib.parse.urlencode(query) if query else "")
    datos = json.dumps(cuerpo).encode() if cuerpo is not None else None
    req = urllib.request.Request(url, data=datos, method="POST" if datos else "GET",
                                 headers={"xi-api-key": clave, "Content-Type": "application/json"})
    for n in range(5):
        try:
            with urllib.request.urlopen(req, timeout=300) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            err = e.read().decode("utf-8", "replace")[:300]
            if e.code in (429, 500, 502, 503, 504) and n < 4 and "quota" not in err:
                espera = 15 * (n + 1)
                print(f"  ElevenLabs {e.code}; reintento en {espera} s")
                time.sleep(espera)
                continue
            raise RuntimeError(f"ElevenLabs respondió {e.code}: {err}")
    raise RuntimeError("ElevenLabs no respondió")


# ---------- efectos de sonido ----------
# Reemplazan a los sintetizados con el mismo nombre de archivo (los usa datos.py).
# Los largos con bucle (zumbido, módem, proyector, canción) siguen saliendo del código.
EFECTOS = {
    "boom": ("deep cinematic sub bass boom, trailer impact hit, dark and clean, no music", 1.6),
    "impacto": ("huge cinematic impact, deep boom with a long dark reverb tail, no music", 2.5),
    "golpe": ("short punchy low cinematic hit, dry, tight", 0.8),
    "golpe_suave": ("soft muffled kick drum thump, subtle cinematic accent, short", 0.6),
    "aire": ("soft short dark whoosh, smooth air swish for a camera pan, no high frequencies", 0.6),
    "whoosh": ("fast cinematic whoosh passing by", 0.9),
    "subida": ("cinematic tension riser building up and stopping abruptly, no music", 2.2),
    "pop": ("soft rounded pop, a computer window appearing on screen, bubbly and short", 0.5),
    "ventana": ("old computer window opening, soft user interface pop", 0.5),
    "clic": ("single computer mouse click, close up, dry", 0.5),
    "tic": ("soft subtle tick, small user interface marker sound", 0.5),
    "tecla": ("single computer keyboard key press, close up", 0.5),
    "error": ("old desktop computer error alert, short two tone warning beep, dry", 0.8),
    "sello": ("rubber stamp hitting paper on a wooden desk", 0.7),
    "obturador": ("vintage film camera shutter click", 0.6),
    "estatica": ("old CRT television static white noise crackle", 2.0),
    "apagado": ("old CRT computer monitor switching off, soft electric click and a high whine fading down, quiet room", 1.6),
}


def efectos(nombres: list[str] | None = None) -> dict[str, str]:
    """Genera (o toma de la caché) los efectos y devuelve {nombre: ruta mp3}."""
    res = {}
    for nombre, (prompt, seg) in EFECTOS.items():
        if nombres is not None and nombre not in nombres:
            continue
        cuerpo = {"text": prompt, "duration_seconds": seg, "prompt_influence": 0.55}
        llave = hashlib.sha256(json.dumps(cuerpo, sort_keys=True).encode()).hexdigest()[:20]
        mp3 = CACHE / "sfx" / f"{nombre}_{llave}.mp3"
        if not mp3.exists():
            mp3.parent.mkdir(parents=True, exist_ok=True)
            mp3.write_bytes(_pedir("/v1/sound-generation", cuerpo, {"output_format": "mp3_44100_128"}))
            print(f"  efecto ElevenLabs: {nombre} ({seg} s)")
        res[nombre] = str(mp3)
    return res
