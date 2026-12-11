"""Revisa un storyboard antes de gastar tiempo de nube. Devuelve errores concretos y corregibles."""
import re

from comun import (BLOQUES, BLOQUES_3D, BLOQUES_BASE, RETIRADOS, BLOQUES_LARGOS, FORMATOS, TRANSICIONES, TRANSICIONES_PROHIBIDAS,
                   buscar_ancla, palabras)

PALABRAS_POR_SEG = 2.8  # ≈170 palabras/min (ritmo ágil)


def validar(sb: dict) -> list[str]:
    err: list[str] = []
    planos = sb.get("planos", [])
    recursos = sb.get("recursos", {})
    if not planos:
        return ["El storyboard no tiene planos."]
    if len(sb.get("fuentes", [])) < 2:
        err.append("Faltan fuentes: pon al menos 2 enlaces en 'fuentes'.")
    if sb.get("estudio") and sb["estudio"] not in FONDOS:
        err.append(f"fondo '{sb['estudio']}' no existe. Usa: {', '.join(sorted(FONDOS))}")

    ids = [p.get("id") for p in planos]
    for i in {x for x in ids if ids.count(x) > 1}:
        err.append(f"Id de plano repetido: {i}")

    for k, r in recursos.items():
        if ("video" in r or "youtube" in r) and not (0 < r.get("dura", 8) <= 20):
            err.append(f"recurso {k}: 'dura' del video entre 1 y 20 s")
        if not any(x in r for x in ("commons", "openverse", "video", "web", "agente", "url", "youtube", "flow")):
            err.append(f"recurso {k}: falta 'flow', 'commons', 'openverse', 'video', 'youtube', 'web', 'agente' o 'url'")
        if "caja" in r and not (isinstance(r["caja"], list) and len(r["caja"]) == 4
                                and 0 <= r["caja"][0] < r["caja"][2] <= 1 and 0 <= r["caja"][1] < r["caja"][3] <= 1):
            err.append(f"recurso {k}: 'caja' es [x0, y0, x1, y1] en fracciones de 0 a 1")
        if any(x in r for x in ("web", "agente", "url", "youtube")) and not r.get("usoJusto"):
            err.append(f"recurso {k}: material con derechos; pon \"usoJusto\": true (solo comentario, corto)")

    # ARRANQUE (análisis 2, 10-dic-2026): en 7 de 9 ganchos de la referencia la voz arranca en el segundo 0
    # con lugar y fecha («Londres, 4 de julio de 2011.») DICHOS SOBRE UNA ANIMACIÓN. La regla vieja de
    # «nunca una fecha» y «abrir sin voz» era errada.
    if not sb.get("legado"):
        p0 = planos[0]
        if not p0.get("texto"):
            err.append(f"{p0.get('id')}: el primer plano no tiene voz. En la referencia el narrador habla desde el"
                       " segundo 0 (lugar y fecha, o una frase que engancha) sobre una animación (ESTILO.md §0)")

    t = 0.0
    ultimo_3d = 0.0
    for n, p in enumerate(planos):
        pid = p.get("id", f"#{n}")
        b = p.get("bloque")
        if b not in BLOQUES:
            err.append(f"{pid}: bloque '{b}' no existe. Usa uno de: {', '.join(sorted(BLOQUES - RETIRADOS))}")
        elif b in RETIRADOS and not sb.get("legado"):
            err.append(f"{pid}: el bloque {b} es una animación 3D modelada y se retiró: el canal usa solo 2D y 2.5D"
                       " (ESTILO.md §12)")
        tr = p.get("transicion", "corte")
        if tr not in TRANSICIONES:
            err.append(f"{pid}: transición '{tr}' no existe. Usa: {', '.join(TRANSICIONES)}")
        elif tr in TRANSICIONES_PROHIBIDAS and not sb.get("legado"):
            err.append(f"{pid}: transición '{tr}' prohibida (ver ESTILO.md). Usa un paneo: sube, baja, izquierda, derecha"
                       " (o corte / disuelve)")
        texto = p.get("texto", "")
        if re.search(r"\d", texto):
            err.append(f"{pid}: el texto de la voz tiene cifras; escríbelas con letras ({texto[:60]}…)")
        if not texto and not (p.get("duracion") or p.get("duracionMin")):
            err.append(f"{pid}: sin texto necesita 'duracion' en segundos")
        for c in p.get("claves", []):
            if buscar_ancla(texto, c.get("en", "")) < 0:
                err.append(f"{pid}: la clave '{c.get('texto')}' usa en='{c.get('en')}', que no está en el texto")
            if c.get("estilo") in ("rojo", "glitch") and len(str(c.get("texto", "")).split()) > 3:
                err.append(f"{pid}: la clave roja '{c.get('texto')}' es muy larga. En la referencia el rojo es una palabra"
                           " o tres como mucho; para una frase usa el estilo frase con la palabra clave en rojo")
        prm = p.get("params", {})
        refs = ([prm.get("img"), prm.get("video"), (prm["fondo"].get("img") if isinstance(prm.get("fondo"), dict) else None)] + list(prm.get("imgs", []))
                + [f.get("img") for f in prm.get("fotos", [])] + [g.get("img") for g in prm.get("personas", [])]
                + [it.get("img") for it in prm.get("items", [])] + [prm.get("agente")]
                + [c.get("img") for c in prm.get("capas", [])] + ([prm.get("fondo")] if isinstance(prm.get("fondo"), str) else []))
        # recursos usados por los bloques nuevos del catálogo
        refs += [(prm.get(l_) or {}).get("img") for l_ in ("izq", "der", "persiana")]
        refs += [(r_ if isinstance(r_, str) else None) for r_ in (prm.get("imgs") or []) if b == "Objeto3D"]
        refs += [e_.get("img") for e_ in prm.get("encima", []) if isinstance(e_, dict)]
        err += _revisar_catalogo(pid, b, p, prm, texto)
        for campo in ("marco", "formato"):
            if prm.get(campo) and prm[campo] not in FORMATOS:
                err.append(f"{pid}: {campo} '{prm[campo]}' no vale; usa {', '.join(sorted(FORMATOS))}")
        if b == "Medio" and not (prm.get("img") or prm.get("video")):
            err.append(f"{pid}: Medio necesita 'img' o 'video'")
        if b == "Medio" and prm.get("video") and "video" not in recursos.get(prm["video"], {}):
            err.append(f"{pid}: el recurso '{prm['video']}' no es un video (usa \"video\": \"Archivo.webm\" en recursos)")
        if b == "Recorte":
            if not prm.get("items"):
                err.append(f"{pid}: Recorte necesita 'items' (PNG sin fondo)")
            for it in prm.get("items", []):
                rr = recursos.get(it.get("img"), {})
                nom = rr.get("commons", "") or rr.get("openverse", "")
                if rr and not rr.get("recorte") and not nom.lower().endswith(".png"):
                    err.append(f"{pid}: '{it.get('img')}' no es PNG; pon \"recorte\": true en el recurso para quitarle el fondo")
        for campo in ("revelarEn", "desintegrarEn", "dialogoEn", "alertaEn"):
            if prm.get(campo) and buscar_ancla(texto, prm[campo]) < 0:
                err.append(f"{pid}: {campo}='{prm[campo]}' no está en el texto")
        if b == "Ordenador3D" and prm.get("persona") and prm["persona"] not in recursos:
            err.append(f"{pid}: persona '{prm['persona']}' no está en 'recursos' (un recorte de alguien de espaldas)")
        if b in ("Personaje",) and "agente" not in recursos.get(prm.get("agente"), {}):
            err.append(f"{pid}: Personaje necesita 'agente' = un recurso con \"agente\": \"Bonzi\"")
        if b in ("Medio", "FotoProfundidad", "Galeria", "Archivo") and not sb.get("legado"):
            for r_ in [prm.get("img")] + list(prm.get("imgs", [])):
                rr = recursos.get(r_, {}) if r_ else {}
                if "flow" in rr and not str(rr["flow"]).lower().endswith((".mp4", ".mov", ".webm")):
                    err.append(f"{pid}: la imagen de Flow '{r_}' va en Escena25D, en capas (fondo sin personas + recortes),"
                               " no como foto plana (ESTILO.md §10)")
        if b == "Escena25D":
            if not prm.get("fondo") and not prm.get("sinFondo"):
                err.append(f"{pid}: Escena25D necesita 'fondo' (un plano SIN personas: las personas van en 'capas')")
            for c in prm.get("capas", []):
                rr = recursos.get(c.get("img"), {})
                if rr and not c.get("papel") and not rr.get("recorte") and not (rr.get("commons", "") + rr.get("openverse", "")).lower().endswith(".png"):
                    err.append(f"{pid}: la capa '{c.get('img')}' no tiene fondo transparente; pon \"recorte\": true en el recurso (o \"papel\": true en la capa)")
            cam = prm.get("camara", {})
            for e in cam.get("foco", []) + cam.get("sacudones", []):
                if e.get("en") and buscar_ancla(texto, e["en"]) < 0:
                    err.append(f"{pid}: camara con en='{e['en']}', que no está en el texto")
            for e in cam.get("foco", []):
                if e.get("capa") != "fondo" and not (isinstance(e.get("capa"), int) and 0 <= e["capa"] < len(prm.get("capas", []))):
                    err.append(f"{pid}: camara.foco apunta a la capa {e.get('capa')!r}, que no existe")
        if b == "MapaVuelo":
            if not prm.get("paradas"):
                err.append(f"{pid}: MapaVuelo necesita 'paradas' [{{c: [lon, lat], nivel, t, en}}]")
            for q in prm.get("paradas", []) + ([prm["contagio"]] if prm.get("contagio") else []):
                if q.get("en") and buscar_ancla(texto, q["en"]) < 0:
                    err.append(f"{pid}: MapaVuelo con en='{q['en']}', que no está en el texto")
        if b == "Notas" and not prm.get("notas"):
            err.append(f"{pid}: Notas necesita 'notas'")
        if "tarjeta" in prm and not isinstance(prm["tarjeta"], bool):
            err.append(f"{pid}: 'tarjeta' es true (tarjeta flotante) o false (pantalla completa)")
        for r in refs:
            if r and r not in recursos:
                err.append(f"{pid}: usa el recurso '{r}', que no está en 'recursos'")
        for lista in ("fotos", "personas", "hitos", "etiquetas", "items", "notas", "acciones", "anios", "capas"):
            val = prm.get(lista, [])
            for f in (val if isinstance(val, list) else [val]):
                if isinstance(f, dict) and f.get("en") and buscar_ancla(texto, f["en"]) < 0:
                    err.append(f"{pid}: {lista} con en='{f['en']}', que no está en el texto")
        for e in p.get("sfx", []):
            if e.get("en") and buscar_ancla(texto, e["en"]) < 0:
                err.append(f"{pid}: sonido con en='{e['en']}', que no está en el texto")
        if tr == planos[n - 1].get("transicion") == planos[n - 2].get("transicion") if n >= 2 else False:
            if tr in ("sube", "baja", "izquierda", "derecha"):
                err.append(f"{pid}: tres paneos seguidos hacia '{tr}'; alterna la dirección")
        if n >= 2 and planos[n - 1].get("bloque") == b == planos[n - 2].get("bloque"):
            err.append(f"{pid}: tres planos seguidos con el bloque {b}; cambia uno")
        dur = max(p.get("duracion") or 0, p.get("duracionMin") or 0,
                  palabras(texto) / PALABRAS_POR_SEG + p.get("pausa", 0.2)) + p.get("extra", 0)
        if dur > 9 and b not in BLOQUES_LARGOS:
            err.append(f"{pid}: dura ~{dur:.0f} s; divídelo (máx. 9 s salvo {', '.join(sorted(BLOQUES_LARGOS))})")
        # Ritmo (análisis 2): en la referencia la imagen cambia cada ~2 s y entra algo nuevo cada 0,5-1 s
        # (mediana de 14 cuadros por animación). Un plano de más de 4 s necesita cosas que entren:
        # textos, marcas, fotos encima o capas con "en". Si no, se ve quieto (el encapuchado de 10 s del EP004).
        if dur > 4 and b not in BLOQUES_LARGOS:
            cosas = (len(p.get("claves", [])) + len(prm.get("encima", [])) + len(prm.get("marcas", []))
                     + sum(1 for lista in ("capas", "fotos", "personas", "hitos", "etiquetas", "items", "notas", "acciones", "anios")
                           for x in prm.get(lista, []) if isinstance(x, dict) and x.get("en")))
            if cosas < int(dur / 2.5):
                err.append(f"{pid}: {dur:.0f} s con solo {cosas} cosas que entran; la referencia mete algo nuevo cada ~2 s "
                           f"(pon {int(dur / 2.5)} o más: claves, encima, marcas o capas con 'en'), o divídelo")
        t += dur
        if b in BLOQUES_3D:
            ultimo_3d = t
        elif t - ultimo_3d > 90:
            err.append(f"{pid}: llevas más de 90 s sin un plano 3D")
            ultimo_3d = t
    err += _revisar_sonidos(sb, planos)
    if not sb.get("legado") and not sb.get("prueba"):
        err += _sin_repetir(planos, recursos)
        err += _nuevas_por_episodio(sb, planos)
    return err


