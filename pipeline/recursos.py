"""Descarga imágenes y videos del storyboard (Wikimedia Commons / Openverse) y guarda licencia y autor.
PNG con transparencia se conservan; "recorte": true quita el fondo (rembg); "caja" recorta antes un trozo
de la foto; "video" baja solo un trozo; "youtube" baja solo el trozo de una escena (uso justo);
"flow" toma una imagen o un clip hecho con Google Flow que está en episodios/<EP>/flow/.
Solo acepta licencias que permiten monetizar; si una no sirve, se detiene y lo dice."""
import io
from pathlib import Path
import json
import re
import subprocess
import time
import urllib.error
import urllib.parse
import urllib.request

from comun import PUBLIC_EP, escribir_json, leer_storyboard

# Política de Wikimedia: User-Agent con forma de contacto (el repo público, nunca un correo personal)
UA = {"User-Agent": "caso-negro-motor/0.2 (https://github.com/byshadow369/caso-negro-motor) python-urllib"}
API = "https://commons.wikimedia.org/w/api.php"
def licencia_ok(lic: str) -> bool:
    """Dominio público, CC0 o CC BY (con crédito). Rechaza NC (no comercial), ND (sin derivados) y SA."""
    l = lic.lower()
    if re.search(r"public domain|^pd\b|^pd-|cc0", l):
        return True
    return bool(re.match(r"cc[ -]by\b", l)) and not re.search(r"\b(nc|nd|sa)\b", l)


def _get(url, intentos=6):
    """GET con reintentos: Wikimedia responde 429 si se piden archivos muy seguido."""
    for n in range(intentos):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code not in (429, 500, 502, 503, 504) or n == intentos - 1:
                raise
            espera = int(e.headers.get("Retry-After") or 0) or 5 * 2 ** n
            print(f"  Commons respondió {e.code}; reintento en {espera} s")
            time.sleep(min(espera, 120))


def _info_commons(nombre: str) -> dict:
    q = urllib.parse.urlencode({
        "action": "query", "format": "json", "titles": f"File:{nombre}", "prop": "imageinfo",
        "iiprop": "url|size|extmetadata", "iiurlwidth": 3840,
        "iiextmetadatafilter": "LicenseShortName|Artist|LicenseUrl",
    })
    pag = next(iter(json.loads(_get(f"{API}?{q}"))["query"]["pages"].values()))
    if "imageinfo" not in pag:
        raise SystemExit(f"No existe en Commons: {nombre}")
    ii = pag["imageinfo"][0]
    meta = ii.get("extmetadata", {})
    limpiar = lambda s: re.sub(r"<[^>]+>", "", s or "").strip()
    return {
        # Original si no es enorme; si no, miniatura de ancho estándar (las medidas raras se limitan más)
        # Los SVG (sellos, escudos) se piden como PNG: PIL no abre vectores
        "url": ii["url"] if ii.get("width", 0) <= 2600 and not urllib.parse.urlparse(ii["url"]).path.lower().endswith((".svg", ".tif", ".tiff"))
        else (ii.get("thumburl") or ii["url"]),
        "pagina": ii.get("descriptionurl"),
        "licencia": limpiar(meta.get("LicenseShortName", {}).get("value")),
        "autor": limpiar(meta.get("Artist", {}).get("value")) or "Desconocido",
    }


OPENVERSE = "https://api.openverse.org/v1/images"


def _info_openverse(ident: str) -> dict:
    """Openverse (fotos de Flickr y Wikimedia con licencia abierta)."""
    d = json.loads(_get(f"{OPENVERSE}/{ident}/"))
    lic = d.get("license", "")
    ver = d.get("license_version") or ""
    nombre = {"cc0": "CC0", "pdm": "Public domain", "by": f"CC BY {ver}".strip()}.get(lic, f"CC {lic.upper()} {ver}")
    return {"url": d["url"], "pagina": d.get("foreign_landing_url") or d.get("detail_url"),
            "licencia": nombre, "autor": d.get("creator") or "Desconocido"}


