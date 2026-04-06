# vibe-check-mcp Integration Reference

## Overview

vibe-check-mcp is an optional signal layer MCP server that provides architecture drift detection, complexity growth monitoring, and structural quality signals. Integration is graceful—the system logs and continues if vibe-check-mcp is unavailable.

## Availability Check

Before using vibe-check signals, verify the MCP server is available:

```typescript
const vibeCheckAvailable = await checkMcpAvailability('vibe-check');
if (!vibeCheckAvailable) {
  logger.info('vibe-check-mcp unavailable; using native detection only');
  // Continue with native detection
}
```

## Installation

The vibe-check-mcp server must be installed and running as a companion service. Check its documentation for setup and configuration.

## Signals Consumed

vibe-check-mcp provides three signal types:

1. **Architecture Drift** — Files/modules violating established patterns
2. **Complexity Growth** — Modules crossing complexity thresholds
3. **Structural Quality** — Code structure assessment metrics

## Signal Merging Strategy

When vibe-check signals are available, merge them with native detection results:

1. **Collect signals** from both native detection and vibe-check-mcp
2. **Deduplicate** using file path + signal type as the key
3. **Merge metadata** — combine counts, timestamps, and context
4. **Store in thinking-graph** as detection nodes with signal provenance
5. **Graceful fallback** — if vibe-check fails mid-process, continue with native signals

### Merging Logic

```
For each vibe-check signal:
  If native detection already has this signal:
    Merge counts and timestamps
    Mark as "confirmed" (signal from two sources)
  Else:
    Add as "vibe-check-only" signal

For each native signal not covered by vibe-check:
  Mark as "native-only"
```

## Integration Points

- **thinking-graph nodes** — Add provenance field: `provenance: ["native" | "vibe-check" | "merged"]`
- **Signal logging** — Log source and confidence for each signal
- **Error handling** — Timeout vibe-check calls after 5 seconds; fall back to native detection
- **Caching** — Cache vibe-check responses for 1 hour per module
