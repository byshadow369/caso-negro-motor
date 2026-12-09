"""CLI del motor de Cuarto Oscuro. Cada paso es un comando; 'preparar' los encadena todos.

  python pipeline/enigma.py validar   EP000_piloto
  python pipeline/enigma.py datos     EP000_piloto --estimar   (en la PC, sin voz)
  python pipeline/enigma.py preparar  EP000_piloto             (en la nube: recursos, voz, texturas, sonido)
  python pipeline/enigma.py hoja      out/final.mp4 out/hoja.jpg
"""
import argparse
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from comun import carpeta_episodio, leer_storyboard  # noqa: E402
from validar import validar  # noqa: E402


def cmd_validar(ep):
    sb = leer_storyboard(ep)
    errores = validar(sb)
    # archivos que viven en la carpeta del episodio (hechos en la PC con Flow y Flow Studio)
    for k, r in sb.get("recursos", {}).items():
        if "flow" in r and not (Path(ep) / "flow" / r["flow"]).exists():
            errores.append(f"recurso {k}: falta episodios/{Path(ep).name}/flow/{r['flow']}")
    voz_cfg = sb.get("voz", {})
    if voz_cfg.get("motor") == "voicestudio":
        if voz_cfg.get("motorVoicestudio", "voxcpm2") not in ("voxcpm2", "supertonic3"):
            errores.append('voz "voicestudio": motorVoicestudio va "voxcpm2" o "supertonic3" (OmniVoice no permite monetizar)')
        if voz_cfg.get("referencia") and not (Path(ep) / voz_cfg["referencia"]).exists():
            errores.append(f"voz: falta la referencia episodios/{Path(ep).name}/{voz_cfg['referencia']}")
    if voz_cfg.get("motor") == "estudio":
        if not voz_cfg.get("tomas"):
            errores.append('voz "estudio": faltan las tomas ("tomas": ["voz/01.wav", ...])')
        for t in voz_cfg.get("tomas", []):
            if not (Path(ep) / t).exists():
                errores.append(f"voz: falta la toma episodios/{Path(ep).name}/{t}")
    for e in errores:
        print("✗", e)
    if errores:
        sys.exit(f"{len(errores)} error(es) en el storyboard")
    print("✓ storyboard válido")


def _acreditar_elevenlabs(ep, efectos: bool):
    """Anota en creditos.json la voz y los efectos de ElevenLabs (si se usaron)."""
    import json

    from comun import PUBLIC_EP
    f_motor = PUBLIC_EP / "voz" / "motor.json"
    motor = json.loads(f_motor.read_text(encoding="utf-8")).get("motor") if f_motor.exists() else None
    voz_el = motor == "elevenlabs"
    if motor == "estudio":
        f_cred = Path(ep) / "creditos.json"
        creditos = json.loads(f_cred.read_text(encoding="utf-8")) if f_cred.exists() else []
        creditos.append({"recurso": "narracion", "archivo": "voz del narrador", "autor": "Google (Gemini TTS) con Flow Studio",
                         "licencia": "Voz sintética generada para el canal", "fuente": "https://aistudio.google.com"})
        f_cred.write_text(json.dumps(creditos, ensure_ascii=False, indent=1), encoding="utf-8")
    if motor == "voicestudio":
        cfg = leer_storyboard(ep).get("voz", {})
        modelo = {"voxcpm2": "VoxCPM2 de OpenBMB (Apache-2.0)",
                  "supertonic3": "Supertonic-3 de Supertone (OpenRAIL-M)"}.get(cfg.get("motorVoicestudio", "voxcpm2"),
                                                                            cfg.get("motorVoicestudio"))
        f_cred = Path(ep) / "creditos.json"
        creditos = json.loads(f_cred.read_text(encoding="utf-8")) if f_cred.exists() else []
        creditos.append({"recurso": "narracion", "archivo": "voz del narrador",
                         "autor": f"VoiceStudio (debpalash/VoiceStudio, AGPL-3.0) con {modelo}",
                         "licencia": "Voz sintética generada para el canal",
                         "fuente": "https://github.com/debpalash/VoiceStudio"})
        f_cred.write_text(json.dumps(creditos, ensure_ascii=False, indent=1), encoding="utf-8")
    if not (voz_el or efectos):
        return
    que = " y ".join(x for x, si in (("voz", voz_el), ("efectos de sonido", efectos)) if si)
    f_cred = Path(ep) / "creditos.json"
    creditos = json.loads(f_cred.read_text(encoding="utf-8")) if f_cred.exists() else []
    creditos.append({"recurso": "elevenlabs", "archivo": que, "autor": "ElevenLabs (elevenlabs.io)",
                     "licencia": "según el plan de ElevenLabs (el gratis no permite uso comercial)",
                     "fuente": "https://elevenlabs.io"})
    f_cred.write_text(json.dumps(creditos, ensure_ascii=False, indent=1), encoding="utf-8")


