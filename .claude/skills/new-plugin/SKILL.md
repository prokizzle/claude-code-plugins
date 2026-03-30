---
name: new-plugin
description: Use when creating a new plugin — scaffolds plugin.json, SKILL.md, and registers in marketplace.json
---

# New Plugin

Scaffold a new plugin with all required files and register it in the marketplace.

## Arguments

Takes the plugin name as argument: `/new-plugin my-plugin-name`

If no name provided, ask the user.

## Steps

### 1. Create plugin directory structure

```
plugins/<name>/
├── .claude-plugin/
│   └── plugin.json
├── skills/
│   └── <name>/
│       └── SKILL.md
└── references/         (create empty, skills will add files here)
```

### 2. Generate plugin.json

Ask the user for:
- **Description** (1-2 sentences)
- **Keywords** (comma-separated)
- **MCP servers?** (if yes, ask for server details)

```json
{
  "name": "<name>",
  "description": "<user-provided>",
  "version": "1.0.0",
  "author": {
    "name": "feeling-mindful",
    "url": "https://github.com/feeling-mindful"
  },
  "homepage": "https://github.com/feeling-mindful/feeling-mindful-plugins",
  "repository": "https://github.com/feeling-mindful/feeling-mindful-plugins",
  "keywords": [<user-provided>],
  "license": "MIT"
}
```

If MCP servers were specified, add `mcpServers` object.

### 3. Generate SKILL.md

Ask the user:
- **What does this skill do?** (becomes description, must start with "Use when")
- **Is it a router?** (if yes, scaffold sub-command table)

Frontmatter must only have `name` and `description`.

### 4. Register in marketplace.json

Add entry to `.claude-plugin/marketplace.json` plugins array:

```json
{
  "name": "<name>",
  "path": "plugins/<name>"
}
```

### 5. Verify

Run `/validate-plugin` to confirm everything is correct.

### 6. Commit

```bash
git add plugins/<name>/ .claude-plugin/marketplace.json
git commit -m "feat: add <name> plugin"
```
