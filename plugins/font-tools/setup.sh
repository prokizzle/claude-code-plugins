#!/bin/bash
# Setup script for font-tools plugin
# Installs google-font-downloader CLI and woff2 conversion deps.
# font-mcp is optional (not bundled in plugin.json) — build it below if you add the MCP manually.

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

echo "Installing google-font-downloader CLI..."
npm install -g google-font-downloader

echo "Installing fonttools + brotli (for woff2 → ttf conversion)..."
pip install fonttools brotli 2>/dev/null || pip3 install fonttools brotli 2>/dev/null || echo "Warning: Could not install fonttools/brotli. Install manually: pip install fonttools brotli"

if [ -d "$SCRIPT_DIR/font-mcp" ]; then
  echo "Optional: building font-mcp (not loaded by plugin unless you add the MCP manually)..."
  if ! (
    cd "$SCRIPT_DIR/font-mcp"
    npm install --silent
    npm run build
  ); then
    echo "Warning: Could not build optional font-mcp. The font-tools plugin can still be used without it."
  fi
fi

echo "font-tools setup complete!"
