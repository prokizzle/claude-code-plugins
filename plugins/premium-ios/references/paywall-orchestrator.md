# Paywall & Subscription Orchestrator

End-to-end workflow: pricing strategy, App Store Connect subscription setup, StoreKit paywall code, and screenshot capture/upload. Each phase chains into the next.

## Prerequisites

Before starting, verify:

- `APP_STORE_CONNECT_API_KEY_KEY_ID` — your ASC API key ID
- `APP_STORE_CONNECT_API_KEY_ISSUER_ID` — your ASC issuer ID
- `APP_STORE_CONNECT_API_KEY_KEY_FILEPATH` — path to `.p8` private key file
- `openssl` and `curl` installed (standard on macOS)
- fastlane installed (`fastlane --version`) — for screenshot capture/upload
- **marketing-skills plugin enabled** — for pricing-strategy and paywall-upgrade-cro skills
- **premium-core plugin enabled** — for Context7 ASC API docs

If env vars are missing, stop and provide setup instructions:

```
To configure App Store Connect API access:

1. Go to App Store Connect > Users and Access > Integrations > App Store Connect API
2. Generate a new key with "Admin" or "App Manager" role
3. Download the .p8 file (only downloadable once)
4. Set these environment variables:

   export APP_STORE_CONNECT_API_KEY_KEY_ID="XXXXXXXXXX"
   export APP_STORE_CONNECT_API_KEY_ISSUER_ID="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
   export APP_STORE_CONNECT_API_KEY_KEY_FILEPATH="~/.appstoreconnect/private_keys/AuthKey_XXXXXXXXXX.p8"
```

## ASC API Helper

All API calls use this JWT helper. Generate a token, then use it for requests:

```bash
# Generate JWT (valid 20 minutes)
ASC_KEY_ID="$APP_STORE_CONNECT_API_KEY_KEY_ID"
ASC_ISSUER="$APP_STORE_CONNECT_API_KEY_ISSUER_ID"
ASC_KEY_FILE="$APP_STORE_CONNECT_API_KEY_KEY_FILEPATH"

# Expand ~ in key file path
ASC_KEY_FILE="${ASC_KEY_FILE/#\~/$HOME}"

HEADER=$(printf '{"alg":"ES256","kid":"%s","typ":"JWT"}' "$ASC_KEY_ID" | openssl base64 -e -A | tr '+/' '-_' | tr -d '=')
NOW=$(date +%s)
EXP=$((NOW + 1200))
PAYLOAD=$(printf '{"iss":"%s","iat":%d,"exp":%d,"aud":"appstoreconnect-v1"}' "$ASC_ISSUER" "$NOW" "$EXP" | openssl base64 -e -A | tr '+/' '-_' | tr -d '=')
SIGNATURE=$(printf '%s.%s' "$HEADER" "$PAYLOAD" | openssl dgst -sha256 -sign "$ASC_KEY_FILE" | openssl base64 -e -A | tr '+/' '-_' | tr -d '=')
ASC_TOKEN="${HEADER}.${PAYLOAD}.${SIGNATURE}"
```

Then use for all API calls:

```bash
asc_api() {
  local method="$1" endpoint="$2" body="$3"
  curl -s -X "$method" \
    "https://api.appstoreconnect.apple.com${endpoint}" \
    -H "Authorization: Bearer $ASC_TOKEN" \
    -H "Content-Type: application/json" \
    ${body:+-d "$body"}
}
```

---

## Phase 1: Pricing Strategy

### 1.1 Product Marketing Context

Check for `.agents/product-marketing-context.md`. If missing, invoke `npx skills use coreyhaines31/marketingskills@product-marketing-context` first. This file provides:
- Target audience and personas
- Competitive landscape and pricing benchmarks
- Value propositions and differentiation
- Brand voice for paywall copy

### 1.2 Pricing Strategy

Invoke `npx skills use coreyhaines31/marketingskills@pricing-strategy` with the product marketing context. Capture decisions for:

