# Paywall & Subscription Orchestrator (Android)

End-to-end workflow: pricing strategy, Google Play Console subscription setup, Play Billing paywall code, and screenshot capture/upload. Each phase chains into the next.

## Prerequisites

Before starting, verify:

- `SUPPLY_JSON_KEY` — path to Google Play service account JSON key (with **Release Manager** role)
- Android Studio with Gradle 8.5+
- **marketing-skills plugin enabled** — for pricing-strategy and paywall-upgrade-cro skills
- **premium-core plugin enabled** — for Context7 Play Billing docs

If env var is missing, stop and provide setup instructions:

```
To configure Google Play Developer API access:

1. Go to Google Cloud Console > IAM & Admin > Service Accounts
2. Create a service account (or use existing) with "Service Account User" role
3. Generate a JSON key and download it
4. Go to Google Play Console > Setup > API access
5. Link the Google Cloud project
6. Grant the service account "Release Manager" permission
7. Set the environment variable:

   export SUPPLY_JSON_KEY="~/.config/gplay/service-account.json"
```

## Google Play Developer API Helper

All API calls use the service account for authentication:

```bash
# Get OAuth2 access token from service account
GPLAY_TOKEN=$(python3 -c "
import json, time, jwt, requests
sa = json.load(open('$SUPPLY_JSON_KEY'))
now = int(time.time())
payload = {
    'iss': sa['client_email'],
    'scope': 'https://www.googleapis.com/auth/androidpublisher',
    'aud': 'https://oauth2.googleapis.com/token',
    'iat': now, 'exp': now + 3600
}
signed = jwt.encode(payload, sa['private_key'], algorithm='RS256')
r = requests.post('https://oauth2.googleapis.com/token', data={
    'grant_type': 'urn:ietf:params:oauth:grant-type:jwt-bearer',
    'assertion': signed
})
print(r.json()['access_token'])
")
```

Then use for API calls:

```bash
gplay_api() {
  local method="$1" endpoint="$2" body="$3"
  curl -s -X "$method" \
    "https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PACKAGE_NAME}${endpoint}" \
    -H "Authorization: Bearer $GPLAY_TOKEN" \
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
| **Free trial** | 7-day free trial on monthly |
| **Grace period** | 7-day grace period for payment issues |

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

## Products
| Product ID | Name | Type | Period | Price | Grace Period |
|---|---|---|---|---|---|
| com.{package}.monthly | Monthly | SUBSCRIPTION | P1M | $4.99 | P7D |
| com.{package}.annual | Annual | SUBSCRIPTION | P1Y | $39.99 | P7D |
| com.{package}.lifetime | Lifetime | IN_APP (one-time) | — | $99.99 | — |

## Free Trial
- Duration: P7D (7 days)
- Applies to: monthly, annual

## Base Plan Details
| Product | Base Plan ID | Offer | Regions |
|---|---|---|---|
| monthly | monthly-base | trial-7d | All |
| annual | annual-base | trial-7d | All |
```

Present to user for approval before proceeding to Phase 2.

---

## Phase 2: Google Play Console Setup

### 2.1 Create Subscription Products

For each subscription from Phase 1:

```bash
gplay_api POST "/inappproducts" '{
  "packageName": "'"$PACKAGE_NAME"'",
  "sku": "{PRODUCT_ID}",
  "status": "active",
  "purchaseType": "subscription",
  "defaultPrice": {
    "priceMicros": "{PRICE_MICROS}",
    "currency": "USD"
  },
  "listings": {
    "en-US": {
      "title": "{PRODUCT_TITLE}",
      "description": "{PRODUCT_DESCRIPTION}"
    }
  },
  "subscriptionPeriod": "{PERIOD}",
  "gracePeriod": "P7D"
}'
```

Valid `subscriptionPeriod` values: `P1W`, `P1M`, `P3M`, `P6M`, `P1Y`.

### 2.2 Create In-App Products (Lifetime)

For one-time purchases like lifetime:

```bash
gplay_api POST "/inappproducts" '{
  "packageName": "'"$PACKAGE_NAME"'",
  "sku": "{PRODUCT_ID}",
  "status": "active",
  "purchaseType": "managedUser",
  "defaultPrice": {
    "priceMicros": "{PRICE_MICROS}",
    "currency": "USD"
  },
  "listings": {
    "en-US": {
      "title": "{PRODUCT_TITLE}",
      "description": "{PRODUCT_DESCRIPTION}"
    }
  }
}'
```

Note: `priceMicros` = price x 1,000,000 (e.g., $4.99 = 4990000).

### 2.3 Create Introductory Offers

For subscription products with free trials, add an offer via the Monetization > Subscriptions page in Play Console, or via API:

```bash
gplay_api POST "/monetization/subscriptions/{PRODUCT_ID}/basePlans/{BASE_PLAN_ID}/offers" '{
  "offerId": "trial-7d",
  "phases": [{
    "recurrenceCount": 1,
    "duration": "P7D",
    "price": { "priceMicros": "0", "currency": "USD" }
  }],
  "state": "ACTIVE",
  "targeting": {
    "acquisitionRule": {
      "scope": { "anySubscriptionInApp": true }
    }
  }
}'
```

### 2.4 Verify Setup

List created products:

```bash
gplay_api GET "/inappproducts"
```

Present the response to the user for verification before proceeding.

---

## Phase 3: Play Billing Code & Paywall

