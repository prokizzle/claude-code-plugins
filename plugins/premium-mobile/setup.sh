#!/bin/bash
set -e
set -o pipefail

echo "Checking prerequisites for premium-mobile v1 (Expo)..."

# Node.js version check
if command -v node &>/dev/null; then
    NODE_VERSION=$(node --version | sed 's/v//' | cut -d. -f1)
    echo "Node.js: v$(node --version)"
    if [ "$NODE_VERSION" -lt 20 ]; then
        echo "ERROR: Node.js 20+ required. Found v$(node --version)"
        exit 1
    fi
else
    echo "ERROR: Node.js 20+ required. Install from https://nodejs.org"
    exit 1
fi

command -v npm &>/dev/null && echo "npm: $(npm --version)" || { echo "ERROR: npm required"; exit 1; }

# Expo — npx expo auto-installs the local CLI as needed
if npx expo --version &>/dev/null; then
    echo "expo: $(npx expo --version)"
else
    echo "ERROR: npx expo not available. Check Node.js/npm installation."
    exit 1
fi

if command -v eas &>/dev/null; then
    echo "eas: $(eas --version)"
else
    echo "Installing eas-cli..."
    if ! npm install -g eas-cli; then
        echo "ERROR: Failed to install eas-cli. Check npm registry connectivity and permissions."
        exit 1
    fi
fi

xcodebuild -version &>/dev/null && echo "Xcode: $(xcodebuild -version | head -1)" || echo "WARNING: Xcode not found."

echo ""
echo "premium-mobile v1 setup complete!"
echo ""
echo "Next steps:"
echo "  1. Install community Expo skills:"
echo "     /find-skills expo dev client"
echo "     /find-skills expo module"
echo "     /find-skills expo deployment"
echo "     /find-skills expo ui swiftui"
echo "     /find-skills expo ui jetpack compose"
echo "  2. Configure AWS profile (optional): aws sso login --profile <your-profile>"
echo "  3. Start building: /premium-mobile:mobile full"
