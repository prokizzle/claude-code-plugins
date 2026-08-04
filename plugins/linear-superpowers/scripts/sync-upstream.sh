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

# --- Pre-sync drift guard -------------------------------------------------
# The rsync below runs with --delete, so anything in the plugin root that is
# neither upstream nor mirrored under overlay/root/ is destroyed. Before doing
# that, verify every overlay-managed path still matches its shipped copy. A
# mismatch means someone edited the shipped file directly and the sync is about
# to silently revert their work — stop instead.
DRIFT=0
while IFS= read -r rel; do
  shipped="${PLUGIN_ROOT}/${rel}"
  canonical="${OVERLAY_ROOT}/${rel}"
  if [ ! -e "$shipped" ]; then
    # Not drift. This is the documented workflow: a file is authored under
    # overlay/root/ first, and the overlay rsync below creates the shipped copy.
    # Nothing can be lost, so say so and carry on.
    echo "note: ${rel} is overlay-only; the sync will create the shipped copy" >&2
  elif ! cmp -s "$shipped" "$canonical"; then
    echo "drift: ${rel} differs from overlay/root (shipped copy was edited directly)" >&2
    DRIFT=1
  fi
done < <(cd "$OVERLAY_ROOT" && find . -type f | sed 's|^\./||')

if [ "$DRIFT" -ne 0 ]; then
  cat >&2 <<'MSG'

Refusing to sync: shipped files have diverged from overlay/root/.
overlay/root/ is the canonical source — the sync would overwrite the shipped
copies and lose the edits listed above.

Resolve by copying each shipped file over its overlay counterpart (if the
shipped edit is the one you want to keep), then re-run. Set SKIP_DRIFT_CHECK=1
to override deliberately.
MSG
  [ "${SKIP_DRIFT_CHECK:-0}" = "1" ] || exit 1
  echo "SKIP_DRIFT_CHECK=1 set — continuing despite drift." >&2
fi
# --------------------------------------------------------------------------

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