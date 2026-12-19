# AWS Bedrock Asset Generation Reference

## Prerequisites
- Bedrock Image MCP server configured, with AWS credentials for Bedrock (set `AWS_PROFILE` in your shell if you do not use the default profile)
- AWS account with Bedrock model access enabled

## Illustration Categories

Define prompt templates for each category:

### Onboarding Illustrations
- Style: "minimal flat illustration, soft gradients, [theme-color-palette], clean lines, modern app style"
- Subjects: welcome, feature highlight, getting started, permissions explanation

### Empty State Illustrations
- Style: "friendly minimal illustration, muted colors, [theme-color-palette], centered composition"
- Subjects: no items yet, no search results, offline state, first-time use

### Feature Header Illustrations
- Style: "abstract geometric illustration, [theme-color-palette], subtle depth, app header crop ratio 3:1"
- Subjects: dashboard, settings, profile, activity

### Error State Illustrations
- Style: "empathetic minimal illustration, warm tones, [theme-color-palette]"
- Subjects: connection error, server error, not found, expired session

### Custom Icon Set (replaces SF Symbols / Material Icons)
- Style: "minimal vector icon, single color, [theme-accent-color], transparent background, app icon style, no text, no gradients"
- Generate ALL app icons in one batch session for visual consistency
- Subjects: tab bar icons, feature section icons, settings menu icons, action icons
- Dimensions: 1024x1024 (scale down to @2x/@3x or mdpi-xxxhdpi)
- Export: PDF vector (iOS) or SVG/WebP (Android)
- Generate a complete set of 15-30 icons covering all app sections

## Advanced Image Tools

The Bedrock Image MCP server provides tools beyond basic generation. Use these for iterative refinement and production polish.

### Upscaling

| Tool | Use Case |
|---|---|
| `upscale_fast` | Quick 2× upscale for previews and prototypes |
| `upscale_conservative` | Faithful upscale preserving fine detail (icons, UI elements) |
| `upscale_creative` | AI-enhanced upscale adding detail (illustrations, hero images) |

Generate at 1024×1024, then upscale to final resolution. Faster and cheaper than generating at high resolution directly.

### Image Editing

| Tool | Use Case |
|---|---|
| `remove_background` | Extract subjects for compositing onto app backgrounds |
| `remove_object` | Clean up unwanted elements from generated illustrations |
| `inpaint_image` | Fix specific regions while keeping the rest intact |
| `outpaint_image` | Extend canvas for different aspect ratios (portrait → landscape) |
| `search_and_replace` | Swap subjects in an illustration ("replace tree with mountain") |
| `search_and_recolor` | Change colour of specific elements to match brand palette |

### Style Control

| Tool | Use Case |
|---|---|
| `sketch_to_image` | Convert wireframe sketches to polished illustrations |
| `style_transfer` | Apply consistent visual style across an asset set |
| `style_guide` | Generate variations following a reference image's style |
| `structure_control` | Preserve layout/composition while changing visual content |

### Stable Diffusion 3.5

| Tool | Use Case |
|---|---|
| `generate_image_sd35` | Alternative model for photorealistic or complex scenes |
| `transform_image_sd35` | Image-to-image transformation with SD 3.5 |

### Mask Utilities (for inpaint/remove-object)

| Tool | Use Case |
|---|---|
| `create_rectangular_mask` | Rectangular selection for inpainting |
| `create_ellipse_mask` | Circular/oval selection for inpainting |
| `create_full_mask` | Full-image mask for style transfer operations |

### Recommended Workflows

**Icon set consistency:** Generate one icon → use `style_guide` with it as reference for all others.

**Brand colour iteration:** Generate illustration → use `search_and_recolor` to test palette variations without regenerating.

**Aspect ratio adaptation:** Generate at 1:1 → use `outpaint_image` for 16:9 hero, 9:16 story, 3:1 header variants.

**Wireframe-to-asset:** Sketch rough layout → use `sketch_to_image` for rapid ideation, then `upscale_creative` for production.

## Style Guide for Consistency
- Always include theme color palette in prompt
- Use consistent style keywords across all prompts
- Request specific dimensions: 1024x1024 for illustrations, 1024x341 for headers
- Include "no text, no words, no letters" to avoid baked-in text

## Nuke Caching Strategy
- Cache generated assets locally after first generation
- Use Nuke's DataCache for disk persistence
- LazyImage for displaying in SwiftUI views
- Placeholder with DSSkeleton while loading

## Optimization
- Generate @2x and @3x variants
- Export as PNG for illustrations, WebP for photos
- Add to Asset Catalog via Tuist configuration
- Consider generating at build time vs runtime

---

## OmniLottie Animations (Lambda.ai)

In addition to static illustrations (Bedrock Image), generate animated assets via OmniLottie.
See `references/omnilottie.md` for the full integration guide.

### When to use OmniLottie vs Bedrock Image

| Need | Tool |
|---|---|
| Static illustration (onboarding, feature header, error) | Bedrock Image (`generate_image`) |
| Static icon set (tab bar, settings, features) | Bedrock Image (`generate_image_with_colors`) |
| Photorealistic hero images or complex scenes | Bedrock Image (`generate_image_sd35`) |
| Upscale generated assets to production resolution | Bedrock Image (`upscale_creative` / `upscale_conservative`) |
| Remove backgrounds for compositing | Bedrock Image (`remove_background`) |
| Extend to different aspect ratios | Bedrock Image (`outpaint_image`) |
| Wireframe → polished illustration | Bedrock Image (`sketch_to_image`) |
| Consistent style across icon set | Bedrock Image (`style_guide`) |
| Animated onboarding, celebrations, ambient backgrounds | OmniLottie |
| Looping animated backgrounds for cards/screens | OmniLottie |
| Contextual on-demand animations | OmniLottie (runtime) |

### Prompt Consistency

When generating both Bedrock Image stills and OmniLottie animations for the same app:
- Use identical color palette hex values in both prompt sets
- Use matching style keywords ("minimal", "editorial", "geometric", etc.)
- Generate in the same session where possible for visual coherence
