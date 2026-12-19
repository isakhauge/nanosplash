# Brief: the liquid ring

The hero object of Nanosplash, as the crystal is for Lucid. You render the ring; the wordmark, tagline, card and exports are added afterwards.

## The object

- One ring of flowing liquid glass: a loading spinner, made beautiful.
- Thick and soft, like water held in a circle. The thickness swells and thins as the liquid travels around.
- It is an open arc of about 300 degrees with rounded ends, so it still reads as a spinner when small.
- Seen almost from the front, tilted 15 to 20 degrees, so the glass shows depth.
- Colors run from aqua (`#1593b8`) through `#3fbfd0` and `#7fe3cf` to mint (`#c4f5e1`). Keep deep blue out: that is Lucid's color.
- Clear highlights, soft refraction, and a faint aqua glow behind it.
- No droplets flying off, no text, no floor, no hard shadow.

## The motion

- Calm. The liquid flows clockwise around the ring, one lap per loop.
- The ring stays centered and the same size. Only the liquid and its highlights move.
- The loop is seamless and 6 seconds long. The last frame leads into the first.

## What to hand over

Two loops with the same camera, motion and length:

|            | Dark                          | Light                                     |
| ---------- | ----------------------------- | ----------------------------------------- |
| Background | flat `#161b22`                | flat `#ffffff`                            |
| Glow       | aqua, about 50% at its center | pale aqua, about 40% at its center        |
| Glass      | bright edges, luminous core   | deeper aqua edges, so the ring stands out |

- Square, 1200 × 1200 px or larger, 30 frames per second.
- The ring fills about 65% of the width. The glow fades out fully before the edge of the frame, so the background can be extended without a seam.
- PNG frames or ProRes are best. A high-bitrate MP4 also works.

## Prompt to start from

> A single open ring of flowing liquid glass, like a loading spinner made of water, thick soft rounded form with rounded ends, about 300 degrees of arc, tilted slightly toward the camera. Aqua to mint gradient, clear highlights, subtle refraction, faint aqua glow. Liquid flows slowly clockwise inside the ring. Centered, locked camera, flat #161b22 background, minimal, calm, premium product render. Seamless 6 second loop. No text, no splashes, no floor.

For the light loop, change the background to flat `#ffffff` and ask for deeper aqua edges.

## What it becomes

Four 1676 × 600 WebP files that replace `assets/wordmark-dark.svg` and `assets/wordmark-light.svg` in the README: an animated and a still version for each theme. The still is shown to readers who prefer reduced motion. The target is under 1 MB per animated file.