def _caras(img) -> list[list[float]]:
    """Caras detectadas (x, y, ancho, alto normalizados) para taparlas con una barra negra."""
    try:
        import cv2
        import numpy as np
    except ImportError:
        return []
    if not hasattr(cv2, "CascadeClassifier"):
        print("  AVISO: esta versión de OpenCV no trae el detector de caras; se usa la barra por defecto")
        return []
    gris = cv2.cvtColor(np.array(img), cv2.COLOR_RGB2GRAY)
    W, H = img.size
    halladas = []
    for cascada in ("haarcascade_frontalface_default.xml", "haarcascade_profileface.xml"):
        det = cv2.CascadeClassifier(cv2.data.haarcascades + cascada)
        for (x, y, w, h) in det.detectMultiScale(gris, scaleFactor=1.08, minNeighbors=6,
                                                  minSize=(max(24, W // 40), max(24, W // 40))):
            if all(abs(x - c[0] * W) > w * 0.5 or abs(y - c[1] * H) > h * 0.5 for c in halladas):
                halladas.append([x / W, y / H, w / W, h / H])
    return [[round(v, 4) for v in c] for c in halladas]


def _video_commons(nombre: str) -> dict:
    """Video de Commons: elige una versión transcodificada de ≤720p (pesa poco) y su licencia."""
    q = urllib.parse.urlencode({
        "action": "query", "format": "json", "titles": f"File:{nombre}", "prop": "videoinfo",
        "viprop": "url|size|extmetadata|derivatives",
        "viextmetadatafilter": "LicenseShortName|Artist|LicenseUrl",
    })
    pag = next(iter(json.loads(_get(f"{API}?{q}"))["query"]["pages"].values()))
    if "videoinfo" not in pag:
        raise SystemExit(f"No existe en Commons (video): {nombre}")
    vi = pag["videoinfo"][0]
    meta = vi.get("extmetadata", {})
    limpiar = lambda s: re.sub(r"<[^>]+>", "", s or "").strip()
    derivados = [d for d in vi.get("derivatives", []) if (d.get("height") or 9999) <= 720 and "video" in d.get("type", "")]
    url = max(derivados, key=lambda d: d.get("height") or 0)["src"] if derivados else vi["url"]
    return {"url": url, "pagina": vi.get("descriptionurl"),
            "licencia": limpiar(meta.get("LicenseShortName", {}).get("value")),
            "autor": limpiar(meta.get("Artist", {}).get("value")) or "Desconocido"}


def _recortar_video(url: str, salida, desde: float, dura: float) -> float:
    """Baja solo el trozo pedido: mp4 de hasta 2560 px, 30 fps, sin audio. Devuelve la duración real."""
    import subprocess
    salida.parent.mkdir(parents=True, exist_ok=True)
    # Se baja el archivo entero con reintentos (Commons responde 429 a ffmpeg y no deja saltar
    # dentro de un webm por HTTP); por eso conviene elegir videos cortos.
    bruto = salida.with_suffix(".src")
    bruto.write_bytes(_get(url))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(desde), "-i", str(bruto),
                    "-t", str(dura), "-an", "-vf", "scale='min(2560,iw)':-2,fps=30", "-c:v", "libx264", "-crf", "17",
                    "-preset", "veryfast", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(salida)], check=True)
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(salida)],
                         capture_output=True, text=True).stdout.strip()
    bruto.unlink()
    return round(float(out or dura), 2)


_SESION_REMBG = None

# ---------- material de USO JUSTO (comentario/crítica): capturas de época, el personaje original ----------
# Solo con "usoJusto": true en el recurso. Se baja en la nube al renderizar (nunca se sube al repo)
# y queda en creditos.json como «Uso justo». Usarlo poco, corto y siempre con la voz comentando.

