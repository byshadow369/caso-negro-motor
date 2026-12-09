"""Narración del episodio. Corre en la nube (Linux).

Motor principal: Gemini TTS de Google AI Studio (pipeline/gemini.py, secreto GEMINI_API_KEY).
  Narra en trozos de ~2 min con caché; si se acaba la cuota gratis del día, el render se detiene y al otro
  día sigue donde quedó. Whisper marca el tiempo de cada palabra.
Opción: ElevenLabs (pipeline/elevenlabs.py, secreto ELEVENLABS_API_KEY).
  - Narra el guion entero de una vez (en trozos si es largo) y lo guarda en .cache/tts
    para no volver a gastar créditos en otro render.
  - ElevenLabs devuelve el tiempo de cada letra: con eso se corta el audio por plano
    y se sincronizan las palabras clave con la voz.
Motor "estudio": la narración se graba en la PC con Flow Studio (pestaña Voz, voces de Google en español)
  y se sube en episodios/<EP>/voz/ ("voz": {"motor": "estudio", "tomas": ["voz/01.wav", ...]}).
  Aquí se juntan las tomas en orden, Whisper marca el tiempo de cada palabra y se corta por plano.
Respaldo: Piper (MIT) con es_MX-claude-high (Apache 2.0) si no hay clave o se acabaron los créditos;
ahí Whisper marca el tiempo de cada palabra.

Escribe public/ep/voz/<plano>.wav, duraciones.json, palabras.json y extra_<nombre>.wav."""
import difflib
import re
import shutil
import subprocess
import tarfile
import unicodedata
import urllib.request
import wave

import elevenlabs
import gemini
from comun import CACHE, PUBLIC_EP, escribir_json, leer_storyboard

PIPER_URL = "https://github.com/rhasspy/piper/releases/download/2023.11.14-2/piper_linux_x86_64.tar.gz"
VOCES_URL = "https://huggingface.co/rhasspy/piper-voices/resolve/main"
PERMITIDAS = {"es_MX-claude-high", "es_MX-ald-medium", "es_ES-davefx-medium",
              "en_US-ljspeech-high"}  # LJSpeech: dataset de dominio público
SALIDA = PUBLIC_EP / "voz"


# ---------- utilidades ----------
def _norm(w: str) -> str:
    w = unicodedata.normalize("NFD", w.lower())
    return re.sub(r"[^a-z0-9ñ]", "", "".join(c for c in w if unicodedata.category(c) != "Mn"))


def _tokens(texto: str) -> list[str]:
    limpio = re.sub(r"<[^>]+>|\[[^\]]*\]", " ", texto)  # etiquetas como <pausa> o [susurra]
    return [t for t in re.findall(r"[\wÁÉÍÓÚÜÑáéíóúüñ'’-]+", limpio) if _norm(t)]


def _dur(ruta) -> float:
    with wave.open(str(ruta)) as w:
        return w.getnframes() / w.getframerate()


def _ffmpeg(*args):
    subprocess.run(["ffmpeg", "-v", "error", "-y", *map(str, args)], check=True)


def _bajar(url, destino):
    if not destino.exists():
        destino.parent.mkdir(parents=True, exist_ok=True)
        print("descargando", url)
        req = urllib.request.Request(url, headers={"User-Agent": "caso-negro-motor/0.2"})
        with urllib.request.urlopen(req) as r, open(destino, "wb") as f:
            shutil.copyfileobj(r, f)
    return destino


def _pulir(entrada, salida, grave: float = 1.0, recortar=True):
    """Cadena de «voz de documental»: graves cálidos, presencia, compresión suave."""
    filtros = []
    if abs(grave - 1) > 0.005:
        with wave.open(str(entrada)) as w:
            sr = w.getframerate()
        filtros.append(f"asetrate={sr}*{grave},aresample=44100,atempo={1 / grave:.5f}")
    filtros += ["highpass=f=65", "equalizer=f=150:t=q:w=1:g=2.5", "equalizer=f=3500:t=q:w=1.4:g=1.5",
                "acompressor=threshold=-21dB:ratio=2.6:attack=6:release=110"]
    if recortar:
        r = "silenceremove=start_periods=1:start_threshold=-48dB"
        filtros += [r, "areverse", r, "areverse"]
    _ffmpeg("-i", entrada, "-af", ",".join(filtros), "-ar", 44100, "-ac", 1, salida)


# ---------- Whisper: tiempo de cada palabra ----------
_modelo_whisper = None


