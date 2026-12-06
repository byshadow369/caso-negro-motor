"""Texturas generadas con código (sin licencias): niebla, papel, corcho, mesa y grano de película."""
import numpy as np
from PIL import Image, ImageFilter

from comun import PUBLIC_EP


def ruido(w, h, octavas=6, base=4, seed=0, estirar=(1, 1)):
    """Ruido fractal 0..1. 'estirar' alarga los granos (p. ej. vetas de madera)."""
    rng = np.random.default_rng(seed)
    acc = np.zeros((h, w), np.float32)
    amp, tot = 1.0, 0.0
    for o in range(octavas):
        cw = max(2, int(base * 2 ** o / estirar[0]))
        ch = max(2, int(base * 2 ** o * h / w / estirar[1]))
        g = (rng.random((ch, cw)) * 255).astype(np.uint8)
        capa = np.asarray(Image.fromarray(g).resize((w, h), Image.BICUBIC), np.float32) / 255
        acc += capa * amp
        tot += amp
        amp *= 0.55
    return acc / tot


def vineta(w, h, fuerza=0.6):
    y, x = np.mgrid[0:h, 0:w]
    d = np.sqrt(((x - w / 2) / (w / 2)) ** 2 + ((y - h / 2) / (h / 2)) ** 2)
    return 1 - np.clip(d - 0.35, 0, 1) * fuerza


def guardar(arr, nombre, modo="RGB"):
    (PUBLIC_EP / "tex").mkdir(parents=True, exist_ok=True)
    Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), modo).save(PUBLIC_EP / "tex" / nombre)


def generar():
    # Niebla: blanca azulada con alfa, más ancha que la pantalla para poder desplazarla
    w, h = 2600, 1100
    n = ruido(w, h, 6, 3, seed=1)
    a = np.clip((n - 0.42) * 2.4, 0, 1) ** 1.6 * 255
    rgb = np.stack([np.full_like(a, 205), np.full_like(a, 214), np.full_like(a, 224), a], -1)
    guardar(rgb, "niebla.png", "RGBA")

    w, h = 1920, 1080
    # Papel envejecido
    fino = ruido(w, h, 3, 300, seed=2)
    manchas = ruido(w, h, 5, 3, seed=3)
    v = vineta(w, h, 0.45)
    base = np.array([232, 222, 199], np.float32)
    papel = base * (0.9 + 0.08 * fino[..., None] + 0.06 * manchas[..., None]) * v[..., None]
    guardar(papel, "papel.png")

    # Corcho
    rng = np.random.default_rng(4)
    puntos = (rng.random((h, w)) < 0.07).astype(np.float32)
    puntos = np.asarray(Image.fromarray((puntos * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2)), np.float32) / 255
    n = ruido(w, h, 5, 6, seed=5)
    base = np.array([112, 80, 50], np.float32)
    corcho = base * (0.75 + 0.35 * n[..., None]) * (1 - 0.35 * puntos[..., None]) * vineta(w, h, 0.5)[..., None]
    guardar(corcho, "corcho.png")

    # Mesa de madera oscura (vetas horizontales)
    vetas = ruido(w, h, 6, 4, seed=6, estirar=(14, 1))
    base = np.array([34, 26, 21], np.float32)
    mesa = base * (0.6 + 0.8 * vetas[..., None]) * vineta(w, h, 0.8)[..., None]
    guardar(mesa, "mesa.png")

    # Grano de película: 4 cuadros que se alternan
    for k in range(4):
        g = np.random.default_rng(10 + k).normal(128, 38, (540, 960))
        guardar(g, f"grano_{k}.png", "L")
    print("texturas: ok")
