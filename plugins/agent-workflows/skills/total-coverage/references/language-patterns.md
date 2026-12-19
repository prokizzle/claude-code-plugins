# Language-Specific Coverage Patterns

## Language-Specific Patterns

### TypeScript/Vitest

```typescript
// Pure function extraction pattern
export function validateEmail(email: string): string | null {
  if (!email.includes("@")) return "Missing @"
  if (email.length > 254) return "Too long"
  return null // valid
}
// 100% branch coverage: test "" (Missing @), "a".repeat(250) + "@b.co" (Too long), "a@b.co" (valid)
```

### Swift

```swift
// Extract pure functions from SwiftUI views
func formattedPrice(_ cents: Int) -> String {
    let sign = cents < 0 ? "-" : ""   // "$%.2f" alone would print $-0.50
    return sign + String(format: "$%.2f", abs(Double(cents)) / 100.0)
}
// Test: 0 → "$0.00", 199 → "$1.99", -50 → "-$0.50"
```

### Python

```python
# Extract pure functions from Django views
def calculate_discount(subtotal: Decimal, coupon: Coupon | None) -> Decimal:
    if coupon is None:
        return Decimal("0")
    if coupon.is_expired():
        return Decimal("0")
    return subtotal * coupon.rate
# 4 branches, all testable independently
```

### React Server Components

RSC files mix data fetching, auth, and rendering. Extract pure logic; keep the RSC file thin.

```typescript
// BEFORE — logic entangled with framework
async function Dashboard({ userId }: { userId: string }) {
  const user = await db.user.findUnique({ where: { id: userId } })
  if (!user) return <NotFound />
  const plan = user.subscription?.plan ?? 'free'
  const features = FEATURES[plan]
  if (!features) return <Error message="Unknown plan" />
  // ... render ...
}

// AFTER — extract pure decision logic
type PlanFeatures = Record<string, Feature[]>

function resolvePlan(user: User | null): PlanFeatures | 'not_found' | 'unknown_plan' {
  if (!user) return 'not_found'
  const plan = user.subscription?.plan ?? 'free'
  const features = FEATURES[plan]
  if (!features) return 'unknown_plan'
  return features
}
// 4 branches, all testable independently

async function Dashboard({ userId }: { userId: string }) {
  const user = await db.user.findUnique({ where: { id: userId } })
  const result = resolvePlan(user)
  if (result === 'not_found') return <NotFound />
  if (result === 'unknown_plan') return <Error message="Unknown plan" />
  // ... render with result ...
}
```

### SwiftUI Views

SwiftUI view bodies are declarative — extract state logic, formatters, and validators into pure functions.

```swift
// BEFORE — logic inside view body
struct CheckoutView: View {
    @State private var coupon: String = ""
    
    var body: some View {
        let isValid = !coupon.isEmpty && coupon.count <= 20
        let discount = isValid ? calculateDiscount(coupon) : 0
        // ... render ...
    }
}

// AFTER — extract pure logic
enum CouponValidation {
    case valid(discount: Decimal)
    case empty
    case tooLong
}

func validateAndApplyCoupon(_ code: String) -> CouponValidation {
    if code.isEmpty { return .empty }
    if code.count > 20 { return .tooLong }
    return .valid(discount: calculateDiscount(code))
}
// 3 branches, all testable independently

struct CheckoutView: View {
    @State private var coupon: String = ""
    var body: some View {
        let validation = validateAndApplyCoupon(coupon)
        // ... render based on validation ...
    }
}
```

### Serverless Functions

Handlers mix parsing, auth, and business logic. Thin handler pattern: every function is pure except the handler shell.

```typescript
// AFTER — handler as thin shell, pure logic extracted
interface CheckoutCommand { items: Item[]; coupon?: string }
type CheckoutResult = { success: true; total: number } | { success: false; error: string; status: number }

function parseCheckoutCommand(body: unknown): CheckoutCommand | null {
  if (!body || typeof body !== 'object') return null
  const { items, coupon } = body as Record<string, unknown>
  if (!Array.isArray(items)) return null
  return { items: items as Item[], coupon: coupon as string | undefined }
}

function executeCheckout(cmd: CheckoutCommand): CheckoutResult {
  if (cmd.coupon && !isValidCoupon(cmd.coupon)) {
    return { success: false, error: 'Invalid coupon', status: 400 }
  }
  const total = cmd.items.reduce((sum, item) => sum + item.price, 0)
  return { success: true, total }
}

export async function POST(req: Request) {
  const cmd = parseCheckoutCommand(await req.json())
  if (!cmd) return Response.json({ error: 'Invalid request' }, { status: 400 })
  const result = executeCheckout(cmd)
  if (!result.success) return Response.json({ error: result.error }, { status: result.status })
  return Response.json({ total: result.total })
}
// parseCheckoutCommand: 4 branches
// executeCheckout: 2 branches
// POST handler: 2 branches (the thin shell)
// All pure functions at 100%; handler shell tests via integration
```

---

**Rule**: If you think a branch can't be tested, extract one more function. Then test it.
