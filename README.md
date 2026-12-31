# Snakes 3D Remake

Empty the blue Evolve Bar before time runs out. **Snakes 3D Remake** is a single-player Three.js game inspired by *Snakes* on the Nokia N-Gage. All twelve stages are open from the start. The first six use square tiles and the next six use hexagons. It includes a 3D editor for correcting layouts and building new ones.

<picture>
  <source media="(max-width: 480px)" srcset="docs/screenshots/main-menu-portrait.png">
  <img src="docs/screenshots/main-menu.png" alt="Snakes 3D Remake main menu with a red wordmark and six indigo menu ribbons">
</picture>

[**Play Nokia N-GAGE Snakes 3D Remake online**](https://blog.evianzhow.com/ngage_snakes_remake/) · [Quick start](#quick-start) · [Controls](#controls) · [Map Creator](#map-creator) · [Player guide](docs/player-guide.md) · [Original-game study](docs/research/README.md) · [Development](#development) · [Credits](#credits)

## Quick start

Use Node.js 22.12 or newer, npm, and a browser with WebGL 2. Install the dependencies and start the development server from the repository root.

```sh
npm ci
npm run dev
```

Open the local URL Vite prints, usually [http://localhost:5173](http://localhost:5173). Choose **Start game** to begin Initial or **Level select** to jump straight to any of the twelve stages and view high scores. The game runs without an emulator, ROM, or account.

For offline play, run `npm run build` and open `Snake-3D-Remake.html` in your browser.

## How to play

| Initial · Square | Hex Run · Hex |
| --- | --- |
| ![The red snake approaches the silver Energy Max star on Initial’s square grid](docs/screenshots/initial.png) | ![White markers shatter as the snake follows a blue Power Path between violet pyramids on Hex Run](docs/screenshots/hex-run.png) |

Follow green Energy-Ups to recharge and grow. Each campaign site supplies one pickup. Ordered sites light up in sequence and wait for the tail to move clear. Enter a blue Power Path at either end. Its floating squares shatter on contact. Follow the route through the last tile to raise the multiplier. Leaving early resets the multiplier. A high score alone cannot clear the stage.

The clock is at lower left. Energy and boost share the lower-right gauge. Violet pyramids shatter. Magenta cubes deflect the snake toward open space and cost up to three segments. Either wall is fatal at the two-segment minimum. A pyramid can also drain the last of your energy. Avoid your tail. Finishing quickly earns a time bonus.

Campaign fields repeat on the same face. In custom courses, a black hole flips the board under you. Bordered courses also flip at the rim.

## Controls

On your first run, **How to turn** shows the controls and waits for **Next** before starting the countdown. Replay it with **Options → Reset tutorial prompts**. Steer relative to the snake’s head. You can queue two turns ahead.

| Action | Keyboard | Touch |
| --- | --- | --- |
| Turn left / right | Q / D or ← / → | Tap the left or right half |
| Sharp turn on hex grids | A / E | Tap the outer double arrows |
| Boost / brake | Hold W / S or ↑ / ↓ | Tap Boost or Brake to lock, then tap again to release |
| Pause / resume | Space, P, or Esc | Tap pause, then resume |
| Skip the course preview | Enter | Tap the board |

Steering and speed changes take effect only after the countdown. A standard turn is 90° on squares and 60° on hexes. Sharp turns are 120°. Use **Options** on the home screen or the gear on pause to remap keys or enable hints. The [player guide](docs/player-guide.md) covers scoring, momentum, and all twelve courses.

## Map Creator

![Map Creator with a tilted view of Hex Run, its Power Paths and walls, and the tile palette on the right](docs/screenshots/map-creator.png)

Choose **Map Creator** to start a square or hex map, or copy a campaign course. Drag horizontally to orbit and vertically to flip the board. Click or tap to place a tile. **Paint** lets you draw an entire path in one undoable stroke. Expand **Course rules & paths** to edit the edge mode, pickup order, unlock gates, speed and Evolve target.

Try **Import** with [Center-drop.json](Center-drop.json). Choose **Play** and go straight through the center hole to pick up the only diamond on the underside. Return to the editor from the result screen to try a different layout. Your camera and undo history stay intact.

**Save** keeps a draft in this browser. **Export** writes a JSON file you can share or back up. Custom runs leave campaign scores and letters untouched.

[Editor controls](docs/player-guide.md#map-creator) · [Map format and validation](MAPS.md) · [Campaign maps](src/maps/campaign/)

## Development

The game uses Three.js, Vite, and JavaScript modules. The [simulation](src/game.js) and [grid math](src/maps/grid.js) run independently of the browser. Gameplay, previews, and the editor share the [3D playfield](src/playfield.js). Both faces occupy the same plane, with one double-sided rim per hole.

| Command | Purpose |
| --- | --- |
| `npm test` | Check gameplay, map validation, editing, storage, geometry, and all twelve campaign routes |
| `npm run build` | Build the static site in `dist/` and the standalone game and field study in the project root |
| `npm run preview` | Serve the production build locally |
| `npm run test:browser` | Run the editor, viewport, keyboard, and touch suites against a running dev server |

### GitHub Pages

Every push to `main` runs the [Pages workflow](.github/workflows/pages.yml). It installs dependencies, runs the tests, builds the game, and publishes only `dist/` after the build succeeds. The [game](https://blog.evianzhow.com/ngage_snakes_remake/) and [field study](https://blog.evianzhow.com/ngage_snakes_remake/field-study.html) share the same deployment.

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

[Open an issue](https://github.com/evianzhow/ngage_snakes_remake/issues/new/choose) to report a **bug**, request a **feature** or suggest a **map enhancement**. Use the map form for level balance and reconstruction corrections. You can propose a change without editing the map yourself.

Each stage has a standalone JSON file in [src/maps/campaign](src/maps/campaign/). To propose a playability fix for one stage, such as [First Steps](src/maps/campaign/02-first-steps.json), follow these steps.

1. Choose **Map Creator → Campaign → Copy** for that level, or import its JSON directly.
2. Edit and **Play** the map. Try both a clean route and a recovery after a missed turn.
3. **Export** the result and replace the matching numbered JSON file. Keep the filename and its position in the campaign list to preserve score slots. The normal build reads the preset directly.
4. Run `npm test` and `npm run build`. In your pull request, describe the problem, the route you tried and how much time remained. Include the changed preset and any relevant test or documentation updates.

For gameplay or editor changes, include a regression test and run the relevant browser suite. The field study and tests [search for playable routes](scripts/routes.js) from the current presets. If a change corrects the reconstruction, cite the recording, timestamp and landmark when possible. Balance changes are welcome too.

## Credits

Open **Credits** on the main menu to see the games that inspired this project.

![Credits for the original N-Gage game by IOMO and Nokia, Achraf Rad’s N-Snakes remake and the browser edition](docs/screenshots/credits.png)

- **[Snakes for Nokia N-Gage (2005)](https://allaboutsymbian.com/images/ngage/manuals/User%20Manual%20snakes%20DLC.pdf)** was developed by **IOMO**, produced by **J. Dan Scott**, and published by **Nokia**. Its two-sided courses, low chase camera, and angular snake inspired this browser game. The original manual lists the full team on page 8.
- **[N-Snakes](https://raddev.itch.io/n-snakes)** is an earlier remake for Windows and Android by **[Achraf Rad](https://raddev.itch.io/)**, who publishes as **Saturn Games / Rad Games**. The contrast between its bright pickups and darker tiles influenced our palette.
- **Snakes 3D Remake** is an independent fan project built with [Three.js](https://threejs.org/). Thanks to the [EKA2L1 team](https://github.com/EKA2L1/EKA2L1) for making it possible to study the original game.

## Field observations

The [original-game study](docs/research/README.md) compares two EKA2L1 sessions with a separate playthrough. It includes timestamped pickup and route evidence, movement speeds and countdown measurements. On Triple Path the same first seven green sites recurred across attempts. On Branches the players collected greens in different orders. These observations informed the editor's ordered and simultaneous pickup settings.

The [campaign settings and playtests](docs/solo.md) explain where the remake differs. Green sites can return in the recordings, but each pays once in the campaign. The reference recording stops shortly after Double Diamond begins, so most of that course is a proposed layout.

Open the [interactive field study](https://blog.evianzhow.com/ngage_snakes_remake/field-study.html) or build and open `Field-study.html` to trace a simulated solution for each preset. The [emulator guide](docs/symbian-emulator.md) covers the original game setup.

Further reading includes [All About Symbian on the letters](https://www.allaboutsymbian.com/reviews/item/Snakes.php), [GameSpot on timed objectives and multipliers](https://www.gamespot.com/reviews/snakes-review/1900-6117072/), and [All About N-Gage on holes](https://www.allaboutngage.com/reviews/item/Snakes1.php).

This repository includes no original game files, phone ROM, or emulator. The build includes third-party notices for Three.js and the bundled fonts.

## License

The original code, artwork, documentation, and research write-ups in **Snakes 3D Remake** are licensed under [Creative Commons Attribution-NonCommercial 4.0 International (CC BY-NC 4.0)](https://creativecommons.org/licenses/by-nc/4.0/). See [LICENSE](LICENSE) for the full terms.

You may share and adapt this material for noncommercial purposes, including personal play, teaching, and research. When sharing, credit the project and its contributors, link to the [source repository](https://github.com/evianzhow/ngage_snakes_remake) and the license, retain the required notices, and indicate any changes.

This is an unofficial fan project. The license covers only original contributions to the remake. It grants no rights to third-party material from the original *Snakes* game or to third-party trademarks. Three.js retains its MIT license, and Orbitron, Space Grotesk, and Space Mono retain their SIL Open Font License 1.1 terms.
