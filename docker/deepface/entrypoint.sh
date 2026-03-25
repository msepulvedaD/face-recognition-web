#!/bin/sh
set -eu

exec gunicorn \
  --workers="${GUNICORN_WORKERS:-1}" \
  --timeout="${GUNICORN_TIMEOUT:-7200}" \
  --bind="0.0.0.0:${PORT:-5000}" \
  --log-level="${GUNICORN_LOG_LEVEL:-info}" \
  --access-logformat='%(h)s - - [%(t)s] "%(r)s" %(s)s %(b)s %(L)s' \
  --access-logfile=- \
  "app:create_app()"
