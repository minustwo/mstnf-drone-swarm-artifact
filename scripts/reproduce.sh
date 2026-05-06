#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

echo "MST-NF drone-swarm artifact reproduction"
echo "node: $(node --version)"
echo "npm: $(npm --version)"
echo

npm run verify