| Decision | Example |
|----------|---------|
| **Tier structure** | Good-Better-Best (Free, Pro, Premium) |
| **Value metric** | Per feature gate vs. usage limit |
| **Price points** | $4.99/mo, $39.99/yr, $99.99 lifetime |
| **Subscription periods** | Monthly + Annual (annual = 2 months free) |
| **Introductory offer** | 7-day free trial on monthly |
| **Family sharing** | Yes/No per tier |

### 1.3 Paywall CRO

Invoke `npx skills use coreyhaines31/marketingskills@paywall-upgrade-cro` to define:
- Trigger points (feature gate, usage limit, trial expiration)
- Paywall screen layout and copy
- Social proof elements
- Objection handling from product-marketing-context

### 1.4 Record Decisions

Save pricing decisions to `.premium/pricing-decisions.md`:

```markdown
# Pricing Decisions

## Subscription Group: Premium
- Reference name: {app_name} Premium

## Products
| Product ID | Name | Period | Price | Group Level | Family Sharable |
|---|---|---|---|---|---|
| com.{bundle}.monthly | Monthly | ONE_MONTH | $4.99 | 1 | true |
| com.{bundle}.annual | Annual | ONE_YEAR | $39.99 | 1 | true |
| com.{bundle}.lifetime | Lifetime | (non-renewing) | $99.99 | 2 | false |

## Introductory Offer
- Type: FREE_TRIAL
- Duration: ONE_WEEK
- Periods: 1
- Applies to: monthly, annual

## Localizations
| Locale | Group Name | Monthly Name | Monthly Description | Annual Name | Annual Description |
|---|---|---|---|---|---|
| en-US | Premium | Monthly | ... | Annual | ... |
| es-ES | Premium | Mensual | ... | Anual | ... |
```

Present to user for approval before proceeding to Phase 2.

---

## Phase 2: App Store Connect Setup

### 2.1 Find App ID

```bash
APP_ID=$(asc_api GET "/v1/apps?filter[bundleId]={BUNDLE_ID}&fields[apps]=bundleId" \
  | python3 -c "import sys,json; print(json.load(sys.stdin)['data'][0]['id'])")
echo "App ID: $APP_ID"
```

Replace `{BUNDLE_ID}` with the app's bundle identifier (e.g., `com.example.myapp`).

### 2.2 Create Subscription Group

```bash
GROUP_RESPONSE=$(asc_api POST "/v1/subscriptionGroups" '{
  "data": {
    "type": "subscriptionGroups",
    "attributes": {
      "referenceName": "{GROUP_REFERENCE_NAME}"
    },
    "relationships": {
      "app": {
        "data": {
          "type": "apps",
          "id": "'"$APP_ID"'"
        }
      }
    }
  }
}')

GROUP_ID=$(echo "$GROUP_RESPONSE" | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['id'])")
echo "Subscription Group ID: $GROUP_ID"
```

### 2.3 Create Subscriptions

For each product from Phase 1 pricing decisions:

```bash
SUB_RESPONSE=$(asc_api POST "/v1/subscriptions" '{
  "data": {
    "type": "subscriptions",
    "attributes": {
      "name": "{PRODUCT_NAME}",
      "productId": "{PRODUCT_ID}",
      "subscriptionPeriod": "{PERIOD}",
      "familySharable": {FAMILY_SHARABLE},
      "reviewNote": "{REVIEW_NOTE}",
      "groupLevel": {GROUP_LEVEL},
      "availableInAllTerritories": true
    },
    "relationships": {
      "group": {
        "data": {
          "type": "subscriptionGroups",
          "id": "'"$GROUP_ID"'"
        }
      }
    }
  }
}')

SUB_ID=$(echo "$SUB_RESPONSE" | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['id'])")
echo "Subscription ID ($PRODUCT_ID): $SUB_ID"
```

Valid `subscriptionPeriod` values: `ONE_WEEK`, `ONE_MONTH`, `TWO_MONTHS`, `THREE_MONTHS`, `SIX_MONTHS`, `ONE_YEAR`.

