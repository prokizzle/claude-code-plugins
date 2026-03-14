#!/bin/bash
# stuck-check.sh — Track and check attempt counts for stuck tasks

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
STATE_DIR="${HOME}/.claude/state"
TRACKER_FILE="${STATE_DIR}/attempt-tracker.json"

mkdir -p "$STATE_DIR"

# Initialize tracker if missing
if [ ! -f "$TRACKER_FILE" ]; then
  echo "{}" > "$TRACKER_FILE"
fi

usage() {
  echo "Usage: stuck-check.sh [increment|check|reset] <trelloid> [error_message]"
  echo "  increment <id> [error]  — Increment attempt count"
  echo "  check <id>              — Check if max attempts reached"
  echo "  reset <id>              — Reset attempt count"
  exit 1
}

COMMAND="${1:-}"
TRELLO_ID="${2:-}"
ERROR_MSG="${3:-}"

if [ -z "$COMMAND" ] || [ -z "$TRELLO_ID" ]; then
  usage
fi

case "$COMMAND" in
  increment)
    if [ -z "$ERROR_MSG" ]; then
      echo "Error: error message required for increment"
      exit 1
    fi
    
    # Use jq to increment attempt count
    if jq -e ".[\"$TRELLO_ID\"]" "$TRACKER_FILE" > /dev/null 2>&1; then
      # Entry exists, increment
      jq ".[\"$TRELLO_ID\"].attempts += 1 | .[\"$TRELLO_ID\"].last_error = \"$ERROR_MSG\" | .[\"$TRELLO_ID\"].last_attempt = \"$(date -u +%Y-%m-%dT%H:%M:%SZ)\"" "$TRACKER_FILE" > "${TRACKER_FILE}.tmp"
      mv "${TRACKER_FILE}.tmp" "$TRACKER_FILE"
    else
      # New entry
      jq ".[\"$TRELLO_ID\"] = {\"attempts\": 1, \"last_error\": \"$ERROR_MSG\", \"last_attempt\": \"$(date -u +%Y-%m-%dT%H:%M:%SZ)\", \"files_modified\": []}" "$TRACKER_FILE" > "${TRACKER_FILE}.tmp"
      mv "${TRACKER_FILE}.tmp" "$TRACKER_FILE"
    fi
    
    ATTEMPTS=$(jq -r ".[\"$TRELLO_ID\"].attempts" "$TRACKER_FILE")
    echo "Attempt $ATTEMPTS recorded for $TRELLO_ID"
    ;;
    
  check)
    if jq -e ".[\"$TRELLO_ID\"]" "$TRACKER_FILE" > /dev/null 2>&1; then
      ATTEMPTS=$(jq -r ".[\"$TRELLO_ID\"].attempts" "$TRACKER_FILE")
      if [ "$ATTEMPTS" -ge 2 ]; then
        echo "MAX_REACHED"
        exit 0
      else
        echo "ATTEMPTS:$ATTEMPTS"
        exit 0
      fi
    else
      echo "NO_ATTEMPTS"
      exit 0
    fi
    ;;
    
  reset)
    jq "del(.[\"$TRELLO_ID\"])" "$TRACKER_FILE" > "${TRACKER_FILE}.tmp"
    mv "${TRACKER_FILE}.tmp" "$TRACKER_FILE"
    echo "Reset attempts for $TRELLO_ID"
    ;;
    
  *)
    usage
    ;;
esac
