#!/bin/bash
# Setup script for premium-android plugin
# Installs Tuist CLI for Gradle support

set -e

echo "Checking for Tuist CLI..."
if command -v tuist &> /dev/null; then
    echo "Tuist already installed: $(tuist version)"
else
    echo "Installing Tuist CLI..."
    curl -Ls https://install.tuist.io | bash
fi

echo ""
echo "premium-android setup complete!"
echo ""
echo "Prerequisites to verify:"
echo "  - Android Studio with Gradle 8.5+"
echo "  - JDK 17+"
echo "  - Bedrock Image MCP configured (for asset generation, editing, and upscaling)"
echo "  - Google Play Console access (for billing setup)"