CLIPPY = "https://raw.githubusercontent.com/smore-inc/clippy.js/master/agents/{}/{}"


def _chrome():
    import glob
    import shutil
    from comun import RAIZ
    for n in ("google-chrome", "chromium", "chromium-browser", "chrome"):
        if shutil.which(n):
            return shutil.which(n)
    hall = glob.glob(str(RAIZ / "node_modules" / ".remotion" / "**" / "chrome-headless-shell*"), recursive=True)
    hall = [h for h in hall if Path(h).is_file()]
    if hall:
        return hall[0]
    raise SystemExit("No hay navegador para capturar páginas (instala google-chrome)")


def _captura_web(r, salida):
    """Captura de una página antigua desde Wayback Machine (sin la barra de Wayback: modo if_)."""
    import subprocess
    fecha = r.get("fecha", "2001")
    url = f"https://web.archive.org/web/{fecha}if_/{r['web']}"
    ancho, alto = r.get("ancho", 1024), r.get("alto", 768)
    subprocess.run([_chrome(), "--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-sandbox",
                    f"--window-size={ancho},{alto}", "--virtual-time-budget=20000",
                    f"--screenshot={salida}", url], check=True, timeout=180, capture_output=True)
    return url


def _agente(nombre, dest):
    """Sprites originales de un personaje de Microsoft Agent (mapa + animaciones) vía clippy.js."""
    import json as _json
    dest.mkdir(parents=True, exist_ok=True)
    (dest / f"{nombre}.png").write_bytes(_get(CLIPPY.format(nombre, "map.png")))
    js = _get(CLIPPY.format(nombre, "agent.js")).decode("utf-8")
    datos = _json.loads(js[js.index("{"):js.rindex("}") + 1])
    (dest / f"{nombre}.json").write_text(_json.dumps({"framesize": datos["framesize"], "animations": datos["animations"]}), encoding="utf-8")
    return datos["framesize"]



def _quitar_fondo(img):
    """Recorte sin fondo (rembg, modelo isnet-general-use, MIT/Apache). Devuelve RGBA."""
    global _SESION_REMBG
    from rembg import new_session, remove
    if _SESION_REMBG is None:
        _SESION_REMBG = new_session("isnet-general-use")
    return remove(img, session=_SESION_REMBG, post_process_mask=True)


def _caja(img, r):
    """"caja": [x0, y0, x1, y1] en fracciones: se queda con ese trozo (p. ej. una sola persona de la foto)."""
    c = r.get("caja")
    if not c:
        return img
    w, h = img.size
    return img.crop((int(c[0] * w), int(c[1] * h), int(c[2] * w), int(c[3] * h)))


