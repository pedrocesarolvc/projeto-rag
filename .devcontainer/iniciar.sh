#!/usr/bin/env bash
# Sobe o Lastro no Codespaces (chamado pelo postStartCommand).
set -euo pipefail
cd "$(dirname "$0")/.."

# O Docker do docker-in-docker pode levar alguns segundos para ficar pronto.
for _ in $(seq 1 60); do docker info >/dev/null 2>&1 && break; sleep 2; done

# SECRET_KEY aleatória, gerada uma vez por Codespace e nunca commitada.
[ -f .env ] || echo "SECRET_KEY=$(openssl rand -hex 32)" > .env

if [ -z "${GROQ_API_KEY:-}" ]; then
  echo "AVISO: segredo GROQ_API_KEY ausente; a interface abre, mas as perguntas não terão resposta."
fi

docker compose -f docker-compose.yml -f .devcontainer/compose.codespaces.yml up -d --build

echo "Aguardando a aplicação (o primeiro início baixa o modelo de embedding, ~1 GB)..."
for _ in $(seq 1 180); do
  curl -fs http://localhost:8000/health >/dev/null 2>&1 && { echo "Lastro no ar: aba PORTS, porta 8000."; exit 0; }
  sleep 5
done
echo "A aplicação ainda não respondeu; veja: docker compose logs app"