def cmd_preparar(ep):
    import datos
    import recursos
    import sonido
    import texturas
    import voz

    cmd_validar(ep)
    recursos.descargar(ep)
    recursos.profundidad(ep)
    voz.generar(ep)
    texturas.generar()
    sonido.efectos()
    sb = leer_storyboard(ep)
    sfx_el = sb.get("efectos") != "sintetizados" and sonido.efectos_elevenlabs()
    _acreditar_elevenlabs(ep, sfx_el)
    d = datos.construir(ep)
    mus = leer_storyboard(ep).get("musica", {})
    if mus.get("pista"):
        sonido.musica_pista(d["total"] / d["fps"] + 1, mus["pista"], ep)
    else:
        sonido.musica(d["total"] / d["fps"] + 1, mus.get("estilo", "tension"))
    datos.construir(ep)  # otra vez, ya con la música presente


def cmd_hoja(video, salida, cada=3):
    """Hoja de control: un cuadro cada N segundos en una sola imagen pequeña."""
    Path(salida).parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", video, "-vf",
                    f"fps=1/{cada},scale=384:-1,tile=5x5:padding=4", "-frames:v", "1", salida], check=True)
    print("hoja:", salida)


def cmd_fotos(carpeta, salida):
    """Junta los cuadros sueltos (render de revisión) en una hoja con el número de cuadro."""
    from PIL import Image, ImageDraw
    fotos = sorted(Path(carpeta).glob("*.jpg"))
    if not fotos:
        sys.exit("no hay cuadros")
    w, h = 480, 270
    cols = 4
    filas = (len(fotos) + cols - 1) // cols
    hoja = Image.new("RGB", (w * cols, h * filas), "black")
    d = ImageDraw.Draw(hoja)
    for i, ruta in enumerate(fotos):
        im = Image.open(ruta).convert("RGB").resize((w, h))
        x, y = (i % cols) * w, (i // cols) * h
        hoja.paste(im, (x, y))
        d.rectangle([x, y, x + 70, y + 22], fill="black")
        d.text((x + 4, y + 4), ruta.stem.lstrip("0") or "0", fill="yellow")
    hoja.save(salida, quality=88)
    print("hoja de cuadros:", salida)


def main():
    ap = argparse.ArgumentParser(description="Motor de Cuarto Oscuro")
    sub = ap.add_subparsers(dest="cmd", required=True)
    for c in ("validar", "preparar"):
        sub.add_parser(c).add_argument("episodio")
    d = sub.add_parser("datos")
    d.add_argument("episodio")
    d.add_argument("--estimar", action="store_true")
    h = sub.add_parser("hoja")
    h.add_argument("video")
    h.add_argument("salida")
    h.add_argument("--cada", type=float, default=3)
    fo = sub.add_parser("fotos")
    fo.add_argument("carpeta")
    fo.add_argument("salida")
    a = ap.parse_args()

    if a.cmd == "validar":
        cmd_validar(carpeta_episodio(a.episodio))
    elif a.cmd == "datos":
        import datos
        datos.construir(carpeta_episodio(a.episodio), estimar=a.estimar)
    elif a.cmd == "preparar":
        cmd_preparar(carpeta_episodio(a.episodio))
    elif a.cmd == "fotos":
        cmd_fotos(a.carpeta, a.salida)
    elif a.cmd == "hoja":
        cmd_hoja(a.video, a.salida, a.cada)


if __name__ == "__main__":
    main()