def _whisper(ruta) -> list[dict]:
    global _modelo_whisper
    from faster_whisper import WhisperModel  # solo en la nube
    if _modelo_whisper is None:
        _modelo_whisper = WhisperModel("small", device="cpu", compute_type="int8")
    import numpy as np
    # decodificamos con ffmpeg (16 kHz mono) para no depender de PyAV
    crudo = subprocess.run(["ffmpeg", "-v", "error", "-i", str(ruta), "-f", "f32le", "-ac", "1", "-ar", "16000", "-"],
                           capture_output=True, check=True).stdout
    audio = np.frombuffer(crudo, dtype=np.float32).copy()
    segs, _ = _modelo_whisper.transcribe(audio, language="es", word_timestamps=True, vad_filter=False, beam_size=5)
    return [{"w": w.word.strip(), "a": w.start, "b": w.end} for s in segs for w in s.words]


def _alinear(tokens: list[str], oidas: list[dict]) -> list[tuple[float, float] | None]:
    """Asigna a cada palabra del guion su tiempo en el audio (None si no se pudo)."""
    a = [_norm(t) for t in tokens]
    b = [_norm(o["w"]) for o in oidas]
    res: list[tuple[float, float] | None] = [None] * len(a)
    for blk in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        tag, i1, i2, j1, j2 = blk
        if tag == "equal" or (tag == "replace" and i2 - i1 == j2 - j1):
            for k in range(i2 - i1):
                res[i1 + k] = (oidas[j1 + k]["a"], oidas[j1 + k]["b"])
        elif tag == "replace" and j2 > j1:  # reparte el tramo entre las palabras del guion
            t0, t1 = oidas[j1]["a"], oidas[j2 - 1]["b"]
            n = i2 - i1
            for k in range(n):
                res[i1 + k] = (t0 + (t1 - t0) * k / n, t0 + (t1 - t0) * (k + 1) / n)
    # rellena huecos interpolando entre vecinos conocidos
    conocidos = [i for i, r in enumerate(res) if r]
    for i, r in enumerate(res):
        if r:
            continue
        ant = max([k for k in conocidos if k < i], default=None)
        sig = min([k for k in conocidos if k > i], default=None)
        t0 = res[ant][1] if ant is not None else 0.0
        t1 = res[sig][0] if sig is not None else t0 + 0.4
        res[i] = (t0, max(t0 + 0.05, t1))
    return res


# ---------- motores ----------
def _por_elevenlabs(sb, planos) -> dict:
    cfg = sb.get("voz", {})
    todo = CACHE / "narracion.wav"
    todo.parent.mkdir(parents=True, exist_ok=True)
    oidas = elevenlabs.narrar([p["texto"].strip() for p in planos], todo, cfg.get("elevenlabs", elevenlabs.VOZ),
                              cfg.get("modeloElevenlabs", elevenlabs.MODELO), cfg.get("ajustes"))
    oidas = [o for o in oidas if _norm(o["w"])]
    if not oidas:  # sin tiempos por letra: que los marque Whisper
        oidas = _whisper(todo)
    print(f"ElevenLabs: {_dur(todo):.1f} s de narración")
    return _cortar(todo, planos, oidas, cfg)


def _por_estudio(sb, planos, ep_dir) -> dict:
    """Tomas grabadas con Flow Studio en la PC: se juntan en orden y Whisper marca cada palabra."""
    cfg = sb.get("voz", {})
    tomas = [ep_dir / t for t in cfg.get("tomas", [])]
    if not tomas:
        raise SystemExit('voz "estudio": faltan las tomas ("tomas": ["voz/01.wav", ...])')
    faltan = [str(t) for t in tomas if not t.exists()]
    if faltan:
        raise SystemExit(f"voz \"estudio\": no están {faltan}")
    todo = CACHE / "narracion.wav"
    todo.parent.mkdir(parents=True, exist_ok=True)
    pausa = float(cfg.get("pausaEntreTomas", 0.35))
    entradas, filtro = [], []
    for i, t in enumerate(tomas):
        entradas += ["-i", t]
        filtro.append(f"[{i}:a]aresample=44100,aformat=channel_layouts=mono,apad=pad_dur={pausa}[a{i}]")
    filtro.append("".join(f"[a{i}]" for i in range(len(tomas))) + f"concat=n={len(tomas)}:v=0:a=1[s]")
    _ffmpeg(*entradas, "-filter_complex", ";".join(filtro), "-map", "[s]", "-ar", 44100, "-ac", 1, todo)
    oidas = [o for o in _whisper(todo) if _norm(o["w"])]
    print(f"Flow Studio: {len(tomas)} tomas, {_dur(todo):.1f} s de narración, {len(oidas)} palabras oídas")
    return _cortar(todo, planos, oidas, cfg)


