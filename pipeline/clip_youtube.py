"""Plan B para las escenas de YouTube: cuando YouTube bloquea a la nube («confirma que no eres un bot»),
este script baja el trozo DESDE LA PC y lo deja en Drive, donde el render lo va a buscar.

    python pipeline/clip_youtube.py EP003_algo escena_pelicula     # un recurso
    python pipeline/clip_youtube.py EP003_algo                     # todos los "youtube" del episodio

Baja solo el trozo [desde, desde+dura] a 720p sin audio, lo sube a drive:CuartoOscuro/clips/<episodio>/<clave>.mp4
con rclone y BORRA la copia local (no quedan videos en la PC). Nunca sube nada al repo.
"""
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent


def main():
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    ep = sys.argv[1]
    sb = json.loads((RAIZ / "episodios" / ep / "storyboard.json").read_text(encoding="utf-8"))
    pedidos = sys.argv[2:] or [k for k, r in sb.get("recursos", {}).items() if "youtube" in r]
    rclone = shutil.which("rclone")
    if not rclone:
        raise SystemExit("Falta rclone en la PC (winget install Rclone.Rclone) configurado con el remoto 'drive'.")
    if not shutil.which("ffmpeg"):
        raise SystemExit("yt-dlp necesita ffmpeg para cortar el trozo: instálalo (winget install Gyan.FFmpeg).")
    with tempfile.TemporaryDirectory() as tmp:
        for clave in pedidos:
            r = sb["recursos"].get(clave)
            if not r or "youtube" not in r:
                print(f"{clave}: no es un recurso \"youtube\"; lo salto")
                continue
            vid = r["youtube"]
            url = vid if vid.startswith("http") else f"https://www.youtube.com/watch?v={vid}"
            desde, dura = float(r.get("desde", 0)), float(r.get("dura", 6))
            mp4 = Path(tmp) / f"{clave}.mp4"
            subprocess.run([sys.executable, "-m", "yt_dlp", "--no-warnings", "-q", "--no-playlist",
                            "-f", "bv*[height<=720][ext=mp4]/bv*[height<=720]/b[height<=720]",
                            "--download-sections", f"*{desde}-{desde + dura}", "--force-keyframes-at-cuts",
                            "--remux-video", "mp4", "-o", str(mp4), "--", url], check=True)
            subprocess.run([rclone, "copyto", str(mp4), f"drive:CuartoOscuro/clips/{ep}/{clave}.mp4"], check=True)
            print(f"{clave}: {dura} s desde {desde} s → Drive (CuartoOscuro/clips/{ep}/{clave}.mp4)")
    print("Listo. La copia local se borró.")


if __name__ == "__main__":
    main()
