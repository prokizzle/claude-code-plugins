# Cross-Platform Test Infrastructure

Sets up test frameworks, CI pipelines, and coverage measurement across all detected platforms.

## Step 1: Detect Platforms

Scan the project root for these signals to identify which platforms are present:

| Signal | Platform |
|--------|----------|
| `*.xcodeproj` or `Package.swift` | iOS / Swift |
| `build.gradle.kts` or `settings.gradle.kts` | Android |
| `package.json` with `next`, `astro`, `vite`, or `react` dep | Web |

Multiple platforms may be detected (e.g., monorepo with `ios/`, `android/`, `web/` directories). Assess all detected platforms.

## Step 2: Per-Platform Status Check

For each detected platform, evaluate the following signals:

| Check | iOS Signal | Android Signal | Web Signal |
|-------|-----------|---------------|------------|
| Unit framework | Swift Testing (`@Test`) or XCTest targets in scheme | JUnit 5 (`junit-jupiter`) or Kotest in `dependencies {}` block | `vitest.config.ts` present, or `vitest` in `devDependencies` |
| UI framework | XCUITest target in scheme or Swift Testing UI tests | `ComposeTestRule` usage in `androidTest/` sources | `playwright.config.ts` present, or `@playwright/test` in `devDependencies` |
| CI pipeline | GitHub Actions workflow with `xcodebuild test` or Xcode Cloud trigger | GitHub Actions workflow with `./gradlew test` step | GitHub Actions workflow with `npm test` or Vercel deployment checks |
| Coverage tool | Xcode code coverage enabled in scheme (Edit Scheme → Test → Code Coverage) | JaCoCo plugin in `build.gradle.kts` (`jacoco` plugin applied) | Vitest coverage provider configured (`@vitest/coverage-v8` or `@vitest/coverage-istanbul`) |
| Coverage threshold | ≥80% configured in scheme or CI failure condition | ≥80% in JaCoCo `violationRules` | ≥80% in `coverage.thresholds` in `vitest.config.ts` |

Classify each cell as:
- ✗ missing — no evidence found
- ⚠ partial — present but incomplete or unconfigured
- ✓ configured — fully set up and enforced

## Step 3: Present Unified Status Matrix

Display a consolidated matrix before taking action:

```
Platform   Unit Tests   UI Tests   CI Pipeline   Coverage Tool   Threshold
─────────────────────────────────────────────────────────────────────────
iOS        ✓            ⚠          ✗             ✓               ✗
Android    ✓            ✓          ✓             ⚠               ✗
Web        ✗            ✗          ✓             ✗               ✗
```

Summarize total gaps: "Found 7 gaps across 3 platforms. Recommend fixing all before enabling PR gates."

## Step 4: Generate Fix Plan

For each ✗ or ⚠ gap, delegate to the appropriate skill. Present the plan to the user before executing:

### iOS Gaps

| Gap | Skill to Invoke | Action |
|-----|----------------|--------|
| Missing unit test framework | `npx skills use CharlesWiltgen/Axiom@axiom-ios-testing` or `npx skills use CharlesWiltgen/Axiom@axiom-swift-testing` | Add Swift Testing targets and example tests |
| Missing UI tests | `npx skills use CharlesWiltgen/Axiom@axiom-xctest-automation` | Add XCUITest target and baseline flow test |
| Coverage not enabled | `npx skills use CharlesWiltgen/Axiom@axiom-ios-testing` | Enable code coverage in scheme, set threshold |
| CI not configured | (inline below) | Add GitHub Actions workflow step |

### Android Gaps

| Gap | Skill to Invoke | Action |
|-----|----------------|--------|
| Missing unit test framework | `kotlin-testing` | Add JUnit 5 dependencies and example tests |
| Missing UI tests | `e2e-testing` (Android/Compose context) | Add `ComposeTestRule` baseline test |
| Coverage tool missing | `kotlin-testing` | Apply JaCoCo plugin, configure report task |
| Threshold not enforced | `kotlin-testing` | Add `violationRules` to JaCoCo config |

### Web Gaps

| Gap | Skill to Invoke | Action |
|-----|----------------|--------|
| Missing unit test framework | `vitest-testing-patterns` | Add Vitest config and example test |
| Missing E2E tests | `e2e-testing` (Playwright context) | Add Playwright config and baseline test |
| Coverage tool missing | `vitest-testing-patterns` | Add `@vitest/coverage-v8`, configure thresholds |
| CI not configured | (inline below) | Add GitHub Actions workflow step |

## Step 5: Unified CI Workflow

Recommend a single GitHub Actions workflow using a matrix strategy so all platforms run in parallel and all must pass before merging.

Create `.github/workflows/test.yml`:

```yaml
name: Tests

on:
  pull_request:
    branches: [main]
  push:
    branches: [main]

jobs:
  test:
    name: Test (${{ matrix.platform }})
    runs-on: ${{ matrix.runner }}
    strategy:
      fail-fast: false
      matrix:
        include:
          - platform: ios
            runner: macos-15
          - platform: android
            runner: ubuntu-latest
          - platform: web
            runner: ubuntu-latest

    steps:
      - uses: actions/checkout@v4

      # iOS
      - name: Run iOS tests
        if: matrix.platform == 'ios'
        run: |
          xcodebuild test \
            -project YourApp.xcodeproj \
            -scheme YourAppScheme \
            -destination 'platform=iOS Simulator,name=iPhone 16,OS=latest' \
            -enableCodeCoverage YES \
            | xcbeautify
        working-directory: ios/

      # Android
      - name: Set up JDK
        if: matrix.platform == 'android'
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: 17

      - name: Run Android tests
        if: matrix.platform == 'android'
        run: ./gradlew test jacocoTestReport
        working-directory: android/

      - name: Upload Android coverage
        if: matrix.platform == 'android'
        uses: actions/upload-artifact@v4
        with:
          name: android-coverage
          path: android/app/build/reports/jacoco/

      # Web
      - name: Set up Node
        if: matrix.platform == 'web'
        uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
          cache-dependency-path: web/package-lock.json

      - name: Install dependencies
        if: matrix.platform == 'web'
        run: npm ci
        working-directory: web/

      - name: Run Web unit tests with coverage
        if: matrix.platform == 'web'
        run: npm run test:coverage
        working-directory: web/

      - name: Run Playwright E2E tests
        if: matrix.platform == 'web'
        run: npx playwright test
        working-directory: web/

      - name: Upload Web coverage
        if: matrix.platform == 'web'
        uses: actions/upload-artifact@v4
        with:
          name: web-coverage
          path: web/coverage/
```

### Key Notes

- Replace `YourApp.xcodeproj` and `YourAppScheme` with actual values from the iOS project.
- Replace `ios/`, `android/`, `web/` with actual directory names in the monorepo.
- Add `xcbeautify` to the macOS runner via `brew install xcbeautify` if not pre-installed.
- `fail-fast: false` ensures all platforms report results even if one fails early.
- PR status checks should require all three matrix jobs to pass before merge is allowed (configure in GitHub repo → Settings → Branch protection rules).