def _por_gemini(sb, planos) -> dict:
    cfg = sb.get("voz", {})
    todo = CACHE / "narracion.wav"
    todo.parent.mkdir(parents=True, exist_ok=True)
    try:
        gemini.narrar([p["texto"].strip() for p in planos], todo, cfg)
    except gemini.CuotaAgotada as e:
        raise SystemExit(f"✗ {e}. Lo ya narrado quedó en caché: vuelve a lanzar el render mañana y seguirá donde quedó.")
    oidas = [o for o in _whisper(todo) if _norm(o["w"])]
    print(f"Gemini: {_dur(todo):.1f} s de narración, {len(oidas)} palabras oídas")
    return _cortar(todo, planos, oidas, cfg)


def _cortar(todo, planos, oidas, cfg) -> dict:
    """Corta la narración entera en un audio por plano, según dónde cae la primera palabra de cada uno."""
    tokens, dueño = [], []
    for k, p in enumerate(planos):
        t = _tokens(p["texto"])
        tokens += t
        dueño += [k] * len(t)
    tiempos = _alinear(tokens, oidas)
    total = _dur(todo)
    inicios = []
    for k in range(len(planos)):
        idx = [i for i, d in enumerate(dueño) if d == k]
        inicios.append(tiempos[idx[0]][0] if idx else (inicios[-1] if inicios else 0.0))
    res = {}
    for k, p in enumerate(planos):
        a = max(0.0, inicios[k] - 0.06)
        b = (inicios[k + 1] - 0.06) if k + 1 < len(planos) else total
        trozo = CACHE / f"trozo_{p['id']}.wav"
        _ffmpeg("-i", todo, "-ss", f"{a:.3f}", "-to", f"{max(a + 0.2, b):.3f}", trozo)
        destino = SALIDA / f"{p['id']}.wav"
        _pulir(trozo, destino, cfg.get("grave", 1.0))
        # tiempos de palabra relativos al inicio del trozo (el recorte inicial es pequeño)
        idx = [i for i, d in enumerate(dueño) if d == k]
        corrimiento = a + _silencio_inicial(trozo)
        res[p["id"]] = [{"w": tokens[i], "a": round(max(0.0, tiempos[i][0] - corrimiento), 3),
                         "b": round(max(0.0, tiempos[i][1] - corrimiento), 3)} for i in idx]
    return res


def _silencio_inicial(ruta) -> float:
    """Segundos de silencio al principio (lo que quitará silenceremove)."""
    r = subprocess.run(["ffmpeg", "-v", "info", "-i", str(ruta), "-af",
                        "silencedetect=noise=-48dB:d=0.02", "-f", "null", "-"],
                       capture_output=True, text=True)
    m = re.search(r"silence_start: (-?[\d.]+)\s.*?silence_end: ([\d.]+)", r.stderr, re.S)
    if m and float(m.group(1)) <= 0.01:
        return float(m.group(2))
    return 0.0


def _preparar_piper(modelo: str):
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


def _por_piper(sb, planos) -> dict:
    cfg = sb.get("voz", {})
    exe, onnx = _preparar_piper(cfg.get("modelo", "es_MX-claude-high"))
    res = {}
    for p in planos:
        crudo = CACHE / f"crudo_{p['id']}.wav"
        texto = re.sub(r"<[^>]+>", " ", p["texto"])
        subprocess.run([str(exe), "-m", str(onnx), "--length_scale", str(cfg.get("velocidad", 1.0)),
                        "--sentence_silence", "0.2", "-f", str(crudo)],
                       input=texto.encode("utf-8"), check=True, capture_output=True)
        destino = SALIDA / f"{p['id']}.wav"
        _pulir(crudo, destino, cfg.get("grave", 0.93))
        tokens = _tokens(p["texto"])
        res[p["id"]] = [{"w": t, "a": a, "b": b} for t, (a, b) in zip(tokens, _alinear(tokens, _whisper(destino)))]
    return res


def _leer_mono(ruta):
    import numpy as np
    with wave.open(str(ruta)) as w:
        sr = w.getframerate()
        x = np.frombuffer(w.readframes(w.getnframes()), "<i2").astype(np.float32) / 32768
        if w.getnchannels() == 2:
            x = x.reshape(-1, 2).mean(1)
    return x, sr


def _sin_silencios(x, umbral=0.02):
    import numpy as np
    idx = np.where(np.abs(x) > umbral)[0]
    return x[idx[0]: idx[-1] + 1] if len(idx) else x


def _tono(x, k):
    """Sube el tono k veces (y acelera), como una voz de caricatura."""
    import numpy as np
    n = max(1, int(len(x) / k))
    return np.interp(np.linspace(0, len(x) - 1, n), np.arange(len(x)), x)


