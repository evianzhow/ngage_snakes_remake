# Snakes 3D Remake map format

A map is a versioned JSON document. The editor, library, game and atlas use the same tile data. The eight built-in documents are in [campaign.json](src/maps/campaign.json). A custom file contains one document.

## A playable hex example

Save this JSON as a file and open it with **Map Creator → Import**. Going straight through the center drops the snake onto the gold diamond on the underside.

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

## Coordinates

Each string represents an axial row with increasing q. Rows run in order of increasing r. Both faces share the same tile coordinates on the plane y = 0. A tile’s side determines its color and the direction in which its objects rise. The floor has zero thickness. The first face is the top and the optional second face is the underside. When a second face exists, crossing a rim flips surfaces. The runtime uses s = 1 for the top and s = −1 for the underside.

| Grid | Size field | Rows | First q of row r | Cells in row r |
| --- | --- | --- | --- | --- |
| Square | Side length d, 7–31 | d | −(d−1)/2 | d |
| Hex | Radius n, 3–15 | 2n+1 | max(−n, −n−r) | 2n+1−abs(r) |

For a square, r starts at −(d−1)/2. Half-integer coordinates keep the pivot centered on even squares. For a hexagon, r starts at −n. Hex cells satisfy max(abs(q), abs(r), abs(q+r)) ≤ n. A radius of 3 has row lengths 4, 5, 6, 7, 6, 5, 4. No padding or off-board sentinels are needed.

## Tiles and fields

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

The name has up to 24 characters. Time is a whole number of seconds from 15 to 600. Speed is a number from 1 to 5 cells per second before modifiers. New maps default to 90 seconds at 2.4 cells per second. At least one food tile is required to play. Campaign hints and letter progression are campaign-specific. Portable files omit the hint and always use an N for a bonus. The importer accepts files up to 64 KiB.

## Editing in 3D

Camera angles and zoom belong to the editing session. They do not change tile coordinates or the version 1 file format. Flipping the camera changes the active face. A ray through the pointer selects a visible object first, then intersects the shared board plane. This lets the editor pick a hole even though the hole has no floor. Both sides use one opening with a shared double-sided rim.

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
| [game.js](src/game.js) and [arena.js](src/arena.js) | Simulation and Three.js rendering for any decoded map |
| [routes.js](scripts/routes.js) | Reference solutions used by regression tests and the atlas |

An edit changes a private copy. Each new run decodes a fresh set of objects, so collecting food or breaking a block cannot modify the source map. The simulation never needs a route to play a new map. When changing the built-in courses, update the reference solutions and run `npm test` and `npm run build`.
