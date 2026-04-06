# Factory Droids Integration

The anti-AI auditor supports optional Factory Droids integration as a signal layer for code quality detection. Factory Droids are LLM-driven auditing tools that analyze code patterns, architecture, and quality metrics beyond traditional linting.

## Availability Check

Before invoking Factory Droids, check if the CLI is installed and available:

```bash
#!/bin/bash
which factory-droids > /dev/null 2>&1
if [ $? -eq 0 ]; then
  echo "Factory Droids available"
  FACTORY_DROIDS_AVAILABLE=true
else
  echo "Factory Droids not installed"
  FACTORY_DROIDS_AVAILABLE=false
fi
```

If `FACTORY_DROIDS_AVAILABLE=false`, skip Droid integration and use only native detection.

## Category-Specific Audit Prompts

Factory Droids accept custom prompts via `--prompt` flag. Use these category-specific prompts to generate findings:

### Code Structure
```
Analyze the code structure for clarity, organization, and adherence to design principles. Look for:
- Excessive nesting or callback hell
- God functions or classes with too many responsibilities
- Poor separation of concerns
- Inconsistent naming conventions
- Missing or unclear documentation
```

### Error Handling
```
Review error handling patterns in this code. Identify:
- Missing try/catch or error boundary blocks
- Unhandled promise rejections
- Silent failures or ignored errors
- Insufficient error context or logging
- Error messages that don't help debugging
```

### Architecture
```
Evaluate the architectural decisions in this code. Look for:
- Tight coupling between components or layers
- Circular dependencies
- Missing abstraction layers
- Inconsistent patterns across the codebase
- Anti-patterns like service locator or global state
```

### Testing Quality
```
Assess the testing approach for this code. Identify:
- Missing unit or integration tests
- Tests that don't cover critical paths
- Brittle tests that fail on unrelated changes
- Mock or stub abuse
- Incomplete test coverage for edge cases
```

### Security
```
Review this code for security risks. Look for:
- Hardcoded credentials or secrets
- Input validation gaps
- SQL injection or XSS vulnerabilities
- Missing authentication or authorization checks
- Insecure data handling or transmission
```

### Performance
```
Analyze code performance. Identify:
- N+1 query patterns
- Unnecessary loops or recursion
- Memory leaks or unbounded allocations
- Missing caching or optimization opportunities
- Blocking operations in async contexts
```

### Complexity & Coverage
```
Assess code complexity and test coverage. Look for:
- Cyclomatic complexity exceeding 10
- Cognitive complexity from deep nesting
- Low or uneven test coverage
- Code duplication that could be refactored
- Complex conditional logic that needs simplification
```

## JSON Output Parsing

Factory Droids output findings in JSON format. Parse the output to extract findings:

```json
{
  "findings": [
    {
      "category": "code-structure",
      "severity": "high",
      "line": 42,
      "message": "Function handleUserAuth exceeds 150 lines and does too much",
      "suggestion": "Split into smaller functions: validateInput, authenticate, handleSession"
    },
    {
      "category": "error-handling",
      "severity": "medium",
      "line": 89,
      "message": "Promise rejection not handled",
      "suggestion": "Add .catch() or try/await to handle potential rejection"
    }
  ],
  "summary": "Found 7 findings across 3 categories"
}
```

Extract findings and map each to the corresponding category bucket in the auditor's output.

## Deduplication Logic

When Factory Droids findings overlap with native detection, deduplicate:

1. **By line number and severity**: If both Factory and native detection report the same issue at the same line with the same severity, keep the more detailed finding (usually Factory Droids).
2. **By category**: Some findings map across categories (e.g., a security issue in error handling). Prefer the more specific category from Factory Droids.
3. **By message similarity**: If messages differ slightly but describe the same issue, merge them and note both sources.

Example deduplication:
- Native detection: "Missing error handler at line 42"
- Factory Droids: "Promise rejection not handled at line 42 in handleAuth()"
- Result: Keep Factory Droids finding (more specific)

## Custom Droid Definition

Users can define custom Droids for project-specific auditing. Factory Droids use YAML configuration:

```yaml
# .factory-droids/custom-auditor.droid.yaml
name: custom-auditor
version: "1.0"
description: "Project-specific code auditing"

rules:
  - name: "api-response-format"
    pattern: "function.*response.*{"
    severity: "medium"
    message: "Ensure all API responses follow standard envelope format"
    suggestion: "Use { status, data, error, metadata } response shape"

  - name: "hardcoded-config"
    pattern: "(?i)(api_key|secret|password)\\s*=\\s*['\"]"
    severity: "critical"
    message: "Hardcoded credentials detected"
    suggestion: "Use environment variables or secure config management"

categories:
  - "code-structure"
  - "security"
  - "api-design"
```

Place custom Droids in `.factory-droids/` at the project root. Factory Droids CLI will discover and execute them.

## Integration Example

```javascript
async function runFactoryDroidsAudit(filePath, category) {
  const { execSync } = require('child_process');

  const prompt = getCategoryPrompt(category);
  const cmd = `factory-droids exec --file="${filePath}" --prompt="${prompt}" --output=json`;

  try {
    const output = execSync(cmd, { encoding: 'utf-8' });
    const findings = JSON.parse(output);
    return deduplicateWithNativeDetection(findings);
  } catch (error) {
    console.error('Factory Droids execution failed:', error);
    return []; // Fall back to native detection only
  }
}
```

If Factory Droids is unavailable or execution fails, the auditor gracefully falls back to native detection without errors.
