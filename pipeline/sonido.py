"""Música de tensión y efectos de sonido sintetizados con código: sin licencias ni reclamos de Content ID."""
import wave

import numpy as np

from comun import PUBLIC_EP

SR = 44100


def _paso_bajo(x, n):
    """Media móvil (filtro paso bajo barato). n en muestras."""
    c = np.cumsum(np.concatenate([np.zeros(n), x]))
    return (c[n:] - c[:-n]) / n


def _guardar(nombre, izq, der=None):
    der = izq if der is None else der
    st = np.stack([izq, der], -1)
    st = st / max(1e-6, np.abs(st).max()) * 0.89
    (PUBLIC_EP / "sonido").mkdir(parents=True, exist_ok=True)
    with wave.open(str(PUBLIC_EP / "sonido" / nombre), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((st * 32767).astype("<i2").tobytes())


def _env(t, ataque, caida):
    return np.minimum(1, t / max(ataque, 1e-4)) * np.exp(-np.maximum(0, t - ataque) * caida)


def musica(segundos):
    rng = np.random.default_rng(7)
    t = np.arange(int(SR * segundos)) / SR
    dron = (0.34 * np.sin(2 * np.pi * 55 * t)
            + 0.22 * np.sin(2 * np.pi * 82.41 * t + 0.4 * np.sin(2 * np.pi * 0.05 * t))
            + 0.10 * np.sin(2 * np.pi * 110.3 * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.07 * t))
            + 0.05 * np.sin(2 * np.pi * 164.8 * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.031 * t + 1)))
    agudo = 0.025 * np.sin(2 * np.pi * 880 * t + 3 * np.sin(2 * np.pi * 4.5 * t)) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.04 * t))
    # Latido grave (doble golpe) que se intensifica hacia el final
    latido = np.zeros_like(t)
    golpe_t = np.arange(int(SR * 0.6)) / SR
    golpe = np.sin(2 * np.pi * (45 + 25 * np.exp(-golpe_t * 12)) * golpe_t) * np.exp(-golpe_t * 9)
    for t0 in np.arange(5.0, segundos - 3, 1.7):
        for extra, amp in ((0, 1.0), (0.28, 0.6)):
            i = int((t0 + extra) * SR)
            seg = golpe[: max(0, min(len(golpe), len(t) - i))]
            latido[i:i + len(seg)] += seg * amp * (0.25 + 0.5 * t0 / segundos)
    canales = []
    for semilla in (1, 2):
        viento = _paso_bajo(np.random.default_rng(semilla).normal(0, 1, len(t)), 160)
        viento *= 0.9 * (0.55 + 0.45 * np.sin(2 * np.pi * 0.033 * t + semilla))
        canales.append(dron + agudo + latido * 0.55 + viento)
    fade = np.minimum(1, t / 2.0) * np.minimum(1, (segundos - t) / 2.5)
    _guardar("musica.wav", canales[0] * fade, canales[1] * fade)


def efectos():
    rng = np.random.default_rng(3)
    # Whoosh: ruido que pasa de oscuro a brillante y se mueve de izquierda a derecha
    t = np.arange(int(SR * 0.9)) / SR
    r = rng.normal(0, 1, len(t))
    oscuro, brillante = _paso_bajo(r, 60), r - _paso_bajo(r, 6)
    mezcla = np.clip(t / 0.55, 0, 1)
    env = np.sin(np.pi * np.clip(t / 0.75, 0, 1)) ** 2
    w = (oscuro * (1 - mezcla) * 3 + brillante * mezcla * 0.4) * env
    _guardar("whoosh.wav", w * (1 - t / 0.9 * 0.7), w * (0.3 + t / 0.9 * 0.7))
    # Golpe grave cinematográfico
    t = np.arange(int(SR * 1.6)) / SR
    fase = 2 * np.pi * np.cumsum(38 + 70 * np.exp(-t * 7)) / SR
    clic = _paso_bajo(rng.normal(0, 1, len(t)), 8) * np.exp(-t * 60)
    g = np.sin(fase) * np.exp(-t * 2.6) + clic * 2
    _guardar("golpe.wav", g)
    # Subida (riser) que corta seco
    t = np.arange(int(SR * 2.2)) / SR
    r = rng.normal(0, 1, len(t))
    banda = _paso_bajo(r, 4) - _paso_bajo(r, 40)
    fase = 2 * np.pi * np.cumsum(150 + 750 * (t / 2.2) ** 2) / SR
    s = (banda * 1.5 + 0.4 * np.sin(fase)) * (t / 2.2) ** 2.2
    _guardar("subida.wav", s)
    # Tecleo de máquina de escribir
    t = np.arange(int(SR * 2.4)) / SR
    tec = np.zeros_like(t)
    pos = 0.0
    while pos < 2.3:
        i = int(pos * SR)
        n = int(SR * 0.012)
        c = rng.normal(0, 1, n)
        c = (c - _paso_bajo(c, 5)) * np.exp(-np.arange(n) / SR * 400)
        c += 0.3 * np.sin(2 * np.pi * 1900 * np.arange(n) / SR) * np.exp(-np.arange(n) / SR * 300)
        tec[i:i + n] += c[: len(tec[i:i + n])] * rng.uniform(0.6, 1.0)
        pos += rng.uniform(0.06, 0.14)
    _guardar("tecleo.wav", tec)
    # Sello: golpe seco + papel
    t = np.arange(int(SR * 0.7)) / SR
    sello = (np.sin(2 * np.pi * (70 + 60 * np.exp(-t * 30)) * t) * np.exp(-t * 14)
             + _paso_bajo(rng.normal(0, 1, len(t)), 3) * np.exp(-t * 45) * 1.2)
    _guardar("sello.wav", sello)
    # Estática (glitch)
    t = np.arange(int(SR * 0.45)) / SR
    e = np.round(rng.normal(0, 1, len(t)) * 3) / 3 * (np.sin(2 * np.pi * 37 * t) > 0) * np.exp(-t * 4)
    _guardar("estatica.wav", e)
    # Proyector de cine (traqueteo suave)
    t = np.arange(int(SR * 4)) / SR
    p = (np.sin(2 * np.pi * 24 * t) > 0.6) * _paso_bajo(rng.normal(0, 1, len(t)), 12) * 2 + 0.2 * rng.normal(0, 1, len(t)) * 0.1
    _guardar("proyector.wav", p * np.minimum(1, t / 0.3) * np.minimum(1, (4 - t) / 0.8))
    print("efectos: ok")
