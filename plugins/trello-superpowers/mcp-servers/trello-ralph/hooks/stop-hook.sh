#!/bin/bash
# stop-hook.sh — Ralph loop stop hook for Trello Ralph
# Intercepts exit and re-feeds prompt with current state

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
STATE_DIR="${HOME}/.claude/state"
TRACKER_FILE="${STATE_DIR}/attempt-tracker.json"

# Check if we're in a Ralph loop
if [ -z "$RALPH_LOOP_ACTIVE" ]; then
  exit 0
fi

# Get board from environment or prompt
BOARD="${RALPH_BOARD:-}"

if [ -z "$BOARD" ]; then
  exit 0
fi

# Check pending count
PENDING=$(task project:"$BOARD" status:pending count 2>/dev/null || echo "0")

# Check blocked count
BLOCKED=$(task project:"$BOARD" status:pending +blocked count 2>/dev/null || echo "0")

echo ""
echo "=== Ralph Loop Summary ==="
echo "Pending tasks: $PENDING"
echo "Blocked tasks: $BLOCKED"

# If no pending tasks, suggesttrello-refine or exit
if [ "$PENDING" -eq 0 ]; then
  echo ""
  echo "All tasks complete! Run /trello-groom for new tasks."
  exit 0
fi

# If all blocked, warn
if [ "$PENDING" -eq "$BLOCKED" ]; then
  echo ""
  echo "WARNING: All remaining tasks are blocked."
  echo "Review blocked tasks with: task project:\"$BOARD\" +blocked"
fi

# Show next task
echo ""
echo "Next task:"
task project:"$BOARD" status:pending next

# Offer to continue
echo ""
read -p "Continue Ralph loop? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
  # Re-execute Ralph loop
  exec /trello-ralph --board "$BOARD"
fi
