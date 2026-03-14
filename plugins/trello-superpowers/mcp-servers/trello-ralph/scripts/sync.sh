#!/bin/bash
# sync.sh — TrelloWarrior sync wrapper

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR/.."

usage() {
  echo "Usage: sync.sh [pull|push]"
  echo "  pull  — Sync Trello → Taskwarrior"
  echo "  push  — Sync Taskwarrior → Trello"
  exit 1
}

ACTION="${1:-}"
if [ -z "$ACTION" ]; then
  usage
fi

case "$ACTION" in
  pull)
    echo "=== Syncing Trello → Taskwarrior ==="
    trellowarrior sync
    echo "Sync complete"
    ;;
  push)
    echo "=== Syncing Taskwarrior → Trello ==="
    trellowarrior sync
    echo "Sync complete"
    ;;
  *)
    usage
    ;;
esac
