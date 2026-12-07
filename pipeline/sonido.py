"""Música y efectos sintetizados con código: sin licencias ni reclamos de Content ID.

Todo sale de osciladores y ruido, con una reverb por convolución para que suene a sala/cine.
Los nombres de archivo son los que usa datos.py (ep/sonido/<nombre>.wav)."""
import wave

import numpy as np

from comun import PUBLIC_EP

SR = 44100
RNG = np.random.default_rng(11)


# ---------- utilidades ----------
def _t(seg):
    return np.arange(int(SR * seg)) / SR


def _paso_bajo(x, n):
    """Media móvil (paso bajo barato). n en muestras."""
    n = max(1, int(n))
    c = np.cumsum(np.concatenate([np.zeros(n), x]))
    return (c[n:] - c[:-n]) / n


def _paso_alto(x, n):
    return x - _paso_bajo(x, n)


def _ruido(seg, semilla=None):
    r = np.random.default_rng(semilla) if semilla is not None else RNG
    return r.normal(0, 1, int(SR * seg))


def _env(t, ataque, caida):
    return np.minimum(1, t / max(ataque, 1e-4)) * np.exp(-np.maximum(0, t - ataque) * caida)


def _barrido(f0, f1, seg, curva=1.0):
    """Fase de un seno cuya frecuencia va de f0 a f1."""
    t = _t(seg)
    f = f0 + (f1 - f0) * (t / seg) ** curva
    return 2 * np.pi * np.cumsum(f) / SR


def _reverb(x, seg=1.6, mezcla=0.3, brillo=6):
    """Convolución con una cola de ruido que decae: devuelve (izq, der) decorrelados."""
    t = _t(seg)
    salida = []
    for semilla in (1, 2):
        ir = np.random.default_rng(semilla).normal(0, 1, len(t)) * np.exp(-t * 6.9 / seg)
        ir = _paso_bajo(ir, brillo)
        ir /= np.sqrt((ir ** 2).sum())
        n = len(x) + len(ir)
        mojado = np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(ir, n), n)
        seco = np.concatenate([x, np.zeros(len(ir))])
        salida.append(seco * (1 - mezcla) + mojado * mezcla * 3)
    return salida[0], salida[1]


