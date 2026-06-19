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

## Code Structure
| Check | Detection | Pass Criteria |
|---|---|---|
| No single-use abstractions | Scan for functions called once, 1:1 interface-impl | Zero unnecessary abstractions |
| No God classes | Classes >500 LOC or >10 public methods | All classes <500 LOC, <10 public methods |
| No premature generalization | Base<T>/Abstract* with single subclass | Zero single-subclass abstractions |

## Architecture
| Check | Detection | Pass Criteria |
|---|---|---|
| No cargo-cult patterns | Factory/Singleton/Builder without justification | All patterns serve a clear purpose |
| No redundant layers | Layer count per request path | ≤3 layers for simple CRUD |
| Project style alignment | DI/architecture pattern consistency | 100% alignment with project conventions |

## Error Handling
| Check | Detection | Pass Criteria |
|---|---|---|
| No silent swallowing | Empty catch blocks, silent try? | Zero empty catch blocks |
| No catch-all handlers | Generic exception catching | All catch blocks use specific error types |
| No inappropriate fallbacks | Return nil/empty on error without context | All error paths have typed recovery |

## Performance

| Check | How to Verify | Pass Criteria |
|-------|--------------|---------------|
| Bundle size | Platform build tool analysis | iOS: <50MB. Android: <30MB. Web: <500KB JS initial |
| Lazy loading | Check resource loading patterns | Images, heavy views, routes loaded on demand |
| Memory management | Check for retain cycles / leaks | No strong reference cycles in closures/delegates |
| Caching | Check network and image caching | Images cached (Nuke/Coil/next/image), API responses cached where appropriate |
| Startup time | Measure cold launch | iOS: <2s. Android: <3s. Web LCP: <2.5s |

## Testing Quality
| Check | Detection | Pass Criteria |
|---|---|---|
| No coverage theater | Assertion density analysis | >1 meaningful assertion per test |
| No implementation coupling | Tests reference only public API | Zero private method references in tests |
| Edge case coverage | Error/failure/boundary test scan | Every module has error path tests |

## Naming & Comments
| Check | Detection | Pass Criteria |
|---|---|---|
| No generic names | handleClick, processData, utils.ts scan | Zero generic function/file names |
| No AI comment artifacts | "This function handles..." scan | Zero AI-generated comments |
| No stale TODOs | TODO/FIXME without linked issue | Zero unactionable TODOs |

## Dependencies
| Check | Detection | Pass Criteria |
|---|---|---|
| No trivial packages | Package size vs usage analysis | Zero packages replaceable by <20 LOC |
| No unused imports | Import usage scan | Zero unused imports |

## Copy Quality

| Check | How to Verify | Pass Criteria |
|-------|--------------|---------------|
| AI-ism count | Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (humanize mode) detection | Zero AI-isms in user-facing text |
| Tone consistency | Review copy against brand voice doc | Matches `npx skills use coreyhaines31/marketingskills@product-marketing-context` voice |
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

## Screenshots

| Check | How to Verify | Pass Criteria |
|-------|--------------|------------------|
| Screenshot dimensions | Validate against store requirements per device | All screenshots match required dimensions |
| No placeholder text | Scan for "Lorem ipsum", "TODO", "placeholder" in composed images | Zero placeholder text detected |
| No debug indicators | Scan for status bar anomalies, debug banners | Clean status bars, no debug UI |
| Brand consistency | Compare screenshot colors/fonts against design tokens | Screenshots use app's actual brand, not defaults |
| ASO keyword coverage | Check headlines against target keywords | ≥3 screenshots contain target keywords |
| Anti-AI visual variety | Compare layout variation across screenshot set | <80% identical layout structure |
| Headline quality | Run headlines through humanizer | Zero AI-isms in screenshot text |
| Metadata completeness | Check `.screenshots/metadata/` for all required files | description, keywords, release_notes, promotional_text all present |

## Research Comparison (if available)

If `.premium/research/` exists, compare audit findings against competitor standards:
- Design quality vs competitor ratings
- Feature parity vs competitor offerings
- Pricing alignment vs market benchmarks
- Performance vs competitor load times (if known)
