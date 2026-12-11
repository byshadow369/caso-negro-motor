"""Convierte storyboard + voz real en src/datos/episodio.json (lo que lee Remotion).

- Cada palabra tiene su tiempo exacto (palabras.json, de Whisper): las palabras clave, los
  subtítulos y los eventos de cada bloque caen justo cuando la voz los dice.
- Aquí también se decide qué sonido suena y cuándo (transiciones, golpes, clics, ventanas…).
Con --estimar no hace falta la voz: calcula tiempos por número de palabras (para revisar en la PC)."""
import json
import math
import re
import subprocess
import unicodedata

from comun import DATOS_JSON, ESTILOS, PUBLIC_EP, TRANSICIONES, escribir_json, leer_storyboard, palabras
from validar import PALABRAS_POR_SEG


# Música de la referencia (análisis 3, 11-dic-2026): en los últimos 20 videos la música queda 15,1 dB
# bajo la voz en las pausas (rango 14,5-15,7) y casi no se esconde cuando hablan. La pista llega
# normalizada a −20 LUFS (sonido.musica_pista). El preset "referencia" usa ese valor; el motor deja
# 11,5 dB para los episodios viejos.
# bloques estrenados en EP005 (D. B. Cooper): sus params se anclan enteros ("en" / "t" a cualquier profundidad)
NUEVOS_EP005 = {"PisoFecha", "NotaDoblada", "Rescate", "Desembarco", "MapaNoroeste", "Evidencia", "Colgados", "Reloj",
                "Grabacion",  # Grabacion: pedido del 10-dic-2026
                "NombresClave", "PiramideOjo"}  # estrenos de EP006 (Illuminati): mismas anclas
MUSICA_BAJO_VOZ_DB = 11.5
MUSICA_LUFS = -20.0


def _lufs(archivos):
    """Sonoridad integrada (LUFS) de varios wav juntos, promediando la energía por duración."""
    e, t = 0.0, 0.0
    for a in archivos:
        try:
            r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(a), "-af", "ebur128", "-f", "null", "-"],
                               capture_output=True, text=True, errors="ignore")
            i = float(re.findall(r"I:\s*(-?[\d.]+) LUFS", r.stderr)[-1])
            d = 1.0
            m = re.search(r"Duration: (\d+):(\d+):([\d.]+)", r.stderr)
            if m:
                d = int(m[1]) * 3600 + int(m[2]) * 60 + float(m[3])
            if i > -70:
                e += d * 10 ** (i / 10)
                t += d
        except (IndexError, OSError, ValueError):
            continue
    return 10 * math.log10(e / t) if t else None


def volumen_musica(voces, bajo_voz_db=None):
    """Ganancia lineal de la música en las pausas para quedar `bajo_voz_db` bajo la voz."""
    lv = _lufs([PUBLIC_EP.parent / v["src"] for v in voces])
    if lv is None:
        return 0.28
    if bajo_voz_db is None:
        bajo_voz_db = MUSICA_BAJO_VOZ_DB
    return round(10 ** ((lv - bajo_voz_db - MUSICA_LUFS) / 20), 3)

ADELANTO = 0.12     # segundos de imagen antes de la voz
PAUSA = 0.18        # aire después de cada plano (ritmo ágil)
DUR_MIN = 1.6
CLAVE_DURA = 1.9
# Bloques que pueden ir EN TARJETA o A PANTALLA COMPLETA (ver ESTILO.md, «Tarjeta o pantalla completa»)
ELEGIBLES = {"Medio", "FotoProfundidad", "MapaRuta", "MapaRed", "Archivo", "Barco3D", "Ordenador3D", "Rejilla3D"}
# Bloques que siempre van en tarjeta o en el estudio (cuentan como «tarjeta» para alternar)
SIEMPRE_TARJETA = {"Pizarra", "Carpeta", "FechaGrande", "TarjetasFlotantes", "Recorte", "Notas", "Contador",
                   "Personas", "LineaTiempo", "Documento", "Galeria", "Ventanas"}


def decidir_tarjeta(i: int, b: str, prm: dict, recursos: dict, modos: list) -> bool:
    """True = tarjeta flotante; False = pantalla completa. La tarjeta se usa SOLO cuando hace falta:
    foto chica, vertical o de archivo; texto al costado (lado); o para no repetir 3 pantallas completas.
    Los videos de ambiente y las fotos grandes van a pantalla completa, y se alterna para que no
    todo sean tarjetitas."""
    if b == "Medio":
        r = recursos.get(prm.get("video") or prm.get("img"), {})
        if prm.get("lado"):
            return True
        if r.get("video"):
            return modos[-2:] == ["p", "p"]
        if r.get("w", 1600) < 1400 or r.get("h", 1000) > r.get("w", 1600) * 0.85 or prm.get("archivo"):
            return True
    if i == 0:
        return False  # el gancho abre a pantalla completa
    if modos[-2:] == ["t", "t"]:
        return False
    if modos[-2:] == ["p", "p"]:
        return True
    return b not in ("Barco3D", "FotoProfundidad", "Ordenador3D")  # el 3D luce más sin marco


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


