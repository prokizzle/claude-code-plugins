#!/bin/bash
# Setup script for font-tools plugin
# Installs dependencies for font-mcp MCP server and google-font-downloader CLI

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

echo "Setting up font-mcp..."
cd "$SCRIPT_DIR/font-mcp"
npm install --silent
npm run build

echo "Installing google-font-downloader CLI..."
npm install -g google-font-downloader

echo "Installing fonttools + brotli (for woff2 → ttf conversion)..."
pip install fonttools brotli 2>/dev/null || pip3 install fonttools brotli 2>/dev/null || echo "Warning: Could not install fonttools/brotli. Install manually: pip install fonttools brotli"

echo "font-tools setup complete!"
