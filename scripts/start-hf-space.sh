#!/bin/sh
set -eu

APP_PORT="${APP_PORT:-7860}"
API_PORT="${PORT:-8787}"
DATA_DIR="${DATA_DIR:-/data}"
CHUNK_DIR="${CHUNK_DIR:-$DATA_DIR/chunks}"
NGINX_DIR="${NGINX_DIR:-/tmp/nginx}"
NGINX_CONF="${NGINX_CONF:-/tmp/nginx/nginx.conf}"

mkdir -p \
  "$DATA_DIR" \
  "$CHUNK_DIR" \
  "$NGINX_DIR" \
  "$NGINX_DIR/client_temp" \
  "$NGINX_DIR/proxy_temp" \
  "$NGINX_DIR/fastcgi_temp" \
  "$NGINX_DIR/uwsgi_temp" \
  "$NGINX_DIR/scgi_temp"

sed \
  -e "s/__APP_PORT__/${APP_PORT}/g" \
  -e "s/__API_PORT__/${API_PORT}/g" \
  /app/frontend/nginx.huggingface.conf.template > "$NGINX_CONF"

node /app/server/index.js &
api_pid=$!

nginx -c "$NGINX_CONF" -g 'daemon off; error_log /dev/stderr;' &
nginx_pid=$!

cleanup() {
  kill "$api_pid" "$nginx_pid" 2>/dev/null || true
}

trap cleanup INT TERM

while kill -0 "$api_pid" 2>/dev/null && kill -0 "$nginx_pid" 2>/dev/null; do
  sleep 1
done

cleanup
wait "$api_pid" 2>/dev/null || true
wait "$nginx_pid" 2>/dev/null || true
