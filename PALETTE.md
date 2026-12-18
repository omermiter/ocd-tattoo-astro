# Palette: "Burnt sienna"

Tokens live at the top of `src/styles/global.css`. Never hard-code a color in a component; use a token.

## Source colors (never change these)
| Name | Hex |
|---|---|
| terracotta | `#E35336` |
| soft beige | `#F5F5DC` |
| sandy orange | `#F4A460` |
| sienna brown | `#A0522D` |

Every other value is **derived** from those four so text stays AA-readable. The palette has no dark of its own, so text and screen browns come from sienna.

## Rules
- **Terracotta = action and active states only.** About 85% beige and dark brown, 10% terracotta, 5% sandy and sienna.
- **`#E35336` is never behind small text, except the homepage booking button** (next section). Elsewhere use it for borders, outlines, selected states, the nav ▶, focus rings; buttons with normal-size text fill with `--accent-strong`.
- **Sandy `#F4A460` is never text on beige.** It is a fill (with `--detail-ink` text) or a decorative mark.
- Photos and flash designs stay the most colorful thing on screen. Never put photos on terracotta or sandy; they sit on beige or a neutral panel.
- No pure white, no pure black, no gradients, no glows.
- `--danger` is for inline form errors only, always with the `!` icon and message text.

## Tokens
| Token | Paper | Screen / night | Use |
|---|---|---|---|
| `--bg` | `#F5F5DC` | `#2A1A14` (derived) | page background |
| `--panel` | `#F5EBCD` (derived) | `#3A2219` (derived) | tiles, cards, fields, nav bar |
| `--line` | `#E0CCB0` (derived) | `#4E2F22` (derived) | borders, grid, hairlines, offset shadows on paper |
| `--text` | `#3A2219` (derived) | `#F5F5DC` | body text, wordmark, cursor |
| `--text-dim` | `#A0522D` | `#E0CCB0` (derived) | secondary text, metadata |
| `--accent` | `#E35336` | `#F4A460` | outlines and states: active nav ▶, selected chips, select-frame, Available outline, focus; sandy "coin" on dark; CRT line |
| `--accent-strong` | `#B8402A` (derived) | `#F4A460` | button fills ("Press start", "Insert coin", "Choose this design"); link and active-nav text |
| `--accent-hover` | `#9E3523` (derived) | `#F7B87F` (derived) | hover / pressed |
| `--accent-ink` | `#F5F5DC` | `#2A1A14` (derived) | text on `--accent-strong` / `--accent-hover` |
| `--detail` | `#F4A460` | `#E35336` | sandy fills: drop pill, XP bar, ticker separators, trail; terracotta on dark |
| `--detail-ink` | `#3A2219` (derived) | `#1F120D` (derived) | text on `--detail` fills |
| `--detail-text` | `#A0522D` | `#F4A460` | Reserved outline, Cleared stamp, tile numbers |
| `--danger` | `#8E1B1B` (derived) | `#F08A78` (derived) | form errors ONLY |
| `--focus` | `#E35336` | `#F4A460` | focus rings |
| `--shadow` | `--line` | `--panel` | hard pixel offset shadows |
| `--scrim` | brown at 60% | | overlay veil |

Other fixed rules:
- Page-wipe and image-dissolve squares: `--panel` on paper, `--line` in the screen.
- Search "Color" swatches show tattoo colors, not brand colors. Leave them alone.
- The cursor data-URIs in `global.css` can't use CSS variables, so their hexes (`#F5F5DC`, `#3A2219`) are written out. Edit by hand if the tokens change.
- Brand assets: re-run `node scripts/make-brand-assets.mjs`. Per-design OG images are generated at build.

## Homepage (landing page) system: 60-30-10
The homepage (`/` in Hebrew and `/en/` in English) uses the same four source colors in a stricter split. Only the booking button is terracotta, so the eye learns "terracotta = book".

| Share | Token / value | Use |
|---|---|---|
| 60% paper | `--bg` `#F5F5DC` | page background |
| 30% ink | `--text` `#3A2219` on paper; `--ink-deep` `#2A1A14` for the dark bands | body text; video, mid-CTA band and footer |
| 10% action | `--cta` `#E35336` | **booking buttons only** |

- **Booking buttons are `--cta` `#E35336` with `--cta-ink` `#1F120D` labels (4.83:1, passes AA).** Hover fill is `--detail` `#F4A460` with the same label (8.97:1).
- Headline accent (second H1 line) and meta text on paper: `--text-dim` `#A0522D` (5.07:1).
- On `--ink-deep`: text `#F5F5DC`, meta `#E0CCB0` (`--line`), highlight `#F4A460` (`--detail`). All three are in `check-contrast.mjs`.
- Image slots and placeholders: `--panel`. Hairlines: `--line`.
- The giant footer wordmark is sienna on `--ink-deep` (2.98:1). It is decorative and `aria-hidden`, so it is deliberately not in the contrast check.
- Window light: blurred solid sienna shapes ≤14% alpha, homepage hero/about only. Not a gradient, not a glow. (Built as ONE opaque group at 8% so overlaps don't stack; this keeps small sienna text on it above 4.5:1.)
- Type: Frank Ruhl Libre Light (display) and Assistant (body/UI), self-hosted in `public/fonts/` with their OFL files.

## Contrast
`npm run build` runs `scripts/check-contrast.mjs` first and fails if any text pair is under 4.5:1 (UI pairs under 3:1) on paper or screen. If something fails, adjust the *derived* shades only. Never change the four source colors.
