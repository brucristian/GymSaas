#!/usr/bin/env bash
# Levanta el demo de GymSaaS: siembra datos demo y arranca backend + frontend.
# Uso: ./demo.sh   (Ctrl+C para detener todo)
set -e
cd "$(dirname "$0")"

# Node vía nvm si no está en el PATH
if ! command -v node >/dev/null 2>&1; then
  export NVM_DIR="$HOME/.nvm"
  [ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"
fi
command -v node >/dev/null 2>&1 || { echo "No se encontró Node.js. Instálalo (nvm) y vuelve a intentar."; exit 1; }

if [ ! -f backend/.env ]; then
  cp backend/.env.example backend/.env
  echo "Se creó backend/.env desde .env.example: edítalo con tu DATABASE_URL y JWT_SECRET."
  exit 1
fi

[ -d backend/node_modules ] || (cd backend && npm install)
[ -d frontend/node_modules ] || (cd frontend && npm install)

echo "Sembrando datos demo..."
(cd backend && npm run --silent seed:demo)

echo "Arrancando backend (puerto 3000) y frontend (puerto 5173)..."
(cd backend && npm run --silent start) &
BACKEND_PID=$!
(cd frontend && npm run --silent dev -- --host 127.0.0.1 --port 5173) &
FRONTEND_PID=$!

cleanup() { kill $BACKEND_PID $FRONTEND_PID 2>/dev/null || true; }
trap cleanup INT TERM EXIT

for i in $(seq 1 30); do
  curl -sf http://localhost:3000/health >/dev/null 2>&1 && break
  sleep 1
done

echo ""
echo "==============================================="
echo "  GymSaaS demo listo"
echo "  Frontend:  http://localhost:5173"
echo "  API:       http://localhost:3000/health"
echo "  Admin:     admin@demo.com / demo1234"
echo "  Recepción: recepcion@demo.com / demo1234"
echo "  Ctrl+C para detener"
echo "==============================================="
wait