def _tiempos_gancho(prm: dict) -> dict:
    """Momentos (en segundos) de la recreación del Ordenador3D: cursor → clic en la X → ventanas → se traba →
    pantalla azul → (si "apagar") se apaga el tubo. Con "persona" hay un respiro inicial para presentarla."""
    d = prm.get("pausaInicio", 1.2 if prm.get("persona") else 0.0)
    t = {"cursor": 1.3 + d, "clic": 2.7 + d, "lag": 7.6 + d, "azul": 9.3 + d, "vent0": 2.85 + d, "ventFin": 7.5 + d}
    t["apagar"] = t["azul"] + prm.get("azulDura", 1.9)
    return t


def _transicion_auto(i: int, n: int, p: dict, dur: float, estilo: dict) -> str:
    """Transición cuando el storyboard no escribe una. Reproduce el reparto medido en la referencia:
    ~60 % corte seco y el resto destello/glitch/disuelve/desenfoque/CRT, con las revelaciones y los
    cambios de tramo siempre a destello. Determinista (mismo storyboard = mismo video) y sin dos
    efectos especiales seguidos, para que no se lea como un patrón."""
    if p.get("transicion"):
        return p["transicion"]
    if i >= n - 1:
        return "corte"
    pesos = estilo.get("transiciones")
    if not pesos:
        return "corte"
    if p.get("revela") or p.get("tramo"):
        return "destello"
    if dur < 0.9:
        return "corte"
    total = sum(pesos.values())
    x = (sum(ord(c) for c in str(p.get("id", ""))) * 37 + i * 53 + 11) % total
    for nombre, w in pesos.items():
        x -= w
        if x < 0:
            return nombre
    return "corte"