def _burla_piper(cfg, destino):
    """Sin ElevenLabs: frase y risa cantada con Piper (LJSpeech, dominio público), con el tono subido."""
    import numpy as np
    exe, onnx = _preparar_piper("en_US-ljspeech-high")
    texto = re.sub(r"<[^>]+>", " ", cfg["texto"])
    frase = texto.split("!")[0].strip() + "!"
    risas = max(3, len(re.findall(r"\bha\b", texto, re.I)))
    trozos = {}
    for clave, t in (("frase", frase), ("ja", "Ha!")):
        crudo = CACHE / f"burla_{clave}.wav"
        subprocess.run([str(exe), "-m", str(onnx), "--length_scale", "0.85", "-f", str(crudo)],
                       input=t.encode("utf-8"), check=True, capture_output=True)
        trozos[clave] = _leer_mono(crudo)
    (fr, sr), (ja, _) = trozos["frase"], trozos["ja"]
    fr = _tono(_sin_silencios(fr), 1.42)
    ja = _sin_silencios(ja)
    hueco = np.zeros(int(sr * 0.1), np.float32)
    partes = [fr, hueco]
    # risa que sube y baja como una cancioncita: ha-ha-ha-ha-HA-ha-ha
    melodia = [1.55, 1.68, 1.55, 1.42, 1.85, 1.68, 1.55, 1.42][:risas + 1]
    for k in melodia:
        r = _tono(ja, k)
        r = r[: int(sr * 0.14)] * np.hanning(min(len(r), int(sr * 0.14)) * 2)[min(len(r), int(sr * 0.14)):]
        partes += [r, np.zeros(int(sr * 0.05), np.float32)]
    x = np.concatenate(partes)
    x = x / max(1e-6, np.abs(x).max()) * 0.9
    tmp = CACHE / "burla_mezcla.wav"
    with wave.open(str(tmp), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes((x * 32767).astype("<i2").tobytes())
    _ffmpeg("-i", tmp, "-af", "highpass=f=180,equalizer=f=2500:t=q:w=1:g=3,aecho=0.8:0.5:40:0.25,"
            "acompressor=threshold=-18dB:ratio=3", "-ar", 44100, "-ac", 1, destino)


def _extras(sb, motor):
    """Voces sueltas fuera de la narración (p. ej. la burla del virus)."""
    for nombre, cfg in sb.get("vocesExtra", {}).items():
        destino = SALIDA / f"extra_{nombre}.wav"
        try:
            if motor != "elevenlabs" or cfg.get("motor") == "piper":
                _burla_piper(cfg, destino)
                print(f"voz extra {nombre} (Piper): {_dur(destino):.2f} s")
                continue
            crudo = CACHE / f"extra_{nombre}.wav"
            elevenlabs.frase(cfg["texto"], crudo, cfg.get("voz", elevenlabs.VOZ), cfg.get("modelo", elevenlabs.MODELO),
                             cfg.get("ajustes"))
            _ffmpeg("-i", crudo, "-af", "highpass=f=90,acompressor=threshold=-18dB:ratio=3", "-ar", 44100, "-ac", 1, destino)
            print(f"voz extra {nombre}: {_dur(destino):.2f} s")
        except Exception as e:  # noqa: BLE001 - la voz extra es opcional
            print(f"voz extra {nombre}: omitida ({e})")


def generar(ep_dir):
    sb = leer_storyboard(ep_dir)
    SALIDA.mkdir(parents=True, exist_ok=True)
    planos = [p for p in sb["planos"] if p.get("texto", "").strip()]
    motor = sb.get("voz", {}).get("motor", "gemini")
    palabras = None
    if motor == "gemini":
        palabras = _por_gemini(sb, planos)  # sin respaldo: mejor detenerse que mezclar voces
    elif motor == "estudio":
        palabras = _por_estudio(sb, planos, ep_dir)  # sin respaldo: si faltan las tomas, se detiene
    elif motor == "elevenlabs":
        try:
            palabras = _por_elevenlabs(sb, planos)
        except Exception as e:  # noqa: BLE001
            print(f"⚠ ElevenLabs no disponible ({e}). Uso Piper de respaldo.")
            motor = "piper"
    elif motor != "piper":
        print(f"⚠ motor de voz «{motor}» desconocido (los que hay: gemini, estudio, elevenlabs, piper). Uso Piper.")
        motor = "piper"
    if palabras is None:
        palabras = _por_piper(sb, planos)
    dur = {p["id"]: round(_dur(SALIDA / f"{p['id']}.wav"), 3) for p in planos}
    for pid, d in dur.items():
        print(f"voz {pid}: {d:.2f} s")
    escribir_json(SALIDA / "duraciones.json", dur)
    escribir_json(SALIDA / "palabras.json", palabras)
    escribir_json(SALIDA / "motor.json", {"motor": motor})
    _extras(sb, motor)
    print(f"voz total: {sum(dur.values()):.1f} s · motor: {motor}")
