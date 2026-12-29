# Solo reconstruction notes

This branch uses the 12 candidate fields from the supplied SnakesLab dynamic atlas. The reconstruction combines two playthroughs, referred to here as A (local emulator) and B (second recording). A tracked field is a best fit to the visible floor. Blank regions, wall types, path endpoints and uncertain pickups can change as better evidence becomes available. No game executable, phone image, captured frame or recording is required to build or run the project.

## Rebuilding the data

The game loads [campaign.json](../src/maps/campaign.json). It contains the tile codes, a quantized floor color for each cell, 68 pickup sites and 65 paths. To regenerate it from a local research export, run the following from the project root. This overwrites the campaign file, including manual edits. Commit or back up corrections first.

```sh
node scripts/import-atlas.mjs ../SnakesLab/atlas/dynamic/model.json
npm test
npm run build
```

[The importer](../scripts/import-atlas.mjs) separates measurements from the balancing constants. It reads the proposed period, offset coordinates, wall classifications, speed zones, colors, sites, paths, prerequisites and repeat flags. Color channels are rounded to multiples of 17. The first tile is (0, 0), facing decreasing row numbers. All 12 fields loop. The footage does not establish hole positions for these stages. The editor supports holes and bordered maps on both grids.

For a correction, copy the level in **Map creator → Campaign**. Hover to read zero-based column and row. Edit, test and export the copy. A campaign entry is the same object as a version 2 export. To make a correction survive regeneration, update the local atlas or importer as well.

## Working settings

| Level | Grid and period | Seconds | Cells/s | Sites | Path opening | Target |
| --- | --- | ---: | ---: | --- | --- | ---: |
| 1 Initial | Square 24 | 60 | 2.51 | 8 ordered | Greens only | 16 |
| 2 First Steps | Square 16 | 50 | 2.94 | 7 ordered | After 7 | 19 |
| 3 Triple Path | Square 16 | 70 | 3.33 | 7 ordered, then 8 additional | After 7, three bends | 54 |
| 4 Branches | Square 16 | 70 | 3.75 | 4 simultaneous | After 1, branches | 52 |
| 5 Paired | Square 24 | 50 | 4.12 | 1 recurring | After 1, two chains | 75 |
| 6 Snaking | Square 32 | 100 | 4.12 | 7 simultaneous | Two at launch | 112 |
| 7 Pickup Path | Hex 32 | 60 | 3.31 | 7 ordered | After 7, diagonal | 36 |
| 8 Straight Lines | Hex 32 | 70 | 3.73 | 4 simultaneous | After 1, two chains | 53 |
| 9 Hex Run | Hex 32 | 80 | 5.52 | 1 candidate | Lit at launch, repeats | 119 |
| 10 Framed | Hex 32 | 90 | 5.47 | 8 simultaneous | After 1, two entrances | 71 |
| 11 Paperclip | Hex 32 | 100 | 5.47 | 5 simultaneous | Lit at launch, repeats | 69 |
| 12 Double Diamond | Hex 32 | 130 | 5.48 | 1 observed | After 1, proposed continuation | 78 |

Use the table as the current configuration. Timers without readable opening cards are estimates. Speeds use A for 1–8 and B for 9–12. The recordings differ in tracked updates per second even where their countdowns agree. Green strips target B’s measured burst median of 8.59 cells/s. Red strips halve cruise speed. The boost key retains the browser game's acceleration curve. The recording does not separate every boost input from terrain effects.

## What the evidence supports

- The blue strip starts full and drains from the right. A timed out on Straight Lines with 4,200 points and ×6. Score alone cannot clear the stage. A finished Pickup Path as the endpoint consumed about 53 of the 91 blue pixels.
- A standard green gives 5 times the multiplier. The opening silver star gives 200 and fills energy. A and B show distinct pickup orders on Branches. Repeated passes support serial sites on Initial, First Steps, Triple Path and Pickup Path.
- Triple Path shows a lane at 35 points in both runs, Branches at 5, Snaking at zero. The implementation uses green counts as the working trigger. The evidence also permits other explanations such as body length. B reaches ×14 on Hex Run. Following a path end to end raises the multiplier and abandoning it resets the multiplier.
- A shows a breakable impact followed by continued movement. The tips distinguish more damaging solid barriers. Depletion, self-contact and timeout are separate loss conditions. Three initial snake icons and reduced stock on a retry support a lives counter.
- The menu, wireframe intro, hollow score, slim strip, multiplier, clock, reservoirs and centered chase camera follow the proportions of the supplied 176 × 208 HUD frames. The browser keeps touch controls, accessible text, key remapping, the editor and credits.

## Decisions that need more footage

1. One green or newly traversed path edge removes one unit. Finishing adds 3 units, 4 on First Steps and 21 on Pickup Path. The last step on Pickup Path therefore removes 22/36 of the bar. Targets, path points (10 per new edge and 50 on completion, times the current multiplier), letter points (500) and time points (10 per rounded-up second) are tuning values. A failed traversal preserves earned progress. A circuit resets after all its paths are complete.
2. Simultaneous sites return independently after 10 seconds. The ordered set cycles immediately. Triple Path's extra groups open together after the seventh pickup. Several locations in the later levels are candidates. Double Diamond has footage only through the opening green and first turn. Most of its floor and the second diamond are proposals.
3. Energy starts at 60 of 100. Each green adds 15 and grows the body by one. Breakable and solid impacts cost 25 and 45 energy and shorten the body by two and three respectively. Deflection tries an open right turn first. Deflection angles, growth, the four-second boost supply and all damage values are inferred.
4. The two letter rewards are distinct. NGAGE uses five stage slots in each chapter and awards a life. SNAKES on Snaking opens a square interlude before Pickup Path. Its unmeasured layout reuses Initial as a 35-second, eight-green challenge. Letter and red refill placements are provisional. The opening star is placed on the measured approach. Starting stock, retry accounting, level locks and saving best scores per stage are local conventions.
5. No multiplayer, network services or simulated opponents are included. Additional powers described in tips (Tunnel, Hyperspace, Shield and Drone) lack verified placements and controls in the reconstructed campaign. Infinite surfaces change only at holes. The grid and map data remain separate from each player's mutable Run, Evolution state and presentation events. A multiplayer mode would need shared pickup ownership, collision arbitration and its own scoring policy.

The generated field study and test suite use [a route search](../scripts/routes.js) to replay legal turns at normal speed. This verifies playability under these settings. It cannot establish historical accuracy.
