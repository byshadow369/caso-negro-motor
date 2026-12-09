"""Voz del narrador con Google AI Studio (Gemini TTS). Corre en la nube (Linux).

Necesita el secreto de GitHub GEMINI_API_KEY (nunca en el repo).
- El guion se narra en trozos de unos 2 minutos (MAX_LETRAS), cada uno con la misma voz y la misma
  nota de estilo, y se juntan con una pausa corta. Whisper marca después el tiempo de cada palabra.
- Cada trozo se guarda en .cache/tts con un hash de lo pedido: si se acaba la cuota gratis del día,
  al otro día se vuelve a correr el render y solo se narra lo que falta.
- Voces de Gemini: Charon (grave e informativa, la de EP001), Orus, Fenrir, Iapetus, Algenib, Enceladus,
  Gacrux, Rasalgethi, Schedar... (30 en total; todas hablan español)."""
import base64
import hashlib
import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from comun import CACHE  # noqa: E402

URL = "https://generativelanguage.googleapis.com/v1beta/interactions"
MODELO = "gemini-3.8-flash-tts"
VOZ = "Charon"
ESTILO = ("narrador de documental de misterio en español latino neutro; voz grave, segura e intrigante; "
          "ritmo pausado, con tensión en los momentos clave")
MAX_LETRAS = 2200  # unos 2 minutos de voz por pedido


class CuotaAgotada(RuntimeError):
    """Se acabó la cuota gratis del día: lo ya narrado queda en caché."""


def disponible() -> bool:
    return bool(os.environ.get("GEMINI_API_KEY", "").strip())


def _ffmpeg(*args):
    subprocess.run(["ffmpeg", "-v", "error", "-y", *map(str, args)], check=True)


def _dur(ruta) -> float:
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(ruta)],
                       capture_output=True, text=True, check=True)
    return float(r.stdout.strip())


def hablar(texto: str, voz: str = VOZ, estilo: str = ESTILO, modelo: str = MODELO) -> Path:
    """Un pedido a Gemini. Devuelve la ruta de un WAV mono (en caché si ya se pidió antes)."""
    llave = hashlib.sha256(json.dumps([modelo, voz, estilo, texto]).encode()).hexdigest()[:24]
    wav = CACHE / "tts" / f"gm_{llave}.wav"
    if wav.exists():
        print("  voz desde caché", wav.name)
        return wav
    clave = os.environ.get("GEMINI_API_KEY", "").strip()
    if not clave:
        raise RuntimeError("sin GEMINI_API_KEY")
    cuerpo = {
        "model": modelo,
        "input": [{"type": "user_input", "content": [
            {"type": "text", "text": texto, "annotations": [{"type": "speech_metadata", "style": estilo}]}]}],
        "response_format": {"type": "audio"},
        "generation_config": {"speech_config": [{"voice": voz}]},
    }
    req = urllib.request.Request(URL, data=json.dumps(cuerpo).encode(), method="POST",
                                 headers={"x-goog-api-key": clave, "Content-Type": "application/json"})
    for n in range(5):
        try:
            with urllib.request.urlopen(req, timeout=600) as r:
                resp = json.loads(r.read())
            break
        except urllib.error.HTTPError as e:
            err = e.read().decode("utf-8", "replace")[:400]
            if e.code == 429 and "PerDay" in err:
                raise CuotaAgotada("se acabó la cuota gratis de Gemini por hoy")
            if e.code in (429, 500, 502, 503, 504) and n < 4:
                espera = 30 * (n + 1)
                print(f"  Gemini {e.code}; reintento en {espera} s")
                time.sleep(espera)
                continue
            raise RuntimeError(f"Gemini respondió {e.code}: {err}")
    audio = None
    for paso in resp.get("steps", []):
        if paso.get("type") == "model_output":
            for c in paso.get("content", []):
                if c.get("type") == "audio":
                    audio = c.get("data")
    if not audio and resp.get("output_audio"):
        audio = resp["output_audio"].get("data")
    if not audio:
        raise RuntimeError(f"Gemini no devolvió audio: {str(resp)[:300]}")
    datos = base64.b64decode(audio)
    wav.parent.mkdir(parents=True, exist_ok=True)
    if datos.startswith(b"RIFF"):
        crudo = wav.with_suffix(".src.wav")
        crudo.write_bytes(datos)
        _ffmpeg("-i", crudo, "-ar", 44100, "-ac", 1, wav)
    else:  # PCM de 24 kHz sin cabecera
        crudo = wav.with_suffix(".pcm")
        crudo.write_bytes(datos)
        _ffmpeg("-f", "s16le", "-ar", 24000, "-ac", 1, "-i", crudo, "-ar", 44100, wav)
    crudo.unlink()
    return wav


