# Snake 3D Remake

A single-player, third-person Three.js game for modern WebGL 2 browsers. Open Snake-3D-Remake.html or use the hosted build. All eight courses are available from Level Select. Open Field-study.html for a partial sketch of the original Snakes opening board, a scale drawing of Snake 3D Remake’s snake and interactive maps of both faces of each course.

## Map Creator

Choose **Map Creator** on the home screen. Select **Square** and type a side length from 7 to 31, or **Hex** and type a radius from 3 to 15 rings. The size readout counts cells on one face. Enter a name, choose **Top** or **Underside** under **Edit first**, then choose **Create map**. To start with an existing course, select **Campaign** and **Copy**. Changes to a copy never change the original.

- **Orbit** is the default drag mode. Drag left or right to rotate around the center. Drag vertically past the edge to flip the board. The selected surface and its food count follow the camera. You can also choose **Top** or **Underside** to animate the flip. The snake starts on top even when you begin editing underneath.
- **Click or tap** to place the selected item on the visible face. A raised item's visible mesh selects its own tile. Hover with a mouse to check the tile and its coordinates. Right-click to erase.
- **Paint** lets you drag a continuous stroke. Holding Shift while dragging also paints. Each stroke is one undo step. Use the arrows, Ctrl/Cmd+Z or Ctrl/Cmd+Shift+Z.
- **Pan** moves the view without rotating. Middle-drag and right-drag also pan. Use the magnifier to toggle zoom or the mouse wheel to zoom around the pointer. Reset view centers the current face and restores the initial tilt.
- **Top and Underside** share the same coordinates. All new maps have two faces with edge flips. A copy of First Light keeps its single face and closed boundaries. A hole opens both sides. Clear the opposite tile before adding a hole and erase the hole before placing food.
- **Start** moves the snake on the top face. Its nose points up. Keep two tiles below the head clear. **Wall** resets the snake on impact. **Block** breaks. Both cost a shield. **Boost** adds a speed pad. Paint food over a boost or a boost over food to combine them. **Letter** moves the one optional N bonus. It gives 500 points and five charge in this run.
- Set the timer between 15 and 600 seconds. **Play** tests the current draft without needing to save. Choose **Map Creator** from pause or the result screen to return to the draft with your camera angle and undo history intact. Custom runs keep campaign scores and letters separate. The editor checks tile placement and requires food for play. Playtest the layout yourself to check whether it can be completed in time.
- **Save** writes to **My maps** in this browser, including unfinished drafts. Saving an opened map updates its existing entry. Play, edit or delete saved maps from the library. **Export** downloads the current draft as JSON. **Import** opens a separate copy. Save it to keep it in the library. Use these files to move between devices, browser profiles, the hosted game and standalone HTML. Clearing browser storage removes local saves.

See [the map format](MAPS.md) for the row encoding and module boundaries.

## Playing

Fill the charge bar before time expires. A gold diamond gives one charge and 100 points times your multiplier. Every five consecutive diamonds raise the multiplier by one, up to 5×. Every third consecutive diamond lengthens the snake. Empty tiles end the streak. Black holes have no diamonds and preserve your streak as you cross. On completion, each remaining second rounded up adds 10 points and each surviving shield adds 250.

A floating pink letter is worth five charge and 500 points once per run. That shortcut lets you finish with up to five diamonds still on the board. The first five courses each hold one slot of N G A G E. Both Gs count separately. Later courses offer a missing slot while the set is incomplete. Completing the word doubles the diamond multiplier, up to 10×. Your collection saves immediately, even if you later run out of time. Collections, completed course records and controls persist in the current browser when local storage is available.

| Action | Primary | Alternate |
| --- | --- | --- |
| Turn left / right | Q / D | ← / → |
| Boost / brake | W / S | ↑ / ↓ |
| Sharp left / right on hexes | A / E | Configurable |
| Pause / resume | Space | P or Esc |

Open the gear on the home or pause screen to remap keys or enable Toast hints. These temporary gameplay messages are off by default. The countdown and course preview remain visible. Select a binding and press a key. Existing bindings swap when possible. Escape cancels capture. Delete clears an alternate. Reset defaults restores the bindings above and turns hints off.

On touchscreens, tap the left or right half of the arena to turn 90° on squares or 60° on hexes. On hex courses, the outermost circles give you 120° turns. Tap Boost or Brake to lock it on. The active button lights up and shows a padlock. Tap again to cruise or tap the other button to switch. The lock survives pause and screen rotation on touch devices. A new run starts at cruising speed.

