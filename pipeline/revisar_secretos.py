"""Busca claves o credenciales en los archivos que se van a subir. Sale con error si encuentra algo.

Uso: python pipeline/revisar_secretos.py            (archivos preparados para el commit)
     python pipeline/revisar_secretos.py --todo     (todos los archivos del repo)
"""
import re
import subprocess
import sys

PATRONES = {
    "clave de Google (Gemini/AI Studio)": r"AIza[0-9A-Za-z_\-]{30,}",
    "token de GitHub": r"(ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,}",
    "clave de OpenAI/Anthropic": r"sk-(ant-)?[A-Za-z0-9_\-]{30,}",
    "clave de ElevenLabs": r"(?<![A-Za-z0-9])sk_[0-9a-f]{40,}",
    "ElevenLabs": r"(?i)xi-api-key[\"']?\s*[:=]\s*[\"'][0-9a-f]{32}",
    "clave privada": r"-----BEGIN [A-Z ]*PRIVATE KEY-----",
    "token OAuth (rclone/Drive)": r"\"(refresh_token|access_token)\"\s*:\s*\"[^\"]{20,}",
    "Kaggle": r"\"key\"\s*:\s*\"[0-9a-f]{32}\"",
    "asignación de clave": r"(?i)(api[_-]?key|secret|token|password)\s*[:=]\s*[\"'][A-Za-z0-9_\-]{24,}[\"']",
}


def archivos(todo):
    if todo:
        out = subprocess.run(["git", "ls-files"], capture_output=True, text=True).stdout
    else:
        out = subprocess.run(["git", "diff", "--cached", "--name-only", "--diff-filter=ACMR"], capture_output=True, text=True).stdout
    return [a for a in out.splitlines() if a and not a.endswith((".png", ".jpg", ".wav", ".mp3", ".ttf", ".woff2"))]


def main():
    malos = []
    for a in archivos("--todo" in sys.argv):
        try:
            texto = open(a, encoding="utf-8", errors="ignore").read()
        except (FileNotFoundError, IsADirectoryError):
            continue
        for nombre, pat in PATRONES.items():
            if re.search(pat, texto):
                malos.append((a, nombre))
    for a, n in malos:
        print(f"✗ posible {n} en {a}")
    if malos:
        print("No se sube: las claves van como secretos de GitHub (gh secret set NOMBRE), nunca en archivos.")
        sys.exit(1)
    print("✓ sin claves a la vista")


if __name__ == "__main__":
    main()
