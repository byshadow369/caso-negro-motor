"""ElevenLabs: voz del narrador y efectos de sonido. Corre en la nube (Linux).

Necesita el secreto de GitHub ELEVENLABS_API_KEY (nunca en el repo).
- Voz: POST /v1/text-to-speech/{voz}/with-timestamps. Devuelve el audio y el tiempo de cada letra,
  así que la sincronía palabra por palabra sale de ahí (no hace falta Whisper).
- Efectos: POST /v1/sound-generation (40 créditos por segundo con duración fija).
Todo se guarda en .cache (tts/ y sfx/) con un hash de lo pedido: otro render del mismo guion
o de los mismos efectos no gasta créditos. El plan gratis da 10 000 créditos al mes
(1 crédito por letra en multilingual_v2) y NO incluye licencia comercial: para monetizar hace falta
el plan Starter o superior."""
import base64
import hashlib
import json
import os
import re
import subprocess
import time
import urllib.error
import urllib.parse
import urllib.request

from comun import CACHE

API = "https://api.elevenlabs.io"
MODELO = "eleven_multilingual_v2"
VOZ = "Brian"  # voz prediseñada grave de narrador; se puede poner otro nombre o el voice_id
AJUSTES = {"stability": 0.42, "similarity_boost": 0.8, "style": 0.3, "use_speaker_boost": True, "speed": 1.0}
MAX_LETRAS = 4500  # trozos con margen; se encadenan con previous_text/next_text para que suene continuo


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


def _a_wav(mp3, wav, canales=1):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(mp3), "-ar", "44100", "-ac", str(canales), str(wav)], check=True)


def _dur(ruta) -> float:
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(ruta)],
                       capture_output=True, text=True, check=True)
    return float(r.stdout.strip())


# ---------- voces ----------
def id_voz(nombre: str) -> str:
    """Acepta un voice_id o el nombre de una voz de la cuenta (prediseñadas o agregadas en «Mis voces»)."""
    if re.fullmatch(r"[A-Za-z0-9]{20}", nombre):
        return nombre
    cache = CACHE / "tts" / "voces.json"
    voces = json.loads(cache.read_text(encoding="utf-8")) if cache.exists() else {}
    if nombre.lower() not in voces:
        res = json.loads(_pedir("/v2/voices", query={"search": nombre, "page_size": 100}))
        for v in res.get("voices", []):
            voces.setdefault((v.get("name") or "").lower(), v["voice_id"])
        cache.parent.mkdir(parents=True, exist_ok=True)
        cache.write_text(json.dumps(voces, ensure_ascii=False), encoding="utf-8")
    exacta = voces.get(nombre.lower())
    if exacta:
        return exacta
    parecida = next((v for k, v in voces.items() if k.startswith(nombre.lower())), None)
    if parecida:
        return parecida
    raise RuntimeError(f"no encontré la voz «{nombre}» en la cuenta de ElevenLabs")


def _palabras_de(alin: dict, desfase: float) -> list[dict]:
    """De los tiempos por letra a tiempos por palabra (lo que antes daba Whisper)."""
    res, actual, a, b = [], "", None, None
    letras = alin.get("characters", [])
    ini = alin.get("character_start_times_seconds", [])
    fin = alin.get("character_end_times_seconds", [])
    for c, t0, t1 in zip(letras, ini, fin):
        if c.isspace():
            if actual:
                res.append({"w": actual, "a": a + desfase, "b": b + desfase})
            actual, a = "", None
            continue
        if a is None:
            a = t0
        actual += c
        b = t1
    if actual:
        res.append({"w": actual, "a": a + desfase, "b": b + desfase})
    return res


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


