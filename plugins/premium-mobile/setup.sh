#!/bin/bash
set -e

echo "Checking prerequisites for premium-mobile v1 (Expo)..."

command -v node &>/dev/null && echo "Node.js: $(node --version)" || { echo "ERROR: Node.js 20+ required"; exit 1; }
command -v npm &>/dev/null && echo "npm: $(npm --version)" || { echo "ERROR: npm required"; exit 1; }

if command -v expo &>/dev/null; then
    echo "expo: $(expo --version)"
else
    echo "Installing expo-cli..."
    npm install -g expo-cli
fi

if command -v eas &>/dev/null; then
    echo "eas: $(eas --version)"
else
    echo "Installing eas-cli..."
    npm install -g eas-cli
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
echo "  2. Configure AWS profile (optional): aws sso login --profile premium-ios"
echo "  3. Start building: /premium-mobile full"
