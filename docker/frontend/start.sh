#!/bin/sh
set -eu

node /app/docker/frontend/generate-runtime-config.js

exec node /app/docker/frontend/server.js
