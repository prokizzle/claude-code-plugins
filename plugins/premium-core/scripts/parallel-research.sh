#!/usr/bin/env bash
#
# parallel-research.sh — parallel-cli research wrapper for orchestrator research
#
# Wraps `parallel-cli research run` so the orchestrator skills get a single,
# consistent entry point. Optionally injects a JSON schema file into the prompt
# as an output-shape hint, and writes results to a named location.
#
# Usage:
#   ./scripts/parallel-research.sh --prompt "Find design system patterns for meditation apps"
#   ./scripts/parallel-research.sh --prompt "..." --schema scripts/schemas/design-system-research.json
#   ./scripts/parallel-research.sh --prompt "..." --output .premium/research/design-inspiration --processor pro
#
# Environment:
#   PARALLEL_API_KEY  — Optional. Auth via this or `parallel-cli login` (device OAuth).
#
# Output:
#   parallel-cli writes the run to the chosen location (default ./parallel-research/<run_id>).
#   With --output, results are written to <output>.json (plus <output>.md via --text).
#   Progress/status messages go to stderr.
#

set -euo pipefail

# ── Defaults ──────────────────────────────────────────────────────────────────

PROMPT=""
SCHEMA_FILE=""
OUTPUT=""
PROCESSOR=""

# ── Parse args ────────────────────────────────────────────────────────────────

usage() {
  cat >&2 <<'EOF'
Usage: parallel-research.sh [OPTIONS]

Run a parallel-cli research job:
  --prompt TEXT        Research prompt / objective (required)
  --schema FILE        JSON schema file — injected into the prompt as an
                       output-shape hint ("Return data matching this JSON shape: ...")
  --output NAME        Output name passed to `parallel-cli research run -o`
                       (e.g. .premium/research/competitors → writes .json/.md)
  --processor NAME     parallel-cli processor (e.g. pro, ultra). Default: pro-fast

Environment:
  PARALLEL_API_KEY     Optional. Or authenticate with `parallel-cli login`.
EOF
  exit 1
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --prompt)    PROMPT="$2"; shift 2 ;;
    --schema)    SCHEMA_FILE="$2"; shift 2 ;;
    --output)    OUTPUT="$2"; shift 2 ;;
    --processor) PROCESSOR="$2"; shift 2 ;;
    --help|-h)   usage ;;
    *)           echo "Unknown option: $1" >&2; usage ;;
  esac
done

# ── Validate ──────────────────────────────────────────────────────────────────

if [[ -z "$PROMPT" ]]; then
  echo "Error: --prompt is required" >&2
  usage
fi

if ! command -v parallel-cli &>/dev/null; then
  echo "Error: parallel-cli is required. Install: npm i -g parallel-cli (or pipx install parallel-cli)" >&2
  echo "Then authenticate: parallel-cli login (or set PARALLEL_API_KEY)" >&2
  exit 1
fi

if ! command -v jq &>/dev/null; then
  echo "Error: jq is required (brew install jq)" >&2
  exit 1
fi

# ── Build prompt (inject schema as output-shape hint) ─────────────────────────

full_prompt="$PROMPT"

if [[ -n "$SCHEMA_FILE" ]]; then
  if [[ ! -f "$SCHEMA_FILE" ]]; then
    echo "Error: Schema file not found: $SCHEMA_FILE" >&2
    exit 1
  fi
  # Validate + compact the schema, then append as a shape hint.
  schema_json=$(jq -c . "$SCHEMA_FILE")
  full_prompt="${PROMPT}

Return data matching this JSON shape: ${schema_json}"
fi

# ── Assemble parallel-cli args ────────────────────────────────────────────────

args=(research run "$full_prompt")

if [[ -n "$OUTPUT" ]]; then
  args+=(-o "$OUTPUT")
fi

if [[ -n "$PROCESSOR" ]]; then
  args+=(--processor "$PROCESSOR")
fi

# ── Run ───────────────────────────────────────────────────────────────────────

echo "Running parallel-cli research..." >&2
echo "  Prompt: ${PROMPT:0:100}..." >&2
[[ -n "$SCHEMA_FILE" ]] && echo "  Schema: $SCHEMA_FILE (output-shape hint)" >&2
[[ -n "$OUTPUT" ]]      && echo "  Output: $OUTPUT" >&2
[[ -n "$PROCESSOR" ]]   && echo "  Processor: $PROCESSOR" >&2
echo "" >&2

exec parallel-cli "${args[@]}"
