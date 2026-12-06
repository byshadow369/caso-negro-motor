"""Revisa un storyboard antes de gastar tiempo de nube. Devuelve errores concretos y corregibles."""
import re

from comun import BLOQUES, BLOQUES_3D, TRANSICIONES, buscar_ancla, palabras

PALABRAS_POR_SEG = 2.75  # ≈165 palabras/min con velocidad 1.08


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
        texto = p.get("texto", "")
        if re.search(r"\d", texto):
            err.append(f"{pid}: el texto de la voz tiene cifras; escríbelas con letras ({texto[:60]}…)")
        if not texto and not p.get("duracion"):
            err.append(f"{pid}: sin texto necesita 'duracion' en segundos")
        for c in p.get("claves", []):
            if buscar_ancla(texto, c.get("en", "")) < 0:
                err.append(f"{pid}: la clave '{c.get('texto')}' usa en='{c.get('en')}', que no está en el texto")
        prm = p.get("params", {})
        refs = [prm.get("img")] + list(prm.get("imgs", [])) + [f.get("img") for f in prm.get("fotos", [])]
        for r in refs:
            if r and r not in recursos:
                err.append(f"{pid}: usa el recurso '{r}', que no está en 'recursos'")
        for f in prm.get("fotos", []):
            if f.get("en") and buscar_ancla(texto, f["en"]) < 0:
                err.append(f"{pid}: foto con en='{f['en']}', que no está en el texto")
        if n >= 2 and planos[n - 1].get("bloque") == b == planos[n - 2].get("bloque"):
            err.append(f"{pid}: tres planos seguidos con el bloque {b}; cambia uno")
        dur = p.get("duracion") or palabras(texto) / PALABRAS_POR_SEG + p.get("pausa", 0.35) + p.get("extra", 0)
        if dur > 9 and b not in {"TarjetasFlotantes", "Pizarra", "Carpeta", "MapaRuta"}:
            err.append(f"{pid}: dura ~{dur:.0f} s; divídelo (máx. 9 s salvo Tarjetas/Pizarra/Mapa/Carpeta)")
        t += dur
        if b in BLOQUES_3D:
            ultimo_3d = t
        elif t - ultimo_3d > 90:
            err.append(f"{pid}: llevas más de 90 s sin un plano 3D")
            ultimo_3d = t
    return err
