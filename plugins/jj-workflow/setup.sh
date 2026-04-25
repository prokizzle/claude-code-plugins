#!/bin/bash
# Setup script for jj-workflow plugin
# Installs jj and co-locates with the current git repo

set -e

echo "Checking for jj (Jujutsu VCS)..."
if command -v jj &> /dev/null; then
    echo "jj already installed: $(jj --version)"
else
    echo "Installing jj via Homebrew..."
    if command -v brew &> /dev/null; then
        brew install jj
    else
        echo "Homebrew not found. Install jj manually:"
        echo "  macOS: brew install jj"
        echo "  cargo: cargo install --locked jj-cli"
        echo "  See: https://docs.jj-vcs.dev/latest/install/"
        exit 1
    fi
fi

echo ""
echo "jj-workflow setup complete!"
echo ""
echo "To co-locate jj with an existing git repo:"
echo "  cd <your-repo>"
echo "  jj git init --colocate"
echo "  jj bookmark track main --remote=origin"
echo ""
echo "Then add '.jj/' to your .gitignore."
echo ""
echo "To install the guard hook, copy hooks/jj-guard.mjs to .claude/hooks/"
echo "and register it in .claude/settings.json (see SKILL.md for config)."
