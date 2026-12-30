# Solo campaign settings and playtests

All 12 numbered stages are selectable from the start. The [original-game study](research/README.md) compares two EKA2L1 sessions and a separate recording. The following values describe the **browser remake**. The study informed the geography, movement and progression. The timers, damage and Evolve targets were tuned for this campaign.

## Campaign settings

| Level | Grid and side | Clock (s) | Cells/s | Sites | First paths | Evolve target | Time left on detour run |
| --- | --- | ---: | ---: | --- | --- | ---: | ---: |
| 1 Initial | Square 24 | 60 | 2.51 | 8 ordered | Greens only | 8 | 31.65 s (53%) |
| 2 First Steps | Square 16 | 75 | 2.94 | 7 ordered | After 7 | 19 | 31.05 s (41%) |
| 3 Triple Path | Square 16 | 108 | 3.33 | 15 total, 7 ordered then 8 together | After 7, then A → B → C | 54 | 35.03 s (32%) |
| 4 Branches | Square 16 | 54 | 3.75 | 4 simultaneous | After 1, branches | 64 | 16.63 s (31%) |
| 5 Paired | Square 24 | 64 | 4.12 | 1 single-use | After 1, two chains | 75 | 18.77 s (29%) |
| 6 Snaking | Square 32 | 90 | 4.12 | 7 simultaneous | Two at launch | 136 | 22.48 s (25%) |
| 7 Pickup Path | Hex 32 | 58 | 3.31 | 7 ordered | After 7, diagonal | 36 | 14.22 s (25%) |
| 8 Straight Lines | Hex 32 | 55 | 3.73 | 4 simultaneous | After 1, two chains | 53 | 9.83 s (18%) |
| 9 Hex Run | Hex 32 | 65 | 5.52 | 1 unconfirmed site | Lit at launch, repeats | 162 | 11.62 s (18%) |
| 10 Framed | Hex 32 | 43 | 5.47 | 8 simultaneous | After 1, two entrances | 76 | 6.83 s (16%) |
| 11 Paperclip | Hex 32 | 53 | 5.47 | 5 simultaneous | Lit at launch, repeats | 115 | 6.90 s (13%) |
| 12 Double Diamond | Hex 32 | 34 | 5.48 | 1 observed | After 1, proposed circuit | 78 | 1.75 s (5%) |


The side length is the repeat distance in stored rows and columns. The clock starts after the countdown. Opening numbers refer to green pickups. The [presets](../src/maps/campaign/) define the complete path dependencies. Levels 9 and 11 clear their path history after a full circuit so each edge can pay again.

### How to read the playtest results

The last column is the remaining time on a successful, scripted Chrome replay. It used a controlled frame clock, no boost, braking at turns and deliberate detours. Framed took a retry after two early wall hits. Double Diamond left only 1.75 seconds. This is a useful baseline for testing route changes, but a player learning the map may need much longer.

The [route search](../scripts/routes.js) separately finds a legal solution for each preset. The tests replay those solutions and the generated field study draws them. These runs check that the courses can be cleared. They do not measure typical player performance or prove optimality.

## Differences from recorded play

| Feature | Original recordings | Remake |
| --- | --- | --- |
| Clock | Visible start cards include Initial 60 s, First Steps 50 s, Paired 50 s, Snaking 100 s and Levels 9–12 at 80, 90, 100 and 130 s. | The table above gives the playable timers. Early stages allow more recovery time relative to the tested route. |
| Speed | A and B show different speeds even where their countdowns agree. | Cruise uses A for 1–8 and B for 9–12, rounded to two decimals. Green strips raise the target speed to at least 8.59 cells/s. Red strips halve it. |
| Energy-Ups | Earlier sites can return. Some maps have several simultaneous greens. | Each campaign site pays once. The next eligible item waits for the body and tail to clear. The editor supports repeat visits on custom maps. |
| Path gates | A path appearing at 35 points can coincide with seven greens, a particular site and a change in length. | Green counts and completed path IDs are explicit prerequisites. A failed traversal keeps earned progress and resets the multiplier. |
| Wall response | A continued after hitting a breakable wall. The footage leaves the steering algorithm and penalties unresolved. | [Deflection](../src/deflection.js) checks the body and remaining walls, prefers the longest open lane and breaks ties toward the nearer end of the wall. In a dead end it can swap head and tail. |
| Bonuses | A square interlude appears in B between Levels 6 and 7. Its layout and exact trigger remain uncertain. | SNAKES on Snaking opens a 35-second version of Initial without the star or letter. NGAGE awards a life. Letter and red refill coordinates are provisional. |
| Geography | Wall types and route endpoints can vary by a tile. Level 12 ends at an early pause. | All 12 presets loop on one face. Double Diamond uses an assumed 32 × 32 repeat and a proposed continuation. Holes and bordered crossings are available in the editor. |

See the [player guide](player-guide.md) for points, damage and retry rules. This is a single-player campaign. Multiplayer and the Tunnel, Hyperspace, Shield and Drone powers are outside this implementation.

## Rebuilding the data

The normal build reads the twelve JSON presets directly. For a single correction, follow the [contribution workflow](../README.md#contributing). The [optional importer](../scripts/import-atlas.mjs) needs the external SnakesLab dynamic model. The published CSV extracts are for comparison and do not contain the full terrain.

```sh
node scripts/import-atlas.mjs ../SnakesLab/atlas/dynamic/model.json
git diff --no-index src/maps/campaign .work/atlas-campaign
```

The importer writes candidates under `.work/atlas-campaign/` without replacing the presets. It reads periods, wall and speed classifications, floor samples, sites, paths and prerequisites. It rounds color channels to multiples of 17 and places provisional bonuses on nearby open tiles. The existing presets supply names, clocks, speeds, hints, topology and gameplay rules. All 12 starts are at (0, 0), facing decreasing row numbers.

Review the diff and apply the desired corrections to the matching preset. A difference produces exit code 1 from `git diff --no-index`. Run `npm test` and `npm run build` after editing.
