#!/usr/bin/env bash
# =============================================================================
# Disposable CDP browser for PenPot UI automation (project-agnostic mechanism)
# -----------------------------------------------------------------------------
# Purpose: Start/stop a throwaway chromedp/headless-shell container used by the
#          UI-import (tokens/SVG) and hydration flows. Runs with --network host
#          because containers late-joining an existing PenPot compose network
#          get no TCP to stack members (verified quirk); host networking
#          sidesteps it. A generous /dev/shm is REQUIRED: the PenPot workspace
#          (render-wasm) crashes the renderer under the 64MB container default.
# Usage:   cdp-browser.sh up|down|status
# Config (env, all optional):
#   CDP_NAME        container name           (default penpot-cdp)
#   CDP_PORT        devtools port on host    (default 9224)
#   CDP_IMAGE       image                    (default docker.io/chromedp/headless-shell:latest)
#   CDP_SHM_SIZE    /dev/shm size            (default 2g)
#   CDP_MOUNT_HOST  host dir exposed to the browser read-only (file inputs)
#   CDP_MOUNT_CONTAINER  mount point inside the container (default /design)
# =============================================================================
set -euo pipefail

CDP_NAME="${CDP_NAME:-penpot-cdp}"
CDP_PORT="${CDP_PORT:-9224}"
CDP_IMAGE="${CDP_IMAGE:-docker.io/chromedp/headless-shell:latest}"
CDP_SHM_SIZE="${CDP_SHM_SIZE:-2g}"
CDP_MOUNT_CONTAINER="${CDP_MOUNT_CONTAINER:-/design}"
ACTION="${1:-up}"

ENGINE="$(command -v podman || command -v docker)"
[ -n "$ENGINE" ] || { echo "[ERROR] need podman or docker" >&2; exit 1; }

case "$ACTION" in
  up)
    "$ENGINE" rm -f "$CDP_NAME" >/dev/null 2>&1 || true
    MOUNT_ARGS=()
    [ -n "${CDP_MOUNT_HOST:-}" ] && MOUNT_ARGS=(-v "${CDP_MOUNT_HOST}:${CDP_MOUNT_CONTAINER}:ro")
    "$ENGINE" run -d --name "$CDP_NAME" --network host --shm-size "$CDP_SHM_SIZE" \
      "${MOUNT_ARGS[@]}" "$CDP_IMAGE" \
      --remote-debugging-port="$CDP_PORT" --remote-debugging-address=127.0.0.1 \
      --no-sandbox --disable-gpu --disable-dev-shm-usage --window-size=1600,1000 >/dev/null
    for _ in $(seq 1 20); do
      if curl -sf -m 2 "http://127.0.0.1:${CDP_PORT}/json/version" >/dev/null; then
        echo "[OK] CDP browser '$CDP_NAME' ready on 127.0.0.1:${CDP_PORT}"
        exit 0
      fi
      sleep 1
    done
    echo "[ERROR] CDP endpoint did not come up on :${CDP_PORT}" >&2
    "$ENGINE" logs "$CDP_NAME" 2>&1 | tail -5 >&2
    exit 1
    ;;
  down)
    "$ENGINE" rm -f "$CDP_NAME" >/dev/null 2>&1 || true
    echo "[OK] CDP browser '$CDP_NAME' removed"
    ;;
  status)
    curl -sf -m 2 "http://127.0.0.1:${CDP_PORT}/json/version" && echo || { echo "[DOWN]"; exit 1; }
    ;;
  *)
    echo "usage: $0 up|down|status" >&2
    exit 2
    ;;
esac
