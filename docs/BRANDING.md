# Element Context Picker — branding

## Concept

**Cursor at the element frame.** The mark is a pointer arrow aimed at the bottom-right corner of an outlined element box: the box is the hover outline the extension draws, and the arrow is the pick gesture. A small blue gap between the two shapes keeps them from merging into a "Q" at 16px.

The composition reads as a diagonal: box top-left, cursor bottom-right. It is intentionally flat and geometric: no gradients, no text, no AI sparkles. Literal `< >` brackets were left out of the mark because they collapse into noise at 16px; the code idea is carried by the banner's mono kicker and the `selector / HTML / styles` chips.

## Color

| Role | Hex | Notes |
|---|---|---|
| Badge | `#4c9aff` | Extension overlay blue, used exactly |
| Ink | `#10151f` | Extension overlay near-black; **6.42:1** against the badge |
| Banner background | `#10151f` | Same near-black |
| Banner headline | `#f7f9fc` | **17.3:1** on banner bg |
| Banner secondary | `#b9c6da` | **10.6:1** |
| Banner footer | `#8a9bb0` | **6.44:1** |
| Banner accent | `#4c9aff` | "Picker" wordmark, kicker, chips |

The full-bleed blue badge works on both light and dark toolbars; only the corners are transparent. Badge vs white is 2.85:1 (just under the 3:1 non-text guideline). If the repo wants a strict 3:1 edge on white, swap the badge fill to `#4593ff` (3.06:1 vs white, 5.98:1 vs `#10151f`) — not applied here so the badge stays exactly on the overlay blue.

## Files

| File | What it is |
|---|---|
| `icon.svg` | Master vector, 512 viewBox. Full-bleed badge (`rx=112`), 56px frame stroke, tip of the cursor ~21px from the frame corner. Clean, editable, no text. |
| `icon-16.png` | Optically hinted 16×16 export: 1px frame, 7×6 outer box, crisp 5×7 pixel cursor, 1px clear gap. Source: `src/icon-16-hinted.svg`. Same mark, tuned for a 1x toolbar. |
| `icon-32.png` | 32×32 from `icon.svg` |
| `icon-48.png` | 48×48 from `icon.svg` |
| `icon-128.png` | 128×128 from `icon.svg` |
| `icon-512.png` | 512×512 from `icon.svg` — README / social |
| `banner-1280x640.png` | GitHub README banner (mark + product name + tagline) |
| `preview-sizes.png` | Extra: all sizes on light/dark plus zoomed 16/32 for review |
| `src/icon-16-hinted.svg` | Editable source for the 16px hint |
| `src/banner.svg` | Editable source for the banner |

All PNGs are 8-bit RGBA, transparent outside the badge. No text in the icon.

## Manifest suggestion

If the files stay in `branding/`:

```json
"icons": {
  "16": "branding/icon-16.png",
  "32": "branding/icon-32.png",
  "48": "branding/icon-48.png",
  "128": "branding/icon-128.png"
}
```

`icon-512.png` is for the README/social, not the manifest. If the PNGs are moved to `icons/`, adjust the paths.

## Notes

- 32px and larger are vector renders from `icon.svg`. 16px is a deliberate optical-size drawing; it is not a different logo.
- The banner uses **Noto Sans** and **Noto Sans Mono** (SIL OFL). Both are rasterized into the PNG; the SVG source needs those families installed to re-render identically.
- Original artwork for this repo. No third-party or trademarked marks. No attribution required; release under the repo's MIT license.

## Verification

- Dimensions and RGBA alpha checked with ImageMagick (`identify`): 16/32/48/128/512 + banner 1280×640.
- Reviewed at actual size on white, light (`#f1f3f4`) and dark (`#202124`) backgrounds, plus 16/32 zoom.
- Contrast ratios above are WCAG relative-luminance calculations.