def _borrar(img, r):
    """"borrar": [[x0, y0, x1, y1], …] en fracciones de la foto ORIGINAL: zonas que se vuelven transparentes
    después de quitar el fondo (p. ej. otra persona que rembg dejó pegada al recorte)."""
    from PIL import Image
    zonas = r.get("borrar")
    if not zonas or img.mode != "RGBA":
        return img
    from PIL import ImageChops, ImageDraw, ImageFilter
    c = r.get("caja") or [0, 0, 1, 1]
    w, h = img.size
    mascara = Image.new("L", img.size, 255)
    g = ImageDraw.Draw(mascara)
    for x0, y0, x1, y1 in zonas:
        g.rectangle([(x0 - c[0]) / (c[2] - c[0]) * w, (y0 - c[1]) / (c[3] - c[1]) * h,
                     (x1 - c[0]) / (c[2] - c[0]) * w, (y1 - c[1]) / (c[3] - c[1]) * h], fill=0)
    # borde suave: que no quede un corte recto
    mascara = mascara.filter(ImageFilter.GaussianBlur(max(2, w // 250)))
    img.putalpha(ImageChops.multiply(img.getchannel("A"), mascara))
    return img


def _clip_youtube(clave: str, r: dict, salida) -> tuple[float, str]:
    """Escena de una película o un video de YouTube (uso justo): baja SOLO el trozo [desde, desde+dura],
    a 720p y sin audio. Si YouTube bloquea a la nube («confirma que no eres un bot»), lo busca en Drive
    (CuartoOscuro/clips/<episodio>/<clave>.mp4), donde lo deja `python pipeline/clip_youtube.py` desde la PC."""
    import os
    import shutil
    import subprocess
    import sys
    vid = r["youtube"]
    url = vid if vid.startswith("http") else f"https://www.youtube.com/watch?v={vid}"
    desde, dura = float(r.get("desde", 0)), float(r.get("dura", 6))
    salida.parent.mkdir(parents=True, exist_ok=True)
    bruto = salida.with_name(f"{clave}_yt.mp4")
    cmd = [sys.executable, "-m", "yt_dlp", "--no-warnings", "-q", "--no-playlist",
           "-f", "bv*[height<=1440][ext=mp4]/bv*[height<=1440]/b[height<=1440]",
           "--download-sections", f"*{desde}-{desde + dura}", "--force-keyframes-at-cuts",
           "--remux-video", "mp4", "-o", str(bruto), "--", url]
    if shutil.which("node"):
        cmd[3:3] = ["--js-runtimes", "node"]
    res = subprocess.run(cmd, capture_output=True, text=True, timeout=600)
    if res.returncode != 0 or not bruto.exists():
        print(f"  YouTube no dejó bajar {clave} desde la nube: {res.stderr.strip()[-160:]}")
        ep = os.environ.get("EP", "")
        if not (shutil.which("rclone") and ep):
            raise SystemExit(f"{clave}: no se pudo bajar de YouTube y no hay copia en Drive. "
                             f"Desde la PC: python pipeline/clip_youtube.py {ep or 'EPxxx'} {clave}")
        res = subprocess.run(["rclone", "copyto", f"drive:CuartoOscuro/clips/{ep}/{clave}.mp4", str(bruto)],
                             capture_output=True, text=True)
        if res.returncode != 0 or not bruto.exists():
            raise SystemExit(f"{clave}: tampoco está en Drive (CuartoOscuro/clips/{ep}/{clave}.mp4). "
                             f"Desde la PC: python pipeline/clip_youtube.py {ep} {clave}")
        print(f"  {clave}: copia de Drive")
    # en los dos casos «bruto» ya es solo el trozo pedido
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(bruto), "-t", str(dura), "-an",
                    "-vf", "scale='min(2560,iw)':-2,fps=30", "-c:v", "libx264", "-crf", "17", "-preset", "veryfast",
                    "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(salida)], check=True)
    bruto.unlink()
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(salida)],
                         capture_output=True, text=True).stdout.strip()
    return round(float(out or dura), 2), url


def _primer_cuadro(mp4):
    import subprocess
    from PIL import Image
    png = mp4.with_suffix(".png")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(mp4), "-frames:v", "1", str(png)], check=True)
    img = Image.open(png).convert("RGB")
    png.unlink()
    return img