def _guardar(nombre, izq, der=None, pico=0.89):
    der = izq if der is None else der
    n = min(len(izq), len(der))
    st = np.stack([izq[:n], der[:n]], -1)
    st = st / max(1e-6, np.abs(st).max()) * pico
    (PUBLIC_EP / "sonido").mkdir(parents=True, exist_ok=True)
    with wave.open(str(PUBLIC_EP / "sonido" / nombre), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((st * 32767).astype("<i2").tobytes())


def _cuadrada(fase, ancho=0.5):
    return np.where((fase / (2 * np.pi)) % 1 < ancho, 1.0, -1.0)


# ---------- música ----------
def musica(segundos, estilo="tension"):
    t = _t(segundos)
    dron = (0.30 * np.sin(2 * np.pi * 55 * t)
            + 0.20 * np.sin(2 * np.pi * 82.41 * t + 0.4 * np.sin(2 * np.pi * 0.05 * t))
            + 0.10 * np.sin(2 * np.pi * 110.3 * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.07 * t)))
    # Pulso grave tipo tráiler cada 2 tiempos (tempo 96)
    pulso = np.zeros_like(t)
    tb = _t(0.7)
    golpe = np.sin(_barrido(70, 38, 0.7, 0.4)) * _env(tb, 0.004, 7)
    paso = 60 / 96
    for k, t0 in enumerate(np.arange(4.0, segundos - 2, paso * 2)):
        i = int(t0 * SR)
        seg = golpe[: max(0, min(len(golpe), len(t) - i))]
        pulso[i:i + len(seg)] += seg * (0.35 + 0.45 * t0 / segundos)
    capas = dron + pulso * 0.8
    if estilo == "digital":
        # Arpegio frío de sintetizador (menor) que aparece y desaparece
        notas = [220.0, 261.63, 329.63, 392.0, 329.63, 261.63]
        arp = np.zeros_like(t)
        dur = paso / 2
        nt = _t(dur)
        for k, t0 in enumerate(np.arange(0, segundos - dur, dur)):
            f = notas[k % len(notas)] * (0.5 if (k // 24) % 2 else 1)
            i = int(t0 * SR)
            tono = (np.sin(2 * np.pi * f * nt) + 0.3 * np.sin(4 * np.pi * f * nt)) * _env(nt, 0.005, 9)
            arp[i:i + len(tono)] += tono[: len(arp[i:i + len(tono)])]
        arp *= 0.10 * (0.5 + 0.5 * np.sin(2 * np.pi * t / 16 - 1.5)) ** 2
        capas = capas + arp
    izq, der = _reverb(capas, 2.4, 0.35, 20)
    vi = _paso_bajo(_ruido(segundos, 4), 180) * 0.8
    vd = _paso_bajo(_ruido(segundos, 5), 180) * 0.8
    izq, der = izq[: len(t)] + vi, der[: len(t)] + vd
    fade = np.minimum(1, t / 2.0) * np.minimum(1, (segundos - t) / 2.5)
    _guardar("musica.wav", izq * fade, der * fade)


# ---------- efectos ----------
def _whoosh(seg, oscuro=1.0, semilla=0):
    t = _t(seg)
    r = _ruido(seg, semilla)
    banda_baja, banda_alta = _paso_bajo(r, 50), _paso_alto(r, 5)
    mezcla = np.clip(t / (seg * 0.6), 0, 1)
    env = np.sin(np.pi * np.clip(t / (seg * 0.85), 0, 1)) ** 2
    w = (banda_baja * (1 - mezcla) * 3 * oscuro + banda_alta * mezcla * 0.35) * env
    pan = t / seg
    return w * (1.2 - pan), w * (0.2 + pan)


def efectos():
    # Whooshes y látigo
    _guardar("whoosh.wav", *_whoosh(0.9))
    _guardar("whoosh2.wav", *_whoosh(0.45, 0.6, 3))
    t = _t(0.35)
    lat = _paso_alto(_ruido(0.35, 8), 3) * _env(t, 0.06, 18) + 0.4 * np.sin(_barrido(900, 200, 0.35)) * _env(t, 0.01, 14)
    _guardar("latigo.wav", *_reverb(lat, 0.6, 0.2))

    # Impacto cinematográfico: golpe + caída de sub + cola de reverb
    t = _t(2.4)
    sub = np.sin(_barrido(90, 32, 2.4, 0.3)) * _env(t, 0.003, 1.8)
    transitorio = _paso_bajo(_ruido(2.4, 9), 6) * _env(t, 0.001, 35) * 1.6
    impacto = sub * 1.2 + transitorio
    _guardar("impacto.wav", *_reverb(impacto, 2.0, 0.35, 10))
    # Golpe para palabras clave: más corto y seco
    t = _t(1.0)
    golpe = np.sin(_barrido(120, 45, 1.0, 0.25)) * _env(t, 0.002, 5) + _paso_bajo(_ruido(1.0, 10), 4) * _env(t, 0.001, 50)
    _guardar("golpe.wav", *_reverb(golpe, 0.9, 0.2, 8))
    # Riser y swell invertido
    t = _t(2.2)
    r = _ruido(2.2, 12)
    s = (_paso_bajo(r, 4) - _paso_bajo(r, 40)) * 1.5 + 0.4 * np.sin(_barrido(150, 900, 2.2, 2))
    _guardar("subida.wav", *_reverb(s * (t / 2.2) ** 2.2, 0.8, 0.25))
    izq, der = _reverb(impacto[: int(SR * 1.2)], 1.4, 0.6, 10)
    _guardar("reversa.wav", izq[::-1][-int(SR * 1.4):], der[::-1][-int(SR * 1.4):])

    # Tecleo de máquina de escribir y tecla de teclado de PC
    t = _t(2.4)
    tec = np.zeros_like(t)
    pos = 0.0
    while pos < 2.3:
        i = int(pos * SR)
        n = int(SR * 0.012)
        c = _paso_alto(_ruido(0.012), 5) * np.exp(-np.arange(n) / SR * 400)
        c += 0.3 * np.sin(2 * np.pi * 1900 * np.arange(n) / SR) * np.exp(-np.arange(n) / SR * 300)
        tec[i:i + n] += c[: len(tec[i:i + n])] * RNG.uniform(0.6, 1.0)
        pos += RNG.uniform(0.06, 0.14)
    _guardar("tecleo.wav", tec)
    t = _t(0.12)
    tecla = _paso_bajo(_ruido(0.12, 13), 3) * _env(t, 0.001, 70) + 0.5 * np.sin(2 * np.pi * 180 * t) * _env(t, 0.001, 60)
    _guardar("tecla.wav", *_reverb(tecla, 0.3, 0.15))

    # Sello, chincheta, obturador y flash
    t = _t(0.7)
    sello = np.sin(2 * np.pi * (70 + 60 * np.exp(-t * 30)) * t) * np.exp(-t * 14) + _paso_bajo(_ruido(0.7, 14), 3) * np.exp(-t * 45) * 1.2
    _guardar("sello.wav", *_reverb(sello, 0.7, 0.2))
    t = _t(0.3)
    chin = np.sin(2 * np.pi * 240 * t) * _env(t, 0.001, 35) + _paso_alto(_ruido(0.3, 15), 2) * _env(t, 0.0005, 120) * 0.6
    _guardar("chincheta.wav", *_reverb(chin, 0.4, 0.15))
    t = _t(0.25)
    obt = np.zeros_like(t)
    for t0, amp in ((0.0, 1.0), (0.07, 0.7)):
        i = int(t0 * SR)
        n = int(SR * 0.03)
        obt[i:i + n] += _paso_alto(_ruido(0.03), 2) * np.exp(-np.arange(n) / SR * 160) * amp
    _guardar("obturador.wav", *_reverb(obt, 0.3, 0.15))
    t = _t(0.9)
    flash = 0.25 * np.sin(_barrido(3000, 9000, 0.9, 0.6)) * _env(t, 0.3, 4) + _paso_alto(_ruido(0.9, 16), 3) * _env(t, 0.001, 25)
    _guardar("flash.wav", flash)

    # Mundo digital: clic de ratón, ventana emergente, error, ping, tick, estática, glitch
    t = _t(0.08)
    clic = _paso_alto(_ruido(0.08, 17), 2) * _env(t, 0.0005, 180) + 0.4 * np.sin(2 * np.pi * 2600 * t) * _env(t, 0.0005, 200)
    _guardar("clic.wav", clic)
    t = _t(0.22)
    ventana = (np.sin(2 * np.pi * 880 * t) * (t < 0.07) + np.sin(2 * np.pi * 1318.5 * t) * (t >= 0.07)) * _env(t, 0.003, 14)
    _guardar("ventana.wav", *_reverb(ventana, 0.4, 0.2))
    t = _t(0.7)
    error = 0.0
    for t0, f in ((0.0, 659.3), (0.16, 493.9)):
        tt = np.clip(t - t0, 0, None)
        error = error + (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * 2 * f * tt)) * _env(tt, 0.004, 6) * (t >= t0)
    _guardar("error.wav", *_reverb(error, 0.8, 0.25))
    t = _t(0.5)
    blip = np.sin(_barrido(1400, 1800, 0.5, 0.5)) * _env(t, 0.002, 12)
    _guardar("blip.wav", *_reverb(blip, 0.9, 0.35))
    t = _t(0.06)
    _guardar("tick.wav", np.sin(2 * np.pi * 3200 * t) * _env(t, 0.0005, 120))
    t = _t(0.45)
    e = np.round(_ruido(0.45) * 3) / 3 * (np.sin(2 * np.pi * 37 * t) > 0) * np.exp(-t * 4)
    _guardar("estatica.wav", e)
    t = _t(0.6)
    trozos = np.zeros_like(t)
    for k in range(8):
        i = int(RNG.uniform(0, 0.55) * SR)
        n = int(SR * RNG.uniform(0.015, 0.05))
        f = RNG.choice([180, 440, 1200, 2400, 5000])
        trozos[i:i + n] += _cuadrada(2 * np.pi * f * np.arange(n) / SR)[: len(trozos[i:i + n])] * RNG.uniform(0.3, 1)
    glitch = np.round((trozos + _ruido(0.6) * 0.2 * (np.sin(2 * np.pi * 23 * t) > 0.3)) * 4) / 4 * _env(t, 0.002, 3)
    _guardar("glitch.wav", glitch)

    # Pantalla azul: zumbido digital trabado
    t = _t(1.8)
    crash = (_cuadrada(2 * np.pi * 220 * t, 0.3) * 0.5 + _cuadrada(2 * np.pi * 331 * t) * 0.3
             + np.round(_ruido(1.8) * 2) / 2 * 0.4) * np.minimum(1, (1.8 - t) / 0.05)
    _guardar("crash.wav", _paso_bajo(crash, 3))
    # Zumbido de monitor CRT (hum de red + silbido agudo)
    t = _t(6.0)
    hum = 0.5 * np.sin(2 * np.pi * 60 * t) + 0.25 * np.sin(2 * np.pi * 120 * t) + 0.06 * np.sin(2 * np.pi * 15734 * t)
    hum += _paso_bajo(_ruido(6.0, 18), 40) * 0.3
    _guardar("zumbido.wav", hum * np.minimum(1, t / 0.4) * np.minimum(1, (6 - t) / 0.4), pico=0.5)
    # Módem de marcación: tono de línea, marcado, chirridos y ruido de portadora
    t = _t(4.2)
    m = np.zeros_like(t)
    m += (np.sin(2 * np.pi * 350 * t) + np.sin(2 * np.pi * 440 * t)) * (t < 0.6) * 0.5
    dtmf = [(697, 1209), (770, 1336), (852, 1477), (697, 1336), (941, 1336), (770, 1209)]
    for k, (a, b) in enumerate(dtmf):
        t0 = 0.7 + k * 0.12
        sel = (t >= t0) & (t < t0 + 0.08)
        m += (np.sin(2 * np.pi * a * t) + np.sin(2 * np.pi * b * t)) * sel * 0.5
    sel = (t >= 1.5) & (t < 2.1)
    m += np.sin(2 * np.pi * 2100 * t) * sel * 0.5 * (np.sin(2 * np.pi * 15 * t) > -0.6)
    sel = (t >= 2.1) & (t < 2.7)
    m += np.sin(_barrido(1000, 2200, 4.2) + 3 * np.sin(2 * np.pi * 37 * t)) * sel * 0.45
    sel = t >= 2.7
    m += (np.round(_ruido(4.2, 19) * 2) / 2 * 0.35 + np.sin(2 * np.pi * 1650 * t) * 0.2 * (np.sin(2 * np.pi * 9 * t) > 0)) * sel
    _guardar("modem.wav", _paso_bajo(m, 2) * np.minimum(1, (4.2 - t) / 0.2), pico=0.6)
    # Proyector de cine
    t = _t(4.0)
    p = (np.sin(2 * np.pi * 24 * t) > 0.6) * _paso_bajo(_ruido(4.0), 12) * 2 + 0.02 * _ruido(4.0)
    _guardar("proyector.wav", p * np.minimum(1, t / 0.3) * np.minimum(1, (4 - t) / 0.8))

    # Melodía 8-bit original y burlona (no es la canción del virus): 4 compases en bucle
    tempo = 152
    negra = 60 / tempo
    mel = [(784, 1), (659, 1), (784, 1), (659, 1), (880, 0.5), (784, 0.5), (659, 1), (523, 1),
           (587, 1), (659, 1), (587, 1), (494, 1), (523, 2), (0, 2)]
    tot = sum(d for _, d in mel) * negra
    t = _t(tot)
    canc = np.zeros_like(t)
    pos = 0.0
    for f, d in mel:
        n0, n1 = int(pos * SR), int((pos + d * negra * 0.9) * SR)
        if f:
            tt = np.arange(n1 - n0) / SR
            canc[n0:n1] += _cuadrada(2 * np.pi * f * tt, 0.25) * _env(tt, 0.005, 2.5) * 0.5
        pos += d * negra
    bajo = _cuadrada(2 * np.pi * np.where((t / (2 * negra)) % 2 < 1, 130.8, 98.0) * t, 0.5) * 0.18 * (((t / negra) % 1) < 0.5)
    _guardar("cancion.wav", *_reverb(_paso_bajo(canc + bajo, 2), 0.5, 0.15))
    print("efectos: ok")
