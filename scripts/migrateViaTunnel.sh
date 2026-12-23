#!/usr/bin/env bash
#
# Run drizzle migrations against a private Postgres reachable only through a
# Cloudflare Tunnel. Meant to run in the Cloudflare Workers Builds container
# as part of the deploy command, e.g.
#
#   pnpm db:migrate:tunnel && npx wrangler deploy
#
# Database host side (one-time setup, outside this script):
#   a Cloudflare Tunnel public hostname of type TCP pointing at localhost:5432,
#   protected by a Cloudflare Access app with a Service Auth policy for a
#   service token.
#
# Required env (set as build variables/secrets in Cloudflare):
#   DB_TUNNEL_HOSTNAME       Tunnel hostname routed to the Postgres TCP service
#   CF_ACCESS_CLIENT_ID      Access service token client ID
#   CF_ACCESS_CLIENT_SECRET  Access service token client secret
#   NUXT_DATABASE_URL        Postgres URL with real user/password/dbname. Host
#                            and port are replaced with the local tunnel endpoint.

set -euo pipefail

log() { printf '[migrate-tunnel] %s\n' "$*" >&2; }
die() { log "ERROR: $*"; exit 1; }

: "${DB_TUNNEL_HOSTNAME:?DB_TUNNEL_HOSTNAME is required}"
: "${CF_ACCESS_CLIENT_ID:?CF_ACCESS_CLIENT_ID is required}"
: "${CF_ACCESS_CLIENT_SECRET:?CF_ACCESS_CLIENT_SECRET is required}"
: "${NUXT_DATABASE_URL:?NUXT_DATABASE_URL is required}"

LOCAL_PORT=15432
CONNECT_TIMEOUT=60
WORK_DIR="$(mktemp -d)"
CLOUDFLARED_PID=""

cleanup() {
  if [[ -n "$CLOUDFLARED_PID" ]] && kill -0 "$CLOUDFLARED_PID" 2>/dev/null; then
    log "Stopping cloudflared (pid $CLOUDFLARED_PID)"
    kill "$CLOUDFLARED_PID" 2>/dev/null || true
    wait "$CLOUDFLARED_PID" 2>/dev/null || true
  fi
  rm -rf "$WORK_DIR"
}
trap cleanup EXIT INT TERM

# --- 1. Get cloudflared --------------------------------------------------------
if command -v cloudflared >/dev/null 2>&1; then
  CLOUDFLARED="$(command -v cloudflared)"
else
  case "$(uname -m)" in
    x86_64 | amd64) ARCH=amd64 ;;
    aarch64 | arm64) ARCH=arm64 ;;
    *) die "Unsupported architecture: $(uname -m)" ;;
  esac
  URL="https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-${ARCH}"
  CLOUDFLARED="$WORK_DIR/cloudflared"
  log "Downloading cloudflared from $URL"
  curl -fsSL --retry 3 -o "$CLOUDFLARED" "$URL" || die "Failed to download cloudflared"
  chmod +x "$CLOUDFLARED"
fi
log "Using $("$CLOUDFLARED" --version 2>&1 | head -n1)"

# --- 2. Start the TCP access proxy ---------------------------------------------
CLOUDFLARED_LOG="$WORK_DIR/cloudflared.log"
"$CLOUDFLARED" access tcp \
  --hostname "$DB_TUNNEL_HOSTNAME" \
  --url "127.0.0.1:${LOCAL_PORT}" \
  --service-token-id "$CF_ACCESS_CLIENT_ID" \
  --service-token-secret "$CF_ACCESS_CLIENT_SECRET" \
  >"$CLOUDFLARED_LOG" 2>&1 &
CLOUDFLARED_PID=$!
log "cloudflared started (pid $CLOUDFLARED_PID), listening on 127.0.0.1:${LOCAL_PORT}"

# --- 3. Point NUXT_DATABASE_URL at the local tunnel endpoint -------------------
# The local listener accepts connections before the tunnel is proven to work, so
# readiness is checked with a real Postgres query below, not just a port probe.
NUXT_DATABASE_URL="$(
  LOCAL_PORT="$LOCAL_PORT" node -e '
    const u = new URL(process.env.NUXT_DATABASE_URL)
    u.hostname = "127.0.0.1"
    u.port = process.env.LOCAL_PORT
    process.stdout.write(u.toString())
  '
)"
export NUXT_DATABASE_URL

# --- 4. Wait until Postgres answers through the tunnel --------------------------
log "Waiting up to ${CONNECT_TIMEOUT}s for Postgres through the tunnel"
if ! CONNECT_TIMEOUT="$CONNECT_TIMEOUT" node -e '
  const { Client } = require("pg")
  const deadline = Date.now() + Number(process.env.CONNECT_TIMEOUT) * 1000
  const sleep = ms => new Promise(r => setTimeout(r, ms))
  ;(async () => {
    let lastErr
    while (Date.now() < deadline) {
      const c = new Client({ connectionString: process.env.NUXT_DATABASE_URL, connectionTimeoutMillis: 10000 })
      try {
        await c.connect()
        const { rows } = await c.query("select current_database() as db, version() as version")
        console.error(`[migrate-tunnel] Connected to "${rows[0].db}": ${rows[0].version}`)
        await c.end()
        process.exit(0)
      } catch (e) {
        lastErr = e
        await c.end().catch(() => {})
        await sleep(2000)
      }
    }
    console.error(`[migrate-tunnel] Could not connect: ${lastErr && lastErr.message}`)
    process.exit(1)
  })()
'; then
  log "cloudflared log:"
  cat "$CLOUDFLARED_LOG" >&2 || true
  die "Database not reachable through tunnel"
fi

# --- 5. Migrate ----------------------------------------------------------------
log "Running drizzle-kit migrate"
if ! pnpm exec drizzle-kit migrate; then
  log "cloudflared log:"
  cat "$CLOUDFLARED_LOG" >&2 || true
  die "Migration failed"
fi
log "Migrations applied"
