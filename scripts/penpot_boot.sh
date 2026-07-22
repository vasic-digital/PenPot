#!/usr/bin/env bash
# =============================================================================
# PenPot Stack Boot (vasic-digital/PenPot — canonical, project-agnostic)
# -----------------------------------------------------------------------------
# Purpose : Boot / stop / inspect the self-hosted PenPot stack (frontend,
#           backend, exporter + postgres + valkey) via rootless podman-compose,
#           from a consumer-supplied compose instantiation + gitignored env
#           file. Verification is anti-bluff (§11.4 covenant): PASS means
#           "the backend answers /readyz AND the frontend serves HTML at the
#           public URI" — never "compose returned 0".
#
# Usage   : penpot_boot.sh [options] [up|down|status]
#   Options:
#     -f, --compose FILE   compose file        (default: ./compose.penpot.yml)
#     -e, --env FILE       secrets env file    (default: ./.env.penpot)
#     -p, --prefix NAME    container prefix    (default: penpot)
#   Environment overrides (flags win): PENPOT_COMPOSE_FILE, PENPOT_ENV_FILE,
#   PENPOT_CONTAINER_PREFIX, PENPOT_READY_TIMEOUT (seconds, default 120).
#
# Consumption (CONST-051(B)): run from the CONSUMER project root, pointing at
#   the consumer's thin instantiation of deploy/compose.penpot.template.yml.
#   Example: <consumer>/scripts/penpot_boot.sh wraps this script (or mirrors
#   it) with the consumer's paths; this canonical copy carries the mechanism.
#
# Inputs  : env file MUST define PENPOT_VERSION, PENPOT_PG_USERNAME,
#           PENPOT_PG_PASSWORD, PENPOT_SECRET_KEY, PENPOT_PUBLIC_URI
#           (names-only contract: deploy/.env.example; §11.4.10 — values are
#           sourced for compose substitution and never echoed).
# Outputs : container status lines; readiness verdict. Exit 0 only on
#           verified-ready (up), clean stop (down), or status listing.
# Docs    : ../docs/scripts/penpot_boot.md (§11.4.18 companion),
#           ../docs/OPERATIONS.md (full verification recipe).
# =============================================================================
set -euo pipefail

COMPOSE_FILE="${PENPOT_COMPOSE_FILE:-./compose.penpot.yml}"
ENV_FILE="${PENPOT_ENV_FILE:-./.env.penpot}"
PREFIX="${PENPOT_CONTAINER_PREFIX:-penpot}"
READY_TIMEOUT="${PENPOT_READY_TIMEOUT:-120}"
ACTION="up"

while [ $# -gt 0 ]; do
    case "$1" in
        -f|--compose) COMPOSE_FILE="$2"; shift 2 ;;
        -e|--env)     ENV_FILE="$2";     shift 2 ;;
        -p|--prefix)  PREFIX="$2";       shift 2 ;;
        up|down|status) ACTION="$1";     shift ;;
        -h|--help)
            sed -n '2,33p' "$0" | sed 's/^# \{0,1\}//'
            exit 0 ;;
        *) echo "[ERROR] Unknown argument: $1 (use -h for usage)" >&2; exit 1 ;;
    esac
done

RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'
CYAN='\033[0;36m'; NC='\033[0m'
log_info()  { echo -e "${CYAN}[INFO]${NC} $*"; }
log_ok()    { echo -e "${GREEN}[OK]${NC} $*"; }
log_step()  { echo -e "${YELLOW}[STEP]${NC} $*"; }
log_error() { echo -e "${RED}[ERROR]${NC} $*"; }

[ -f "$COMPOSE_FILE" ] || { log_error "Compose file not found: ${COMPOSE_FILE}"; exit 1; }
[ -f "$ENV_FILE" ]     || { log_error "Secrets env not found: ${ENV_FILE} (gitignored; must be generated locally — see deploy/.env.example)"; exit 1; }
command -v podman-compose >/dev/null || { log_error "podman-compose is required"; exit 1; }

# Export secrets for compose ${VAR} substitution (never echoed — §11.4.10).
set -a; . "$ENV_FILE"; set +a
: "${PENPOT_VERSION:?}" "${PENPOT_PG_USERNAME:?}" "${PENPOT_PG_PASSWORD:?}" \
  "${PENPOT_SECRET_KEY:?}" "${PENPOT_PUBLIC_URI:?}"

case "$ACTION" in
  down)
    log_step "Stopping PenPot stack..."
    podman-compose -f "$COMPOSE_FILE" down
    exit 0 ;;
  status)
    podman ps --filter "name=${PREFIX}-" --format '{{.Names}}\t{{.Status}}\t{{.Ports}}'
    exit 0 ;;
  up) ;;
esac

echo ""
echo -e "${CYAN}== PenPot Stack Boot — v${PENPOT_VERSION} ==${NC}"
echo ""

log_step "Starting PenPot stack (rootless podman)..."
podman-compose -f "$COMPOSE_FILE" up -d 2>&1 | tail -8

log_info "Waiting for backend readiness via frontend proxy ${PENPOT_PUBLIC_URI}/readyz ..."
i=0
while [ "$i" -lt "$READY_TIMEOUT" ]; do
    i=$((i + 1))
    if curl -sf "${PENPOT_PUBLIC_URI}/readyz" >/dev/null 2>&1; then
        log_ok "Backend ready (${i}s)"
        # Buffer body before grep: `grep -q` + pipefail turns curl's SIGPIPE
        # (exit 23) into a false negative on large bodies.
        FRONTEND_BODY="$(curl -sf --max-time 10 "${PENPOT_PUBLIC_URI}/" || true)"
        if grep -qi '<html' <<<"$FRONTEND_BODY"; then
            log_ok "Frontend serves HTML on ${PENPOT_PUBLIC_URI}"
        else
            log_error "Frontend did not return HTML on ${PENPOT_PUBLIC_URI}"
            exit 1
        fi
        log_info "Containers:"
        podman ps --filter "name=${PREFIX}-" --format '  {{.Names}}\t{{.Status}}'
        echo ""
        CRED_FILE="$(dirname "$ENV_FILE")/.penpot-credentials"
        if [ -f "$CRED_FILE" ]; then
            log_ok "PenPot is up: ${PENPOT_PUBLIC_URI} (credentials: ${CRED_FILE})"
        else
            log_ok "PenPot is up: ${PENPOT_PUBLIC_URI}"
        fi
        exit 0
    fi
    sleep 1
done

echo ""
log_error "PenPot did not become ready within ${READY_TIMEOUT}s"
log_info "Check logs: podman logs ${PREFIX}-backend"
exit 1
