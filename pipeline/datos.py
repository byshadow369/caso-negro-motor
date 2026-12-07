"""Convierte storyboard + voz real en src/datos/episodio.json (lo que lee Remotion).

- Cada palabra tiene su tiempo exacto (palabras.json, de Whisper): las palabras clave, los
  subtítulos y los eventos de cada bloque caen justo cuando la voz los dice.
- Aquí también se decide qué sonido suena y cuándo (transiciones, golpes, clics, ventanas…).
Con --estimar no hace falta la voz: calcula tiempos por número de palabras (para revisar en la PC)."""
import json
import re
import unicodedata

from comun import DATOS_JSON, PUBLIC_EP, TRANSICIONES, escribir_json, leer_storyboard, palabras
from validar import PALABRAS_POR_SEG

ADELANTO = 0.12     # segundos de imagen antes de la voz
PAUSA = 0.18        # aire después de cada plano (ritmo ágil)
DUR_MIN = 1.6
CLAVE_DURA = 1.9


def _norm(w: str) -> str:
    w = unicodedata.normalize("NFD", w.lower())
    return re.sub(r"[^a-z0-9ñ]", "", "".join(c for c in w if unicodedata.category(c) != "Mn"))


def _palabras_texto(texto: str) -> list[str]:
    """Palabras tal como se escriben (con puntuación), en el mismo orden que los tiempos de la voz."""
    limpio = re.sub(r"<[^>]+>", " ", texto)
    return [w for w in re.findall(r"\S+", limpio) if _norm(w)]


def _estimar_tiempos(texto: str, dv: float) -> list[dict]:
    ws = _palabras_texto(texto)
    pesos = [max(2, len(_norm(w))) + (4 if re.search(r"[.,;:?!]$", w) else 0) for w in ws]
    tot, acc, res = sum(pesos) or 1, 0, []
    for w, p in zip(ws, pesos):
        a = dv * acc / tot
        acc += p
        res.append({"w": w, "a": round(a, 3), "b": round(dv * acc / tot, 3)})
    return res


def _trozos_subtitulo(ws: list[dict], max_pal=4, max_car=24) -> list[list[dict]]:
    trozos, actual = [], []
    for w in ws:
        actual.append(w)
        largo = sum(len(x["txt"]) + 1 for x in actual)
        if len(actual) >= max_pal or largo >= max_car or re.search(r"[.,;:?!]$", w["orig"]):
            trozos.append(actual)
            actual = []
    if actual:
        trozos.append(actual)
    return trozos


