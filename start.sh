#!/usr/bin/env bash
# Starts backend (:8080) and frontend (:5173). Stop both with Ctrl+C.
set -e
cd "$(dirname "$0")"
(cd backend && mvn spring-boot:run) &
BACK=$!
trap 'kill $BACK 2>/dev/null' EXIT
cd frontend
[ -d node_modules ] || npm install
npm run dev
