"""Revisa un storyboard antes de gastar tiempo de nube. Devuelve errores concretos y corregibles."""
import re

from comun import (BLOQUES, BLOQUES_3D, BLOQUES_LARGOS, FORMATOS, TRANSICIONES, TRANSICIONES_PROHIBIDAS,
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

    # ARRANQUE: no se abre con una fecha; se abre recreando el momento más fuerte del caso (ESTILO.md §0)
    if not sb.get("legado"):
        p0 = planos[0]
        primeras = " ".join([p0.get("texto", "")] + [c.get("texto", "") for c in p0.get("claves", [])])[:60].lower()
        if p0.get("bloque") in ("FechaGrande", "Anios", "LineaTiempo"):
            err.append(f"{p0.get('id')}: el arranque no es una fecha. Abre recreando el momento más fuerte del caso"
                       " (ver ESTILO.md §0)")
        elif re.match(r"\s*(en |el |es )?(\d|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|veinte|treinta)"
                      r"\w* de (enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)"
                      r"|\s*(en )?(el año )?(mil|dos mil)\b", primeras):
            err.append(f"{p0.get('id')}: el arranque empieza con una fecha. La fecha va después, cuando empieza la"
                       " historia; primero la recreación (ESTILO.md §0)")

    t = 0.0
    ultimo_3d = 0.0
    for n, p in enumerate(planos):
        pid = p.get("id", f"#{n}")
        b = p.get("bloque")
        if b not in BLOQUES:
            err.append(f"{pid}: bloque '{b}' no existe. Usa uno de: {', '.join(sorted(BLOQUES))}")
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
        prm = p.get("params", {})
        refs = ([prm.get("img"), prm.get("video"), (prm["fondo"].get("img") if isinstance(prm.get("fondo"), dict) else None)] + list(prm.get("imgs", []))
                + [f.get("img") for f in prm.get("fotos", [])] + [g.get("img") for g in prm.get("personas", [])]
                + [it.get("img") for it in prm.get("items", [])] + [prm.get("agente")])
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
        if b == "Notas" and not prm.get("notas"):
            err.append(f"{pid}: Notas necesita 'notas'")
        if "tarjeta" in prm and not isinstance(prm["tarjeta"], bool):
            err.append(f"{pid}: 'tarjeta' es true (tarjeta flotante) o false (pantalla completa)")
        for r in refs:
            if r and r not in recursos:
                err.append(f"{pid}: usa el recurso '{r}', que no está en 'recursos'")
        for lista in ("fotos", "personas", "hitos", "etiquetas", "items", "notas", "acciones", "anios"):
            for f in prm.get(lista, []):
                if f.get("en") and buscar_ancla(texto, f["en"]) < 0:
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
        t += dur
        if b in BLOQUES_3D:
            ultimo_3d = t
        elif t - ultimo_3d > 90:
            err.append(f"{pid}: llevas más de 90 s sin un plano 3D")
            ultimo_3d = t
    return err