# ---------------------------------------------------------------------------------------------------
# REGLAS DEL USUARIO (9-dic-2026, ESTILO.md §12): nada se repite dentro de un video
def _usos_imagen(p: dict) -> list:
    """Recursos de imagen o video que muestra un plano, sin contar las siluetas (una silueta no muestra la
    foto: puede volver a usar la misma persona u objeto recortado)."""
    prm = p.get("params", {})
    usos = [prm.get("img"), prm.get("video"), prm.get("persona")]
    usos += [prm["fondo"].get("img")] if isinstance(prm.get("fondo"), dict) else [prm.get("fondo")] if isinstance(prm.get("fondo"), str) else []
    usos += [x for x in (prm.get("imgs") or []) if isinstance(x, str)]
    for lista in ("fotos", "personas", "items"):
        usos += [x.get("img") for x in prm.get(lista, []) if isinstance(x, dict)]
    usos += [c.get("img") for c in prm.get("capas", []) if isinstance(c, dict) and not c.get("silueta")]
    usos += [(prm.get(l_) or {}).get("img") for l_ in ("izq", "der", "persiana") if isinstance(prm.get(l_), dict)]
    usos += [e.get("img") for e in prm.get("encima", []) if isinstance(e, dict)]
    return [u for u in usos if u]


