#!/usr/bin/env bash
# Levanta VoiceStudio (ghcr.io/debpalash/voicestudio) en el runner y le instala los motores con licencia comercial.
# Uso: VOICESTUDIO_MOTORES="supertonic3 voxcpm2" OMNIVOICE_API_KEY=... bash pipeline/voicestudio.sh
set -euo pipefail
IMG="ghcr.io/debpalash/voicestudio:${VOICESTUDIO_TAG:-stable}"
DATOS="${VOICESTUDIO_DATOS:-$HOME/vsdatos}"
mkdir -p "$DATOS"

echo "::group::Imagen de VoiceStudio"
docker pull -q "$IMG"
docker image ls "$IMG"
echo "::endgroup::"

arrancar() {
  docker rm -f vs >/dev/null 2>&1 || true
  docker run -d --name vs -p 127.0.0.1:3900:3900 \
    -e OMNIVOICE_API_KEY \
    -e OMNIVOICE_DATA_DIR=/app/omnivoice_data \
    -e OMNIVOICE_DEVICE=cpu \
    -e OMNIVOICE_CPU_GENERATE_TIMEOUT_S=3600 \
    -e OMNIVOICE_ANALYTICS_DISABLED=1 \
    -v "$DATOS:/app/omnivoice_data" \
    "$IMG" >/dev/null
}

arrancar
for m in ${VOICESTUDIO_MOTORES:-}; do
  case "$m" in
    voxcpm2) paquete='voxcpm>=2.0.3' ;;
    supertonic3) paquete='supertonic==1.3.1' ;;
    *) echo "motor desconocido: $m"; exit 1 ;;
  esac
  echo "::group::Instalar $m ($paquete)"
  TORCH=$(docker exec vs python3 -c 'import torch; print(torch.__version__)')
  echo "torch antes: $TORCH"
  docker exec vs sh -c "uv pip install --python \$(command -v python3) '$paquete' || python3 -m pip install -q '$paquete'"
  docker exec vs python3 -c 'import torch; print("torch después:", torch.__version__)'
  echo "::endgroup::"
done
# El backend carga los motores al arrancar: se reinicia el contenedor con los paquetes ya puestos
# (docker restart conserva la capa escrita del contenedor).
[ -n "${VOICESTUDIO_MOTORES:-}" ] && docker restart vs >/dev/null
python3 "$(dirname "$0")/voicestudio.py" esperar
