#!/bin/bash
# Setup script for the jj-workflow skill.
# Installs jj if it is missing, then prints the remaining steps. It does not change any repository.

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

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
        echo "  See: https://docs.jj-vcs.dev/latest/install-and-setup/"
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
echo "Optional, Claude Code only: a guard hook that blocks git write commands in jj repos."
echo "The agent-workflows plugin already includes it. Otherwise, from your repo, run:"
echo "  mkdir -p .claude/hooks && cp \"$SCRIPT_DIR/jj-guard.mjs\" .claude/hooks/"
echo "and register it in .claude/settings.json (see \"Guard Hook\" in the skill's SKILL.md)."
