#!/usr/bin/env bash
#
# firecrawl-agent.sh — Async firecrawl agent wrapper for orchestrator research
#
# Usage:
#   ./scripts/firecrawl-agent.sh --prompt "Find design system patterns for meditation apps"
#   ./scripts/firecrawl-agent.sh --prompt "..." --schema schema.json --model spark-1-mini
#   ./scripts/firecrawl-agent.sh --prompt "..." --max-credits 200 --timeout 300
#   ./scripts/firecrawl-agent.sh --status <agent-id>
#
# Environment:
#   FIRECRAWL_API_KEY  — Required. Your firecrawl API key.
#
# Output:
#   JSON to stdout. Progress/status messages to stderr.
#

set -euo pipefail

# ── Defaults ──────────────────────────────────────────────────────────────────

API_BASE="https://api.firecrawl.dev/v2"
MODEL="spark-1-mini"
MAX_CREDITS=100
POLL_INTERVAL=5
TIMEOUT=600  # 10 minutes
PROMPT=""
SCHEMA_FILE=""
AGENT_ID=""
OUTPUT_FILE=""

# ── Parse args ────────────────────────────────────────────────────────────────

usage() {
  cat >&2 <<'EOF'
Usage: firecrawl-agent.sh [OPTIONS]

Create and poll a firecrawl agent job:
  --prompt TEXT        Research prompt (required unless --status)
  --schema FILE        JSON schema file for structured output
  --model MODEL        Agent model (default: spark-1-mini)
  --max-credits N      Max credits to spend (default: 100)
  --timeout SECS       Max wait time in seconds (default: 600)
  --output FILE        Write result JSON to file instead of stdout

Check existing job:
  --status AGENT_ID    Poll an existing agent job by ID

Environment:
  FIRECRAWL_API_KEY    Required API key
EOF
  exit 1
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --prompt)      PROMPT="$2"; shift 2 ;;
    --schema)      SCHEMA_FILE="$2"; shift 2 ;;
    --model)       MODEL="$2"; shift 2 ;;
    --max-credits) MAX_CREDITS="$2"; shift 2 ;;
    --timeout)     TIMEOUT="$2"; shift 2 ;;
    --output)      OUTPUT_FILE="$2"; shift 2 ;;
    --status)      AGENT_ID="$2"; shift 2 ;;
    --help|-h)     usage ;;
    *)             echo "Unknown option: $1" >&2; usage ;;
  esac
done

# ── Validate ──────────────────────────────────────────────────────────────────

if [[ -z "${FIRECRAWL_API_KEY:-}" ]]; then
  echo "Error: FIRECRAWL_API_KEY not set" >&2
  exit 1
fi

if [[ -z "$AGENT_ID" && -z "$PROMPT" ]]; then
  echo "Error: --prompt or --status required" >&2
  usage
fi

if ! command -v jq &>/dev/null; then
  echo "Error: jq is required (brew install jq)" >&2
  exit 1
fi

# ── Create agent job ──────────────────────────────────────────────────────────

create_agent() {
  local body
  body=$(jq -n \
    --arg prompt "$PROMPT" \
    --arg model "$MODEL" \
    --argjson maxCredits "$MAX_CREDITS" \
    '{prompt: $prompt, model: $model, maxCredits: $maxCredits}')

  # Merge schema if provided
  if [[ -n "$SCHEMA_FILE" ]]; then
    if [[ ! -f "$SCHEMA_FILE" ]]; then
      echo "Error: Schema file not found: $SCHEMA_FILE" >&2
      exit 1
    fi
    local schema
    schema=$(cat "$SCHEMA_FILE")
    body=$(echo "$body" | jq --argjson schema "$schema" '. + {schema: $schema}')
  fi

  local response
  response=$(curl -sS -X POST "${API_BASE}/agent" \
    -H "Authorization: Bearer ${FIRECRAWL_API_KEY}" \
    -H "Content-Type: application/json" \
    -d "$body")

  # Extract agent ID from response
  local id
  id=$(echo "$response" | jq -r '.id // .agentId // empty')

  if [[ -z "$id" ]]; then
    echo "Error: Failed to create agent job" >&2
    echo "$response" | jq . >&2 2>/dev/null || echo "$response" >&2
    exit 1
  fi

  echo "$id"
}

# ── Poll for completion ──────────────────────────────────────────────────────

poll_agent() {
  local id="$1"
  local elapsed=0

  echo "Polling agent $id (timeout: ${TIMEOUT}s)..." >&2

  while [[ $elapsed -lt $TIMEOUT ]]; do
    local response
    response=$(curl -sS -X GET "${API_BASE}/agent/${id}" \
      -H "Authorization: Bearer ${FIRECRAWL_API_KEY}")

    local status
    status=$(echo "$response" | jq -r '.status // "unknown"')

    case "$status" in
      done|completed)
        echo "Agent completed." >&2
        output_result "$response"
        return 0
        ;;
      failed|error)
        echo "Agent failed:" >&2
        echo "$response" | jq . >&2
        return 1
        ;;
      *)
        # Show progress
        local step
        step=$(echo "$response" | jq -r '.currentStep // .step // empty')
        if [[ -n "$step" ]]; then
          echo "  [${elapsed}s] Status: $status — $step" >&2
        else
          echo "  [${elapsed}s] Status: $status" >&2
        fi
        ;;
    esac

    sleep "$POLL_INTERVAL"
    elapsed=$((elapsed + POLL_INTERVAL))
  done

  echo "Error: Timed out after ${TIMEOUT}s. Agent ID: $id" >&2
  echo "Re-check with: $0 --status $id" >&2
  return 1
}

# ── Output result ─────────────────────────────────────────────────────────────

output_result() {
  local response="$1"

  # Extract the data payload (structured result)
  local result
  result=$(echo "$response" | jq '.data // .result // .')

  if [[ -n "$OUTPUT_FILE" ]]; then
    echo "$result" | jq . > "$OUTPUT_FILE"
    echo "Result written to $OUTPUT_FILE" >&2
  else
    echo "$result" | jq .
  fi
}

# ── Main ──────────────────────────────────────────────────────────────────────

if [[ -n "$AGENT_ID" ]]; then
  # Just poll an existing job
  poll_agent "$AGENT_ID"
else
  # Create and poll
  echo "Creating firecrawl agent..." >&2
  echo "  Prompt: ${PROMPT:0:100}..." >&2
  echo "  Model: $MODEL" >&2
  echo "  Max credits: $MAX_CREDITS" >&2
  [[ -n "$SCHEMA_FILE" ]] && echo "  Schema: $SCHEMA_FILE" >&2

  AGENT_ID=$(create_agent)
  echo "  Agent ID: $AGENT_ID" >&2
  echo "" >&2

  poll_agent "$AGENT_ID"
fi
