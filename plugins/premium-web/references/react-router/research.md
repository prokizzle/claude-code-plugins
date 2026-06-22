# React Router v7 Research

Platform-specific research that wraps `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (research mode) with React Router app context.

Use this after `npx skills use feeling-mindful/feeling-mindful-plugins@premium-web` (explore mode) has already selected React Router, or when the user already knows they want the React Router path.

## Step 1: Gather app context

Ask if not already known:
1. Product name
2. Product category
3. Description
4. Competitor URLs or app names
5. Existing backend preference or constraints

Also inspect the project for:
- React Router version
- Vite usage
- existing backend SDKs
- current analytics/monitoring packages

## Step 2: Version verification

Use docs providers to verify current stable versions for:
- React Router
- React
- Tailwind CSS v4
- DaisyUI 5
- TanStack Query/Table/Form/Virtual as applicable
- backend SDKs in use

## Step 3: Delegate to core research

Invoke `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (research mode) with augmented context focused on:
- competitor stack patterns
- workflow-heavy UI patterns
- pricing and onboarding patterns
- performance expectations for authenticated web apps

## Step 4: Post-process for framework fit

Summarize:
- whether React Router v7 is the best fit
- whether Query-only or deeper TanStack adoption is justified
- which backend owner best matches the product
- which observability baseline the product needs