# Snakes 3D Remake player guide

## Playing

Choose **Start game** for Initial. Each clear unlocks the next stage. **Level select** shows your best result for each stage and links to the ranked high scores. Tap or press Enter to skip the wireframe card. Steering and speed inputs are ignored until the countdown is over.

The blue Evolve Bar under the score shrinks from right to left. Empty it while the clock still has time. The clock in the lower left loses sectors as seconds pass. Your energy is the segmented blue band at lower right, above the orange boost supply.

- Green Energy-Ups give 5 points times your multiplier, restore energy and lengthen the snake. Watch for the next site to light up. The amber pointer indicates a nearby path end or, when no path is active, a green on your face.
- Enter a blue Power Path at a large white marker. Follow the small markers in order through the opposite end. A completed path advances the bar and increases your multiplier. Leaving early resets the multiplier. Try the path again from either end.
- A silver star fills energy and gives 200 points. Floating red pickups recharge boost. Green floor speeds you up and red floor slows you down.
- Peaked walls break. Flat walls cost more energy and redirect the head if an exit is clear. Touching your tail, losing all energy or running out of time costs a life. A clear adds a time bonus.
- Collect NGAGE across the first five stages of a chapter for an extra life. Collect the six SNAKES letters on Snaking and finish the stage to enter a timed bonus round. Pickup placements and rewards are provisional.

## Movement and rendering

Use Q/D or left/right arrows to turn relative to the head. On squares you turn 90°. On hexes you turn 60°, or 120° with A/E. Touch either half to turn or use the outer double arrows on hexes. Queue up to two turns. Hold W/up to boost or S/down to brake. Touch speed controls lock until tapped again. Press Space, P or Escape to pause. **Options** lets you reassign keys or turn on hints.

A looping map repeats in every direction. A black hole carries the head onto the other face. On bordered maps, going beyond a rim also flips you. The camera pitches with you, so steering stays relative to the head.

## Courses

The first six stages use squares. Pickup Path introduces hexes. Hex Run and Paperclip repeat their path chains. Look up opening gates, timers, speeds and unresolved details in the [solo reconstruction notes](solo.md).

## Map Creator

Choose a grid and a side length from 7 to 32. Looping hex boards need an even width. Select **Infinite loop** or **Bordered** and the face to edit first. **Campaign → Copy** gives you an editable copy of any level, including locked ones. The campaign stays intact.

- **Orbit** is the default drag mode. Drag left or right to rotate around the center. Drag vertically past the edge to flip the board. The selected surface and its food count follow the camera. You can also choose **Top** or **Underside** to animate the flip. The snake starts on top even when you begin editing underneath.
- **Click or tap** to place the selected item on the visible face. A raised item's visible mesh selects its own tile. Hover with a mouse to check the tile and its coordinates. Right-click to erase.
- **Paint** lets you drag a continuous stroke. Holding Shift while dragging also paints. Each stroke is one undo step. Use the arrows, Ctrl/Cmd+Z or Ctrl/Cmd+Shift+Z.
- **Pan** moves the view without rotating. Middle-drag and right-drag also pan. Use the magnifier to toggle zoom or the mouse wheel to zoom around the pointer. Reset view centers the current face and restores the initial tilt.
- **Top and Underside** share coordinates. Clear both tiles before making a hole. Erasing a hole closes both sides. Move **Start** on the top face and keep two clear cells behind it.
- **Energy-Up** adds an independent site even over a speed tile or path. Erase removes the site first. Expand **Course rules & paths** to reorder sites or set how many cycle in order. Zero makes all sites available together.
- **Paint floor** changes a top tile’s sampled color. Pick a swatch first. Colors are rounded to the nearest 4-bit RGB shade. Speed zones and active paths have priority.
- **Add path** starts a lane on the visible face. Choose **Path**, then tap adjacent tiles or drag in Paint mode. Tap an earlier tile to trim everything after it. A selected path is cyan. Set its unlock to a green count or a completed path. Use **Clear** to redraw the same path while keeping its prerequisites.
- Set the timer between 15 and 600 seconds. **Play** tests the current draft without needing to save. Choose **Map Creator** from pause or the result screen to return to the draft with your camera angle and undo history intact. Custom runs keep campaign scores and letters separate. The editor checks tile placement and requires pickups or paths for play. Playtest the layout yourself to check whether it can be completed in time.
- **Save** writes to **My maps** in this browser, including unfinished drafts. Saving an opened map updates its existing entry. Play, edit or delete saved maps from the library. **Export** downloads the current draft as JSON. **Import** opens a separate copy. Save it to keep it in the library. Use these files to move between devices, browser profiles, the hosted game and standalone HTML. Clearing browser storage removes local saves.

See [the map format](../MAPS.md) for the row encoding and module boundaries.
