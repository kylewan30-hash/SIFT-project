# SIFT intro animation: beat grid

7 shots, 450 frames, 15.0 seconds at 30 fps. Frame ranges include the first number and stop before the second. Positions are in pixels on a 1920×1080 frame.

| Shot | Frames | Time | Visual state (start → end) | Container morph | Text/entrance | Camera | Audio cue |
|---|---|---|---|---|---|---|---|
| 1. Cold open | 0–45 (45) | 0.0–1.5 s | Newsprint with the masthead strip and column rules → lead-story box filled by the headline | Cream box with a 6 px ink rule, 1440×640 at the left margin. It draws on over 0–12 | **FIVE REGIONS. ONE QUESTION.** Anton 250 px, two lines. Line 1 stamps down at 15, line 2 at 22. Each lands at 104% and settles in 8 frames. A yellow highlighter swipes under line 2, 29–38 | 100 → 103% | Silent. Beat at 15 |
| 2. South America | 45–120 (75) | 1.5–4.0 s | Lead-story box → ink halftone South America on yellow, about 800 px tall, with a **folder** icon. Cut-out slides in from the right, 48–60, settles by 68. **Motion beat, 90–108:** the folder opens and three sheets fan out | 45–60: box shrinks to an 840×760 panel on the right and fills yellow from the left edge | **SOUTH AMERICA**, Anton 240 px, two lines, left. Words slide up at 57 and 61. Stamp **FOLLOW THE RECORDS** lands at 75 | 100 → 104% | Silent. Beats at 45, 60, 75, 90 |
| 3. India | 120–195 (75) | 4.0–6.5 s | South America slides out left → yellow halftone India, about 780 px tall, breaking the top and bottom of the strip, with a **microphone** icon. Cut-out rises from below, 123–135, settles by 143. **Motion beat, 165–183:** three rings pulse out from the microphone | 120–135: panel stretches to a full-width strip, 1920×400, and fills ink black | **INDIA**, Anton 360 px, cream, on the right of the strip. Mask-wipe from the left, 132–144. Stamp **ASK THE PEOPLE** lands below the strip at 150 | 100 → 104% | Silent. Beats at 120, 135, 150, 165 |
| 4. North Africa | 195–270 (75) | 6.5–9.0 s | India drops out below → ink halftone North Africa, about 940 px wide, crossing both sides of the column, with a **magnifying glass** icon. Cut-out slides in from the right, 198–210, settles by 218. **Motion beat, 240–258:** the magnifying glass sweeps left to right and enlarges the dots under it | 195–210: strip narrows to a full-height column, 480×1080, right of center, and fills yellow | **NORTH AFRICA**, Anton 260 px, two lines, left. Words slide up at 207 and 211. Stamp **CHECK THE SOURCES** lands at 225 | 100 → 104% | Silent. Beats at 195, 210, 225, 240 |
| 5. Southeast Asia | 270–345 (75) | 9.0–11.5 s | North Africa breaks into dots → cream dot grid at 24 px spacing, where the region's dots turn yellow in a left-to-right wave, 285–300. The icon is a **linked-dots** mark. **Motion beat, 315–333:** one yellow line joins five island dots in turn | 270–285: column widens to a 1728×834 panel and fills ink black | **SOUTHEAST ASIA**, Anton 176 px, cream, two lines, left. Mask-wipe, 282–294. Stamp **CONNECT THE DOTS** lands at 300 | 100 → 104% | Silent. Beats at 270, 285, 300, 315 |
| 6. Eastern Europe | 345–405 (60) | 11.5–13.5 s | Dots rush inward and merge → ink halftone Eastern Europe, about 780 px wide, overhanging the card, with an **open book** icon. Cut-out forms from the dots, 348–360, settles by 368. **Motion beat, 382–396:** the book opens and one page turns | 345–360: grid collapses to one 720×720 card on the right, turned -2°, and fills yellow | **EASTERN EUROPE**, Anton 250 px, two lines, left. Words slide up at 357 and 361. Stamp **SHARE THE LESSONS** lands at 375 | 100 → 104% | Silent. Beats at 345, 360, 375, 390 |
| 7. Outro | 405–450 (45) | 13.5–15.0 s | Eastern Europe shrinks into fifth place → all five cut-outs in one row, in the order shown, each up to 340 px wide. The other four cut-outs drop in from the left, 3 frames apart, 408–429, and settle by 437. Everything holds to 450 | 405–417: card flattens into a 1728×390 yellow strip | **HOW DO WE STOP CORRUPTION?** Playfair Display 156 px, two lines above the strip. Words slide up 407–422, then hold to the end, about 1 second. No stamp | 100 → 103% | Silent. Beats at 405, 420, 435 |

**Frame check:** 45 + 75 + 75 + 75 + 75 + 60 + 45 = 450.

## What changed from your prompt

- **Wording:** the opening, closing and region labels now fit the anti-corruption project. "THE NEXT FIVE" became "FIVE REGIONS. ONE QUESTION.", "WHERE THE NEXT DECADE HAPPENS" became "HOW DO WE STOP CORRUPTION?", and "+ GROWTH" became a step in SIFT's work.
- **Sound:** none. The audio column only marks the beats, so music can be added later.
- **Alternative wording:** open on "THE NEXT FIVE" and close on "WHERE CORRUPTION MEETS ITS MATCH". Nothing else in the grid changes.

## Changes made during the critique passes

The table above shows the finished film. These differ from the version approved on the decision card:

- **Shot 1:** added the yellow highlighter, so the last half second has movement and the yellow leads into shot 2.
- **Shot 4:** North Africa is 940 px wide instead of 1000, to clear the headline.
- **Shot 5:** dots are 24 px apart instead of 48, so that the region is recognizable.
- **Shot 7:** the closing line is 156 px on two lines instead of 92 px on one, so that it reads on a phone. The strip is 390 px tall instead of 460 to make room.

## Build

HTML, CSS and GSAP, with `seek(frame)` so that every frame renders the same way each time. The scores and changelog are in CRITIQUE_LOG.md.
