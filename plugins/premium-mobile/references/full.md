# Expo Full Orchestrator

Chains all verb skills. Detection-first, gates on approval, resumes cleanly.

## Prerequisites

- Node.js 20+, Expo CLI, EAS CLI, Xcode 26+
- expo-dev-client and expo-module skills installed
- marketing-skills, premium-core, Axiom plugins enabled

## Step 0: Detect Project Type

New app or existing native?

Greenfield -> continue to Step 1
Brownfield -> run /premium-mobile brownfield first, then return here

## Step 1: Product Marketing Context

Check .agents/product-marketing-context.md. If missing, invoke `npx skills use coreyhaines31/marketingskills@product-marketing-context`.

## Step 2: Research

If .premium/research/ is stale, run /premium-mobile research.

## Step 3: Full Detection

Run all 14 areas from references/detection-rules.md. Cache to .premium/detection/status.json.

Present status matrix with plan:
  1. init          -> Expo scaffold, Unistyles, RevenueCat, EAS
  2. configure     -> EAS build profiles, signing, env vars
  3. create        -> Visual strategy, design system, components, paywall UI
  4. growth        -> Full CRO sequence (premium-core)
  5. humanize      -> Anti-AI quality pass (premium-core)
  6. screenshots   -> App Store screenshot capture
  7. audit         -> Final verification

## Steps 4-10

Chain init, configure, create, growth, humanize, screenshots, audit. Each gates on approval, skips completed items.

## Resume Capability

Detection checks actual project state, not progress log. Completed items auto-skip.
