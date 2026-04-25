#!/bin/bash
# Setup script for premium-ios plugin
# Installs CLI tools needed by the orchestrator skill

set -e

echo "Installing google-font-downloader..."
npm install -g google-font-downloader 2>/dev/null || echo "Warning: npm install failed. Install manually: npm install -g google-font-downloader"

echo "Installing fonttools + brotli (woff2 → ttf conversion)..."
pip install fonttools brotli 2>/dev/null || pip3 install fonttools brotli 2>/dev/null || echo "Warning: pip install failed. Install manually: pip install fonttools brotli"

echo "premium-ios setup complete!"
echo ""
echo "Prerequisites to verify:"
echo "  - Tuist installed: curl -Ls https://install.tuist.io | bash"
echo "  - Bedrock Image MCP configured (for asset generation, editing, and upscaling)"
echo "  - Xcode with valid development team"
