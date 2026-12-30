# What the original Snakes recordings show

This study follows the floor, objects and HUD in recordings of the 2005 N-Gage game. The [playable presets](../../src/maps/campaign/) are interpretations of that evidence. See [campaign settings](../solo.md#campaign-settings) for the timers and rules the browser actually uses.

## Sources and scope

| ID | Source | Coverage used |
| --- | --- | --- |
| E | Earlier EKA2L1 session, 21-22-37 | Levels 1–4, including retries |
| A | Later EKA2L1 session, 22-17-31 | Levels 1–8, ending with an attempt at Straight Lines |
| B | Separate gameplay recording, *Forgotten Nokia Classic – Snakes N-Gage Full Gameplay (Levels 1–12)* | Levels 1–11, a bonus round and the opening of Level 12 up to pause |

The identifiers match the SnakesLab analysis. All timestamps are relative to the start of the indicated recording. The tables here contain selected measurement columns so readers can compare runs without installing an emulator. The original videos, phone software and private session folders are excluded. See the [emulator setup](../symbian-emulator.md) to make a new comparison.

## Pickups and Power Paths

The [Energy-Up log](energy-events.csv) contains 200 contacts and 14 additional sightings across attempts. Filter by level and track, then sort by seconds to reconstruct an attempt. A track is a continuous stretch of camera tracking. The `contact` rows use HUD and green-particle evidence. Four `score + shards` rows use visual checks of closely spaced awards. A `visible` row records a sighting only. The star and speed strips are separate objects.

The study estimates 68 sites. Of these, 41 have contacts in multiple recordings, two have repeated contacts within one recording, 18 have a single contact and seven have sightings only. The estimated head position is 0.84 cell ahead of the tracked camera reference. The raw and aligned coordinates can differ by about a cell. Coordinates use [the preset convention](../../MAPS.md#version-2).

| Level and time | Observation | Interpretation in the remake |
| --- | --- | --- |
| 1 Initial, E | The snake crossed site 3 before taking site 2, then came back for 3. The eight-site order repeats across runs. | Only the next green in sequence is eligible. The opening star is separate. |
| 2 First Steps, E 09:24 and A 379.90 s | The first path appeared around the seventh green and 35 points. | Seven greens open a straight path. Score, snake length and pickup identity also changed together. |
| 3 Triple Path, E 861.734–862.156 s | Two attempts in E, two in A and one in B agree on the first seven sites. Site 1 became visibly green again within 0.422 s of the seventh contact in E. | The first seven open path A and eight other sites. The campaign leaves collected sites empty. |
| 4 Branches, E 17:59–18:22 | A path was visible at 5 points. Later greens paid 15 at ×3 and 20 at ×4. A took sites 1, 2, 3, 4 and B took 1, 3, 2, 4. | All four greens are available together. Any one opens the first branches. |
| 5 Paired, A 638.56–654.56 s | The same green was collected twice, 16 seconds apart. B's interval was 24.4 seconds. Travel time obscures the actual delay. | One pickup is enough to open both chains. Custom courses can enable returns. |
| 6 Snaking, B 08:00 | B entered a timed square bonus round before the hex stages. A went straight to Level 7. | Collecting all six SNAKES letters and clearing Snaking opens a 35-second challenge on Initial's layout. |
| 7 Pickup Path, A 799.188–799.469 s | The blue strip went from 53 of 91 pixels to empty at the endpoint. | The last edge plus a 21-unit finish bonus removes 22 of 36 units. This approximates the large final drop. |
| 8 Straight Lines, A 14:43.92 | A timed out with 4,200 points at ×6. B cleared with ×7 visible. | Only emptying the Evolve Bar in time clears a stage. |
| 9 Hex Run, B 10:55 | The clear showed ×14. Sections lit up again here and on Paperclip. | Both levels repeat their circuits. The footage does not establish a multiplier cap or the exact reset rule. |
| 12 Double Diamond, B 792.133 s | One opening green, a blue entry and the first turn are visible before pause. | The second diamond, the field period, later gates and the clear condition are proposals. |

The [return checks](energy-returns.csv) count bright green pixels in a 10-pixel radius around the projected site. At site 1 on Triple Path the count rose from 0 to 59. This bounds the visible return without assuming a universal respawn timer.

The [path table](unlocks.csv) records the proposed trigger for each of 65 paths. Match level and path ID to the JSON presets. **Seen** means an opening was visible, **inferred** relates it to nearby events, and **proposed** fills a gap using geometry or route order. A timestamp locates the supporting view. Blank times indicate no such reference. Blue, weak and added cell counts describe the image support for the route. The [original manual, page 6](https://allaboutsymbian.com/images/ngage/manuals/User%20Manual%20snakes%20DLC.pdf#page=6) describes pickup and path prerequisites and distinguishes the two wall shapes.

## Movement, clock and HUD

[Speed measurements](speed-by-level.csv) use straight-line fits to floor motion before wrapping. One cell is the distance between neighboring centers. Normal rates are medians of overlapping 0.8-second windows. The quartiles show the spread. A fast stretch required at least six consecutive moves of 0.35–0.49 cell per tracked update over at least 0.25 s. Empty fast columns mean no qualifying sample.

- On Initial, E and A measured 2.51 cells/s and B measured 3.40. A and B advanced about 0.16 cell per tracked interval but yielded about 16 and 22 intervals per second respectively.
- The [countdown comparison](countdown-check.csv) measures how fast the lit area of the clock shrank. Over 33 seconds on Paired, A lost 1.95 percentage points per second and B lost 1.96. A single playback speed correction would distort the clock.
- The median across 23 fast stretches in B was 8.59 cells/s. On Paperclip around 12:40–12:42 the red corridor measured about 2.75 cells/s against 5.47 at cruise. The recordings do not isolate every manual speed input.

The original 176 × 208 display kept the score above a blue strip that drained from the right. The clock sat at lower left, energy and boost at lower right. The remake keeps that arrangement, raises the camera for visibility and adds touch controls. The three starting icons in E dropped to two after a timeout. The precise retry and score-ranking rules remain uncertain.

## Reconstructing the ground

The terrain study projected visible tiles onto an unbounded plane and compared displaced patches using color and wall locations. The shortest supported repeat was 24 cells on Initial and Paired and 16 on Levels 2–4. The 32-cell fits on Levels 6–11 are provisional. On Pickup Path, shifting by 32 columns gave a mean mismatch of 7.39 over 276 pairs, compared with 21.13 over 305 pairs at 31 columns. Vertical repeats are less certain. Level 12 has too little visible ground for a period estimate.

Bright flat wall tops and darker peaks helped distinguish cubes from pyramids. Turns, particles, occlusion and earlier wall breaks can all change the apparent layout. For a correction, include the level, recording or new play session, timestamp and nearby landmark. Separate a geometry correction from a change made for playability in the [pull request](../../README.md#contributing).