def _animacion(p: dict):
    """Qué animación usa el plano: el bloque (y su modo). Los bloques BASE (foto, video, recortes, documento,
    página, escena 2.5D armada con piezas propias) no cuentan: su aspecto lo da el material del episodio."""
    b = p.get("bloque")
    if not b or b in BLOQUES_BASE:
        return None
    modo = p.get("params", {}).get("modo")
    return f"{b} ({modo})" if modo else b


def _sin_repetir(planos: list, recursos: dict) -> list:
    err = []
    visto: dict = {}
    for p in planos:
        for u in _usos_imagen(p):
            visto.setdefault(u, []).append(p.get("id"))
    for u, donde in visto.items():
        if len(donde) > 1 and not recursos.get(u, {}).get("repetir"):
            err.append(f"la imagen '{u}' se usa {len(donde)} veces ({', '.join(donde)}). Cada persona, objeto y fondo"
                       " se muestra una sola vez: busca otra imagen, usa una silueta (\"silueta\" en la capa) o, si de"
                       " verdad no hay otra, pon \"repetir\": \"por qué\" en el recurso (ESTILO.md §12)")
    # animaciones 2D y 2.5D, dentro del episodio: una vez. Repetir solo si hace falta, con "repetirAnimacion": "por qué" en el plano que
    # repite y cambiando lo que muestra (mismo estilo, otro contenido)
    anim: dict = {}
    for p in planos:
        a = _animacion(p)
        if not a:
            continue
        if a in anim:
            antes = anim[a]
            if not p.get("repetirAnimacion"):
                err.append(f"{p.get('id')}: la animación {a} ya se usó en {antes.get('id')}. En un episodio no se repite;"
                           " si de verdad hace falta, pon \"repetirAnimacion\": \"por qué\" en el plano y cambia lo que"
                           " muestra (ESTILO.md §12)")
            elif _sin_anclas(p.get("params", {})) == _sin_anclas(antes.get("params", {})):
                err.append(f"{p.get('id')}: repite la animación {a} igual que {antes.get('id')}; cambia lo que muestra")
        else:
            anim[a] = p
    return err


