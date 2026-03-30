---
name: validate-plugin
description: Use when checking plugin health — validates plugin.json fields, marketplace.json registration, SKILL.md frontmatter, and submodule status across all plugins
---

# Validate Plugin

Run all validation checks from CLAUDE.md in one shot.

## Checks

### 1. Marketplace Registration
Every plugin directory must have a matching entry in `.claude-plugin/marketplace.json`.

```bash
# Get all plugin directories
for dir in plugins/*/; do
  name=$(basename "$dir")
  # Check if registered in marketplace.json
  if ! grep -q "\"$name\"" .claude-plugin/marketplace.json; then
    echo "FAIL: $name not registered in marketplace.json"
  fi
done
```

### 2. Plugin.json Required Fields
Every plugin must have `.claude-plugin/plugin.json` with: name, description, version, author.

```bash
for pj in plugins/*/.claude-plugin/plugin.json; do
  plugin=$(echo "$pj" | cut -d/ -f2)
  for field in name description version; do
    if ! grep -q "\"$field\"" "$pj"; then
      echo "FAIL: $plugin missing '$field' in plugin.json"
    fi
  done
done
```

### 3. SKILL.md Frontmatter
Every SKILL.md must have only `name` and `description` fields. Description must start with "Use when".

```bash
for skill in $(command find plugins -name "SKILL.md"); do
  # Check frontmatter exists
  if ! head -1 "$skill" | grep -q "^---"; then
    echo "FAIL: $skill missing frontmatter"
    continue
  fi
  # Check description starts with "Use when"
  desc=$(sed -n '/^---$/,/^---$/p' "$skill" | grep "^description:" | sed 's/^description: *//')
  if [ -n "$desc" ] && ! echo "$desc" | grep -q "^Use when"; then
    echo "WARN: $skill description doesn't start with 'Use when': $desc"
  fi
done
```

### 4. Submodule Status
```bash
git submodule status
```

Report results. Fix any issues found.
