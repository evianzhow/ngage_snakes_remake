# Snakes 3D Remake map format

A map is a versioned JSON document. The editor, library, game and atlas use the same tile data. Each of the twelve [campaign presets](src/maps/campaign/) is a standalone editor file. The [campaign module](src/maps/campaign.js) fixes their order for saved scores and editor exports. See [Contributing](README.md#contributing) to update a single level.

## Version 2

Use **Map creator → Campaign → Copy** to edit a built-in stage. Every version 2 document stores two square arrays of row strings. Both grids use a side length from 7 to 32. Odd hex columns sit half a row lower. Coordinates below are zero-based from the upper left of the stored face. The underside shares the same positions.

- `topology` accepts `infinite` or `bordered`. A looping hex grid requires even width to line up its staggered seam. Infinite positions wrap both axes independently. Bordered exits reverse the board heading at the same tile on the other face. A shared hole flips onto the other face in both modes.
- `faces` uses `.` for floor, `S` for the single top start, `#` for solid walls, `x` for breakable walls, `O` for a paired hole, `>` and `<` for fast and slow terrain, `A` for the star, `B` for Boost Up and `L` for letters. Keep two passable floor or speed tiles below the start. Optional `colors` is one row-major RGB hex triplet per top cell, with one hex digit per channel.
- `sites` holds ordered triples [column, row, face]. Face 0 is top and 1 is underside. Sites can share open cells with other features or paths. A wall or hole blocks a site.
- `paths` holds up to 64 routes. Each has a unique ID of 1–12 characters starting with a letter and continuing with letters, digits, underscores or hyphens, a face, ordered adjacent [column, row] pairs without repeated cells and a `requires` gate. A number means green pickups, where 0 lights at launch. A string names a prerequisite path. Unlock dependencies must be acyclic. Separate paths may share cells.
- `rules.serial` opens the first N sites in order. The rest open together after that sequence. Zero opens all sites together. Set `rules.respawn` to 0 for single-use sites, as in the campaign. A positive value (1–600 seconds) cycles the ordered sites immediately and applies the delay only to the remaining, independent sites. Sites covered by the snake wait for its tail to clear. `cycle` reopens paths when all have been completed. `target` counts Evolve units (1–9999) and `finish` sets extra units awarded on a completed path (0–100). `word` is NGAGE (up to one letter tile) or SNAKES (up to six). Letter positions follow reverse row order for SNAKES.
- Use a name of 1–24 characters. Set `speed` from 1 to 9 cells/s and `time` from 15 to 600 seconds. An optional `hint` appears on the intro. Empty paths can be saved as drafts. Play requires at least two cells per path and some source of progress. A playtest is still needed to verify reachability.

The [research tables](docs/research/README.md) use the same level numbers and path IDs. Site numbers in the logs start at 1, so site 1 corresponds to `sites[0]`. For example, [Triple Path](src/maps/campaign/03-triple-path.json) starts with seven ordered sites. Its eighth through fifteenth sites become available together after pickup seven.

A green or a new edge gives one unit. A path of N cells can pay N − 1 edge units plus `finish`. Enter at either end. Leaving early retains paid edges. Only completing every path with `cycle` enabled makes those edges eligible again. The validator rejects impossible single-use totals and unreachable pickup counts, but it cannot check every route against the timer.

This example opens path A after the first green. Continue straight for a clear.

```json
{
  "version": 2, "name": "First lane", "grid": "square", "size": 7,
  "topology": "infinite", "time": 60, "speed": 3,
  "faces": [
    [".......", ".......", ".......", ".......", "...S...", ".......", "......."],
    [".......", ".......", ".......", ".......", ".......", ".......", "......."]
  ],
  "sites": [[3,3,0]],
  "paths": [{"id":"A","face":0,"requires":1,"cells":[[3,2],[3,1],[3,0]]}],
  "rules": {"serial":0,"respawn":10,"cycle":false,"target":6,"finish":3,"word":"NGAGE"}
}
```

## Legacy version 1

Existing maps retain static food, shield damage and their original axial layout. The remaining geometry and tile tables describe that format.

### A playable hex example

Save this JSON as a file and open it with **Map Creator → Import**. Going straight through the center drops the snake onto the green diamond on the underside.

```json
{
  "version": 1,
  "name": "Center drop",
  "grid": "hex",
  "size": 3,
  "time": 45,
  "speed": 2.4,
  "faces": [
    ["....", ".....", "......", "...O...", "...S..", ".....", "...."],
    ["....", ".....", "......", "...O...", "...*..", ".....", "...."]
  ]
}
```

### Coordinates

Each string represents an axial row with increasing q. Rows run in order of increasing r. Both faces share the same tile coordinates on the plane y = 0. A tile’s side determines its color and the direction in which its objects rise. The floor has zero thickness. The first face is the top and the optional second face is the underside. When a second face exists, crossing a rim flips surfaces. The runtime uses s = 1 for the top and s = −1 for the underside.

| Grid | Size field | Rows | First q of row r | Cells in row r |
| --- | --- | --- | --- | --- |
| Square | Side length d, 7–31 | d | −(d−1)/2 | d |
| Hex | Radius n, 3–15 | 2n+1 | max(−n, −n−r) | 2n+1−abs(r) |

For a square, r starts at −(d−1)/2. Half-integer coordinates keep the pivot centered on even squares. For a hexagon, r starts at −n. Hex cells satisfy max(abs(q), abs(r), abs(q+r)) ≤ n. A radius of 3 has row lengths 4, 5, 6, 7, 6, 5, 4. No padding or off-board sentinels are needed.

### Version 1 tiles and fields

| Code | Tile |
| --- | --- |
| `.` | Empty |
| `S` | Start, exactly once on the top face. Two empty cells in the +r direction are reserved for the body |
| `*` | Food |
| `#` | Solid wall |
| `x` | Breakable block |
| `O` | Shared hole, required at matching coordinates on both faces |
| `>` | Speed pad |
| `+` | Food on a speed pad |
| `L` | Optional bonus letter, at most one across the map |

The name has up to 24 characters. Time is a whole number of seconds from 15 to 600. Speed is a number from 1 to 5 cells per second before modifiers. Legacy maps default to 90 seconds at 2.4 cells per second. At least one food tile is required to play. Campaign hints and letter progression are campaign-specific. Portable files omit the hint and always use an N for a bonus. The importer accepts files up to 1 MiB.

## Editing in 3D

Camera angles and zoom belong to the editing session. They do not change tile coordinates or the saved document. Flipping the camera changes the active face. A ray through the pointer selects a visible object first, then intersects the shared board plane. This lets the editor pick a hole even though the hole has no floor. Both sides use one opening with a shared double-sided rim.

## Code boundaries

| Module | Responsibility |
| --- | --- |
| [grid.js](src/maps/grid.js) | Coordinates, neighbors, movement and surface crossings |
| [format.js](src/maps/format.js) | Row addressing, dimensions, creation, validation and decoding into fresh gameplay sets |
| [campaign.js](src/maps/campaign.js) | Built-in documents and level menu metadata |
| [library.js](src/maps/library.js) | File serialization, parsing and per-map browser storage with an injectable storage interface |
| [draft.js](src/editor/draft.js) | Brush rules, protected cells and stroke history without a DOM |
| [playfield.js](src/playfield.js) and [tiles.js](src/tiles.js) | Shared Three.js scene, instanced terrain, snake and object models for gameplay, previews and the editor |
| [board.js](src/editor/board.js) | Mount the game canvas, apply draft changes to the scene and return the canvas on exit |
| [camera.js](src/editor/camera.js) and [gestures.js](src/editor/gestures.js) | Perspective, orbit, pan, zoom, picking and mouse or touch gestures |
| [palette.js](src/editor/palette.js) | Render tool icons from the game meshes once per grid type |
| [views.js](src/editor/views.js) and [controller.js](src/editor/controller.js) | Editor screens, commands, library and playtest handoff |
| [evolution.js](src/evolution.js) | Per-run activation, progress, multipliers, fuel and damage |
| [deflection.js](src/deflection.js) | Choose a safe exit on a solid impact and allow steering during recovery |
| [finish.js](src/finish.js) | Animate the victory lap independently of the finished run |
| [paths.js](src/paths.js) and [fragments.js](src/fragments.js) | Reveal path markers and animate pickup and impact fragments |
| [periodic.js](src/periodic.js) | Repeated terrain and instanced scenery around the camera |
| [game.js](src/game.js) and [arena.js](src/arena.js) | Simulation and Three.js rendering for any decoded map |
| [routes.js](scripts/routes.js) | Reference solutions used by regression tests and the atlas |

An edit changes a private copy. Each new run decodes a fresh set of objects, so collecting food or breaking a block cannot modify the source map. The simulation never needs a route to play a new map. When changing the built-in courses, run `npm test` and `npm run build`.
