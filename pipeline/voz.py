"""Narración del episodio. Corre en la nube (Linux).

Motor principal: Gemini TTS de Google AI Studio (pipeline/gemini.py, secreto GEMINI_API_KEY).
  Narra en trozos de ~2 min con caché; si se acaba la cuota gratis del día, el render se detiene y al otro
  día sigue donde quedó. Whisper marca el tiempo de cada palabra.
Motor "estudio": la narración se graba en la PC con Flow Studio (pestaña Voz, voces de Google en español)
  y se sube en episodios/<EP>/voz/ ("voz": {"motor": "estudio", "tomas": ["voz/01.wav", ...]}).
  Aquí se juntan las tomas en orden, Whisper marca el tiempo de cada palabra y se corta por plano.
Solo voces de Google: no hay respaldo con otras voces (mejor detenerse que mezclar voces).

Escribe public/ep/voz/<plano>.wav, duraciones.json, palabras.json y extra_<nombre>.wav."""
import difflib
import re
import subprocess
import unicodedata
import wave

import gemini
from comun import CACHE, PUBLIC_EP, escribir_json, leer_storyboard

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


def _extras(sb):
    """Voces sueltas fuera de la narración (p. ej. la burla del virus), también con Gemini.
    "vocesExtra": {"nombre": {"texto": "...", "voz": "Puck", "estilo": "...", "tono": 1.3}}"""
    for nombre, cfg in sb.get("vocesExtra", {}).items():
        destino = SALIDA / f"extra_{nombre}.wav"
        try:
            crudo = gemini.hablar(cfg["texto"], cfg.get("voz", "Puck"), cfg.get("estilo", "voz burlona de caricatura"))
            k = float(cfg.get("tono", 1.0))  # >1 sube el tono (voz de caricatura)
            filtro = f"asetrate=44100*{k},aresample=44100," if k != 1.0 else ""
            _ffmpeg("-i", crudo, "-af", filtro + "highpass=f=90,acompressor=threshold=-18dB:ratio=3",
                    "-ar", 44100, "-ac", 1, destino)
            print(f"voz extra {nombre}: {_dur(destino):.2f} s")
        except Exception as e:  # noqa: BLE001 - la voz extra es opcional
            print(f"voz extra {nombre}: omitida ({e})")


def generar(ep_dir):
    sb = leer_storyboard(ep_dir)
    SALIDA.mkdir(parents=True, exist_ok=True)
    planos = [p for p in sb["planos"] if p.get("texto", "").strip()]
    motor = sb.get("voz", {}).get("motor", "gemini")
    if motor == "estudio":
        palabras = _por_estudio(sb, planos, ep_dir)  # tomas grabadas con Flow Studio (voces de Google)
    elif motor == "gemini":
        palabras = _por_gemini(sb, planos)
    else:
        raise SystemExit(f"motor de voz «{motor}» no existe: el canal usa solo voces de Google "
                         '("gemini", o "estudio" con tomas de Flow Studio)')
    dur = {p["id"]: round(_dur(SALIDA / f"{p['id']}.wav"), 3) for p in planos}
    for pid, d in dur.items():
        print(f"voz {pid}: {d:.2f} s")
    escribir_json(SALIDA / "duraciones.json", dur)
    escribir_json(SALIDA / "palabras.json", palabras)
    escribir_json(SALIDA / "motor.json", {"motor": motor})
    _extras(sb)
    print(f"voz total: {sum(dur.values()):.1f} s · motor: {motor}")