### 3.1 Dependencies

Add to version catalog (`libs.versions.toml`):

```toml
[versions]
billing = "7.1.1"

[libraries]
billing-ktx = { group = "com.android.billingclient", name = "billing-ktx", version.ref = "billing" }
```

Reference `${CLAUDE_PLUGIN_ROOT}/references/play-billing.md` for the full BillingManager pattern.

### 3.2 BillingManager

Build `BillingManager` following `${CLAUDE_PLUGIN_ROOT}/references/play-billing.md`:

- `@Singleton` with Hilt `@Inject constructor`
- `BillingClient` with `PurchasesUpdatedListener`
- `queryProductDetails()` for subscription and in-app products
- `launchBillingFlow()` with offer token for trials
- `queryPurchases()` for entitlement checking
- `acknowledgePurchase()` — critical: unacknowledged purchases are refunded after 3 days
- Connection retry with exponential backoff

Register in Hilt module.

### 3.3 Paywall ViewModel (Orbit MVI)

```kotlin
@HiltViewModel
class PaywallViewModel @Inject constructor(
    private val billingManager: BillingManager
) : ContainerHost<PaywallState, PaywallSideEffect>, ViewModel() {

    override val container = container<PaywallState, PaywallSideEffect>(PaywallState())

    fun loadProducts() = intent {
        reduce { state.copy(isLoading = true) }
        val details = billingManager.queryProductDetails()
        reduce { state.copy(isLoading = false, products = details) }
    }

    fun purchase(activity: Activity, productDetails: ProductDetails, offerToken: String) = intent {
        reduce { state.copy(isPurchasing = true) }
        billingManager.launchBillingFlow(activity, productDetails, offerToken)
    }

    fun restore() = intent {
        val purchases = billingManager.queryPurchases()
        if (purchases.any { it.isAcknowledged }) {
            postSideEffect(PaywallSideEffect.RestoredSuccessfully)
        } else {
            postSideEffect(PaywallSideEffect.NoPurchasesFound)
        }
    }
}
```

### 3.4 Paywall Screen

Build the paywall using Compose + design system components:

- **PaywallScreen** composable using Material 3 design tokens
- Value-before-ask layout from CRO decisions
- Feature comparison cards
- Social proof section
- CTA with offer badge ("7-Day Free Trial")
- Escape hatch ("Not now" / "Continue with Free")
- Purchase state handling (loading spinner, success confetti, error snackbar)

Use the paywall CRO decisions from Phase 1.3.

### 3.5 Accessibility

- TalkBack reads pricing clearly with `contentDescription`
- Plan cards use `semantics { heading() }` for structure
- Purchase button loading state announced via `LiveRegion`
- Touch targets minimum 48dp

### 3.6 Churn Prevention

Invoke `npx skills use coreyhaines31/marketingskills@churn-prevention` to build cancel flow alongside paywall:
- Deep link to Play Store subscription management
- In-app cancellation survey
- Save offers (discount via promotional offers)
- Win-back timing via push notifications

---

## Phase 4: Screenshot Capture & Upload

### 4.1 Paywall Screenshot Test

Add a paywall screenshot test:

```kotlin
@Test
fun capturePaywallScreen() {
    composeTestRule.setContent {
        AppTheme {
            PaywallScreen(
                state = PaywallState(
                    products = mockProducts,
                    isLoading = false
                )
            )
        }
    }
    saveScreenshot("paywall")
}

@Test
fun capturePaywallWithTrialBadge() {
    composeTestRule.setContent {
        AppTheme {
            PaywallScreen(
                state = PaywallState(
                    products = mockProductsWithTrial,
                    isLoading = false
                )
            )
        }
    }
    saveScreenshot("paywall_trial")
}
```

### 4.2 Capture Screenshots

Reference `${CLAUDE_PLUGIN_ROOT}/references/screenshots-capture.md` for the full workflow.

```bash
./gradlew testDebugUnitTest --tests "*.screenshots.*"
```

Screenshots land in `.screenshots/raw/android/phone/`.

### 4.3 Upload Screenshots

After compositing (if a compose step exists):

```bash
fastlane supply \
  --screenshots_path .screenshots/composed/android \
  --metadata_path .screenshots/metadata \
  --skip_upload_apk true \
  --skip_upload_aab true
```

### 4.4 Verify Upload

Check Google Play Console to confirm screenshots appear for all device types and locales.

---

## Summary Checklist

Present completion status to the user:

```
Paywall & Subscription Setup Complete
======================================

Phase 1: Pricing Strategy
  * Product marketing context loaded
  * Pricing tiers defined ({N} products)
  * Paywall CRO strategy defined
  * Decisions saved to .premium/pricing-decisions.md

Phase 2: Google Play Console
  * {N} subscription products created
  * {N} in-app products created
  * Introductory offers configured
  * Products verified in Play Console

Phase 3: Play Billing & Paywall Code
  * billing-ktx dependency added
  * BillingManager with Hilt DI
  * PaywallViewModel with Orbit MVI
  * PaywallScreen with design system
  * Accessibility verified
  * Churn prevention flow

Phase 4: Screenshots
  * Paywall screenshot tests added
  * Screenshots captured ({N} devices)
  * Screenshots uploaded to Play Console

Next steps:
  - Test purchases with license test accounts
  - Submit for review when ready
  - Monitor conversion with analytics events
```
