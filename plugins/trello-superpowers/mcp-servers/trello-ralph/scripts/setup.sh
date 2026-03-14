#!/bin/bash
# setup.sh — Install and configure dependencies for Trello Ralph

set -e

echo "=== Trello Ralph Setup ==="

# Detect OS
OS="$(uname -s)"
case "$OS" in
  Darwin*)    OS=macos ;;
  Linux*)    OS=linux ;;
  *)         echo "Unsupported OS: $OS"; exit 1 ;;
esac

echo "Detected OS: $OS"

# Install Taskwarrior
echo "=== Installing Taskwarrior ==="
if command -v task &> /dev/null; then
  echo "Taskwarrior already installed: $(task --version)"
else
  case "$OS" in
    macos)
      brew install task ;;
    linux)
      sudo apt-get update && sudo apt-get install -y taskwarrior ;;
  esac
fi

# Install TrelloWarrior
echo "=== Installing TrelloWarrior ==="
if command -v trellowarrior &> /dev/null; then
  echo "TrelloWarrior already installed"
else
  pip install trellowarrior
fi

# Install jq (required for hooks)
echo "=== Installing jq ==="
if command -v jq &> /dev/null; then
  echo "jq already installed: $(jq --version)"
else
  case "$OS" in
    macos)
      brew install jq ;;
    linux)
      sudo apt-get install -y jq ;;
  esac
fi

# Configure Taskwarrior UDAs
echo "=== Configuring Taskwarrior UDAs ==="
TASKRC="${HOME}/.taskrc"

# Backup existing .taskrc
if [ -f "$TASKRC" ]; then
  cp "$TASKRC" "${TASKRC}.backup.$(date +%Y%m%d)"
fi

# Add UDAs if not present
UDA_BLOCK="
# Trello Ralph UDAs
uda.trelloid.type=string
uda.trelloid.label=Trello ID
uda.trellolistname.type=string
uda.trellolistname.label=Trello List Name
uda.specpath.type=string
uda.specpath.label=Spec File Path
uda.planpath.type=string
uda.planpath.label=Plan File Path
uda.attempts.type=numeric
uda.attempts.label=Execution Attempts
"

if ! grep -q "uda.trelloid.type" "$TASKRC" 2>/dev/null; then
  echo "$UDA_BLOCK" >> "$TASKRC"
  echo "Added UDAs to $TASKRC"
else
  echo "UDAs already present in $TASKRC"
fi

# Create state directory
echo "=== Creating state directory ==="
mkdir -p "${HOME}/.claude/state"
echo "Created ${HOME}/.claude/state/"

# Setup TrelloWarrior config if needed
echo "=== TrelloWarrior Configuration ==="
TWRC="${HOME}/.trellowarrior.conf"
if [ ! -f "$TWRC" ]; then
  cat > "$TWRC" << 'EOF'
[DEFAULT]
trello_api_key = YOUR_KEY
trello_api_secret = YOUR_SECRET
trello_token = YOUR_TOKEN
trello_token_secret = YOUR_TOKEN_SECRET
sync_projects = my_project

[my_project]
taskwarrior_project_name = myboard
trello_board_name = My Board
trello_todo_list = To Do
trello_doing_list = Doing
trello_done_list = Done
EOF
  echo "Created template config at $TWRC"
  echo "IMPORTANT: Edit $TWRC with your Trello API credentials"
else
  echo "Config already exists at $TWRC"
fi

echo ""
echo "=== Setup Complete ==="
echo ""
echo "Next steps:"
echo "1. Edit ~/.trellowarrior.conf with your Trello API credentials"
echo "2. Run ./sync.sh pull to sync your board"
echo "3. Use /trello-groom to start grooming tasks"
