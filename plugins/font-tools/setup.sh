#!/bin/bash
# Setup script for font-tools plugin
# Installs google-font-downloader CLI and woff2 conversion deps.

set -e

echo "Installing google-font-downloader CLI..."
npm install -g google-font-downloader

echo "Installing fonttools + brotli (for woff2 → ttf conversion)..."
pip install fonttools brotli 2>/dev/null || pip3 install fonttools brotli 2>/dev/null || echo "Warning: Could not install fonttools/brotli. Install manually: pip install fonttools brotli"

echo "font-tools setup complete!"