def narrar(textos: list[str], salida_wav, voz: str = VOZ, modelo: str = MODELO, ajustes: dict | None = None) -> list[dict]:
    """Narra el guion entero (WAV mono 44,1 kHz en salida_wav) y devuelve las palabras oídas con su tiempo."""
    vid = id_voz(voz)
    aj = {**AJUSTES, **(ajustes or {})}
    trozos = _trozos(textos)
    wavs, oidas, t = [], [], 0.0
    for k, texto in enumerate(trozos):
        cuerpo = {"text": texto, "model_id": modelo, "voice_settings": aj}
        if k > 0:
            cuerpo["previous_text"] = trozos[k - 1][-600:]
        if k + 1 < len(trozos):
            cuerpo["next_text"] = trozos[k + 1][:600]
        llave = hashlib.sha256(json.dumps([vid, cuerpo], sort_keys=True).encode()).hexdigest()[:24]
        mp3, meta = CACHE / "tts" / f"el_{llave}.mp3", CACHE / "tts" / f"el_{llave}.json"
        if mp3.exists() and meta.exists():
            print("  voz desde caché", mp3.name)
            alin = json.loads(meta.read_text(encoding="utf-8"))
        else:
            resp = json.loads(_pedir(f"/v1/text-to-speech/{vid}/with-timestamps", cuerpo,
                                     {"output_format": "mp3_44100_128"}))
            mp3.parent.mkdir(parents=True, exist_ok=True)
            mp3.write_bytes(base64.b64decode(resp["audio_base64"]))
            alin = resp.get("alignment") or resp.get("normalized_alignment") or {}
            meta.write_text(json.dumps(alin, ensure_ascii=False), encoding="utf-8")
            print(f"  ElevenLabs: trozo {k + 1}/{len(trozos)} · {len(texto)} letras")
        wav = CACHE / f"el_trozo{k}.wav"
        _a_wav(mp3, wav)
        oidas += _palabras_de(alin, t)
        t += _dur(wav)
        wavs.append(wav)
    if len(wavs) == 1:
        os.replace(wavs[0], salida_wav)
    else:
        lista = CACHE / "el_trozos.txt"
        lista.write_text("".join(f"file '{w.resolve().as_posix()}'\n" for w in wavs), encoding="utf-8")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lista),
                        "-c", "copy", str(salida_wav)], check=True)
    return oidas


def frase(texto: str, salida_wav, voz: str = VOZ, modelo: str = MODELO, ajustes: dict | None = None):
    """Una voz suelta (p. ej. la burla del virus)."""
    narrar([texto], salida_wav, voz, modelo, ajustes)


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


# ---------- cuenta y muestras (workflow «Voces ElevenLabs») ----------
def cuenta() -> dict:
    """Plan y créditos de la cuenta, sin gastar nada. Nunca imprime la clave."""
    s = json.loads(_pedir("/v1/user/subscription"))
    return {"plan": s.get("tier"), "usados": s.get("character_count"), "limite": s.get("character_limit"),
            "renueva": s.get("next_character_count_reset_unix"), "estado": s.get("status")}


MUESTRA = ("Cuatro de mayo del año dos mil. Millones de personas abren el mismo correo. "
           "No es una carta. No es una broma. No es un error. "
           "Es un virus… y se contagia con dos palabras: te quiero.")


if __name__ == "__main__":
    import sys
    from datetime import datetime, timezone
    c = cuenta()
    renueva = datetime.fromtimestamp(c["renueva"], timezone.utc).strftime("%Y-%m-%d") if c.get("renueva") else "?"
    libres = (c["limite"] or 0) - (c["usados"] or 0)
    print(f"Plan: {c['plan']} ({c['estado']}) · créditos usados {c['usados']} de {c['limite']} · "
          f"quedan {libres} · se renuevan el {renueva}")
    print("Uso comercial (monetizar):", "NO, el plan gratis no lo permite" if c["plan"] == "free" else "sí")
    voces = [v.strip() for v in (sys.argv[1] if len(sys.argv) > 1 else "").split(",") if v.strip()]
    if voces:
        gasto = len(MUESTRA) * len(voces)
        if gasto > libres:
            sys.exit(f"Faltan créditos: las muestras gastan {gasto} y quedan {libres}")
        from pathlib import Path
        salida = Path("muestras_voz")
        salida.mkdir(exist_ok=True)
        for v in voces:
            try:
                frase(MUESTRA, salida / f"{v}.wav", v)
                print(f"muestra {v}: {_dur(salida / (v + '.wav')):.1f} s")
            except Exception as e:  # noqa: BLE001
                print(f"muestra {v}: falló ({e})")
        print(f"Gastado en muestras: unos {gasto} créditos")
