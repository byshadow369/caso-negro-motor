"""Convierte storyboard + duraciones reales de la voz en src/datos/episodio.json (lo que lee Remotion).

Con --estimar no hace falta la voz: calcula duraciones por número de palabras (sirve para
revisar tipos y ver cuadros sueltos en la PC)."""
import json

from comun import (DATOS_JSON, PUBLIC_EP, TRANSICIONES, buscar_ancla, escribir_json,
                   leer_storyboard, palabras)
from validar import PALABRAS_POR_SEG

ADELANTO = 0.15     # segundos de imagen antes de que empiece la voz
PAUSA = 0.35        # silencio por defecto después de cada plano
DUR_MIN = 2.2
CLAVE_DURA = 2.2


def construir(ep_dir, estimar: bool = False) -> dict:
    sb = leer_storyboard(ep_dir)
    fmt = sb.get("formato", {})
    fps = fmt.get("fps", 30)
    s2f = lambda s: int(round(s * fps))

    dur_voz = {}
    f_dur = PUBLIC_EP / "voz" / "duraciones.json"
    if not estimar:
        if not f_dur.exists():
            raise SystemExit("Falta public/ep/voz/duraciones.json: corre primero el paso 'voz' (o usa --estimar)")
        dur_voz = json.loads(f_dur.read_text(encoding="utf-8"))

    # Recursos: rutas relativas a public/
    meta_img = {}
    f_meta = PUBLIC_EP / "img" / "recursos.json"
    if f_meta.exists() and not estimar:
        meta_img = json.loads(f_meta.read_text(encoding="utf-8"))
    recursos = {}
    for k in sb.get("recursos", {}):
        m = meta_img.get(k)
        recursos[k] = {
            "src": f"ep/img/{k}.jpg" if m else None,
            "prof": f"ep/img/{k}_prof.png" if m and (PUBLIC_EP / "img" / f"{k}_prof.png").exists() else None,
            "w": m["w"] if m else 1600, "h": m["h"] if m else 1000,
        }

    planos, voces, sfx, ducking = [], [], [], []
    inicio = 0
    n = len(sb["planos"])
    for i, p in enumerate(sb["planos"]):
        texto = p.get("texto", "")
        dv = dur_voz.get(p["id"], palabras(texto) / PALABRAS_POR_SEG if texto else 0.0)
        seg = (ADELANTO + dv + p.get("pausa", PAUSA)) if texto else 0.0
        seg = max(seg, p.get("duracion", 0), DUR_MIN) + p.get("extra", 0)
        dur = s2f(seg)
        tr_nombre = p.get("transicion", "corte") if i < n - 1 else "corte"
        tr = TRANSICIONES[tr_nombre]

        def ancla(palabra):
            r = buscar_ancla(texto, palabra)
            return s2f(ADELANTO + max(0.0, r) * dv)

        claves = []
        for c in p.get("claves", []):
            f0 = ancla(c["en"])
            hasta = dur + tr if c.get("estilo") == "titulo" else min(f0 + s2f(CLAVE_DURA), dur + tr)
            claves.append({"texto": c["texto"], "frame": f0, "hasta": hasta, "estilo": c.get("estilo", "caja")})
            sfx.append({"src": "ep/sonido/golpe.wav", "desde": inicio + f0, "vol": 0.55})

        prm = dict(p.get("params", {}))
        b = p["bloque"]
        if b == "Contador":
            prm["enFrame"] = ancla(prm["en"]) if prm.get("en") else s2f(0.3)
            sfx.append({"src": "ep/sonido/golpe.wav", "desde": inicio + prm["enFrame"] + 34, "vol": 0.5})
        if b == "Pizarra":
            prm["fotos"] = [dict(f, enFrame=ancla(f["en"]) if f.get("en") else 0) for f in prm.get("fotos", [])]
            prm["selloFrame"] = dur - s2f(1.5)
            sfx.append({"src": "ep/sonido/sello.wav", "desde": inicio + prm["selloFrame"], "vol": 0.8})
        if b == "Documento" and prm.get("tipo") == "diario":
            prm["selloFrame"] = int(dur * 0.62)
            sfx.append({"src": "ep/sonido/tecleo.wav", "desde": inicio + 12, "vol": 0.6})
            sfx.append({"src": "ep/sonido/sello.wav", "desde": inicio + prm["selloFrame"], "vol": 0.8})
        if b == "FechaGrande":
            sfx.append({"src": "ep/sonido/golpe.wav", "desde": inicio + 12, "vol": 0.7})
        if b == "Carpeta":
            prm["abrirFrame"] = s2f(0.35)
            prm["selloFrame"] = s2f(ADELANTO + dv + 0.5)
            sfx.append({"src": "ep/sonido/subida.wav", "desde": inicio - s2f(1.2), "vol": 0.6})
            sfx.append({"src": "ep/sonido/whoosh.wav", "desde": inicio + prm["abrirFrame"], "vol": 0.5})
            sfx.append({"src": "ep/sonido/sello.wav", "desde": inicio + prm["selloFrame"], "vol": 0.9})
        if b == "Archivo":
            sfx.append({"src": "ep/sonido/proyector.wav", "desde": inicio, "vol": 0.35})

        if texto:
            ini_voz = inicio + s2f(ADELANTO)
            voces.append({"src": f"ep/voz/{p['id']}.wav", "desde": ini_voz})
            ducking.append([ini_voz, ini_voz + s2f(dv)])
        if tr > 0:
            efecto = "estatica.wav" if tr_nombre == "glitch" else "whoosh.wav"
            sfx.append({"src": f"ep/sonido/{efecto}", "desde": inicio + dur - 4, "vol": 0.45})

        planos.append({"id": p["id"], "bloque": b, "texto": texto, "params": prm, "claves": claves,
                       "inicio": inicio, "duracion": dur, "transicion": tr_nombre, "trans": tr})
        inicio += dur

    total = inicio
    texturas = (PUBLIC_EP / "tex" / "niebla.png").exists() and not estimar
    sonido = (PUBLIC_EP / "sonido" / "musica.wav").exists() and not estimar
    datos = {
        "id": sb["id"], "caso": sb["caso"], "expediente": sb.get("expediente", "000"),
        "fps": fps, "ancho": fmt.get("ancho", 1920), "alto": fmt.get("alto", 1080), "total": total,
        "estimado": estimar, "texturas": texturas, "planos": planos, "recursos": recursos,
        "audio": {
            "voces": voces if not estimar else [],
            "musica": "ep/sonido/musica.wav" if sonido else None,
            "sfx": [s for s in sfx if s["desde"] >= 0] if sonido else [],
            "ducking": ducking,
        },
    }
    escribir_json(DATOS_JSON, datos)
    print(f"episodio.json: {len(planos)} planos, {total} cuadros ({total / fps:.1f} s){' [ESTIMADO]' if estimar else ''}")
    return datos
