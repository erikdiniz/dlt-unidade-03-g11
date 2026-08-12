#!/bin/bash
set -e
echo "=== listen ==="
ss -tln | grep 8545 || true
echo "=== curl ==="
curl -s -m 3 -X POST http://127.0.0.1:8545 \
  -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}'
echo
echo "=== processes ==="
pgrep -af 'hardhat|nodemon|server.js' || true
