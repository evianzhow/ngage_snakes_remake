# Snakes 3D Remake player guide

## Playing

Choose **Start game** for Initial. **Level select** lets you start any of the twelve stages immediately, shows your best result for each and links to the ranked high scores. Tap or press Enter to skip the course preview.

On your first run, **How to turn** waits for you before the countdown. On touchscreens, tap once on the half of the screen you want to turn toward. On a keyboard, use one of the keys shown for that side. Select **Next** or press Enter to start the countdown. Steering and speed controls become active when it ends. Choose **Options → Reset tutorial prompts** to see the lesson again on your next run.

The blue Evolve Bar under the score shrinks from right to left. Empty it while the clock still has time. The clock in the lower left loses sectors as seconds pass. Your energy is the segmented blue band at lower right, above the orange boost supply.

- Green Energy-Ups give 5 points times your multiplier, restore energy and lengthen the snake. Each site works once in the campaign. If your tail covers the next site, keep moving until it clears. The translucent amber arrow beside your head points to the nearest active path end on your face, or to the nearest available green if there is no such path. It shows direction only, so watch for walls. The arrow disappears while you follow a path.
- Enter a blue Power Path at a large white marker. Follow the floating squares in order through the opposite end. The squares shatter as you touch them. A completed path advances the bar and increases your multiplier. Leaving early resets the multiplier. Try the path again from either end.
- A silver star fills energy and gives 200 points. Floating red pickups recharge boost. Green floor speeds you up and red floor slows you down.
- Violet pyramids break and cost up to two segments. Magenta cubes stay in place and cost up to three. At minimum length (two segments), either impact is fatal. A pyramid also kills you if it drains the last of your energy. A surviving cube hit turns you toward open space and briefly slows you down. In a dead end the snake can reverse from its tail. Touching your body or running out of time also costs a life.
- Collect NGAGE across the first five stages of a chapter for an extra life. Collect the six SNAKES letters on Snaking and finish the stage to enter a timed bonus round. The bonus gives you 35 seconds to collect eight greens for an extra life.

## Progress, points and lives

The blue bar tracks Evolve units. The score is separate. For example, First Steps requires 19 units. Seven greens open a nine-tile path. Moving between its tiles pays eight units and finishing adds four more.

| Action | Evolve units | Points |
| --- | ---: | ---: |
| Collect one green | 1 | 5 × multiplier |
| Follow a new edge between consecutive path tiles | 1 | 10 × multiplier |
| Complete the path | 3 extra, or 4 on First Steps and 21 on Pickup Path | 50 × current multiplier, then raise it by one |
| Collect a star or letter | 0 | 200 for a star, 500 for a letter |
| Clear a stage | — | 10 per remaining second, rounded up |

Breaking a square in the middle of a path does not start a traversal. Start at an endpoint. If you leave early, earned edges still count and cannot pay twice, even in reverse. Hex Run and Paperclip reset the edges after you finish the entire circuit.

Start with three lives, 60 energy and four seconds of boost. Greens restore 15 energy, up to 100. A pyramid costs 25 energy and a cube costs 45. Above minimum length, hitting a cube is survivable even at zero energy. The snake favors the longer clear exit. Steering stays active during the 0.45-second slowdown.

After a loss the snake shrinks and bursts. Retry while you have lives left, or start another run from Level select. On **Map clear** the snake keeps moving, but your time and score are final. The browser saves your best score for each cleared campaign stage. Starting Initial or Pickup Path begins a new NGAGE collection.

## Movement and rendering

Use Q/D or left/right arrows to turn relative to the head. On squares you turn 90°. On hexes you turn 60°, or 120° with A/E. Touch either half to turn or use the outer double arrows on hexes. Queue up to two turns. Hold W/up to boost or S/down to brake. Touch speed controls lock until tapped again. Press Space, P or Escape to pause. **Options** lets you reassign keys or turn on hints.

A looping map repeats in every direction. A black hole carries the head onto the other face. On bordered maps, going beyond a rim also flips you. The camera pitches with you, so steering stays relative to the head.

## Courses

The first six stages use squares. Pickup Path introduces hexes. Hex Run and Paperclip repeat their path chains. See [all twelve timers, speeds and opening gates](solo.md#campaign-settings) or [compare the original recordings](research/README.md).

## Map Creator

New courses use the rules above. Older version 1 maps such as [Center drop](../Center-drop.json) keep their static food and shields. Each diamond adds one progress unit. A bonus letter adds five. Fill the progress requirement before the timer expires.

Choose a grid and a side length from 7 to 32. Looping hex boards need an even width. Select **Infinite loop** or **Bordered** and the face to edit first. **Campaign → Copy** gives you an editable copy of any level. Exporting that copy suggests the original numbered filename. The campaign stays intact.

- **Orbit** is the default drag mode. Drag left or right to rotate around the center. Drag vertically past the edge to flip the board. The selected surface and its food count follow the camera. You can also choose **Top** or **Underside** to animate the flip. The snake starts on top even when you begin editing underneath.
- **Click or tap** to place the selected item on the visible face. A raised item's visible mesh selects its own tile. Hover with a mouse to check the tile and its coordinates. Right-click to erase.
- **Paint** lets you drag a continuous stroke. Holding Shift while dragging also paints. Each stroke is one undo step. Use the arrows, Ctrl/Cmd+Z or Ctrl/Cmd+Shift+Z.
- **Pan** moves the view without rotating. Middle-drag and right-drag also pan. Use the magnifier to toggle zoom or the mouse wheel to zoom around the pointer. Reset view centers the current face and restores the initial tilt.
- **Top and Underside** share coordinates. Clear both tiles before making a hole. Erasing a hole closes both sides. Move **Start** on the top face and keep two clear cells behind it.
- **Energy-Up** adds an independent site even over a speed tile or path. Erase removes the site first. Expand **Course rules & paths** to reorder sites or set how many cycle in order. Zero ordered sites makes all sites available together. Set **Respawn (s)** to zero to make each site single-use.
- **Paint floor** changes a top tile’s sampled color. Pick a swatch first. Colors are rounded to the nearest 4-bit RGB shade. Speed zones and active paths have priority.
- **Add path** starts a lane on the visible face. Choose **Path**, then tap adjacent tiles or drag in Paint mode. Tap an earlier tile to trim everything after it. A selected path is cyan. Set its unlock to a green count or a completed path. Use **Clear** to redraw the same path while keeping its prerequisites.
- Set the timer between 15 and 600 seconds. **Play** tests the current draft without needing to save. Choose **Map Creator** from pause or the result screen to return to the draft with your camera angle and undo history intact. Custom runs keep campaign scores and letters separate. The editor checks tile placement and requires pickups or paths for play. Playtest the layout yourself to check whether it can be completed in time.
- **Save** writes to **My maps** in this browser, including unfinished drafts. Saving an opened map updates its existing entry. Play, edit or delete saved maps from the library. **Export** downloads the current draft as JSON. **Import** opens a separate copy. Save it to keep it in the library. Use these files to move between devices, browser profiles, the hosted game and standalone HTML. Clearing browser storage removes local saves.

See [the map format](../MAPS.md) for the row encoding and module boundaries.
