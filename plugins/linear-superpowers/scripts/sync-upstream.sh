#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")" && pwd)"
PLUGIN_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
OVERLAY_DIR="${PLUGIN_ROOT}/overlay"
OVERLAY_ROOT="${OVERLAY_DIR}/root"
UPSTREAM_URL="${UPSTREAM_URL:-https://github.com/obra/superpowers.git}"
DEFAULT_REF="main"

if [ -f "${OVERLAY_DIR}/UPSTREAM-REF.txt" ]; then
  DEFAULT_REF="$(tr -d '[:space:]' < "${OVERLAY_DIR}/UPSTREAM-REF.txt")"
fi

UPSTREAM_REF="${1:-$DEFAULT_REF}"
TMP_DIR="$(mktemp -d)"
cleanup() {
  rm -rf "$TMP_DIR"
}
trap cleanup EXIT

if [ -n "${UPSTREAM_SOURCE:-}" ]; then
  UPSTREAM_CHECKOUT="${UPSTREAM_SOURCE}"
else
  git clone --depth 1 --branch "$UPSTREAM_REF" "$UPSTREAM_URL" "$TMP_DIR/upstream" >/dev/null 2>&1
  UPSTREAM_CHECKOUT="$TMP_DIR/upstream"
fi

rsync -a --delete \
  --exclude='.git/' \
  --exclude='overlay/' \
  --exclude='scripts/sync-upstream.sh' \
  "$UPSTREAM_CHECKOUT/" "$PLUGIN_ROOT/"

PLUGIN_ROOT="$PLUGIN_ROOT" python3 - <<'PY'
from pathlib import Path
import re
import os

root = Path(os.environ["PLUGIN_ROOT"])
text_exts = {
    ".md", ".json", ".js", ".cjs", ".sh", ".py", ".html", ".toml", ".txt"
}
pattern = re.compile(r'(?<![A-Za-z0-9-])superpowers:')
literal_replacements = {
    'superpowers@superpowers-dev': 'linear-superpowers@linear-superpowers',
    'superpowers plugin directory': 'linear-superpowers plugin directory',
    '/path/to/superpowers': '/path/to/linear-superpowers',
    'from the superpowers directory': 'from the linear-superpowers directory',
    'FROM the superpowers directory': 'FROM the linear-superpowers directory',
}

for path in root.rglob('*'):
    if not path.is_file():
        continue
    if 'overlay' in path.parts or path.name == 'sync-upstream.sh':
        continue
    if path.suffix.lower() not in text_exts and path.name not in {'GEMINI.md', 'LICENSE'}:
        continue
    try:
        original = path.read_text()
    except Exception:
        continue
    updated = pattern.sub('linear-superpowers:', original)
    for old, new in literal_replacements.items():
        updated = updated.replace(old, new)
    if updated != original:
        path.write_text(updated)
PY

if [ -d "$OVERLAY_ROOT" ]; then
  rsync -a "$OVERLAY_ROOT/" "$PLUGIN_ROOT/"
fi

echo "Synced linear-superpowers from obra/superpowers@${UPSTREAM_REF}"