Steer relative to the head. You can queue up to two turns. Black hatches and violet rims tip the board forward around the snake. The head stays centered as the underside comes into view. Keep going straight through the flip. A rotating 3D preview shows the starting face for 3.25 seconds before the countdown. Tap or press Enter to skip to the countdown. The map stays hidden during play, leaving the underside for you to discover. Each collision costs a shield. Bright pink blocks break on impact. A dark solid wall, a closed boundary or your own body sends you back to the start. Losing your third shield ends the run.

## Demo feel

The scene renders at up to 30 frames per second with a reduced pixel resolution. The score and controls remain sharp. The input and movement clock keep running between renders.

Lock Boost or hold the boost key to build momentum. Unlock it or release the key to coast back to cruising speed. Braking responds faster. The camera widens slightly at speed. The four unique letter meshes hover, spin and flip over their tiles on either face. Diamonds, letters and breakable blocks split into their own polygon faces when the nose reaches them. Hard barriers shed chips and stay in place. Points and shield changes register when you enter the cell.

## Courses

| Course | Grid | Hatches | Steering challenge |
| --- | --- | ---: | --- |
| First Light | Square | 0 | Follow the first straight or turn left into the N passage |
| Switchback | Square | 2 | Turn before the wall and find the first drop |
| Ion Bloom | Hex | 2 | Chain 60° turns across both faces |
| Slipstream | Square | 4 | Brake after blue speed pads to avoid overshooting |
| Over the Edge | Square | 2 | Go around the rim and return through the board |
| Prism Bend | Hex | 4 | Make 120° turns between staggered walls |
| Nightfall | Hex | 4 | Keep your bearings on diagonal runs after a flip |
| Event Horizon | Square | 6 | Handle two rim crossings, speed pads and narrow lanes |

## Field observations

To play the original 2005 game, follow the [Symbian emulator setup and launch guide](docs/symbian-emulator.md). The browser game runs independently of the emulator.

The archived 2005 Nokia N-Gage release of [Snakes](https://archive.org/details/Nokia_N-Gage_Snakes_v0.2.1.9) is a native Symbian application. A Java MIDlet emulator could not load it. I ran it in [EKA2L1](https://github.com/EKA2L1/EKA2L1) and made several passes on Initial. I saw the star straight ahead, a green pickup and the walled letter pocket to the left. I timed out with 200 points. The sketch records approximate observations. I did not collect the N, clear the original board or test later original stages.

The monochrome introduction lets the player see the grid before color marks individual regions. Dark seams define the lanes. A pointed red head, thin linked body and tapered end keep the heading legible. Snake 3D Remake uses its own polygon models and courses, a mint silhouette, and a wireframe opening that resolves into color before timed play. There is no fixed landscape behind the rotating playfield.

[All About Symbian](https://www.allaboutsymbian.com/reviews/item/Snakes.php) describes the five letters and [GameSpot](https://www.gamespot.com/reviews/snakes-review/1900-6117072/) describes the multiplier, power paths and timed objectives. A [later handset review](https://www.allaboutngage.com/reviews/item/Snakes1.php) describes the holes. The [N-Snakes gallery](https://raddev.itch.io/n-snakes) informed the color contrast. The linked YouTube video was inaccessible. The scores, charge values, geometry and timing here are Snake 3D Remake design choices. The distribution contains no original game or emulator files.

## Development

Use Node.js 22.12+ and npm. Run `npm ci` and `npm run dev`. Run `npm run build` to generate the hosted game and field-study.html in dist, plus the portable Snake-3D-Remake.html and Field-study.html in the project root. The game includes the Three.js and font notices. The atlas uses the same eight tile maps as the game. Reference routes for the atlas and tests live separately in scripts/routes.js.

- `npm test` checks the map format, draft editing, storage, geometry, pickups, timers, scoring, collisions and all eight campaign routes.
- `npm run test:browser` runs all four Chromium suites with the development server running. Run `node tests/creator.mjs` for the editor alone. Set `STANDALONE=1` for that suite to serve the single-file build directly to Chromium through Playwright.
- With the development server at localhost port 5173, run `node tests/browser.mjs` for Chromium keyboard playthroughs of courses 1, 3 and 5. The test supplies animation timestamps and sends keyboard events without modifying game state.
- Run `node tests/viewport.mjs` to check orientation changes, key swaps, persistence, pause and restore defaults.
- Run `node tests/touch.mjs` to test speed locks and complete First Light and Prism Bend with emulated touch taps in Chromium. The routes exercise both screen halves and both sharp turns.

All four browser scripts accept URL and CHROMIUM environment variables. Chromium defaults to /usr/bin/chromium.
