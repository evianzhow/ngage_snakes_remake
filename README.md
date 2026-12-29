# Snakes 3D Remake

Empty the blue Evolve Bar before time runs out. **Snakes 3D Remake** is a single-player Three.js game inspired by *Snakes* on the Nokia N-Gage. This branch reconstructs twelve square and hex stages from the SnakesLab playback study. It includes a 3D editor for correcting layouts and building new ones.

<picture>
  <source media="(max-width: 480px)" srcset="docs/screenshots/main-menu-portrait.png">
  <img src="docs/screenshots/main-menu.png" alt="Snakes 3D Remake main menu with a red wordmark and six indigo menu ribbons">
</picture>

[**Published main branch**](https://evianzhow.github.io/ngage_snakes_remake/) · [Quick start](#quick-start) · [Controls](#controls) · [Map Creator](#map-creator) · [Player guide](docs/player-guide.md) · [Development](#development) · [Credits](#credits)

## Quick start

Use Node.js 22.12 or newer, npm, and a browser with WebGL 2. Install the dependencies and start the development server from the repository root.

```sh
npm ci
npm run dev
```

Open the local URL Vite prints, usually [http://localhost:5173](http://localhost:5173). Choose **Start game** to begin Initial or **Level select** to replay an unlocked course and view high scores. The game runs without an emulator, ROM, or account.

For offline play, run `npm run build` and open `Snake-3D-Remake.html` in your browser.

## How to play

| Initial · Square | Hex Run · Hex |
| --- | --- |
| ![A red snake approaches the Energy Max star](docs/screenshots/initial.png) | ![A blue Power Path through a repeating hex field](docs/screenshots/hex-run.png) |

Follow green Energy-Ups to recharge and grow. Some appear in a fixed order. Others return independently. Enter a blue Power Path at either end and stay on it through the last tile to raise the multiplier. Leaving early resets the multiplier. A high score alone cannot clear the stage.

The clock is at lower left. Energy and boost share the lower-right gauge. Peaked magenta walls shatter, and solid walls deflect the head at a higher energy cost. Avoid your tail. Completing a stage unlocks the next one. Your best times are reflected in the time bonus.

Campaign fields repeat on the same face. In custom courses, a black hole flips the board under you. Bordered courses also flip at the rim.

## Controls

Steer relative to the snake’s head. You can queue two turns ahead.

| Action | Keyboard | Touch |
| --- | --- | --- |
| Turn left / right | Q / D or ← / → | Tap the left or right half |
| Sharp turn on hex grids | A / E | Tap the outer double arrows |
| Boost / brake | Hold W / S or ↑ / ↓ | Tap Boost or Brake to lock, then tap again to release |
| Pause / resume | Space, P, or Esc | Tap pause, then resume |
| Skip the course preview | Enter | Tap the board |

A standard turn is 90° on squares and 60° on hexes. Sharp turns are 120°. Use **Options** on the home screen or the gear on pause to remap keys or enable hints. The [player guide](docs/player-guide.md) covers scoring, momentum, and all twelve courses.

## Map Creator

![Map Creator showing Hex Run, the top and underside selectors, and the 3D tile palette](docs/screenshots/map-creator.png)

Choose **Map Creator** to start a square or hex map, or copy a campaign course. Drag horizontally to orbit and vertically to flip the board. Click or tap to place a tile. **Paint** lets you draw an entire path in one undoable stroke. Expand **Course rules & paths** to edit the edge mode, pickup order, unlock gates, speed and Evolve target.

Try **Import** with [Center-drop.json](Center-drop.json). Choose **Play** and go straight through the center hole to pick up the only diamond on the underside. Return to the editor from the result screen to try a different layout. Your camera and undo history stay intact.

**Save** keeps a draft in this browser. **Export** writes a JSON file you can share or back up. Custom runs leave campaign scores and letters untouched.

[Editor controls](docs/player-guide.md#map-creator) · [Map format and validation](MAPS.md) · [Campaign maps](src/maps/campaign.json)

## Development

The game uses Three.js, Vite, and JavaScript modules. The [simulation](src/game.js) and [grid math](src/maps/grid.js) run independently of the browser. Gameplay, previews, and the editor share the [3D playfield](src/playfield.js). Both faces occupy the same plane, with one double-sided rim per hole.

| Command | Purpose |
| --- | --- |
| `npm test` | Check gameplay, map validation, editing, storage, geometry, and all twelve campaign routes |
| `npm run build` | Build the static site in `dist/` and the standalone game and field study in the project root |
| `npm run preview` | Serve the production build locally |
| `npm run test:browser` | Run the editor, viewport, keyboard, and touch suites against a running dev server |

### GitHub Pages

Every push to `main` runs the [Pages workflow](.github/workflows/pages.yml). It installs dependencies, runs the tests, builds the game, and publishes only `dist/` after the build succeeds. The [game](https://evianzhow.github.io/ngage_snakes_remake/) and [field study](https://evianzhow.github.io/ngage_snakes_remake/field-study.html) share the same deployment.

For a fork, select **GitHub Actions** under **Settings → Pages → Build and deployment**. Run **Deploy GitHub Pages** from the Actions tab on `main` or push a commit to that branch. Relative asset paths allow the build to run under a different repository name.

### Browser tests

Leave `npm run dev` running and use a second terminal. The tests use Playwright Core with an installed Chrome or Chromium browser. Set `CHROMIUM` to its executable if it differs from `/usr/bin/chromium`. Set `URL` if Vite uses a different address from `http://localhost:5173/`.

On Windows with Chrome installed in its default system location, run these commands in PowerShell.

```powershell
$env:CHROMIUM = "$env:ProgramFiles\Google\Chrome\Application\chrome.exe"
npm run test:browser
```

Run one suite with `node tests/creator.mjs`, `node tests/viewport.mjs`, `node tests/browser.mjs`, or `node tests/touch.mjs`. To test the standalone editor after building, set `STANDALONE=1` in the environment for `node tests/creator.mjs`. Screenshots go to `.work/`.

### Contributing

For gameplay or editor changes, include a regression test and run the relevant browser suite. If you change a campaign layout, run `npm test` and `npm run build`. The atlas and tests [search for playable routes](scripts/routes.js). The game reads the map itself.

For bug reports, include the course or exported map, browser, input method, and steps to reproduce the issue.

## Credits

Open **Credits** on the main menu to see the games that inspired this project.

![In-game credits with links to the original manual and the N-Snakes project](docs/screenshots/credits.png)

- **[Snakes for Nokia N-Gage (2005)](https://allaboutsymbian.com/images/ngage/manuals/User%20Manual%20snakes%20DLC.pdf)** was developed by **IOMO**, produced by **J. Dan Scott**, and published by **Nokia**. Its two-sided courses, low chase camera, and angular snake inspired this browser game. The original manual lists the full team on page 8.
- **[N-Snakes](https://raddev.itch.io/n-snakes)** is an earlier remake for Windows and Android by **[Achraf Rad](https://raddev.itch.io/)**, who publishes as **Saturn Games / Rad Games**. The contrast between its bright pickups and darker tiles influenced our palette.
- **Snakes 3D Remake** is an independent fan project built with [Three.js](https://threejs.org/). Thanks to the [EKA2L1 team](https://github.com/EKA2L1/EKA2L1) for making it possible to study the original game.

## Field observations

The [reconstruction notes](docs/solo.md) cover the source atlas, stage settings, evidence and open questions. The layouts are working models. Double Diamond is mostly inferred, and the bonus layout and scoring coefficients are provisional. The editor exposes those assumptions for playtesting. Open `Field-study.html` after building to trace simulated solutions.

The painting and geometry use browser-native assets. Flat shaded red links, black seams, magenta structures, a wireframe intro and a low chase camera follow the recorded screen layout. Rendering is capped at 30 FPS while movement and input use the browser animation clock.

Further reading includes [All About Symbian on the letters](https://www.allaboutsymbian.com/reviews/item/Snakes.php), [GameSpot on timed objectives and multipliers](https://www.gamespot.com/reviews/snakes-review/1900-6117072/), and [All About N-Gage on holes](https://www.allaboutngage.com/reviews/item/Snakes1.php).

See the [Symbian emulator guide](docs/symbian-emulator.md) for the original game setup. This repository includes no original game files, phone ROM, or emulator. The build includes third-party notices for Three.js and the bundled fonts.
