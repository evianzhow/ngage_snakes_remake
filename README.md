# Snakes 3D Remake

Follow a trail of diamonds, slide through a hole, and keep steering as the board flips beneath you. **Snakes 3D Remake** is a single-player browser game inspired by *Snakes* on the Nokia N-Gage. It includes eight original courses and a 3D editor for building your own.

<picture>
  <source media="(max-width: 480px)" srcset="docs/screenshots/main-menu-portrait.png">
  <img src="docs/screenshots/main-menu.png" alt="Snakes 3D Remake main menu with pixel lettering and a mint snake winding across a floating board">
</picture>

[**Play online**](https://evianzhow.github.io/ngage_snakes_remake/) · [Quick start](#quick-start) · [Controls](#controls) · [Map Creator](#map-creator) · [Player guide](docs/player-guide.md) · [Development](#development) · [Credits](#credits)

## Quick start

Use Node.js 22.12 or newer, npm, and a browser with WebGL 2. Install the dependencies and start the development server from the repository root.

```sh
npm ci
npm run dev
```

Open the local URL Vite prints, usually [http://localhost:5173](http://localhost:5173). Choose **Start game** to play First Light or **Level select** to jump to any course. The game runs without an emulator, ROM, or account.

For offline play, run `npm run build` and open `Snake-3D-Remake.html` in your browser.

## How to play

![First Light gameplay with a mint snake collecting gold diamonds beside a floating pink N](docs/screenshots/first-light.png)

Fill the charge bar before the timer runs out. Chain diamonds to grow your snake and raise your multiplier. A pink letter gives five charge and 500 points. Collect all five **N G A G E** letters across the campaign to double your multiplier.

On **Ion Bloom**, follow the opening trail straight into the black hole. The board pitches forward around the snake’s head, and the trail continues on the underside. Keep going straight through the flip to hold your streak.

| Ion Bloom · Top | Ion Bloom · Underside |
| --- | --- |
| ![The snake approaches a hole through a line of diamonds on the blue hex grid](docs/screenshots/ion-bloom-top.png) | ![The snake emerges onto a purple hex grid with the A collectible on the left](docs/screenshots/ion-bloom-underside.png) |

You have three shields. Bright pink blocks break on impact. Solid walls, closed edges, and your own tail send you back to the start. Each hit costs one shield.

## Controls

Steer relative to the snake’s head. You can queue two turns ahead.

| Action | Keyboard | Touch |
| --- | --- | --- |
| Turn left / right | Q / D or ← / → | Tap the left or right half |
| Sharp turn on hex grids | A / E | Tap the outer double arrows |
| Boost / brake | Hold W / S or ↑ / ↓ | Tap Boost or Brake to lock, then tap again to release |
| Pause / resume | Space, P, or Esc | Tap pause, then resume |
| Skip the course preview | Enter | Tap the board |

A standard turn is 90° on squares and 60° on hexes. Sharp turns are 120°. Use the gear on the home or pause screen to remap keys or enable hints. The [player guide](docs/player-guide.md) covers scoring, momentum, and all eight courses.

## Map Creator

![Map Creator showing Prism Bend, the top and underside selectors, and the 3D tile palette](docs/screenshots/map-creator.png)

Choose **Map Creator** to start a square or hex map, or copy a campaign course. Drag horizontally to orbit and vertically to flip the board. Click or tap to place a tile. **Paint** lets you draw an entire path in one undoable stroke.

Try **Import** with [Center-drop.json](Center-drop.json). Choose **Play** and go straight through the center hole to pick up the only diamond on the underside. Return to the editor from the result screen to try a different layout. Your camera and undo history stay intact.

**Save** keeps a draft in this browser. **Export** writes a JSON file you can share or back up. Custom runs leave campaign scores and letters untouched.

[Editor controls](docs/player-guide.md#map-creator) · [Map format and validation](MAPS.md) · [Campaign maps](src/maps/campaign.json)

## Development

The game uses Three.js, Vite, and JavaScript modules. The [simulation](src/game.js) and [grid math](src/maps/grid.js) run independently of the browser. Gameplay, previews, and the editor share the [3D playfield](src/playfield.js). Both faces occupy the same plane, with one double-sided rim per hole.

| Command | Purpose |
| --- | --- |
| `npm test` | Check gameplay, map validation, editing, storage, geometry, and all eight campaign routes |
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

For gameplay or editor changes, include a regression test and run the relevant browser suite. If you change a campaign layout, update its [reference route](scripts/routes.js) and run `npm test` and `npm run build`. The atlas and tests use those routes. The game reads the map itself.

For bug reports, include the course or exported map, browser, input method, and steps to reproduce the issue.

## Credits

Open **Credits** on the main menu to see the games that inspired this project.

![In-game credits with links to the original manual and the N-Snakes project](docs/screenshots/credits.png)

- **[Snakes for Nokia N-Gage (2005)](https://allaboutsymbian.com/images/ngage/manuals/User%20Manual%20snakes%20DLC.pdf)** was developed by **IOMO**, produced by **J. Dan Scott**, and published by **Nokia**. Its two-sided courses, low chase camera, and angular snake inspired this browser game. The original manual lists the full team on page 8.
- **[N-Snakes](https://raddev.itch.io/n-snakes)** is an earlier remake for Windows and Android by **[Achraf Rad](https://raddev.itch.io/)**, who publishes as **Saturn Games / Rad Games**. The contrast between its bright pickups and darker tiles influenced our palette.
- **Snakes 3D Remake** is an independent fan project built with [Three.js](https://threejs.org/). Thanks to the [EKA2L1 team](https://github.com/EKA2L1/EKA2L1) for making it possible to study the original game.

## Field observations

The opening course of the 2005 N-Gage game was studied in [EKA2L1](https://github.com/EKA2L1/EKA2L1). The study reached 200 points on **Initial** before time ran out. The opening sketch is partial. Open `Field-study.html` after building to see the sketch, snake proportions, and an interactive atlas of the remake’s courses.

The monochrome opening, dark grid seams, and tapered silhouette informed the visual design. The remake uses its own models, courses, scoring, and timing. It renders the scene at up to 30 FPS with subtle pixelation while keeping the interface sharp and input responsive.

The [archived N-Gage screenshots](https://allaboutsymbian.com/n-gage-games/original/item/snakes.php) show a low-poly arcade maze suspended in darkness. Colored tiles recede toward a black horizon, wide gaps define each lane, and bright outlines separate the snake from the floor. Our menu carries those contrasts into a pixelated 3D board with a custom stepped wordmark.

Further reading includes [All About Symbian on the letters](https://www.allaboutsymbian.com/reviews/item/Snakes.php), [GameSpot on timed objectives and multipliers](https://www.gamespot.com/reviews/snakes-review/1900-6117072/), and [All About N-Gage on holes](https://www.allaboutngage.com/reviews/item/Snakes1.php).

See the [Symbian emulator guide](docs/symbian-emulator.md) for the original game setup. This repository includes no original game files, phone ROM, or emulator. The build includes third-party notices for Three.js and the bundled fonts.