Repeat for each subscription product. Store all IDs for subsequent steps.

### 2.4 Create Subscription Localizations

For each subscription and each locale from the pricing decisions:

```bash
asc_api POST "/v1/subscriptionLocalizations" '{
  "data": {
    "type": "subscriptionLocalizations",
    "attributes": {
      "name": "{LOCALIZED_NAME}",
      "locale": "{LOCALE}",
      "description": "{LOCALIZED_DESCRIPTION}"
    },
    "relationships": {
      "subscription": {
        "data": {
          "type": "subscriptions",
          "id": "'"$SUB_ID"'"
        }
      }
    }
  }
}'
```

### 2.5 Create Subscription Group Localizations

For each locale, localize the subscription group name displayed on the App Store:

```bash
asc_api POST "/v1/subscriptionGroupLocalizations" '{
  "data": {
    "type": "subscriptionGroupLocalizations",
    "attributes": {
      "name": "{LOCALIZED_GROUP_NAME}",
      "locale": "{LOCALE}"
    },
    "relationships": {
      "subscriptionGroup": {
        "data": {
          "type": "subscriptionGroups",
          "id": "'"$GROUP_ID"'"
        }
      }
    }
  }
}'
```

### 2.6 Create Introductory Offers (Optional)

If the pricing decisions include a free trial or introductory price:

```bash
asc_api POST "/v1/subscriptionIntroductoryOffers" '{
  "data": {
    "type": "subscriptionIntroductoryOffers",
    "attributes": {
      "duration": "{DURATION}",
      "numberOfPeriods": {NUM_PERIODS},
      "offerMode": "{OFFER_MODE}",
      "startDate": null,
      "endDate": null
    },
    "relationships": {
      "subscription": {
        "data": {
          "type": "subscriptions",
          "id": "'"$SUB_ID"'"
        }
      },
      "subscriptionPricePoint": {
        "data": {
          "type": "subscriptionPricePoints",
          "id": "{PRICE_POINT_ID}"
        }
      },
      "territory": {
        "data": {
          "type": "territories",
          "id": "USA"
        }
      }
    }
  }
}'
```

Valid `offerMode`: `PAY_AS_YOU_GO`, `PAY_UP_FRONT`, `FREE_TRIAL`.
Valid `duration`: `THREE_DAYS`, `ONE_WEEK`, `TWO_WEEKS`, `ONE_MONTH`, `TWO_MONTHS`, `THREE_MONTHS`, `SIX_MONTHS`, `ONE_YEAR`.

### 2.7 Verify Setup

List the created subscriptions to confirm everything was created:

```bash
asc_api GET "/v1/subscriptionGroups/$GROUP_ID/subscriptions?fields[subscriptions]=name,productId,subscriptionPeriod,groupLevel"
```

Present the response to the user for verification before proceeding.

---

## Phase 3: StoreKit Config & Paywall Code

### 3.1 Create StoreKit Configuration File

Create a `.storekit` configuration file matching the ASC products. This enables local testing without a sandbox account.

Reference `${CLAUDE_PLUGIN_ROOT}/references/storekit-config.md` for the StoreManager pattern.

The `.storekit` file should mirror the products created in Phase 2:

| Product ID | Type | Price | Period |
|---|---|---|---|
| com.{bundle}.monthly | Auto-Renewable | $4.99 | 1 month |
| com.{bundle}.annual | Auto-Renewable | $39.99 | 1 year |
| com.{bundle}.lifetime | Non-Renewing | $99.99 | — |

Add to Tuist project resources:
```swift
resources: ["Resources/**", "Products.storekit"]
```

### 3.2 StoreManager

Build `StoreManager` following `${CLAUDE_PLUGIN_ROOT}/references/storekit-config.md`:

- `@Observable` class with Factory DI (`@Injected`)
- `Product.products(for:)` loading with the product IDs from Phase 1
- `Transaction.updates` listener started at init
- `Transaction.currentEntitlements` for entitlement checking
- `purchase(_:)` with verification + `transaction.finish()`
- `restorePurchases()` via `AppStore.sync()`

