#!/usr/bin/env bash
# Teste local de todas as rotas (no seu computador, sem tocar na Cloudflare de verdade).
# Uso: npm run teste
# Cria um banco de teste com jogadores inventados, liga o servidor localmente e confere cada rota.
set -euo pipefail
cd "$(dirname "$0")"
PORTA=8799
rm -rf .wrangler/state
# Token só de teste, gerado na hora e nunca mostrado. NÃO é o token de verdade.
TOKEN_TESTE=$(openssl rand -hex 32)
printf 'PAINEL_PRIMATA_TOKEN=%s\n' "$TOKEN_TESTE" > .dev.vars
npx wrangler d1 execute primal-td --local --file=schema.sql >/dev/null 2>&1
node dados-de-teste.mjs > .wrangler/teste.sql
npx wrangler d1 execute primal-td --local --file=.wrangler/teste.sql >/dev/null 2>&1
npx wrangler dev --port $PORTA --ip 127.0.0.1 >.wrangler/dev.log 2>&1 &
PID=$!
trap 'kill $PID 2>/dev/null; rm -f .dev.vars' EXIT
for i in $(seq 1 60); do curl -s -o /dev/null "http://127.0.0.1:$PORTA/" && break; sleep 1; done
BASE="http://127.0.0.1:$PORTA" TOKEN="$TOKEN_TESTE" node conferir.mjs