def descargar(ep_dir):
    from PIL import Image  # solo en la nube

    sb = leer_storyboard(ep_dir)
    dest = PUBLIC_EP / "img"
    dest.mkdir(parents=True, exist_ok=True)
    meta, creditos = {}, []
    for clave, r in sb.get("recursos", {}).items():
        if "flow" in r:
            # Hecho con Google Flow desde la PC (imagen o clip); el archivo vive en episodios/<EP>/flow/.
            local = ep_dir / "flow" / r["flow"]
            if not local.exists():
                raise SystemExit(f"{clave}: no está el archivo episodios/{ep_dir.name}/flow/{r['flow']}")
            if local.suffix.lower() in (".mp4", ".mov", ".webm"):
                mp4 = PUBLIC_EP / "vid" / f"{clave}.mp4"
                mp4.parent.mkdir(parents=True, exist_ok=True)
                desde, dura = float(r.get("desde", 0)), float(r.get("dura", 8))
                subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(desde), "-i", str(local), "-t", str(dura), "-an",
                                "-vf", "scale='min(2560,iw)':-2,fps=30", "-c:v", "libx264", "-crf", "17", "-pix_fmt", "yuv420p",
                                str(mp4)], check=True)
                img = _primer_cuadro(mp4)
                img.save(dest / f"{clave}.jpg", quality=95)
                meta[clave] = {"w": img.width, "h": img.height, "ext": "jpg", "video": True, "dur": dura}
            else:
                img = _caja(Image.open(local), r)
                alfa = img.mode in ("RGBA", "LA", "P") and "A" in img.convert("RGBA").getbands()
                if r.get("recorte"):
                    img, alfa = _borrar(_quitar_fondo(img.convert("RGB")), r), True
                img = img.convert("RGBA" if alfa else "RGB")
                if alfa:
                    caja = img.getchannel("A").point(lambda v: 255 if v > 16 else 0).getbbox()
                    if caja:
                        img = img.crop(caja)
                ext = "png" if alfa else "jpg"
                img.save(dest / f"{clave}.{ext}", **({"optimize": True} if alfa else {"quality": 95}))
                meta[clave] = {"w": img.width, "h": img.height, "ext": ext}
            creditos.append({"recurso": clave, "archivo": r["flow"], "autor": "Cuarto Oscuro (generada con Google Flow)",
                             "licencia": "Propia (imagen o clip generado con IA)", "fuente": "https://labs.google/flow"})
            print(f"flow {clave}: {meta[clave]['w']}x{meta[clave]['h']}{' · video' if meta[clave].get('video') else ''}")
            continue
        if any(k in r for k in ("web", "agente", "url", "youtube")):
            if not r.get("usoJusto"):
                raise SystemExit(f"{clave}: material con derechos; marca \"usoJusto\": true si es comentario y va corto")
            if "youtube" in r:
                mp4 = PUBLIC_EP / "vid" / f"{clave}.mp4"
                dur, fuente = _clip_youtube(clave, r, mp4)
                img = _primer_cuadro(mp4)
                img.save(dest / f"{clave}.jpg", quality=95)
                meta[clave] = {"w": img.width, "h": img.height, "ext": "jpg", "video": True, "dur": dur}
                archivo = f"{r.get('titulo', r['youtube'])} ({r.get('desde', 0)} s, {dur} s)"
            elif "web" in r:
                png = dest / f"{clave}.png"
                fuente = _captura_web(r, png)
                img = Image.open(png).convert("RGB")
                img.save(dest / f"{clave}.jpg", quality=95)
                png.unlink()
                meta[clave] = {"w": img.width, "h": img.height, "ext": "jpg"}
                archivo = r["web"]
            elif "agente" in r:
                w, h = _agente(r["agente"], PUBLIC_EP / "agente")
                meta[clave] = {"w": w, "h": h, "ext": "png", "agente": r["agente"]}
                fuente = "https://github.com/smore-inc/clippy.js"
                archivo = f"{r['agente']} (Microsoft Agent)"
            else:
                img = _caja(Image.open(io.BytesIO(_get(r["url"]))), r)
                alfa = "A" in img.convert("RGBA").getbands() and img.mode in ("RGBA", "LA", "P")
                if r.get("recorte"):
                    img, alfa = _borrar(_quitar_fondo(img.convert("RGB")), r), True
                img = img.convert("RGBA" if alfa else "RGB")
                ext = "png" if alfa else "jpg"
                img.save(dest / f"{clave}.{ext}", **({} if alfa else {"quality": 95}))
                meta[clave] = {"w": img.width, "h": img.height, "ext": ext}
                fuente = archivo = r["url"]
            creditos.append({"recurso": clave, "archivo": archivo, "autor": r.get("autor", "Sus dueños"),
                             "licencia": "Uso justo (comentario y crítica)", "fuente": fuente})
            print(f"uso justo {clave}: {meta[clave]['w']}x{meta[clave]['h']}")
            time.sleep(1.5)
            continue
        if "video" in r:
            info = _video_commons(r["video"])
            archivo = r["video"]
        elif "commons" in r:
            info = _info_commons(r["commons"])
            archivo = r["commons"]
        elif "openverse" in r:
            info = _info_openverse(r["openverse"])
            archivo = r["openverse"]
        else:
            continue
        if not licencia_ok(info["licencia"]):
            raise SystemExit(f"{clave}: licencia '{info['licencia']}' no sirve para monetizar. Cambia el recurso.")
        if "video" in r:
            mp4 = PUBLIC_EP / "vid" / f"{clave}.mp4"
            dur = _recortar_video(info["url"], mp4, r.get("desde", 0), r.get("dura", 8))
            img = _primer_cuadro(mp4)
            img.save(dest / f"{clave}.jpg", quality=95)
            meta[clave] = {"w": img.width, "h": img.height, "ext": "jpg", "video": True, "dur": dur}
            print(f"video {clave}: {img.width}x{img.height} · {dur} s · {info['licencia']}")
        else:
            img = _caja(Image.open(io.BytesIO(_get(info["url"]))), r)
            alfa = img.mode in ("RGBA", "LA", "P") and "A" in img.convert("RGBA").getbands()
            if r.get("recorte"):
                img = _borrar(_quitar_fondo(img.convert("RGB")), r)
                alfa = True
            img = img.convert("RGBA" if alfa else "RGB")
            if alfa:
                caja = img.getchannel("A").point(lambda v: 255 if v > 16 else 0).getbbox()
                if caja:  # sin márgenes vacíos: el recorte se apoya bien en el piso
                    img = img.crop(caja)
            if max(img.size) > 2600:
                img.thumbnail((3840, 3840))
            ext = "png" if alfa else "jpg"
            if alfa:
                img.save(dest / f"{clave}.png", optimize=True)
            else:
                img.save(dest / f"{clave}.jpg", quality=95)
            meta[clave] = {"w": img.width, "h": img.height, "ext": ext}
            if r.get("caras"):
                meta[clave]["caras"] = r["caras"] if isinstance(r["caras"], list) else _caras(img.convert("RGB"))
                print(f"  caras en {clave}: {len(meta[clave]['caras'])}")
            print(f"imagen {clave}: {img.width}x{img.height}{' (sin fondo)' if alfa else ''} · {info['licencia']}")
        creditos.append({"recurso": clave, "archivo": archivo, "autor": info["autor"],
                         "licencia": info["licencia"], "fuente": info["pagina"]})
        time.sleep(1.5)
    escribir_json(dest / "recursos.json", meta)
    escribir_json(ep_dir / "creditos.json", creditos)


def profundidad(ep_dir):
    """Mapa de profundidad con Depth Anything V2 Small (Apache 2.0) para el efecto 2.5D."""
    sb = leer_storyboard(ep_dir)
    pedidos = [k for k, r in sb.get("recursos", {}).items() if r.get("profundidad")]
    if not pedidos:
        return
    try:
        from PIL import Image, ImageFilter
        from transformers import pipeline
    except ImportError:
        print("AVISO: sin torch/transformers; los planos de profundidad usarán Ken Burns")
        return
    modelo = pipeline("depth-estimation", model="depth-anything/Depth-Anything-V2-Small-hf")
    for k in pedidos:
        ruta = PUBLIC_EP / "img" / f"{k}.jpg"
        if not ruta.exists():
            continue  # los recortes PNG no llevan mapa de profundidad
        img = Image.open(ruta)
        prof = modelo(img)["depth"].convert("L").resize(img.size).filter(ImageFilter.GaussianBlur(3))
        prof.save(PUBLIC_EP / "img" / f"{k}_prof.png")
        print(f"profundidad {k}: ok")
