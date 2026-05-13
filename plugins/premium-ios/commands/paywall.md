---
description: Set up StoreKit 2 subscriptions end-to-end — pricing strategy, App Store Connect configuration via API, paywall UI, and screenshot capture.
---

# Paywall Setup

Invoke the **paywall** skill with these arguments: $ARGUMENTS

The skill chains: pricing strategy → App Store Connect subscription groups/products via API → StoreKit 2 paywall code → fastlane screenshot capture.

Pass your app's bundle ID or product identifier as the argument, or run without args to be guided through the setup interactively.
