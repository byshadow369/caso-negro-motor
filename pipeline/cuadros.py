"""Qué cuadros sacar en calidad «fotos» (render.yml).

Uso: python pipeline/cuadros.py "<lista>"   → imprime los números de cuadro separados por comas.
La lista acepta, separados por comas:
  1234      un cuadro absoluto
  c03       el medio del plano c03
  c03+12    12 cuadros después de que empieza c03 (para ver una entrada o una transición)
  c03-6     6 cuadros antes de que termine c03 (la transición que lleva al siguiente)
Vacía = el medio de cada plano.
"""
import json
import re
import sys

from comun import DATOS_JSON


def resolver(lista: str) -> list[int]:
    e = json.loads(DATOS_JSON.read_text(encoding="utf-8"))
    planos = {p["id"]: p for p in e["planos"]}
    if not lista.strip():
        return [p["inicio"] + p["duracion"] // 2 for p in e["planos"]]
    out = []
    for tok in (t.strip() for t in lista.split(",")):
        if not tok:
            continue
        if tok.isdigit():
            out.append(int(tok))
            continue
        m = re.fullmatch(r"([A-Za-z]\w*?)([+-]\d+)?", tok)
        if not m or m.group(1) not in planos:
            sys.exit(f"cuadro '{tok}' no se entiende (usa 1234, c03, c03+12 o c03-6)")
        p = planos[m.group(1)]
        if m.group(2) is None:
            out.append(p["inicio"] + p["duracion"] // 2)
        else:
            k = int(m.group(2))
            out.append(p["inicio"] + k if k >= 0 else p["inicio"] + p["duracion"] + k)
    return out


if __name__ == "__main__":
    print(",".join(str(max(0, f)) for f in resolver(sys.argv[1] if len(sys.argv) > 1 else "")))