def construir(ep_dir, estimar: bool = False) -> dict:
    sb = leer_storyboard(ep_dir)
    fmt = sb.get("formato", {})
    fps = fmt.get("fps", 30)
    preset = ESTILOS.get(str(sb.get("estilo") or "").lower(), {})
    ritmo = preset.get("ritmo", {})
    dur_min = float(ritmo.get("durMin", DUR_MIN))
    pausa_def = float(ritmo.get("pausa", PAUSA))
    adelanto_def = float(ritmo.get("adelanto", ADELANTO))
    musica_db = preset.get("musicaBajoVozDb", MUSICA_BAJO_VOZ_DB)
    previa_tr = "corte"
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
        ext = (m or {}).get("ext", "jpg")
        recursos[k] = {
            "src": f"ep/img/{k}.{ext}" if m else None,
            "prof": f"ep/img/{k}_prof.png" if m and (PUBLIC_EP / "img" / f"{k}_prof.png").exists() else None,
            "w": m["w"] if m else 1600, "h": m["h"] if m else 1000,
            "caras": (m or {}).get("caras", []),
            # video: clip mp4 recortado en la nube (src queda con su primer cuadro)
            "video": f"ep/vid/{k}.mp4" if m and m.get("video") else None,
            "dur": (m or {}).get("dur", 0),
            "alfa": ext == "png",
            # personaje animado (sprites de Microsoft Agent): mapa + animaciones
            **({"agente": f"ep/agente/{m['agente']}"} if m and m.get("agente") else {}),
        }

    planos, voces, sfx, ducking, subs = [], [], [], [], []
    modos = []  # "t" = tarjeta/estudio, "p" = pantalla completa (para alternar)
    tramos = []  # [desde, hasta] en que la música se calla antes de un cambio de tramo

    def S(nombre, desde, vol=0.6, hasta=None):
        src = nombre if nombre.startswith("ep/") else f"ep/sonido/{nombre}.wav"
        sfx.append({"src": src, "desde": int(desde), "vol": round(vol, 3), **({"hasta": int(hasta)} if hasta else {})})
    inicio = 0
    musica_desde = 0
    desde_plano = sb.get("musica", {}).get("desdePlano")
    n = len(sb["planos"])
    for i, p in enumerate(sb["planos"]):
        texto = p.get("texto", "")
        if p["id"] == desde_plano:
            musica_desde = inicio
        dv = dur_voz.get(p["id"], palabras(texto) / PALABRAS_POR_SEG if texto else 0.0)
        vd = p.get("vozDesde", adelanto_def)
        if p.get("revela") and "vozDesde" not in p:
            vd += 0.35  # revelación: el golpe suena y la voz entra un instante después
        prm0 = p.get("params", {})
        if p["bloque"] == "Ordenador3D" and prm0.get("modo", "gancho") == "gancho" and prm0.get("apagar"):
            # ARRANQUE: la recreación va sin voz; el guion empieza cuando la pantalla ya se apagó
            vd = max(vd, _tiempos_gancho(prm0)["apagar"] + 0.7)
        seg = (vd + dv + p.get("pausa", pausa_def)) if texto else 0.0
        seg = max(seg, p.get("duracion", 0), p.get("duracionMin", 0), dur_min) + p.get("extra", 0)
        dur = s2f(seg)
        tr_nombre = _transicion_auto(i, n, p, seg, preset)
        if (tr_nombre != "corte" and previa_tr != "corte" and not p.get("transicion")
                and not (p.get("revela") or p.get("tramo"))):
            tr_nombre = "corte"  # sin dos efectos automáticos seguidos (lo escrito a mano se respeta)
        previa_tr = tr_nombre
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
            estilo = {"caja": "frase", "glitch": "rojo"}.get(c.get("estilo", "frase"), c.get("estilo", "frase"))
            rojas = {_norm(x) for x in (c.get("rojo") or [])}
            # palabra por palabra: cada palabra del texto aparece cuando la voz la dice (si la dice)
            pal, j, f_prev = [], 0, f0
            i0 = next((k for k, w in enumerate(ws) if s2f(vd + w["a"]) >= f0 - 1), len(ws))
            j = i0
            for k, t in enumerate(c["texto"].split()):
                fw = None
                for m in range(j, min(len(ws), j + 6)):
                    if _norm(ws[m]["orig"]) and _norm(ws[m]["orig"]).startswith(_norm(t)[:5] or "#"):
                        fw, j = s2f(vd + ws[m]["a"]), m + 1
                        break
                fw = f0 if k == 0 else (fw if fw is not None and fw >= f_prev else f_prev + 4)
                pal.append({"t": t, "f": fw, "rojo": _norm(t) in rojas})
                f_prev = fw
            dura = s2f(c.get("dura", 1.4 if estilo == "frase" else CLAVE_DURA))
            hasta = dur + tr if c.get("hastaFin") else min(f_prev + dura, dur + tr)
            pos = c.get("pos") or {"frase": "abajo", "titulo": "centro", "rojo": "centro"}.get(estilo)
            extra = {k: c[k] for k in ("tam", "color", "de", "fuente", "giro", "velocidad", "ultimaGris", "barras", "entra") if k in c}
            claves.append({"texto": c["texto"], "frame": f0, "hasta": hasta, "estilo": estilo, "palabras": pal,
                           **({"pos": pos} if pos else {}), **extra})
            # sonido de cada estilo de texto (bajo: la voz siempre encima)
            if estilo in ("titulo", "rojo", "fecha"):
                S("golpe_suave", inicio + f0, 0.35)
            elif estilo in ("descifra", "traduce"):
                S("datos", inicio + f0, 0.22 if estilo == "descifra" else 0.12)
            elif estilo == "teclea":
                S("tecleo", inicio + f0, 0.18, hasta=inicio + f0 + int(len(c["texto"]) / c.get("velocidad", 0.75)) + 2)
            elif estilo == "pila":
                for k, w in enumerate(pal):
                    if w["t"] != "/" and (k == 0 or pal[k - 1]["t"] == "/"):
                        S("golpe_suave", inicio + w["f"], 0.3)
            elif estilo == "pegatina":
                S("papel", inicio + f0, 0.35)
            elif estilo == "resaltador":
                S("rotulador", inicio + f0 + 10, 0.3)
            elif estilo == "lugar":
                S("tic", inicio + f0, 0.3)
            elif estilo == "marcador":
                barras_, linea_ = c.get("barras") or [], 0
                for k, w in enumerate(pal):
                    if w["t"] == "/":
                        linea_ += 1
                    elif (k == 0 or pal[k - 1]["t"] == "/") and linea_ < len(barras_) and barras_[linea_]:
                        S("rotulador", inicio + w["f"], 0.22)
                if c.get("entra") == "derecha":
                    S("aire", inicio + f0, 0.25)
            elif estilo == "rasgado":
                for k, w in enumerate(pal):
                    if w["t"] != "/" and (k == 0 or pal[k - 1]["t"] == "/"):
                        S("papel", inicio + w["f"], 0.3)
            elif estilo == "caligrafia":
                S("aire", inicio + f0, 0.18)
        # una frase no pisa a la siguiente
        claves.sort(key=lambda c: c["frame"])
        for a_, b_ in zip(claves, claves[1:]):
            a_["hasta"] = min(a_["hasta"], b_["frame"] - 1)

        # sonidos pedidos a mano en el storyboard: {"s": "modem", "en": "así" | "t": 1.2, "vol": 0.7}
        for e in p.get("sfx", []):
            f0 = ancla(e["en"]) + s2f(e.get("mas", 0)) if e.get("en") else s2f(e.get("t", 0))
            S(e["s"], inicio + f0, e.get("vol", 0.6))
        # ambiente de fondo durante todo el plano (un sonido propio de "sonidos": lluvia, ciudad, oficina…)
        if p.get("ambiente"):
            S(p["ambiente"]["s"], inicio, p["ambiente"].get("vol", 0.22), inicio + dur + p.get("ambienteExtra", 0))
            sfx[-1].update({"bucle": True, "fundido": 12})  # se repite si es corto; entra y sale suave

        # SONIDO (reglas medidas en la referencia): pocos efectos, graves y limpios; la voz siempre encima.
        prm = dict(p.get("params", {}))
        b = p["bloque"]

        def anclar(x):
            """Pone enFrame en todo diccionario con "en" (palabra) o "t" (segundos), a cualquier profundidad."""
            if isinstance(x, list):
                return [anclar(v) for v in x]
            if isinstance(x, dict):
                y = {k: anclar(v) for k, v in x.items()}
                if isinstance(x.get("en"), str) and "enFrame" not in x:
                    y["enFrame"] = ancla(x["en"])
                elif isinstance(x.get("t"), (int, float)) and "enFrame" not in x:
                    y["enFrame"] = s2f(x["t"])
                return y
            return x

        # efectos de plano y marcas (cualquier bloque): ESTILO.md §11
        for clave_ in ("marcas", "congelar", "parpadeo", "encima", "reflejo"):
            if clave_ in prm:
                prm[clave_] = anclar(prm[clave_])
        if prm.get("colorEn"):
            prm["colorEnFrame"] = ancla(prm["colorEn"])
        for m_ in prm.get("marcas", []):
            fm = inicio + m_.get("enFrame", 0)
            son = {"recuadro": ("tic", 0.28), "circulo": ("rotulador", 0.22), "etiqueta": ("tic", 0.25), "flecha": ("aire", 0.18),
                   "mide": ("tic", 0.22), "hilo": ("chincheta", 0.3), "contador": ("datos", 0.15), "contorno": ("aire", 0.14),
                   "foco": ("golpe_suave", 0.25), "anillo": ("aire", 0.16), "resalta": ("rotulador", 0.2), "cinta": ("aire", 0.2), "lapso": ("whoosh", 0.18),
                   "censura": ("rotulador", 0.3), "subraya": ("rotulador", 0.22)}.get(m_.get("tipo"))
            if son:
                S(son[0], fm, son[1])
        for e_ in prm.get("encima", []):
            son = {"linea": ("aire", 0.18), "sube": ("aire", 0.25), "gira": ("whoosh", 0.22), "persiana": ("ventana", 0.3),
                   "rueda": ("whoosh", 0.25), "vuela": ("aire", 0.2), "cae": ("golpe_suave", 0.3), "funde": ("aire", 0.12),
                   "brota": ("pop", 0.14), "sello": ("golpe", 0.4), "aterriza": ("aire", 0.3)}.get(e_.get("aparece", "funde"))
            if son:
                S(son[0], inicio + e_.get("enFrame", 0) + (10 if e_.get("aparece") == "cae" else 0), son[1])
        if prm.get("congelar"):
            c_ = prm["congelar"]
            S("estatica", inicio + c_.get("enFrame", 0), 0.12, hasta=inicio + c_.get("enFrame", 0) + s2f(c_.get("dura", 4.5)))
        if prm.get("parpadeo"):
            c_ = prm["parpadeo"]
            S("estatica", inicio + c_.get("enFrame", 0), 0.1, hasta=inicio + c_.get("enFrame", 0) + s2f(c_.get("dura", 2)))
        # bloques nuevos del catálogo: todas sus anclas se resuelven solas
        if b in ("Foro", "Estego", "Globo", "Runas") or b in NUEVOS_EP005:
            prm = anclar(prm)
            if b == "Foro" and isinstance(prm.get("clave"), dict):
                fc_ = prm["clave"].get("enFrame", int(dur * 0.35))
                S("tecla", inicio + fc_ + 12, 0.12, hasta=inicio + fc_ + 12 + int(len("".join(prm["clave"].get("lineas", []))) * 0.9))
            if b == "Estego":
                S("glitch", inicio + prm.get("enFrame", int(dur * 0.3)), 0.25)
                S("datos", inicio + prm.get("enFrame", int(dur * 0.3)) + 26, 0.18)
            if b == "Globo":
                for c_ in prm.get("ciudades", []):
                    if "enFrame" in c_:
                        S("pop", inicio + c_["enFrame"], 0.16)
            if b == "Runas":
                S("rotulador", inicio + prm.get("enFrame", int(dur * 0.5)), 0.2)
        if b in NUEVOS_EP005:
            for x in [prm] + [v for k_ in ("fotos", "tramos", "lupas", "pasos") for v in prm.get(k_, []) if isinstance(v, dict)]:
                if "enFrame" in x and x is not prm:
                    S("pop", inicio + x["enFrame"], 0.14)
            if b == "Colgados" and prm.get("sello"):
                S("golpe_suave", inicio + prm["sello"].get("enFrame", int(dur * 0.7)), 0.5)
            if b == "Reloj" and isinstance(prm.get("lluvia"), dict):
                for r_ in prm["lluvia"].get("relampagos", []):
                    S("golpe_suave", inicio + r_.get("enFrame", 0) + 3, 0.3)
            if b == "Rescate":
                S("tecla", inicio + s2f(0.2), 0.10, hasta=inicio + prm.get("enFrame", s2f(1.4)))
            if b == "Grabacion":
                S("clic", inicio + prm.get("enFrame", 6), 0.35)
            if b == "NombresClave":
                for i_, x in enumerate(prm.get("filas", [])):
                    fi_ = x.get("enFrame", 8 + i_ * 16)
                    S("rotulador", inicio + fi_ + 12, 0.24)
                    fc_ = x.get("clave", {}).get("enFrame", fi_ + 26)
                    S("tecla", inicio + fc_, 0.12, hasta=inicio + fc_ + 16)
                    S("golpe_suave", inicio + fc_ + 12, 0.3)
            if b == "PiramideOjo":
                f0_ = prm.get("enFrame", 2)
                arm_ = int(f0_ + prm.get("hileras", 13) * 2.2 + 10)
                S("aire", inicio + f0_, 0.22)
                S("golpe_suave", inicio + arm_, 0.35)
                fo_ = prm.get("ojo", {}).get("enFrame", arm_)
                S("whoosh", inicio + fo_ - 4, 0.22)
                fa_ = prm.get("anio", {}).get("enFrame", fo_ + 24)
                S("rotulador", inicio + fa_, 0.2)
                S("golpe", inicio + fa_ + 30, 0.35)
        if b in ("Iconos", "Comparar", "Chat", "Objeto3D"):
            prm = anclar(prm)
            fr = lambda x, d=0: inicio + (x.get("enFrame", d) if isinstance(x, dict) else d)  # noqa: E731
            if b == "Iconos":
                pops = [x for clave_ in ("nodos", "pasos", "iconos") for x in prm.get(clave_, []) if isinstance(x, dict) and "enFrame" in x]
                for x in pops[:14]:
                    S("pop", fr(x), 0.14)
                if isinstance(prm.get("rojo"), dict):
                    S("golpe_suave", fr(prm["rojo"]), 0.4)
                if prm.get("modo") == "choque":
                    S("aire", fr(prm, 20) - 14, 0.3)
                    S("boom", fr(prm, 20), 0.55)
                if prm.get("modo") == "multiplica":
                    for k in range(8):
                        S("pop", fr(prm, 10) + int(40 * (1 - 0.93 ** (k * 3 + 1)) * 1.4), 0.1)
                if prm.get("contador"):
                    S("subida", fr(prm["contador"]) - s2f(0.3), 0.14)
                    S("datos", fr(prm["contador"]), 0.14)
            elif b == "Comparar":
                for k_, lado in enumerate((prm.get("izq", {}), prm.get("der", {}))):
                    S("golpe_suave" if k_ else "aire", fr(lado, 30 if k_ else 0), 0.35 if k_ else 0.2)
            elif b == "Chat":
                for k, m_ in enumerate(prm.get("mensajes", [])[:12]):
                    S("pop", fr(m_, 8 + k * 22), 0.16)
                if prm.get("final"):
                    S("boom", fr(prm["final"], 10 ** 9), 0.5)
            elif b == "Objeto3D":
                modo_ = prm.get("modo", "sello")
                if modo_ == "laptop" and prm.get("rojo"):
                    S("error", fr(prm["rojo"], 40), 0.4)
                    S("boom", fr(prm["rojo"], 40), 0.5)
                elif modo_ == "sello":
                    S("aire", inicio, 0.25)
                elif modo_ == "moneda":
                    S("whoosh", inicio, 0.18)
                elif modo_ == "calendario":
                    S("rotulador", inicio + 18, 0.3)
                elif modo_ == "reloj":
                    S("tic", inicio + 4, 0.3)
                elif modo_ == "boveda":
                    S("humo", inicio, 0.18)
                    if prm.get("persiana"):
                        S("papel", fr(prm["persiana"], 30), 0.3)
                elif modo_ == "chapa":
                    for k, d_ in enumerate(prm.get("datos", [])):
                        S("tic", fr(d_, 12 + k * 18), 0.28)
                elif modo_ == "maqueta":
                    for k, b_ in enumerate(prm.get("bloques", [])):
                        S("golpe_suave", fr(b_, k * 8), 0.22)
        if b == "Contador":
            prm["enFrame"] = ancla(prm["en"]) if prm.get("en") else s2f(0.3)
            S("subida", inicio + prm["enFrame"] - s2f(0.5), 0.18)
            S("boom", inicio + prm["enFrame"] + 34, 0.45)
        elif b == "Pizarra":
            fotos = []
            for f in prm.get("fotos", []):
                fr = ancla(f["en"]) if f.get("en") else s2f(0.2)
                fotos.append(dict(f, enFrame=fr))
                S("chincheta", inicio + fr, 0.3)
            prm["fotos"] = fotos
            prm["selloFrame"] = dur - s2f(1.3)
            S("sello", inicio + prm["selloFrame"], 0.55)
            S("boom", inicio + prm["selloFrame"], 0.3)
        elif b == "Documento" and prm.get("tipo") != "periodico":
            prm["selloFrame"] = int(dur * 0.62)
            S("tecleo", inicio + 10, 0.25)
            S("sello", inicio + prm["selloFrame"], 0.55)
        elif b == "Carpeta":
            prm["abrirFrame"] = s2f(0.35)
            prm["selloFrame"] = s2f(vd + dv + 0.4)
            S("aire", inicio + prm["abrirFrame"] - 6, 0.3)
            S("sello", inicio + prm["selloFrame"], 0.6)
            S("boom", inicio + prm["selloFrame"], 0.45)
        elif b == "Archivo":
            S("proyector", inicio, 0.25)
        elif b == "Ordenador3D":
            modo = prm.get("modo", "gancho")
            tg = _tiempos_gancho(prm)
            apagar = modo == "gancho" and prm.get("apagar")
            S("zumbido", inicio, 0.12, hasta=inicio + (s2f(tg["apagar"]) if apagar else dur + tr))
            if modo == "gancho":
                ev = {k: s2f(tg[k]) for k in ("cursor", "clic", "lag", "azul")}
                # ventanas: cada vez más seguidas (como el virus real)
                vents, t = [], tg["vent0"]
                while t < tg["ventFin"]:
                    vents.append(s2f(t))
                    t += max(0.09, 0.42 * 0.86 ** len(vents))
                ev["ventanas"] = vents
                prm["ev"] = ev
                # la canción suena seguida y se CORTA en seco con la pantalla azul
                S("cancion", inicio + s2f(0.15), 0.42, hasta=inicio + ev["azul"])
                if (PUBLIC_EP / "voz" / "extra_idiota.wav").exists():
                    S("ep/voz/extra_idiota.wav", inicio + ev["clic"] + s2f(0.35), 0.85)
                    S("ep/voz/extra_idiota.wav", inicio + ev["clic"] + s2f(2.6), 0.6)
                S("clic", inicio + ev["clic"], 0.55)
                # un «pop» suave por ventana, sin pisarse (mínimo 3 cuadros entre uno y otro)
                ult, cuenta = -99, 0
                for k, fv in enumerate(vents):
                    if fv - ult >= 5 and fv < ev["lag"] and cuenta < 14:
                        S("pop", inicio + fv, 0.16 + 0.008 * cuenta)
                        ult, cuenta = fv, cuenta + 1
                S("trabado", inicio + ev["lag"], 0.35, hasta=inicio + ev["azul"])
                S("boom", inicio + ev["azul"], 0.85)
                S("apagon", inicio + ev["azul"], 0.4)
                if apagar:
                    prm["apagarFrame"] = s2f(tg["apagar"])
                    S("apagado", inicio + prm["apagarFrame"], 0.5)
            elif modo == "codigo":
                S("tecleo", inicio + 8, 0.22)
            elif modo == "final":
                prm["apagarFrame"] = dur - s2f(1.0)
                S("apagado", inicio + prm["apagarFrame"], 0.5)
        elif b == "PantallaAzul":
            S("zumbido", inicio, 0.08, hasta=inicio + dur)
        elif b == "Titulo3D":
            S("subida", inicio - s2f(1.0), 0.22)
            S("boom", inicio + 3, 0.6)
        elif b == "Ventanas":
            if prm.get("modo") == "alerta":
                teclas = [ancla(prm.get("enTeclas", "Alt")), ancla(prm.get("enTeclas", "Alt")) + 7]
                prm["teclas"] = teclas
                for ft in teclas:
                    S("tecla", inicio + ft, 0.45)
                alertas = [ancla(prm.get("enAlerta", "mensaje"), por_defecto=dur / fps * 0.6) + k * 7 for k in range(6)]
                prm["alertas"] = alertas
                S("error", inicio + alertas[0], 0.4)
                S("error", inicio + alertas[3], 0.2)
            else:
                vents, t = [], 0.25
                while t < dur / fps - 0.3:
                    vents.append(s2f(t))
                    t += max(0.12, 0.5 * 0.85 ** len(vents))
                prm["ventanas"] = vents
                prm["clic"] = ancla(prm.get("enClic", "cerrabas"))
                S("clic", inicio + prm["clic"], 0.5)
                ult, cuenta = -99, 0
                for k, fv in enumerate(vents):
                    fa = prm["clic"] + 3 + fv
                    if fa < dur and fa - ult >= 5 and cuenta < 14:
                        S("pop", inicio + fa, 0.15 + 0.007 * cuenta)
                        ult, cuenta = fa, cuenta + 1
        elif b == "Galeria":
            imgs = prm.get("imgs", [])
            cortes = [int(dur * k / len(imgs)) for k in range(1, len(imgs))] if imgs else []
            prm["cortes"] = cortes
            for c in cortes:
                S("aire", inicio + c - 10, 0.22)
        elif b == "MapaRed":
            prm["etiquetas"] = [dict(e, enFrame=ancla(e["en"])) for e in prm.get("etiquetas", [])]
            for e in prm["etiquetas"]:
                S("tic", inicio + e["enFrame"], 0.3)
            S("aire", inicio, 0.25)
        elif b == "Personas":
            gente = []
            for g in prm.get("personas", []):
                fr = ancla(g["en"]) if g.get("en") else s2f(0.3)
                gente.append(dict(g, enFrame=fr))
                S("obturador", inicio + fr, 0.3)
                S("golpe_suave", inicio + fr, 0.25)
            prm["personas"] = gente
        elif b == "LineaTiempo":
            hitos = []
            for h in prm.get("hitos", []):
                fr = ancla(h["en"]) if h.get("en") else s2f(0.3)
                hitos.append(dict(h, enFrame=fr))
                S("aire", inicio + fr - 10, 0.2)
                S("golpe_suave", inicio + fr, 0.3)
            prm["hitos"] = hitos
        elif b == "Recorte":
            items = []
            for k, it in enumerate(prm.get("items", [])):
                fr = ancla(it["en"]) if it.get("en") else s2f(0.15 + 0.35 * k)
                items.append(dict(it, enFrame=fr))
                S("aire", inicio + fr - 6, 0.16)
            prm["items"] = items
        elif b == "Personaje":
            prm["acciones"] = [dict(a, enFrame=ancla(a["en"]) if a.get("en") else s2f(a.get("t", 0)))
                               for a in prm.get("acciones", [])]
            if prm.get("revelarEn"):
                prm["revelarFrame"] = ancla(prm["revelarEn"])
                S("boom", inicio + prm["revelarFrame"], 0.4)
                S("subida", inicio + prm["revelarFrame"] - s2f(0.8), 0.14)
            if prm.get("desintegrarEn"):
                prm["desintegrarFrame"] = ancla(prm["desintegrarEn"])
                S("boom", inicio + prm["desintegrarFrame"], 0.5)
                S("aire", inicio + prm["desintegrarFrame"], 0.35)
        elif b == "Navegador":
            prm["acciones"] = [dict(a, enFrame=ancla(a["en"]) if a.get("en") else s2f(a.get("t", 0)))
                               for a in prm.get("acciones", [])]
            if prm.get("dialogoEn"):
                prm["dialogoFrame"] = ancla(prm["dialogoEn"])
                S("pop", inicio + prm["dialogoFrame"], 0.22)
                S("clic", inicio + prm["dialogoFrame"] + 30, 0.4)
            if prm.get("alertaEn"):
                prm["alertaFrame"] = ancla(prm["alertaEn"])
                S("error", inicio + prm["alertaFrame"], 0.35)
        elif b == "Anios":
            anios = []
            for k, a in enumerate(prm.get("anios", [])):
                fr = ancla(a["en"]) if a.get("en") else s2f(0.2 + 0.9 * k)
                anios.append(dict(a, enFrame=fr))
                S("golpe_suave", inicio + fr, 0.22 + 0.06 * k)
            prm["anios"] = anios
        elif b == "Escena25D":
            capas = []
            for k, c in enumerate(prm.get("capas", [])):
                fr = ancla(c["en"]) if c.get("en") else 0
                capas.append(dict(anclar(c), enFrame=fr))
                if isinstance(c.get("sale"), dict):
                    S("aire", inicio + capas[-1]["sale"].get("enFrame", 0), 0.2)
                if c.get("en"):
                    S("aire", inicio + fr - 4, 0.16)
            prm["capas"] = capas
            if isinstance(prm.get("lluvia"), dict):
                prm["lluvia"] = anclar(prm["lluvia"])
                for r_ in prm["lluvia"].get("relampagos", []):
                    S("golpe_suave", inicio + r_.get("enFrame", 0) + 3, 0.3)
            cam = dict(prm.get("camara", {}))
            cam["foco"] = [dict(e, enFrame=ancla(e["en"]) if e.get("en") else s2f(e.get("t", 0))) for e in cam.get("foco", [])]
            cam["sacudones"] = [dict(e, enFrame=ancla(e["en"]) if e.get("en") else s2f(e.get("t", 0))) for e in cam.get("sacudones", [])]
            for e in cam["sacudones"]:
                S("golpe", inicio + e["enFrame"], 0.45)
            if cam.get("rampa") == "golpe":
                S("whoosh", inicio, 0.22)
            prm["camara"] = cam
        elif b == "MapaVuelo":
            paradas = []
            for k, q in enumerate(prm.get("paradas", [])):
                q = dict(q)
                if q.get("en"):
                    q["enFrame"] = ancla(q["en"])
                if k and q.get("enFrame") is not None:
                    S("aire", inicio + q["enFrame"] - 30, 0.25)
                    S("tic", inicio + q["enFrame"], 0.3)
                paradas.append(q)
            prm["paradas"] = paradas
            if prm.get("contagio"):
                cg = dict(prm["contagio"])
                cg["enFrame"] = ancla(cg["en"]) if cg.get("en") else s2f(0.4)
                prm["contagio"] = cg
                S("subida", inicio + cg["enFrame"] - s2f(0.4), 0.15)
        elif b == "Notas":
            notas = []
            for k, nt in enumerate(prm.get("notas", [])):
                fr = ancla(nt["en"]) if nt.get("en") else s2f(0.3 + 0.8 * k)
                notas.append(dict(nt, enFrame=fr))
                S("chincheta" if prm.get("estilo") != "libreta" else "tecla", inicio + fr, 0.18)
            prm["notas"] = notas

        # ¿Tarjeta o pantalla completa? (si el storyboard no lo dice, lo decide el motor)
        if b in ELEGIBLES:
            if preset.get("pantallaCompleta") and "tarjeta" not in prm and "pantallaCompleta" not in prm:
                prm["tarjeta"] = False  # preset referencia: collage a pantalla completa
            if "tarjeta" not in prm:
                prm["tarjeta"] = False if prm.get("pantallaCompleta") else decidir_tarjeta(i, b, prm, recursos, modos)
            modos.append("t" if prm["tarjeta"] else "p")
        elif b in SIEMPRE_TARJETA:
            modos.append("t")

        if texto:
            ini_voz = inicio + s2f(vd)
            voces.append({"src": f"ep/voz/{p['id']}.wav", "desde": ini_voz})
            ducking.append([ini_voz, ini_voz + s2f(dv)])
            if p.get("subs", True) and sb.get("subtitulos", False):
                for tz in _trozos_subtitulo(ws):
                    subs.append({
                        "frame": ini_voz + s2f(tz[0]["a"]) - 2,
                        "hasta": ini_voz + s2f(tz[-1]["b"]) + 4,
                        "palabras": [{"t": w["txt"], "f": ini_voz + s2f(w["a"])} for w in tz],
                    })
        # sonido de la transición (referencia: golpe grave + aire suave; los cortes secos llevan golpe
        # solo si el storyboard lo pide con "golpeCorte": true)
        corte = inicio + dur
        if i < n - 1:
            # (nombre, volumen, cuadros antes del corte). El corte está a mitad de la transición para las
            # que cambian en el medio, y al principio para las que se montan encima.
            m = tr // 2
            # Análisis 2 (10-dic-2026), 45 tramos de la referencia: ~65 % de los cortes llevan un whoosh que
            # sube antes del corte, ~35 % un golpe y solo ~20 % un golpe grave (sub). El grave queda para
            # las revelaciones y los cambios de tramo; las transiciones llevan aire o whoosh.
            W, A, G = "whoosh", "aire", "golpe_suave"
            sonido_tr = {"empuje": [(W, 0.32, 6), (G, 0.25, -1)], "empujelado": [(W, 0.32, 6)],
                         "desliza": [(A, 0.3, 5)], "golpe": [(G, 0.4, 0)], "zoomradial": [(W, 0.3, 6)],
                         "luz": [(A, 0.24, 8), ("flash", 0.15, 0)], "quemado": [("flash", 0.22, 3)], "gira": [(W, 0.28, 4)],
                         "tapa": [(A, 0.28, 2)], "lente": [(W, 0.24, 6)], "pared": [(W, 0.3, 12)], "cruza": [(W, 0.3, 4)],
                         "persiana": [("ventana", 0.3, 2), (G, 0.3, -int(tr * 0.85))], "disuelve": [(A, 0.16, 4)], "disolvencia": [(A, 0.16, 4)], "fundido": [],
                         "sube": [(A, 0.22, 10)], "baja": [(A, 0.22, 10)], "izquierda": [(A, 0.22, 10)], "derecha": [(A, 0.22, 10)],
                         "desenfoque": [(W, 0.26, 4)], "adentro": [(W, 0.28, 6)], "negro": [],
                         "volteo": [(A, 0.26, 2)], "cae": [(A, 0.2, 2), ("papel", 0.35, -int(tr * 0.8))],
                         "zoom": [(W, 0.28, 12)], "atraviesa": [(W, 0.32, 6), (G, 0.28, -m)],
                         "barrido": [("whoosh2", 0.3, 2)], "latigo": [("latigo", 0.4, -m + 3)],
                         "humo": [("humo", 0.35, 8)], "tinta": [("tinta", 0.4, 4)], "tunel": [("tunel", 0.38, 10)],
                         "destello": [(W, 0.26, 6), (G, 0.4, -m)], "iris": [(A, 0.25, 2)], "cubo": [("whoosh2", 0.32, 0)],
                         "glitch": [("glitch", 0.35, 1)],
                         # pedido del 10-dic-2026
                         "pagina": [("papel", 0.42, 6), (A, 0.18, 8)], "proyector": [("clic", 0.4, -int(tr * 0.5)), ("clic", 0.3, 4)],
                         "crt": [("apagado", 0.4, m)], "flash": [("obturador", 0.4, 1), ("flash", 0.25, -1)],
                         "linterna": [("flash", 0.2, m), (A, 0.2, m)], "listones": [("ventana", 0.25, 4), (A, 0.18, 6)],
                         "pupila": [(W, 0.3, m), (G, 0.3, -m)], "cortina": [(W, 0.34, m)],
                         "corte": [(G, 0.3, 0)] if p.get("golpeCorte") else [(A, 0.2, 5)] if i % 3 != 2 else []}.get(tr_nombre, [(W, 0.26, 6)])
            # preset referencia: el 60 % de los cortes secos lleva un whoosh corto que entra antes del
            # corte (en la referencia el whoosh no está solo en las transiciones llamativas).
            if tr_nombre == "corte" and preset and not p.get("golpeCorte"):
                h = (sum(ord(c) for c in str(p["id"])) * 17 + i * 29 + 7) % 100
                if h < 40:
                    sonido_tr = [("whoosh", 0.13, 5)]
                elif h < 60:
                    sonido_tr = [("aire", 0.14, 4)]
                else:
                    sonido_tr = []
            for nombre, vol, antes in sonido_tr:
                S(nombre, corte - antes, vol)
            # CAMBIO DE TRAMO (el plano siguiente lleva "tramo": true): riser de 0,8 s que muere justo en el
            # corte y la música que se calla antes y vuelve con el plano nuevo (6_MISION20.md §4.2)
            sig = sb["planos"][i + 1]
            if sig.get("tramo"):
                S("riser", corte + m - s2f(0.8), 0.42)
                tramos.append([corte + m - s2f(1.2), corte + m])
            # REVELACIÓN (el plano siguiente lleva "revela": true): golpe grave en el corte, la voz calla un instante
            if sig.get("revela"):
                S("boom", corte + m, 0.6)

        # REENCUADRE (preset referencia): los planos de foto/video largos se vuelven a cortar a mitad con
        # otro zoom, como hace la referencia con el mismo material (sube la densidad sin gastar recursos).
        if preset and b == "Medio" and seg >= 3.2 and "reencuadre" not in prm:
            if sum(ord(c) for c in str(p["id"])) % 10 < 6:
                prm["reencuadre"] = True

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
    # preset de estilo: lo escrito a mano en el storyboard pisa al preset, campo por campo
    grado = {**preset.get("grado", {}), **(sb.get("grado") or {})}
    if sb.get("atmosfera") is False:
        atmosfera = False
    else:
        atmosfera = {**preset.get("atmosfera", {}), **(sb.get("atmosfera") or {})} or None
    datos = {
        "id": sb["id"], "caso": sb["caso"], "expediente": sb.get("expediente", "000"),
        "fps": fps, "ancho": fmt.get("ancho", 1920), "alto": fmt.get("alto", 1080), "total": total,
        "estimado": estimar, "texturas": texturas, "planos": planos, "recursos": recursos,
        **({"paleta": sb["paleta"]} if sb.get("paleta") else {}),
        **({"estudio": sb["estudio"]} if sb.get("estudio") else {}),
        **({"grado": grado} if grado else {}),
        **({"atmosfera": atmosfera} if atmosfera is not None else {}),
        "subs": subs,
        "audio": {
            "voces": voces if not estimar else [],
            "musica": "ep/sonido/musica.wav" if sonido else None,
            "musicaDesde": musica_desde,
            "musicaVol": volumen_musica(voces, musica_db) if sonido and voces else 0.28,
            "sfx": [s for s in sfx if 0 <= s["desde"] < total] if sonido else [],
            "ducking": ducking,
            "tramos": tramos,
        },
    }
    escribir_json(DATOS_JSON, datos)
    print(f"episodio.json: {len(planos)} planos, {total} cuadros ({total / fps:.1f} s){' [ESTIMADO]' if estimar else ''}")
    return datos