Register in Factory container as `.singleton`.

Invoke `npx skills use CharlesWiltgen/Axiom@axiom-in-app-purchases` for StoreKit 2 best practices.

### 3.3 Paywall View

Build the paywall view using MVI pattern and design system components:

- **PaywallModel** — products list, purchasing state, celebration trigger
- **PaywallIntent** — loadProducts, purchase(Product), restore
- **PaywallView** — UI using design tokens and component library

Use the paywall CRO decisions from Phase 1.3:
- Value-before-ask layout
- Feature comparison from product-marketing-context differentiation
- Objection handling inline (address top 3 objections)
- Social proof from proof points
- CTA copy using customer language
- Escape hatch ("Not now" / "Continue with Free")

Reference `${CLAUDE_PLUGIN_ROOT}/references/storekit-config.md` for the PaywallView template.

### 3.4 Accessibility

Invoke `npx skills use CharlesWiltgen/Axiom@axiom-ios-accessibility`:
- VoiceOver reads pricing clearly
- Plan comparison table is navigable
- Purchase button states (loading, disabled, error) announced

### 3.5 Churn Prevention

Invoke `npx skills use coreyhaines31/marketingskills@churn-prevention` to build cancel flow alongside paywall:
- Cancellation survey
- Save offers (discount, pause, downgrade)
- Win-back timing

---

## Phase 4: Screenshot Capture & Upload

### 4.1 Paywall Screenshot Test

Add a paywall screenshot test to the existing screenshot test file (or create one):

```swift
func testPaywallScreenshot() {
    let app = XCUIApplication()
    // Navigate to paywall — trigger via feature gate or settings
    app.buttons["Upgrade"].tap()
    snapshot("05_Paywall")
}

func testPaywallWithTrialScreenshot() {
    let app = XCUIApplication()
    // Show paywall with free trial badge visible
    app.buttons["Upgrade"].tap()
    snapshot("06_Paywall_Trial")
}
```

### 4.2 Configure StoreKit for Screenshots

Set the `.storekit` configuration in the screenshot scheme's Run > Options > StoreKit Configuration. This ensures products load during screenshot capture.

### 4.3 Capture Screenshots

Reference `${CLAUDE_PLUGIN_ROOT}/references/screenshots-capture.md` for the full fastlane snapshot workflow.

```bash
fastlane snapshot
```

Screenshots land in `.screenshots/raw/ios/{device}/{language}/`.

### 4.4 Upload Screenshots

After compositing (if a compose step exists):

```bash
fastlane deliver \
  --screenshots_path .screenshots/composed/ios \
  --skip_binary_upload true \
  --force
```

### 4.5 Verify Upload

Check App Store Connect to confirm screenshots appear correctly for all device sizes and locales.

---

## Summary Checklist

Present completion status to the user:

```
Paywall & Subscription Setup Complete
══════════════════════════════════════

Phase 1: Pricing Strategy
  ✓ Product marketing context loaded
  ✓ Pricing tiers defined ({N} products)
  ✓ Paywall CRO strategy defined
  ✓ Decisions saved to .premium/pricing-decisions.md

Phase 2: App Store Connect
  ✓ Subscription group created (ID: {GROUP_ID})
  ✓ {N} subscriptions created
  ✓ Localizations added ({N} locales)
  ✓ Introductory offers configured

Phase 3: StoreKit & Paywall Code
  ✓ .storekit config created
  ✓ StoreManager with Factory DI
  ✓ PaywallView with MVI pattern
  ✓ Accessibility verified
  ✓ Churn prevention flow

Phase 4: Screenshots
  ✓ Paywall screenshot tests added
  ✓ Screenshots captured ({N} devices x {N} locales)
  ✓ Screenshots uploaded to App Store Connect

Next steps:
  - Test purchases in sandbox
  - Submit for review when ready
  - Monitor conversion with analytics events
```
