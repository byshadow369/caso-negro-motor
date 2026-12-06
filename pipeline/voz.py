"""Narración con Piper (motor MIT; voz es_MX-claude-high, Apache 2.0) + cadena de «voz de documental».
Corre en la nube (Linux). Escribe public/ep/voz/<plano>.wav y duraciones.json."""
import shutil
import subprocess
import tarfile
import urllib.request
import wave

from comun import CACHE, PUBLIC_EP, escribir_json, leer_storyboard

PIPER_URL = "https://github.com/rhasspy/piper/releases/download/2023.11.14-2/piper_linux_x86_64.tar.gz"
VOCES_URL = "https://huggingface.co/rhasspy/piper-voices/resolve/main"
# Voces con licencia que permite monetizar (ver 2_PLAN_SISTEMA.md)
PERMITIDAS = {"es_MX-claude-high", "es_MX-ald-medium", "es_ES-davefx-medium"}


def _bajar(url, destino):
    if not destino.exists():
        destino.parent.mkdir(parents=True, exist_ok=True)
        print("descargando", url)
        req = urllib.request.Request(url, headers={"User-Agent": "caso-negro-motor/0.1"})
        with urllib.request.urlopen(req) as r, open(destino, "wb") as f:
            shutil.copyfileobj(r, f)
    return destino


def preparar_piper(modelo: str):
    if modelo not in PERMITIDAS:
        raise SystemExit(f"Voz {modelo} no está en la lista de voces con licencia comercial: {PERMITIDAS}")
    tgz = _bajar(PIPER_URL, CACHE / "piper.tar.gz")
    exe = CACHE / "piper" / "piper"
    if not exe.exists():
        with tarfile.open(tgz) as t:
            t.extractall(CACHE)
    loc, nombre, calidad = modelo.split("-")
    base = f"{VOCES_URL}/{loc[:2]}/{loc}/{nombre}/{calidad}/{modelo}.onnx"
    onnx = _bajar(base, CACHE / "voces" / f"{modelo}.onnx")
    _bajar(base + ".json", CACHE / "voces" / f"{modelo}.onnx.json")
    return exe, onnx


def generar(ep_dir):
    sb = leer_storyboard(ep_dir)
    cfg = sb.get("voz", {})
    modelo = cfg.get("modelo", "es_MX-claude-high")
    vel = cfg.get("velocidad", 1.08)
    grave = cfg.get("grave", 0.93)
    exe, onnx = preparar_piper(modelo)
    salida = PUBLIC_EP / "voz"
    salida.mkdir(parents=True, exist_ok=True)
    dur = {}
    for p in sb["planos"]:
        texto = p.get("texto", "").strip()
        if not texto:
            continue
        crudo = CACHE / f"crudo_{p['id']}.wav"
        subprocess.run([str(exe), "-m", str(onnx), "--length_scale", str(vel),
                        "--sentence_silence", "0.28", "-f", str(crudo)],
                       input=texto.encode("utf-8"), check=True, capture_output=True)
        with wave.open(str(crudo)) as w:
            sr = w.getframerate()
        recorte = "silenceremove=start_periods=1:start_threshold=-50dB"
        cadena = (f"asetrate={sr}*{grave},aresample=44100,atempo={1 / grave:.5f},"
                  "highpass=f=70,equalizer=f=140:t=q:w=1:g=3,equalizer=f=3200:t=q:w=1.5:g=2,"
                  "acompressor=threshold=-20dB:ratio=3:attack=5:release=90,"
                  f"{recorte},areverse,{recorte},areverse")
        destino = salida / f"{p['id']}.wav"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(crudo), "-af", cadena,
                        "-ar", "44100", "-ac", "1", str(destino)], check=True)
        with wave.open(str(destino)) as w:
            dur[p["id"]] = round(w.getnframes() / w.getframerate(), 3)
        print(f"voz {p['id']}: {dur[p['id']]:.2f} s")
    escribir_json(salida / "duraciones.json", dur)
    print(f"voz total: {sum(dur.values()):.1f} s")
