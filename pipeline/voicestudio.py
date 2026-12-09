"""VoiceStudio (github.com/debpalash/VoiceStudio, AGPL-3.0) en la nube: voz del narrador sin claves ni créditos.

El render levanta su imagen de Docker en el runner (pipeline/voicestudio.sh) y aquí se le habla
por su API compatible con ElevenLabs (http://127.0.0.1:3900/elevenlabs).

Licencias: el motor por defecto de VoiceStudio (OmniVoice) es CC-BY-NC, o sea NO comercial.
Por eso el canal usa:
- "voxcpm2": VoxCPM2 (Apache-2.0). Diseña la voz a partir de una descripción o la clona de una
  referencia propia. Es la mejor voz, pero en CPU es lenta.
- "supertonic3": Supertonic-3 (pesos OpenRAIL-M, uso comercial permitido con restricciones de uso).
  Es rápido en CPU y trae voces fijas M1-M5 y F1-F5.

La clave OMNIVOICE_API_KEY se genera al azar en cada render y muere con él. No es un secreto del repo.
Todo se guarda en .cache/tts con un hash de lo pedido: otro render del mismo guion no vuelve a narrar."""
import hashlib
import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from comun import CACHE  # noqa: E402

URL = os.environ.get("VOICESTUDIO_URL", "http://127.0.0.1:3900")
MOTOR = "voxcpm2"
DISEÑO = ("Voz masculina grave y pausada, de unos cuarenta años, narrador de documental de misterio, "
          "tono serio e íntimo, español latino neutro")
MAX_LETRAS = 900  # trozos cortos: en CPU cada pedido tiene un tiempo máximo


def _cabeceras(extra=None):
    h = {"Content-Type": "application/json"}
    clave = os.environ.get("OMNIVOICE_API_KEY", "").strip()
    if clave:
        h["Authorization"] = f"Bearer {clave}"
        h["xi-api-key"] = clave
    h.update(extra or {})
    return h


def _pedir(ruta, cuerpo=None, query=None, datos=None, cabeceras=None, timeout=3700) -> bytes:
    url = URL + ruta + ("?" + urllib.parse.urlencode(query) if query else "")
    if datos is None and cuerpo is not None:
        datos = json.dumps(cuerpo).encode()
    req = urllib.request.Request(url, data=datos, method="POST" if datos is not None else "GET",
                                 headers=_cabeceras(cabeceras))
    for n in range(3):
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            err = e.read().decode("utf-8", "replace")[:400]
            if e.code in (502, 503, 504) and n < 2:
                print(f"  VoiceStudio {e.code}; reintento en 20 s")
                time.sleep(20)
                continue
            raise RuntimeError(f"VoiceStudio respondió {e.code} en {ruta}: {err}")
    raise RuntimeError("VoiceStudio no respondió")


def esperar(max_s=900):
    t0 = time.time()
    while time.time() - t0 < max_s:
        try:
            _pedir("/elevenlabs/v1/models", timeout=20)
            print(f"VoiceStudio listo en {time.time() - t0:.0f} s")
            return
        except Exception:  # noqa: BLE001
            time.sleep(5)
    raise RuntimeError("VoiceStudio no arrancó")


def aceptar_licencia(motor):
    """Supertonic-3 pide aceptar su licencia (OpenRAIL-M) antes del primer uso."""
    if motor == "supertonic3":
        _pedir("/api/settings/license", {"engine_id": motor, "accepted": True}, timeout=60)


def _dur(ruta) -> float:
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(ruta)],
                       capture_output=True, text=True, check=True)
    return float(r.stdout.strip())


def clonar(referencia: Path, nombre="narrador") -> str:
    """Guarda una referencia propia (p. ej. una voz diseñada antes) como perfil y devuelve su voice_id."""
    limite = "----cuarto" + uuid.uuid4().hex
    partes = [
        f"--{limite}\r\nContent-Disposition: form-data; name=\"name\"\r\n\r\n{nombre}\r\n".encode(),
        f"--{limite}\r\nContent-Disposition: form-data; name=\"labels\"\r\n\r\n{{\"language\":\"es\"}}\r\n".encode(),
        (f"--{limite}\r\nContent-Disposition: form-data; name=\"files\"; filename=\"{referencia.name}\"\r\n"
         "Content-Type: audio/wav\r\n\r\n").encode() + referencia.read_bytes() + b"\r\n",
        f"--{limite}--\r\n".encode(),
    ]
    res = json.loads(_pedir("/elevenlabs/v1/voices/add", datos=b"".join(partes), timeout=600,
                            cabeceras={"Content-Type": f"multipart/form-data; boundary={limite}"}))
    return res["voice_id"]