def _trozos(textos: list[str]) -> list[str]:
    """Junta los textos de los planos en trozos de hasta MAX_LETRAS sin partir un plano."""
    trozos, actual = [], ""
    for t in textos:
        if actual and len(actual) + 2 + len(t) > MAX_LETRAS:
            trozos.append(actual)
            actual = t
        else:
            actual = f"{actual}\n\n{t}" if actual else t
    if actual:
        trozos.append(actual)
    return trozos


def narrar(textos: list[str], salida_wav, cfg: dict):
    """Narra el guion entero en salida_wav (mono 44,1 kHz). Si se acaba la cuota, lanza CuotaAgotada."""
    voz, estilo, modelo = cfg.get("gemini", VOZ), cfg.get("estilo", ESTILO), cfg.get("modeloGemini", MODELO)
    trozos = _trozos(textos)
    wavs = []
    for k, t in enumerate(trozos):
        print(f"  Gemini ({voz}): trozo {k + 1}/{len(trozos)} · {len(t)} letras")
        wav = hablar(t, voz, estilo, modelo)
        # unas 15 letras por segundo: si dura mucho menos, Gemini cortó el trozo
        if _dur(wav) < len(t) / 15 * 0.6:
            print(f"  ⚠ el trozo {k + 1} dura {_dur(wav):.0f} s y se esperaban unos {len(t) / 15:.0f} s: puede estar cortado")
        wavs.append(wav)
    pausa = CACHE / "gm_pausa.wav"
    _ffmpeg("-f", "lavfi", "-i", "anullsrc=r=44100:cl=mono", "-t", f"{float(cfg.get('pausaEntreTrozos', 0.4)):.2f}", pausa)
    lista = CACHE / "gm_trozos.txt"
    lista.write_text("".join(f"file '{w.resolve().as_posix()}'\nfile '{pausa.resolve().as_posix()}'\n" for w in wavs),
                     encoding="utf-8")
    _ffmpeg("-f", "concat", "-safe", "0", "-i", lista, "-ar", 44100, "-ac", 1, "-c:a", "pcm_s16le", salida_wav)


MUESTRA = ("Cuatro de mayo del año dos mil. Millones de personas abren el mismo correo. "
           "No es una carta. No es una broma. No es un error. "
           "Es un virus… y se contagia con dos palabras: te quiero.")

if __name__ == "__main__":
    # python pipeline/gemini.py Charon,Orus,Fenrir  -> muestras_voz/<voz>.wav
    voces = [v.strip() for v in (sys.argv[1] if len(sys.argv) > 1 else VOZ).split(",") if v.strip()]
    salida = Path("muestras_voz")
    salida.mkdir(exist_ok=True)
    for v in voces:
        try:
            w = hablar(MUESTRA, v)
            destino = salida / f"{v}.wav"
            destino.write_bytes(w.read_bytes())
            print(f"muestra {v}: {_dur(destino):.1f} s")
        except CuotaAgotada as e:
            print(f"muestra {v}: {e}")
            break
        except Exception as e:  # noqa: BLE001
            print(f"muestra {v}: falló ({e})")
