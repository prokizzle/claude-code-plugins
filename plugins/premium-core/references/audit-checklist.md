# Cross-Platform Audit Checklist

Shared audit criteria applicable to all platforms. Platform-specific audits extend these.

## Accessibility

| Check | How to Verify | Pass Criteria |
|-------|--------------|---------------|
| Screen reader labels | Grep for accessibility labels/descriptions | All interactive elements have labels |
| Touch target size | Inspect button/tap area dimensions | Minimum 44pt (iOS) / 48dp (Android) / 44px (web) |
| Color contrast | Check foreground/background color pairs | WCAG AA: 4.5:1 text, 3:1 large text |
| Dynamic Type / font scaling | Check text uses relative sizing | Text scales with system font size setting |
| Keyboard navigation (web) | Tab through all interactive elements | All elements reachable and operable |
| Motion reduction | Check for `prefers-reduced-motion` / `accessibilityReduceMotion` | Animations respect user preference |
| Alternative text | Check images for alt text / accessibilityLabel | All meaningful images have descriptions |

## Security

| Check | How to Verify | Pass Criteria |
|-------|--------------|---------------|
| No hardcoded secrets | `grep -r "sk_live\|api_key\|secret\|password\|token" --include="*.swift" --include="*.kt" --include="*.ts" --include="*.tsx"` | Zero matches (excluding test fixtures) |
| Env vars not committed | Check `.gitignore` for `.env*` | `.env` files gitignored |
| Secure storage | Check how tokens/keys are stored | iOS: Keychain. Android: EncryptedSharedPrefs. Web: httpOnly cookies |
| Transport security | Check network config | iOS: ATS enabled. Android: cleartext disabled. Web: HTTPS only |
| Auth configuration | Check auth provider setup | Proper OAuth config, no auth bypasses |
| Input validation | Check user input handling | Sanitized at boundaries, no raw SQL/HTML injection |

## Performance

| Check | How to Verify | Pass Criteria |
|-------|--------------|---------------|
| Bundle size | Platform build tool analysis | iOS: <50MB. Android: <30MB. Web: <500KB JS initial |
| Lazy loading | Check resource loading patterns | Images, heavy views, routes loaded on demand |
| Memory management | Check for retain cycles / leaks | No strong reference cycles in closures/delegates |
| Caching | Check network and image caching | Images cached (Nuke/Coil/next/image), API responses cached where appropriate |
| Startup time | Measure cold launch | iOS: <2s. Android: <3s. Web LCP: <2.5s |

## Copy Quality

| Check | How to Verify | Pass Criteria |
|-------|--------------|---------------|
| AI-ism count | Run `/premium-core humanize` detection | Zero AI-isms in user-facing text |
| Tone consistency | Review copy against brand voice doc | Matches `product-marketing-context` voice |
| Error messages | Review all error/empty states | Helpful, specific, suggest next action |
| Microcopy | Review button labels, tooltips, placeholders | Clear, concise, action-oriented |

## Monetization

| Check | How to Verify | Pass Criteria |
|-------|--------------|---------------|
| Purchase flow | Test end-to-end purchase | Completes without errors |
| Restore purchases | Test restore flow | Previously purchased items restored |
| Receipt/entitlement validation | Check validation implementation | Server-side or on-device validation present |
| Paywall display | Test paywall triggers | Shows at correct feature gates, dismissible |
| Subscription management | Test upgrade/downgrade/cancel | All paths handled, cancel includes save offer |

## Research Comparison (if available)

If `.premium/research/` exists, compare audit findings against competitor standards:
- Design quality vs competitor ratings
- Feature parity vs competitor offerings
- Pricing alignment vs market benchmarks
- Performance vs competitor load times (if known)