def hablar(texto, salida_wav, motor=MOTOR, voz="default", idioma="es", semilla=7, velocidad=None, diseño=None):
    """Una sola pasada de texto a WAV 44,1 kHz. Devuelve los segundos que tardó."""
    if diseño and motor == "voxcpm2":
        texto = f"({diseño}){texto}"  # VoxCPM2 diseña la voz con una descripción entre paréntesis al principio
    cuerpo = {"text": texto, "model_id": motor, "language_code": idioma}
    if semilla is not None:
        cuerpo["seed"] = semilla
    if velocidad:
        cuerpo["voice_settings"] = {"speed": velocidad}
    t0 = time.time()
    audio = _pedir(f"/elevenlabs/v1/text-to-speech/{voz}", cuerpo, {"output_format": "wav_44100"})
    Path(salida_wav).parent.mkdir(parents=True, exist_ok=True)
    Path(salida_wav).write_bytes(audio)
    return time.time() - t0


def _trozos(textos):
    trozos, actual = [], ""
    for t in textos:
        if actual and len(actual) + 1 + len(t) > MAX_LETRAS:
            trozos.append(actual)
            actual = t
        else:
            actual = f"{actual} {t}" if actual else t
    if actual:
        trozos.append(actual)
    return trozos


def narrar(textos, salida_wav, cfg: dict, ep_dir: Path | None = None):
    """Narra el guion entero en salida_wav (mono 44,1 kHz). Los tiempos de palabra los marca Whisper después."""
    motor = cfg.get("motorVoicestudio", MOTOR)
    voz = cfg.get("vozVoicestudio", "M1" if motor == "supertonic3" else "default")
    diseño = None
    if motor == "voxcpm2":
        ref = cfg.get("referencia")
        if ref and ep_dir is not None:
            voz = clonar(ep_dir / ref)
            print(f"VoiceStudio: voz clonada de {ref} (perfil {voz})")
        else:
            diseño = cfg.get("diseño", DISEÑO)
    aceptar_licencia(motor)
    trozos = _trozos(textos)
    wavs = []
    for k, texto in enumerate(trozos):
        pedido = [motor, voz if not cfg.get("referencia") else cfg["referencia"], diseño, texto,
                  cfg.get("semilla", 7), cfg.get("velocidad")]
        llave = hashlib.sha256(json.dumps(pedido, ensure_ascii=False).encode()).hexdigest()[:24]
        wav = CACHE / "tts" / f"vs_{llave}.wav"
        if wav.exists():
            print(f"  voz desde caché {wav.name}")
        else:
            crudo = CACHE / f"vs_crudo{k}.wav"
            seg = hablar(texto, crudo, motor, voz, cfg.get("idioma", "es"), cfg.get("semilla", 7),
                         cfg.get("velocidad"), diseño)
            wav.parent.mkdir(parents=True, exist_ok=True)
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(crudo), "-ar", "44100", "-ac", "1", str(wav)],
                           check=True)
            print(f"  VoiceStudio ({motor}): trozo {k + 1}/{len(trozos)} · {len(texto)} letras · "
                  f"{_dur(wav):.1f} s de voz en {seg:.0f} s")
        wavs.append(wav)
    pausa = float(cfg.get("pausaEntreTrozos", 0.3))
    silencio = CACHE / "vs_pausa.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "anullsrc=r=44100:cl=mono",
                    "-t", f"{pausa:.3f}", str(silencio)], check=True)
    lista = CACHE / "vs_trozos.txt"
    lista.write_text("".join(f"file '{w.resolve().as_posix()}'\nfile '{silencio.resolve().as_posix()}'\n"
                             for w in wavs), encoding="utf-8")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lista),
                    "-ar", "44100", "-ac", "1", "-c:a", "pcm_s16le", str(salida_wav)], check=True)


# ---------- prueba: python pipeline/voicestudio.py prueba supertonic3 voxcpm2 ----------
PRUEBA = ("El cuatro de mayo del año dos mil, millones de personas abrieron el mismo correo. "
          "Venía de alguien conocido: un compañero, un jefe, un amigo. "
          "No era una carta. No era una broma. No era un error. "
          "Era un virus… y se contagiaba con dos palabras: te quiero.")


def prueba(motores, salida=Path("prueba_voz")):
    esperar()
    salida.mkdir(exist_ok=True)
    print(json.dumps(json.loads(_pedir("/elevenlabs/v1/models", timeout=30)), ensure_ascii=False)[:1500])
    informe = []
    for motor in motores:
        try:
            aceptar_licencia(motor)
            voces = ["M1", "M3"] if motor == "supertonic3" else ["default"]
            for voz in voces:
                wav = salida / f"{motor}_{voz}.wav"
                seg = hablar(PRUEBA, wav, motor, voz, diseño=DISEÑO if motor == "voxcpm2" else None)
                d = _dur(wav)
                informe.append(f"{motor} {voz}: {d:.1f} s de voz en {seg:.0f} s (x{seg / d:.1f} del tiempo real)")
                print(informe[-1])
        except Exception as e:  # noqa: BLE001
            informe.append(f"{motor}: FALLÓ ({e})")
            print(informe[-1])
    (salida / "informe.txt").write_text("\n".join(informe) + "\n", encoding="utf-8")


if __name__ == "__main__":
    if len(sys.argv) >= 2 and sys.argv[1] == "prueba":
        prueba(sys.argv[2:] or ["supertonic3", "voxcpm2"])
    elif len(sys.argv) >= 2 and sys.argv[1] == "esperar":
        esperar()
    else:
        print(__doc__)