def construir(ep_dir, estimar: bool = False) -> dict:
    sb = leer_storyboard(ep_dir)
    fmt = sb.get("formato", {})
    fps = fmt.get("fps", 30)
    s2f = lambda s: int(round(s * fps))

    dur_voz, tiempos = {}, {}
    if not estimar:
        f_dur = PUBLIC_EP / "voz" / "duraciones.json"
        if not f_dur.exists():
            raise SystemExit("Falta public/ep/voz/duraciones.json: corre primero el paso 'voz' (o usa --estimar)")
        dur_voz = json.loads(f_dur.read_text(encoding="utf-8"))
        f_pal = PUBLIC_EP / "voz" / "palabras.json"
        if f_pal.exists():
            tiempos = json.loads(f_pal.read_text(encoding="utf-8"))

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
            "caras": (m or {}).get("caras", []),
        }

    planos, voces, sfx, ducking, subs = [], [], [], [], []
    def S(nombre, desde, vol=0.6):
        src = nombre if nombre.startswith("ep/") else f"ep/sonido/{nombre}.wav"
        sfx.append({"src": src, "desde": int(desde), "vol": vol})
    inicio = 0
    n = len(sb["planos"])
    for i, p in enumerate(sb["planos"]):
        texto = p.get("texto", "")
        dv = dur_voz.get(p["id"], palabras(texto) / PALABRAS_POR_SEG if texto else 0.0)
        vd = p.get("vozDesde", ADELANTO)
        seg = (vd + dv + p.get("pausa", PAUSA)) if texto else 0.0
        seg = max(seg, p.get("duracion", 0), p.get("duracionMin", 0), DUR_MIN) + p.get("extra", 0)
        dur = s2f(seg)
        tr_nombre = p.get("transicion", "corte") if i < n - 1 else "corte"
        tr = TRANSICIONES[tr_nombre]

        # tiempos de palabra (reales o estimados) con el texto original al lado
        ws_txt = _palabras_texto(texto)
        tw = tiempos.get(p["id"]) or _estimar_tiempos(texto, dv)
        ws = [{"orig": o, "txt": re.sub(r"[,.;:]+$", "", o), "a": t["a"], "b": t["b"]} for o, t in zip(ws_txt, tw)]

        def ancla(palabra, desde=0, por_defecto=0.3):
            """Cuadro (relativo al plano) en que la voz dice 'palabra'."""
            objetivo = _norm(palabra.split()[0]) if palabra else ""
            for w in ws[desde:]:
                if objetivo and _norm(w["orig"]).startswith(objetivo):
                    return s2f(vd + w["a"])
            return s2f(por_defecto)

        claves = []
        for c in p.get("claves", []):
            f0 = ancla(c["en"])
            estilo = c.get("estilo", "caja")
            hasta = dur + tr if estilo == "titulo" else min(f0 + s2f(c.get("dura", CLAVE_DURA)), dur + tr)
            claves.append({"texto": c["texto"], "frame": f0, "hasta": hasta, "estilo": estilo})
            if estilo == "titulo":
                S("reversa", inicio + f0 - s2f(1.3), 0.45)
                S("impacto", inicio + f0, 0.7)
            else:
                S("golpe", inicio + f0, 0.5)
                S("whoosh2", inicio + f0 - 3, 0.25)

        # sonidos pedidos a mano en el storyboard: {"s": "modem", "en": "así" | "t": 1.2, "vol": 0.7}
        for e in p.get("sfx", []):
            f0 = ancla(e["en"]) + s2f(e.get("mas", 0)) if e.get("en") else s2f(e.get("t", 0))
            S(e["s"], inicio + f0, e.get("vol", 0.6))

        prm = dict(p.get("params", {}))
        b = p["bloque"]
        if b == "Contador":
            prm["enFrame"] = ancla(prm["en"]) if prm.get("en") else s2f(0.3)
            S("subida", inicio + prm["enFrame"] - s2f(0.6), 0.3)
            S("impacto", inicio + prm["enFrame"] + 34, 0.55)
        elif b == "Pizarra":
            fotos = []
            for f in prm.get("fotos", []):
                fr = ancla(f["en"]) if f.get("en") else s2f(0.2)
                fotos.append(dict(f, enFrame=fr))
                S("chincheta", inicio + fr, 0.55)
                if f.get("img") or f.get("silueta"):
                    S("obturador", inicio + fr - 2, 0.5)
                S("whoosh2", inicio + fr - 10, 0.25)
            prm["fotos"] = fotos
            prm["selloFrame"] = dur - s2f(1.3)
            S("sello", inicio + prm["selloFrame"], 0.85)
            S("impacto", inicio + prm["selloFrame"], 0.45)
        elif b == "Documento" and prm.get("tipo") != "periodico":
            prm["selloFrame"] = int(dur * 0.62)
            S("tecleo", inicio + 10, 0.55)
            S("sello", inicio + prm["selloFrame"], 0.85)
        elif b == "Carpeta":
            prm["abrirFrame"] = s2f(0.35)
            prm["selloFrame"] = s2f(vd + dv + 0.4)
            S("subida", inicio - s2f(1.2), 0.5)
            S("whoosh", inicio + prm["abrirFrame"], 0.5)
            S("sello", inicio + prm["selloFrame"], 0.9)
            S("impacto", inicio + prm["selloFrame"], 0.5)
        elif b == "Archivo":
            S("proyector", inicio, 0.35)
        elif b == "Ordenador3D":
            modo = prm.get("modo", "gancho")
            S("zumbido", inicio, 0.35)
            if modo == "gancho":
                ev = {"cursor": s2f(1.3), "clic": s2f(2.7), "lag": s2f(7.6), "azul": s2f(9.3)}
                # ventanas: cada vez más seguidas (como el virus real)
                vents, t = [], 2.85
                while t < 7.5:
                    vents.append(s2f(t))
                    t += max(0.09, 0.42 * 0.86 ** len(vents))
                ev["ventanas"] = vents
                prm["ev"] = ev
                S("cancion", inicio + s2f(0.2), 0.32)
                S("cancion", inicio + s2f(0.2) + s2f(6.3), 0.4)
                if (PUBLIC_EP / "voz" / "extra_idiota.wav").exists():
                    S("ep/voz/extra_idiota.wav", inicio + s2f(3.1), 0.8)
                    S("ep/voz/extra_idiota.wav", inicio + s2f(5.6), 0.6)
                S("clic", inicio + ev["clic"], 0.9)
                for k, fv in enumerate(vents[:22]):
                    S("ventana", inicio + fv, 0.35 + 0.015 * k)
                for k in range(5):
                    S("glitch", inicio + ev["lag"] + s2f(0.32 * k), 0.5)
                S("crash", inicio + ev["azul"], 0.75)
                S("impacto", inicio + ev["azul"], 0.6)
            elif modo == "codigo":
                S("tecleo", inicio + 8, 0.4)
                S("tecleo", inicio + 8 + s2f(2.3), 0.4)
            elif modo == "final":
                prm["apagarFrame"] = dur - s2f(1.0)
                S("estatica", inicio + prm["apagarFrame"], 0.5)
                S("golpe", inicio + prm["apagarFrame"], 0.5)
        elif b == "PantallaAzul":
            S("crash", inicio, 0.35)
        elif b == "Titulo3D":
            S("reversa", inicio - s2f(1.2), 0.5)
            S("impacto", inicio + 4, 0.8)
            S("glitch", inicio + 2, 0.4)
        elif b == "Ventanas":
            if prm.get("modo") == "alerta":
                teclas = [ancla(prm.get("enTeclas", "Alt")), ancla(prm.get("enTeclas", "Alt")) + 7]
                prm["teclas"] = teclas
                for ft in teclas:
                    S("tecla", inicio + ft, 0.8)
                alertas = [ancla(prm.get("enAlerta", "mensaje"), por_defecto=dur / fps * 0.6) + k * 7 for k in range(6)]
                prm["alertas"] = alertas
                for k, fa in enumerate(alertas):
                    S("error", inicio + fa, 0.55 if k == 0 else 0.3)
            else:
                vents, t = [], 0.25
                while t < dur / fps - 0.3:
                    vents.append(s2f(t))
                    t += max(0.12, 0.5 * 0.85 ** len(vents))
                prm["ventanas"] = vents
                prm["clic"] = ancla(prm.get("enClic", "cerrabas"))
                S("clic", inicio + prm["clic"], 0.8)
                for k, fv in enumerate(vents[:18]):
                    if prm["clic"] + 3 + fv < dur:
                        S("ventana", inicio + prm["clic"] + 3 + fv, 0.3)
        elif b == "Galeria":
            imgs = prm.get("imgs", [])
            cortes = [int(dur * k / len(imgs)) for k in range(1, len(imgs))] if imgs else []
            prm["cortes"] = cortes
            for c in cortes:
                S("whoosh", inicio + c - 8, 0.45)
        elif b == "MapaRed":
            prm["etiquetas"] = [dict(e, enFrame=ancla(e["en"])) for e in prm.get("etiquetas", [])]
            for e in prm["etiquetas"]:
                S("golpe", inicio + e["enFrame"], 0.35)
            for k in range(14):
                S("blip", inicio + s2f(0.5 + k * (dur / fps - 1) / 14), 0.18)
            S("whoosh", inicio, 0.4)
        elif b == "Personas":
            gente = []
            for g in prm.get("personas", []):
                fr = ancla(g["en"]) if g.get("en") else s2f(0.3)
                gente.append(dict(g, enFrame=fr))
                S("flash", inicio + fr - 3, 0.4)
                S("obturador", inicio + fr, 0.6)
                S("golpe", inicio + fr, 0.3)
            prm["personas"] = gente
        elif b == "LineaTiempo":
            hitos = []
            for h in prm.get("hitos", []):
                fr = ancla(h["en"]) if h.get("en") else s2f(0.3)
                hitos.append(dict(h, enFrame=fr))
                S("whoosh2", inicio + fr - 8, 0.35)
                S("golpe", inicio + fr, 0.4)
                S("tick", inicio + fr + 4, 0.5)
            prm["hitos"] = hitos

        if texto:
            ini_voz = inicio + s2f(vd)
            voces.append({"src": f"ep/voz/{p['id']}.wav", "desde": ini_voz})
            ducking.append([ini_voz, ini_voz + s2f(dv)])
            if p.get("subs", True):
                for tz in _trozos_subtitulo(ws):
                    subs.append({
                        "frame": ini_voz + s2f(tz[0]["a"]) - 2,
                        "hasta": ini_voz + s2f(tz[-1]["b"]) + 4,
                        "palabras": [{"t": w["txt"], "f": ini_voz + s2f(w["a"])} for w in tz],
                    })
        # sonido de la transición, centrado en el corte
        corte = inicio + dur
        if tr > 0 or tr_nombre == "corte" and i < n - 1:
            sonido_tr = {"barrido": ("whoosh", 0.45, 10), "empuje": ("whoosh", 0.45, 10), "iris": ("whoosh2", 0.4, 6),
                         "destello": ("impacto", 0.4, 2), "glitch": ("glitch", 0.55, 4), "zoom": ("reversa", 0.45, 30),
                         "tinta": ("golpe", 0.35, 0), "cubo": ("whoosh", 0.45, 10), "latigo": ("latigo", 0.6, 4),
                         "fundido": ("whoosh2", 0.2, 6), "corte": ("golpe", 0.25, 0)}.get(tr_nombre)
            if sonido_tr:
                S(sonido_tr[0], corte - sonido_tr[2], sonido_tr[1])

        planos.append({"id": p["id"], "bloque": b, "texto": texto, "params": prm, "claves": claves,
                       "inicio": inicio, "duracion": dur, "transicion": tr_nombre, "trans": tr})
        inicio += dur

    # Los subtítulos no se pisan: cada uno termina cuando empieza el siguiente
    subs.sort(key=lambda s: s["frame"])
    for a, b2 in zip(subs, subs[1:]):
        a["hasta"] = min(a["hasta"], b2["frame"])

    total = inicio
    texturas = (PUBLIC_EP / "tex" / "niebla.png").exists() and not estimar
    sonido = (PUBLIC_EP / "sonido" / "musica.wav").exists() and not estimar
    datos = {
        "id": sb["id"], "caso": sb["caso"], "expediente": sb.get("expediente", "000"),
        "fps": fps, "ancho": fmt.get("ancho", 1920), "alto": fmt.get("alto", 1080), "total": total,
        "estimado": estimar, "texturas": texturas, "planos": planos, "recursos": recursos,
        "subs": subs,
        "audio": {
            "voces": voces if not estimar else [],
            "musica": "ep/sonido/musica.wav" if sonido else None,
            "sfx": [s for s in sfx if 0 <= s["desde"] < total] if sonido else [],
            "ducking": ducking,
        },
    }
    escribir_json(DATOS_JSON, datos)
    print(f"episodio.json: {len(planos)} planos, {total} cuadros ({total / fps:.1f} s){' [ESTIMADO]' if estimar else ''}")
    return datos
