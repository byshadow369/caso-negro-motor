"""Música y efectos sintetizados con código (sin licencias ni reclamos de Content ID).
Con ELEVENLABS_API_KEY, los efectos principales se cambian por los de ElevenLabs (efectos_elevenlabs).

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
    # fundido de 3 ms al entrar y 25 ms al salir: ningún efecto empieza ni termina con chasquido
    fi, fo = min(n, int(SR * 0.003)), min(n, int(SR * 0.025))
    st[:fi] *= np.linspace(0, 1, fi)[:, None]
    st[n - fo:] *= np.linspace(1, 0, fo)[:, None]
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
    # (sin el pitido de 15,7 kHz del tubo: molesta en auriculares)
    hum = 0.5 * np.sin(2 * np.pi * 60 * t) + 0.25 * np.sin(2 * np.pi * 120 * t)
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

    # Melodía 8-bit original y burlona (no es la canción del virus): lead + bajo + batería, 2 vueltas
    tempo = 152
    negra = 60 / tempo
    mel = [(784, 1), (659, 1), (784, 1), (659, 1), (880, 0.5), (784, 0.5), (659, 1), (523, 1),
           (587, 1), (659, 1), (587, 1), (494, 1), (523, 2), (0, 2)] * 2
    tot = sum(d for _, d in mel) * negra
    t = _t(tot)
    canc = np.zeros_like(t)
    pos = 0.0
    for f, d in mel:
        n0, n1 = int(pos * SR), int((pos + d * negra * 0.88) * SR)
        if f:
            tt = np.arange(n1 - n0) / SR
            vib = 1 + 0.004 * np.sin(2 * np.pi * 6 * tt) * (tt > 0.12)
            canc[n0:n1] += (_cuadrada(2 * np.pi * f * tt * vib, 0.25) * 0.42 + _cuadrada(2 * np.pi * f * 2.003 * tt, 0.5) * 0.08) * _env(tt, 0.004, 2.2)
        pos += d * negra
    raiz = np.where((t / (2 * negra)) % 2 < 1, 130.8, 98.0)
    bajo = _cuadrada(2 * np.pi * raiz * t, 0.5) * 0.16 * (((t / negra) % 1) < 0.45)
    bat = np.zeros_like(t)
    tb = _t(0.12)
    bombo = np.sin(_barrido(140, 45, 0.12, 0.5)) * _env(tb, 0.001, 30)
    plato = _paso_alto(_ruido(0.05, 31), 2) * _env(_t(0.05), 0.0005, 90)
    for k, t0 in enumerate(np.arange(0, tot - 0.2, negra / 2)):
        i = int(t0 * SR)
        trozo = bombo if k % 4 == 0 else plato * (0.5 if k % 2 else 0.8)
        bat[i:i + len(trozo)] += trozo[: len(bat[i:i + len(trozo)])] * (0.55 if k % 4 == 0 else 0.12)
    mezcla = _paso_bajo(canc + bajo, 2) + bat
    _guardar("cancion.wav", *_reverb(mezcla, 0.5, 0.15))

    # --- reglas de la referencia: pocos efectos, graves y limpios ---
    # BOOM: caída de sub-grave (~60→32 Hz) de 0,6 s, el golpe de las transiciones grandes
    t = _t(1.2)
    boom = np.sin(_barrido(62, 30, 1.2, 0.35)) * _env(t, 0.006, 3.2)
    boom += _paso_bajo(_ruido(1.2, 41), 60) * _env(t, 0.002, 18) * 1.5
    _guardar("boom.wav", *_reverb(boom, 1.4, 0.18, 30))
    # AIRE: whoosh suave y oscuro (sin agudos), sube y baja en 0,45 s
    t = _t(0.55)
    r = _ruido(0.55, 42)
    aire = (_paso_bajo(r, 18) * 2.2 + _paso_bajo(_paso_alto(r, 6), 4) * 0.25) * np.sin(np.pi * np.clip(t / 0.5, 0, 1)) ** 2.5
    pan = np.clip(t / 0.5, 0, 1)
    _guardar("aire.wav", aire * (1.1 - pan * 0.6), aire * (0.5 + pan * 0.6))
    # POP de ventana: «blup» corto y redondo (nada de pitidos agudos)
    t = _t(0.12)
    pop = np.sin(_barrido(520, 980, 0.12, 0.4)) * _env(t, 0.002, 38)
    _guardar("pop.wav", *_reverb(pop, 0.35, 0.12, 12))
    # TIC: marca suave para etiquetas
    t = _t(0.08)
    _guardar("tic.wav", *_reverb(np.sin(2 * np.pi * 1700 * t) * _env(t, 0.001, 70) * 0.7, 0.4, 0.2))
    # GOLPE SUAVE: bombo apagado para textos y personas
    t = _t(0.4)
    gs = np.sin(_barrido(110, 48, 0.4, 0.4)) * _env(t, 0.003, 11)
    _guardar("golpe_suave.wav", *_reverb(gs, 0.6, 0.15, 20))
    # TRABADO: el sonido se «congela» (un trocito de la canción repetido, cada vez más grave)
    trozo = mezcla[int(SR * 0.3): int(SR * 0.3) + int(SR * 0.07)]
    rep = np.concatenate([_paso_bajo(trozo, 1 + k // 3) * (0.92 ** k) for k in range(26)])
    _guardar("trabado.wav", *_reverb(rep, 0.3, 0.1), pico=0.7)
    # APAGÓN (pantalla azul): chasquido eléctrico grave que cae y se apaga
    t = _t(0.6)
    ap = np.sin(_barrido(900, 40, 0.6, 0.25)) * _env(t, 0.001, 7) * 0.6 + _paso_bajo(_ruido(0.6, 43), 8) * _env(t, 0.001, 30)
    _guardar("apagon.wav", *_reverb(ap, 0.8, 0.2, 14))
    # APAGADO DEL CRT: silbido que baja + «tuc» del relé
    t = _t(1.0)
    whine = np.sin(_barrido(3200, 200, 1.0, 0.5)) * _env(t, 0.01, 4) * 0.25
    rele = np.sin(_barrido(160, 60, 1.0, 0.3)) * _env(t, 0.001, 25)
    _guardar("apagado.wav", *_reverb(whine + rele, 0.7, 0.2, 10))

    # --- catálogo de la misión 20 (6_MISION20.md §4.2): sonidos medidos en los espectrogramas ---
    # RISER: whoosh en reversa de 0,8 s que crece en los lados y MUERE justo en el corte (la «succión»
    # hacia la escena siguiente). Se pone para que termine exacto en el cambio de tramo.
    t = _t(0.8)
    r1, r2 = _ruido(0.8, 51), _ruido(0.8, 52)
    sube = (t / 0.8) ** 2.6
    ri = (_paso_bajo(r1, 10) * 1.6 + _paso_alto(r1, 4) * 0.18) * sube
    rd = (_paso_bajo(r2, 10) * 1.6 + _paso_alto(r2, 4) * 0.18) * sube
    ri[-int(SR * 0.004):] *= np.linspace(1, 0, int(SR * 0.004))
    rd[-int(SR * 0.004):] *= np.linspace(1, 0, int(SR * 0.004))
    _guardar("riser.wav", ri, rd)
    # HUMO: soplo largo y suave que cruza (transición de humo o luz)
    t = _t(1.3)
    r = _ruido(1.3, 53)
    hu = (_paso_bajo(r, 30) * 2.4 + _paso_bajo(_paso_alto(r, 8), 5) * 0.12) * np.sin(np.pi * np.clip(t / 1.25, 0, 1)) ** 1.6
    _guardar("humo.wav", *_reverb(hu, 1.2, 0.3, 8))
    # TINTA: un «shhh» húmedo y grave que se expande
    t = _t(0.9)
    r = _ruido(0.9, 54)
    ti = _paso_bajo(r, 22) * 2.0 * np.sin(np.pi * np.clip(t / 0.85, 0, 1) ** 0.6) ** 2 + np.sin(_barrido(80, 45, 0.9, 0.5)) * _env(t, 0.05, 4) * 0.5
    _guardar("tinta.wav", *_reverb(ti, 0.9, 0.25, 10))
    # TÚNEL: zumbido grave que sube de tono con aire que pasa
    t = _t(0.9)
    tu = np.sin(_barrido(55, 180, 0.9, 1.6)) * (t / 0.9) ** 1.5 * 0.7 + _paso_bajo(_ruido(0.9, 55), 12) * np.sin(np.pi * t / 0.9) * 1.6
    _guardar("tunel.wav", *_reverb(tu, 0.8, 0.25, 8))
    # DATOS: ráfaga de bips digitales chiquitos (texto que se descifra o se tipea en pantalla)
    t = _t(0.7)
    da = np.zeros_like(t)
    for k in range(16):
        a = int(SR * (0.02 + k * 0.042))
        n = int(SR * 0.018)
        tt = np.arange(n) / SR
        da[a:a + n] += np.sin(2 * np.pi * (900 + (k * 371) % 900) * tt) * np.exp(-tt * 160) * 0.5
    _guardar("datos.wav", *_reverb(_paso_bajo(da, 2), 0.3, 0.12))
    # ROTULADOR: el resaltador que pasa sobre el papel (raspado corto)
    t = _t(0.45)
    ro = (_paso_bajo(_ruido(0.45, 56), 3) - _paso_bajo(_ruido(0.45, 56), 30)) * np.sin(np.pi * np.clip(t / 0.42, 0, 1)) ** 0.8
    _guardar("rotulador.wav", ro * 1.4)
    # PAPEL: roce de papel (tarjeta que cae, pegatina que se pega)
    t = _t(0.35)
    pa = (_paso_alto(_ruido(0.35, 57), 3) * 0.5 + _paso_bajo(_ruido(0.35, 58), 6)) * _env(t, 0.02, 9)
    _guardar("papel.wav", *_reverb(pa, 0.3, 0.12))
    print("efectos: ok")


def efectos_elevenlabs():
    """Cambia los efectos sintetizados por los de ElevenLabs (mismo nombre de archivo, mismo nivel).
    Sin clave o sin créditos quedan los sintetizados: el render nunca se cae por esto."""
    import subprocess

    import elevenlabs

    if not elevenlabs.disponible():
        print("efectos: sintetizados (no hay ELEVENLABS_API_KEY)")
        return False
    try:
        rutas = elevenlabs.efectos()
    except Exception as e:  # noqa: BLE001
        print(f"⚠ efectos de ElevenLabs no disponibles ({e}); quedan los sintetizados")
        return False
    for nombre, mp3 in rutas.items():
        crudo = subprocess.run(["ffmpeg", "-v", "error", "-i", mp3, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"],
                               capture_output=True, check=True).stdout
        x = np.frombuffer(crudo, np.float32).reshape(-1, 2)
        sonando = np.where(np.abs(x).max(1) > 0.01)[0]
        if len(sonando):  # sin silencio al principio: el golpe cae justo en la palabra
            x = x[max(0, sonando[0] - int(SR * 0.004)):]
        _guardar(f"{nombre}.wav", x[:, 0].copy(), x[:, 1].copy())
    print(f"efectos: {len(rutas)} de ElevenLabs ({', '.join(rutas)})")
    return True


# ---------- música real con licencia (Kevin MacLeod, incompetech.com, CC BY 4.0) ----------

INCOMPETECH = "https://incompetech.com/music/royalty-free/mp3-royaltyfree/{}.mp3"


def musica_pista(segundos, pistas, ep_dir):
    """Baja una o varias pistas de incompetech (CC BY 4.0, se acredita), las encadena con fundido,
    las repite si hace falta y deja ep/sonido/musica.wav del largo del episodio.
    La música sintetizada con código sonaba «rancia»: para episodios nuevos usar esto."""
    import json
    import subprocess
    import urllib.parse
    import urllib.request

    if isinstance(pistas, str):
        pistas = [pistas]
    dest = PUBLIC_EP / "sonido"
    dest.mkdir(parents=True, exist_ok=True)
    entradas = []
    for k, nombre in enumerate(pistas):
        mp3 = dest / f"pista{k}.mp3"
        url = INCOMPETECH.format(urllib.parse.quote(nombre))
        req = urllib.request.Request(url, headers={"User-Agent": "caso-negro-motor/0.2 (https://github.com/byshadow369/caso-negro-motor)"})
        mp3.write_bytes(urllib.request.urlopen(req, timeout=120).read())
        entradas += ["-stream_loop", "-1" if k == len(pistas) - 1 else "0", "-i", str(mp3)]
    n = len(pistas)
    # encadenar con fundido cruzado de 3 s; la última se repite hasta cubrir el episodio
    if n == 1:
        filtro = "[0:a]anull[m]"
    else:
        filtro, prev = "", "[0:a]"
        for k in range(1, n):
            filtro += f"{prev}[{k}:a]acrossfade=d=3[x{k}];"
            prev = f"[x{k}]"
        filtro += f"{prev}anull[m]"
    filtro += f";[m]atrim=0:{segundos:.2f},afade=t=in:d=1.5,afade=t=out:st={max(0, segundos - 3):.2f}:d=3,loudnorm=I=-20:TP=-2:LRA=5[o]"
    subprocess.run(["ffmpeg", "-v", "error", "-y", *entradas, "-filter_complex", filtro, "-map", "[o]",
                    "-ar", str(SR), "-ac", "2", str(dest / "musica.wav")], check=True)
    for k in range(n):
        (dest / f"pista{k}.mp3").unlink()
    f_cred = ep_dir / "creditos.json"
    creditos = json.loads(f_cred.read_text(encoding="utf-8")) if f_cred.exists() else []
    for nombre in pistas:
        creditos.append({"recurso": "musica", "archivo": f"{nombre} (incompetech.com)", "autor": "Kevin MacLeod",
                         "licencia": "CC BY 4.0", "fuente": "https://incompetech.com"})
    f_cred.write_text(json.dumps(creditos, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"música: {', '.join(pistas)} (Kevin MacLeod, CC BY 4.0) · {segundos:.1f} s")
