#!/usr/bin/env bash
set -euo pipefail

echo "Setting up premium-core plugin..."

# Build thinking-graph MCP server
cd "$(dirname "$0")/mcp-servers/thinking-graph"
npm install
npm run build

echo "thinking-graph MCP server built successfully"