def _sin_anclas(x):
    """Params sin los campos de tiempo, para comparar si dos planos muestran lo mismo."""
    if isinstance(x, dict):
        return {k: _sin_anclas(v) for k, v in x.items() if k not in ("en", "enFrame", "t")}
    if isinstance(x, list):
        return [_sin_anclas(v) for v in x]
    return x


def _numero_ep(nombre: str) -> int:
    m = re.match(r"EP(\d+)", nombre or "")
    return int(m.group(1)) if m else 10 ** 6


def animaciones_de_otros(sb: dict) -> dict:
    """Animaciones ya usadas por episodios ANTERIORES (número menor, sin "prueba"): {animación: episodio}."""
    import json
    from pathlib import Path
    yo = _numero_ep(sb.get("id", ""))
    usadas: dict = {}
    for f in sorted((Path(__file__).resolve().parent.parent / "episodios").glob("EP*/storyboard.json")):
        n = _numero_ep(f.parent.name)
        if n >= yo:
            continue
        try:
            otro = json.loads(f.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            continue
        if otro.get("prueba"):
            continue
        for p in otro.get("planos", []):
            a = _animacion(p)
            if a:
                usadas.setdefault(a, f.parent.name)
    return usadas


def _nuevas_por_episodio(sb: dict, planos: list) -> list:
    """Cada episodio estrena sus animaciones 2D y 2.5D: no usa ninguna de un episodio anterior (ESTILO.md §12)."""
    otras = animaciones_de_otros(sb)
    err, avisado = [], set()
    for p in planos:
        a = _animacion(p)
        if a and a in otras and a not in avisado:
            avisado.add(a)
            err.append(f"{p.get('id')}: la animación {a} ya se usó en {otras[a]}. Cada episodio estrena las suyas:"
                       " crea una animación 2D o 2.5D nueva en el motor (otro bloque u otro modo) (ESTILO.md §12)")
    return err


# ---------------------------------------------------------------------------------------------------
# Catálogo de la misión 20 (ESTILO.md §11): estilos de texto, marcas, efectos de plano e íconos
ESTILOS_TEXTO = {"frase", "titulo", "rojo", "glitch", "caja", "descifra", "teclea", "fecha", "pila", "pegatina",
                 "resaltador", "lugar", "cita", "traduce", "marcador", "caligrafia", "rasgado", "espaciada"}
TIPOS_MARCA = {"recuadro", "circulo", "anillo", "etiqueta", "mide", "contorno", "hilo", "flecha", "contador", "foco", "resalta", "cinta", "lapso", "censura", "subraya"}
APARECE_ENCIMA = {"linea", "sube", "gira", "persiana", "rueda", "vuela", "cae", "funde", "brota", "sello", "aterriza"}
MARCOS_ENCIMA = {"mano", "blanco", "redondo", "perfil", "vidrio", "ninguno"}
COLORES_PLANO = {"rojo", "verde", "sepia", "bn", "frio", "calido", "vhs"}
FONDOS = {"estudio", "grafito", "cuadricula", "baldosas", "puntos", "niebla", "rayas", "foco"}  # src/comun/Fondos.tsx
MODOS = {"Iconos": {"diagrama", "transforma", "fila", "multiplica", "red", "circulos", "choque"},
         "Objeto3D": {"sello", "muro", "chapa", "reproductor", "reloj", "calendario"}}


def _nombres_iconos() -> set:
    from comun import RAIZ
    src = (RAIZ / "src" / "comun" / "Iconos.tsx").read_text(encoding="utf-8")
    return set(re.findall(r"^	(\w+): ", src, flags=re.M))


def _anclas(x, camino=""):
    """Todas las palabras "en" que hay dentro de un parámetro (a cualquier profundidad)."""
    if isinstance(x, dict):
        if isinstance(x.get("en"), str):
            yield camino, x["en"]
        for k, v in x.items():
            yield from _anclas(v, f"{camino}.{k}" if camino else k)
    elif isinstance(x, list):
        for i, v in enumerate(x):
            yield from _anclas(v, f"{camino}[{i}]")


def _iconos_usados(x):
    if isinstance(x, dict):
        if isinstance(x.get("icono"), str):
            yield x["icono"]
        for v in x.values():
            yield from _iconos_usados(v)
    elif isinstance(x, list):
        for v in x:
            yield from _iconos_usados(v)


def _revisar_catalogo(pid, b, p, prm, texto) -> list:
    err = []
    for c in p.get("claves", []):
        est = c.get("estilo", "frase")
        if est not in ESTILOS_TEXTO:
            err.append(f"{pid}: estilo de texto '{est}' no existe. Usa: {', '.join(sorted(ESTILOS_TEXTO))}")
        if est == "traduce" and not c.get("de"):
            err.append(f"{pid}: el estilo 'traduce' necesita \"de\" (el texto original que se traduce)")
    if p.get("transicion") == "atraviesa" and not prm.get("atraviesa"):
        err.append(f"{pid}: la transición 'atraviesa' necesita params.atraviesa (el texto gigante, p. ej. \"4 DE ENERO\")")
    for m in prm.get("marcas", []):
        if m.get("tipo") not in TIPOS_MARCA:
            err.append(f"{pid}: marca '{m.get('tipo')}' no existe. Usa: {', '.join(sorted(TIPOS_MARCA))}")
    if prm.get("estudio") and prm["estudio"] not in FONDOS:
        err.append(f"{pid}: fondo '{prm['estudio']}' no existe. Usa: {', '.join(sorted(FONDOS))}")
    if prm.get("color") and prm["color"] not in COLORES_PLANO:
        err.append(f"{pid}: color '{prm['color']}' no existe. Usa: {', '.join(sorted(COLORES_PLANO))}")
    if prm.get("colorEn") and buscar_ancla(texto, prm["colorEn"]) < 0:
        err.append(f"{pid}: colorEn='{prm['colorEn']}' no está en el texto")
    for e_ in prm.get("encima", []):
        if not isinstance(e_, dict) or not (e_.get("img") or e_.get("icono")):
            err.append(f"{pid}: cada elemento de params.encima necesita \"img\" (un recurso) o \"icono\"")
            continue
        if e_.get("aparece", "funde") not in APARECE_ENCIMA:
            err.append(f"{pid}: encima con aparece='{e_.get('aparece')}'; usa: {', '.join(sorted(APARECE_ENCIMA))}")
        if e_.get("marco") and e_["marco"] not in MARCOS_ENCIMA:
            err.append(f"{pid}: encima con marco='{e_['marco']}'; usa: {', '.join(sorted(MARCOS_ENCIMA))}")
    revisar = {k: prm[k] for k in ("marcas", "congelar", "parpadeo", "encima", "reflejo") if k in prm}
    if prm.get("posterizar") and not (isinstance(prm["posterizar"], (int, float)) and 6 <= prm["posterizar"] <= 24):
        err.append(f"{pid}: posterizar va de 6 a 24 cuadros por segundo (12-15 = stop-motion)")
    if p.get("transicion") == "pupila" and prm.get("punto") is not None and not (isinstance(prm["punto"], list) and len(prm["punto"]) == 2):
        err.append(f"{pid}: la transición 'pupila' lleva params.punto = [x, y] de 0 a 1 (dónde está la pupila o la cerradura)")
    if b in ("Iconos", "Comparar", "Chat", "Objeto3D"):
        revisar = prm
    for camino, en in _anclas(revisar):
        if buscar_ancla(texto, en) < 0:
            err.append(f"{pid}: {camino or 'params'} con en='{en}', que no está en el texto")
    if b in MODOS and prm.get("modo", next(iter(MODOS[b]))) not in MODOS[b]:
        err.append(f"{pid}: {b} con modo '{prm.get('modo')}'; usa: {', '.join(sorted(MODOS[b]))}")
    usados = set(_iconos_usados(prm)) if b in ("Iconos", "Objeto3D") else set(_iconos_usados(prm.get("capas", [])))
    if usados:
        validos = _nombres_iconos()
        for ic in sorted(usados - validos):
            err.append(f"{pid}: el ícono '{ic}' no existe. Hay: {', '.join(sorted(validos))}")
    return err


# ---------------------------------------------------------------------------------------------------
# Sonidos propios del episodio (earshot y Openverse, ESTILO.md §13)
def _efectos_base() -> set:
    """Los efectos que el motor siempre hace (nombres de archivo de pipeline/sonido.py)."""
    from pathlib import Path
    txt = (Path(__file__).resolve().parent / "sonido.py").read_text(encoding="utf-8")
    return set(re.findall(r'_guardar\("([a-z_]+)\.wav"', txt))


def _revisar_sonidos(sb: dict, planos: list) -> list:
    err = []
    base = _efectos_base()
    propios = sb.get("sonidos") or {}
    if sb.get("efectos", "earshot") not in ("earshot", "sintetizados", "elevenlabs"):
        err.append("'efectos' es \"earshot\" (por defecto), \"sintetizados\" o \"elevenlabs\"")
    for k, s in propios.items():
        if k in base:
            err.append(f"sonido {k}: ese nombre ya es un efecto del motor; usa otro")
        if not ("earshot" in s or "openverse" in s):
            err.append(f"sonido {k}: falta \"earshot\": \"qué suena (en inglés)\" o \"openverse\": \"<id>\""
                       " (buscar con: python pipeline/enigma.py buscar-sonido \"…\")")
        if "openverse" in s and not re.fullmatch(r"[0-9a-f-]{36}", str(s["openverse"])):
            err.append(f"sonido {k}: el id de Openverse no tiene la forma 8a0b2d2e-7f47-…")
    for p in planos:
        pid = p.get("id")
        for e in p.get("sfx", []):
            if e.get("s") and e["s"] not in base and e["s"] not in propios:
                err.append(f"{pid}: el sonido '{e['s']}' no existe (ni del motor ni en \"sonidos\")")
        amb = p.get("ambiente")
        if amb and amb.get("s") not in propios:
            err.append(f"{pid}: ambiente '{(amb or {}).get('s')}' tiene que estar en \"sonidos\"")
    return err

