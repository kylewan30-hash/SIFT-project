# SIFT intro animation: style guide

**Film in one line:** a punchy 15-second newspaper-style explainer that sweeps five regions and ends on the question SIFT asks in all of them: how do we stop corruption?

1920×1080, 30 fps, 450 frames, silent. Inspired by editorial explainers, with no Vox or Johnny Harris logos, fonts or footage.

## Color

| Name | Hex | Use |
|---|---|---|
| Paper cream | `#F2EBDD` | Newsprint background, and text on ink |
| Ink black | `#111111` | Text, rules, halftone dots, dark panels |
| Yellow | `#FFE600` | The accent: panels, highlighted dots and the highlighter |
| Stamp red | `#E4372B` | Rubber-stamp labels only |

| Pair | Contrast | Rule |
|---|---|---|
| Ink on cream | 15.9:1 | Any size |
| Ink on yellow | 14.9:1 | Any size |
| Red on ink | 4.4:1 | Stamps only |
| Red on cream | 3.6:1 | Stamps only, at 64 px bold or larger |
| Yellow on cream | 1.07:1 | Never for text or thin lines |

Fills are flat. Texture comes from halftone dots and paper grain. No gradients.

## Type

All three fonts are free and open licensed (OFL).

| Role | Font | Size | Setting |
|---|---|---|---|
| Headlines | Anton | 176 to 360 px | All caps, tracking -1% |
| Stamp labels | Inter ExtraBold | 64 px minimum | All caps |
| Masthead and closing line | Playfair Display Black | 40 px masthead, 156 px closing line | All caps |

- Six words at most per headline.
- The 64 px minimum keeps labels about 13 px tall when the video is 390 px wide on a phone. The masthead is decoration and may be too small to read there.

## Layout

- Margins: 96 px left and right, 72 px top and bottom. Text starts at 130 px so that it stays inside them at the end of every camera push. Cut-outs and panels may cross them.
- Type is left-aligned on the left edge. In the India shot it moves to the right. Nothing is centered by default.
- Two focal elements at most: the region cut-out, and the headline with its stamp. The icon is part of the cut-out. The five cut-outs in the outro count as one row.

## Newspaper elements

- **Masthead strip:** "SIFT PROJECT" between two ink rules. It stays on screen for the whole film and does not move with the camera.
- **Column rules:** thin ink lines at low contrast on the newsprint.
- **Region cut-outs:** halftone shapes with a torn cream edge. They use the same country list as the website's globe, as one outline with no inner borders, so the film and the globe agree.
- **Depth:** a hard-edged ink offset of 10 px behind each cut-out. No blur and no glow.
- **Stamps:** red outline and text, rotated 3 to 5 degrees, with worn ink texture.

## Motion

- **One container.** A single panel changes size, fill and shape for the whole film. No hard cuts.
- **Main ease:** `cubic-bezier(0.2, 0.8, 0.2, 1)`.
- **Overshoot:** that curve cannot pass its end point, so entrances use it to reach 104%, then settle to 100% over 8 frames.
- **Text:** mask-wipe or per-word slide-up. Never a fade alone.
- **Camera:** a 3 to 4% push-in on every shot. It returns to 100% during the next 15-frame panel morph, so the reset is hidden.
- **Parallax:** newsprint moves at 0.5× the camera, the panel at 1×, the cut-out at 1.3×.
- **Rhythm:** every shot starts on a multiple of 15 frames, which is one beat at 120 BPM. Music at that tempo can be added later without retiming.

## Content rules

- No statistics and no claims about any country or person.
- Region labels name a step in SIFT's work, not a fact about the region.

## Banned

Default gradients, drop-shadow glows, stock-template transitions, centered-everything layouts.
