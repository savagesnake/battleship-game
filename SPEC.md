# Ironclad Grid — Game Spec

> **Source of truth for features.** If code and this spec disagree, the spec wins until the spec is updated. Change this file first, then the code.

## 1. Overview

A two-player guessing game. Each player secretly places a fleet of five ships on their own 14×14 grid, then players take turns calling coordinates to sink the opponent's ships. The first player to sink the entire enemy fleet wins.

**Name.** The game is called **Ironclad Grid**. Player-facing text (titles, ship names, messages) must not use "Battleship" as a name.

This is a rebuild of the earlier [simple-battleship](https://github.com/savagesnake/simple-battleship) experiment (a 1-D, single-ship, `prompt()`-based prototype) as a full grid-based browser game (now 14×14).

**Goal for v1:** correct, playable and polished: a modern look, with animation that makes every shot feel like something happened (see §8.2).

## 2. Game modes

| Mode | Status | Description |
|---|---|---|
| **vs Computer** | **v1** | One human against a computer opponent. |
| **vs Player (online)** | Planned, after v1 | Two humans, each on their own device, joined by a room code or link. Not built in v1. |

- Hot-seat (two players sharing one device) is dropped. vs Player will be online instead.
- The main menu has one **Play** button, which starts a vs Computer game. vs Player isn't shown anywhere in the game until it's built.
- The game logic must still be structured so online play can be added later without rewriting `src/game/` (see §9.1).
- Play and the theme picker (§8.1) sit together on the main menu, so players set up their match on one screen.

## 3. Board

- Each player has two 14×14 grids:
  - **Ocean grid ("Your fleet"):** the player's own fleet, plus pegs for the opponent's shots against it.
  - **Target grid:** tracks the player's own shots at the opponent. Enemy ships are never shown here unless sunk (see §5.3).
- **Arrangement:** on wide windows the boards sit side by side, own fleet on the left and Target on the right. On tall windows (phones) they stack, Target on top. The game picks whichever draws the cells larger, and switches without losing the game when the window is resized.
- **Rows** are labelled with letters **A–N**, top to bottom, down the left side. **Columns** are numbered **1–14**, left to right, across the top.
- A coordinate is written row letter then column number, like `C7` (row C, column 7).
- Internally, cells use zero-based `{ row: 0–13, col: 0–13 }`. The size is the single constant `BOARD_SIZE`.

## 4. Fleet and placement

### 4.1 Fleet

| Ship | Length | Width |
|---|---|---|
| Carrier | 5 | 2 |
| Dreadnought | 4 | 1 |
| Cruiser | 3 | 1 |
| Submarine | 3 | 1 |
| Destroyer | 2 | 1 |

Total: 22 cells per fleet (the Carrier is 5 × 2 = 10 cells).

Ship names shown to players come from the theme (§8.1). Internally the 4-cell ship's id is still `Battleship`; it is never displayed.

### 4.2 Placement rules

- Ships are placed **horizontally or vertically** (no diagonals). Each ship covers a rectangle of length × width cells; its start is the top-left cell. A horizontal Carrier spans 5 columns and 2 rows, a vertical one 5 rows and 2 columns.
- Ships must fit entirely on the grid.
- Ships **may not overlap**. Ships may touch each other.
- Placement is secret: the opponent never sees it.

### 4.3 Placement UI

- Player selects a ship, hovers to preview it on the ocean grid, presses **R** (or a Rotate button) to toggle orientation, and clicks to place.
- Invalid placements show a red/invalid preview and cannot be confirmed.
- A **Randomize** button places the whole fleet randomly (valid placement guaranteed).
- A **Reset** button clears the board.
- **Ready** is enabled only when all five ships are placed.
- The computer always places its fleet randomly.
- The preview shows the ship itself over green cells where it would go.
- After a ship is placed, the next unplaced ship is selected automatically.
- Selecting an already-placed ship in the list picks it back up off the board so it can be moved. Once every ship is placed, clicking a ship on the grid does the same and keeps the way it was facing.
- On touch screens (no hover), tapping a cell places the selected ship there; an invalid tap shows why in the hint line.
- Pressing Ready creates the computer's fleet and hands both fleets to Battle.
- A small **Main menu** button (Pirate: "Back to port") sits on the right of the top bar, in the same spot as Surrender in battle. It returns to the main menu at any time before Ready. With no ships placed it leaves straight away; once any ship is placed it asks first ("Leave setup? Your ship placement will be lost." with **Stay** / **Leave**; Esc also closes it). The chosen theme is kept.

## 5. Turns and shooting

### 5.1 Turn order

- The human shoots first.
- **A turn is exactly one shot, whether it hits or misses.** Then the turn passes to the opponent.
- A player cannot shoot a cell they have already shot. Clicking it does nothing and does not use the turn.

### 5.2 Shot results

| Result | Announcement | Shooter's target grid | Defender's ocean grid |
|---|---|---|---|
| **Miss** | "Miss" | White peg on that cell | White peg on that cell |
| **Hit** | "Hit — *ship name*" (e.g. "Hit — Cruiser") | Red peg on that cell | Red peg on the ship's hole |
| **Sunk** | "You sank my *ship name*!" | Red pegs; the sunk ship's outline is revealed | Ship is marked as sunk |

- A ship is **sunk** when every one of its cells has a red peg. The owner announces it (shown as a message to both players).
- When a sunk ship is drawn with the theme's damaged art (Classic and Pirate), its hit markers are left off: the burning art shows the damage. Hits on ships still afloat always keep their marker (on the Target grid it's the only sign of an unsunk hit), and misses always show.
- The announcement is shown in a status/message area and stays visible until the next shot.
- The status area is the top bar. Its large line is the turn ("Your turn" / "Computer is aiming…"); the smaller line under it is who fired where plus the announcement (e.g. "You fired at B7: Hit — Cruiser", "Computer fired at C5: Miss").
- A shot's result is only shown once its shell lands. The player can fire again shortly after the computer's reply lands.
- The board the next shot will land on is lit and outlined; the other is slightly shaded. Hovering an open Target cell shows a reticle and picks out its row and column; cells already shot show none.
- Each board's title line shows hits out of shots taken against it. A fleet strip under it shows which of the five ships are still afloat; on tall windows only the enemy's strip is shown. The enemy strip uses announced sinkings only.

### 5.3 Win condition

- When all five of a player's ships are sunk, the opponent wins immediately.
- The game-over screen shows the winner and simple stats: shots taken, hits, and accuracy (`hits / shots`), echoing the original prototype's accuracy rating.
- Options: **Play again** (same mode) or **Main menu**.
- After the winning shot, the board stays visible for a short pause (~2.2 s) so the final announcement can be read, then the game-over screen opens. It shows stats for both players.
- Once the game is over, the loser's view also shows where the winner's remaining ships were, faded on the Target grid, so the player can see what they were up against.

### 5.4 Surrender

- While a game is in progress, a small **Surrender** button sits on the right of the top bar. It's hidden once the game has ended.
- Pressing it opens a confirmation ("Surrender? This counts as a loss." with **Keep fighting** / **Surrender**). The game is paused while it's open: a pending computer shot waits (a shell already in the air still lands). **Keep fighting** or **Esc** closes it and play continues.
- Surrender is allowed on either player's turn, including while the computer is aiming.
- Confirming ends the game at once as a **loss**: the computer wins. The remaining enemy ships are revealed (faded) on the Target grid for ~2.4 s, then the game-over screen shows "You surrendered" (Pirate: "Ye struck yer colours") with the stats so far and Play again / Main menu.

## 6. Computer opponent

- v1 uses a simple **hunt / target** strategy:
  - **Hunt:** fire at a random cell not yet shot.
  - **Target:** after a hit on a ship that isn't sunk, try orthogonal neighbours of the hit cells until the ship is sunk, then go back to hunting.
  - When two or more unresolved hits line up in a row or column, the open ends of that line are tried first.
- The computer never shoots the same cell twice and never peeks at the human's fleet. Its only input is its own player view: its shots and results, plus the ships it has sunk (known from the "You sank my …!" announcement and the revealed outline). Hits on sunk ships count as resolved.
- A short delay (~600 ms) before the computer fires, so the human can follow the play.
- The AI must be a pure function of (its own shot history, results) plus an injectable random source, so it can be unit-tested deterministically.

## 7. Screens / flow

0. **Boot** — loads every theme's art with a progress bar (§8).
1. **Main menu** — the Ironclad Grid logo over a *Play* button that starts Placement (vs Computer, see §2) and the theme picker (§8.1). On wide windows it's a column on the left, so the background art shows.
2. **Placement** — the human places their fleet; the computer places its fleet randomly. **Main menu** goes back before the game starts (§4.3).
3. **Battle** — both boards (§3), fleet strips, and the top bar with whose turn it is and the last shot.
4. **Game over** — winner, both players' stats side by side, Play again / Main menu.

## 8. Visuals and theming

Post-MVP, the game uses **sprite art per theme**, with flat drawn shapes as a fallback. The look is defined by a theme (colours, fonts, player-facing text and art), and the layout is shared by all themes.

- **Where things live:**
  - shared sizes, spacing and timings: `src/theme.ts`
  - each theme's colours, fonts, text and art paths: `src/themes/`
  - art files: `public/themes/<theme>/`, with the art brief in `public/themes/README.md`
  - No hard-coded colours, sizes, fonts or player-facing text in scenes or game logic.
- **Sprites:** one image per ship, drawn horizontal with the bow pointing right and rotated 90° for vertical ships; a seamless water tile per cell; hit and miss marker images. Art is drawn at 64 px per cell of length and keeps its own proportions within the ship's cells (thin art looks slim rather than stretched). A theme may instead draw its ships the full length of their cells (`shipArtFit: fillLength`; Pirate does, as its hulls are chunkier than the cells), so the art overhangs the cells slightly sideways; the fleet list and theme discs always keep art inside its box. A theme may supply damaged art per ship, shown when that ship is sunk (Classic and Pirate do), in which case that ship's hit markers are not drawn (§5.2); ships without it are tinted with the theme's `shipSunk` colour and keep their markers.
- **Logo:** `public/brand/logo.png` (shared by all themes; brief in `public/brand/README.md`) heads the main menu, scaled to fit 460 × 250 without stretching or enlarging, and appears small in the top bar on wide windows. If it's missing, the menu shows the theme's text title.
- **Background:** each theme has its own image, `public/themes/<theme>/background.jpg` (warships on Classic, a pirate galleon on Pirate), which fills the whole browser window behind the see-through game canvas (CSS cover). It's bright on the menu and after a win, dimmed and blurred behind the boards, and shifts slightly with the pointer. A theme can tint it with a CSS filter (`backdropFilter`; neither does now). Both images load at startup, and switching themes fades between them. If the image is missing, the page shows the theme's plain colour.
- **UI style:** dark glass panels with thin outlines and one accent colour (ember orange on Classic, brass on Pirate) kept for the main action, the selection and the active turn. Corners follow the theme's `shape`: cut like the logo's steel plate on Classic, rounded on Pirate. Buttons lift on hover and dip when pressed; disabled ones are dimmed and ignore the pointer. Buttons and panels have an optional art slot (`assets.ui`: plate, panel); supplied art (blank, transparent PNG, no text) replaces the drawn version as a nine-slice.
- **Font:** Classic uses **Teko** (SIL Open Font License; `public/fonts/Teko.ttf` + `OFL.txt`), uppercase for buttons and headings. Pirate keeps its serif font. If the font fails to load, the system font is used.
- **Loading:** a Boot scene preloads every theme's art and the brand art before the menu, with a progress bar.
- **Fallback:** if an image is missing, that piece is drawn as a flat shape (rectangle ship, flat water, circle peg) and a warning is logged; the game keeps working. Unit tests fail on missing art so it's caught before deploy.
- Rendering goes through the view helpers in `src/view/`, the only code that draws. `GridView` keeps a board on screen for the whole scene and only adds or removes what changed, so animations aren't restarted by each shot.
- The canvas fills the window at the screen's real pixel density (up to 2×) and the camera zooms the layout to fit, so text and lines stay sharp at any size. Cells are 40 layout px on wide windows and 32 on tall ones.
- Board layout (cell size, grid offsets) is computed from the shared tokens, so changing cell size reflows the layout.
- Game logic never imports Phaser or themes. Text it produces (announcements) uses wording passed in from the theme.

Colour tokens every theme defines (excerpt):

| Token | Use |
|---|---|
| `waterDeep` / `waterMid` / `waterLight` / `foam` | animated water |
| `water` | flat water (fallback without WebGL or a water tile) |
| `accent` | main action, selection, active turn |
| `gridLine` | cell borders |
| `ship` | ship fill (fallback when there's no ship image) |
| `shipSunk` | tint for sunk ships |
| `pegHit` / `pegMiss` | marker colours (fallback when there are no marker images) |
| `previewValid` / `previewInvalid` | placement preview |

### 8.1 Themes

The player picks a theme on the main menu: two cards, **Classic** and **Pirate**, each showing its flagship on its own sea, the current one outlined. Picking one restyles the game straight away. Every visit starts on **Classic**; the choice isn't saved (§12). Themes change only the look and wording: rules, ship lengths and layout are identical.

| | Classic | Pirate |
|---|---|---|
| Title | Ironclad Grid | Ironclad Grid: Pirates |
| Look | Modern warships, navy blues | Wooden sailing ships, teal sea, parchment and wood |
| Background | Modern warships in battle | Pirate galleon firing at sunset |
| Font | Teko | Serif (Georgia) |
| 5-cell ship | Carrier | Galleon |
| 4-cell ship | Dreadnought | Frigate |
| 3-cell ship | Cruiser | Brigantine |
| 3-cell ship | Submarine | Schooner |
| 2-cell ship | Destroyer | Sloop |
| Miss / hit / sunk | "Miss" / "Hit — Cruiser" / "You sank my Cruiser!" | "Splash! Ye missed" / "Ye struck me Brigantine!" / "Arr, ye sank me Brigantine!" |
| Turn line | "Your turn" / "Computer is aiming…" | "Yer turn, Cap'n" / "The enemy be takin’ aim…" |
| Game over | "You win!" / "The computer wins" | "Victory, Cap'n!" / "Sent to Davy Jones" |
| Theme heading | Theme selection | Choose yer flag |
| Surrender | "Surrender?" / "Keep fighting" / "You surrendered" | "Strike yer colours?" / "Keep fightin'" / "Ye struck yer colours" |
| Leave setup | "Main menu" / "Leave setup?" | "Back to port" / "Abandon ship?" |

All player-facing text lives in the theme (`src/themes/<theme>.ts`). Long themed lines shrink to fit rather than run off screen. Adding a theme means adding its id, a theme file and its art folder.

### 8.2 Animation

- **Water:** a shader draws moving swell and foam on both boards, in the theme's colours. Without WebGL the theme's water tile is used.
- **Shots:** a reticle locks on, then a shell arcs over with a glowing trail (~420 ms). The player's shells leave one of their own ships; the computer's come from off screen, so they never hint at where its ships are.
- **Impact:** a miss throws up a splash and ripples; a hit explodes, shakes the screen slightly and leaves a smoking marker. "Hit" or "Miss" pops up over the cell. Hits on the player's own fleet also flash that board red.
- **Sinking:** explosions run along the hull and a banner names the ship, placed so it doesn't cover the wreck.
- **Ships** rock gently while afloat and drop onto the water when placed.
- **Screens** fade between each other; menu items slide in; game-over stats count up.
- **Reduced motion:** when the player's system asks for less motion, screen shake, background movement, embers, rocking and drifting smoke are turned off.

### 8.3 Sound and music

- **What makes a sound:** firing, the shell in flight, a splash for a miss, an explosion for a hit, a longer rumble when a ship sinks, placing and turning ships, an invalid placement, button presses, and a short win or lose tune on the game-over screen. A shot's result is only heard once its shell lands.
- **Enemy guns** are quieter and always sound equally far away, so they never hint at where the enemy ships are.
- **Themes:** each theme has its own version of every sound: heavy guns, steel and sonar on Classic; black-powder cannon, timber and a ship's bell on Pirate. Relative volumes are the same in both.
- **Music:** one song, `public/music/salt_and_steel.mp3` (about 3 minutes), plays quietly on every screen and in every theme, well under the sound effects. It starts on the main menu and loops without a break from then on: changing screen or theme, starting another game or resizing the window never restarts it. It dips for a few seconds while the win or lose tune plays. It never reacts to the battle, so it gives nothing away about the enemy. Leaving the tab pauses it.
- **Loading the music:** the download starts once the main menu is showing, and the song fades in when it's ready. If it can't load, the game goes on without music and tries again at the next visit to the menu.
- **Effects are generated in code:** sound effects are built from tones and filtered noise with the browser's Web Audio, from recipes in `src/themes/<theme>Sounds.ts`. They have no audio files.
- **Sound menu:** a speaker button sits left of the top bar's other button, and at the top right of the menu and game-over screens. It opens a small dropdown with two on/off rows, **Music** and **Sound effects** (Pirate: "Shanties", "Cannon & clatter"), which switch straight away and leave the menu open. Pressing the speaker again, clicking anywhere else or **Esc** closes it, and that click does nothing else. The battle doesn't pause while it's open. The speaker shows two waves with both on, one with only one on, and a cross with both off.
- **Sound settings:** the win and lose tunes count as sound effects; with effects off the music doesn't dip for them. Music keeps its place while off. **N** switches the music; **M** silences everything, and pressing it again brings back what was on before. Both settings start on, and neither is saved between visits (§12).
- Browsers keep a page silent until the first click or key press. Without audio support the game plays on silently.

## 9. Architecture (summary)

- **`src/game/`** — pure TypeScript game logic, no Phaser: board model, placement validation, shot resolution, sunk/win detection, AI.
- **`src/schemas/`** — Zod schemas for core data (coordinate, ship, placement, shot, game state). Used to validate state at boundaries (e.g. loading saved state, debug input).
- **`src/scenes/`** — Phaser scenes: `Menu`, `Placement`, `Battle`, `GameOver`.
- **`src/theme.ts`** — visual tokens (§8) and sound and music volumes (§8.3).
- **`src/audio/`** — builds sounds from the active theme's recipes, loads and loops the song, and holds the music and sound-effects settings (§8.3).
- **`src/view/`** — the only code that draws. `boardLayout.ts` computes all positions (grid origins, cell ↔ pixel) for wide and tall windows from theme tokens; `viewport.ts` picks between them and sizes the canvas; `gridView.ts` draws a board; `drawOcean.ts` is the water shader; `effects.ts` holds the one-off animations.
- **Board views** — `oceanBoard(view)` and `targetBoard(view)` in `src/game/boardCells.ts` turn a player's view into per-cell state and ship shapes; the target grid only ever includes sunk enemy ships.
- State changes go through pure functions like `placeShip(board, ship) → board | error` and `fireShot(state, coord) → { state, result }`.
- **Randomness is injected** as a `Random` (`() => number` in [0, 1)) from `src/game/random.ts`. Scenes pass `Math.random`; tests pass `createSeededRandom(seed)`. Game code never calls `Math.random` itself.

### 9.1 Online-ready state

v1 is vs Computer only, but the state model must let online vs Player (§2) reuse `src/game/` unchanged:

- **Per-player state.** Each player's fleet and shots live in a separate `PlayerState`, not in one shared board.
- **Per-player view.** A pure `viewFor(state, player)` returns only what that player may see: their own fleet, their own shots, hits and misses against them, and enemy ships once sunk. Scenes render this view, never the raw game state.
- **Moves as actions.** Player moves are serializable actions defined as Zod schemas (`placeFleet`, `fire`) and applied by one pure `applyAction(state, action) → { state, result } | error`. The computer opponent submits its moves through the same path as the human.
- **v1 game start.** In v1 the game is created from the `GameSetup` that Placement hands to Battle, so the actions are `fire` and `surrender` (§5.4). `placeFleet` is added together with online play. The game state records why it ended (`endReason`: `allSunk` or `surrender`).

## 10. Tech stack

| Purpose | Choice |
|---|---|
| Language | TypeScript (strict) |
| Game framework | Phaser |
| Build / dev server | Vite |
| Schemas / validation | Zod |
| Unit tests | Vitest |
| Hosting | Vercel (static build from `dist/`) |

Anything beyond this list needs a clear reason and approval first (see CLAUDE.md).

## 11. Testing requirements

- Unit tests for every Zod schema (valid and invalid examples).
- Unit tests for every pure helper in `src/game/`, at minimum:
  - placement: in-bounds, overlap, orientation, random fleet is always valid
  - shooting: miss, hit (names ship), sunk, repeat shot rejected
  - turn passing after every shot
  - win detection
  - AI: never repeats a cell; targets neighbours after a hit (seeded random)
  - `viewFor`: never exposes enemy ship positions until that ship is sunk
  - `applyAction`: rejects a shot out of turn, a repeat shot, and any action after game over
  - surrender: allowed on either turn, the opponent wins, and the enemy fleet is revealed only after the game ends
- Action schemas (`placeFleet`, `fire`): valid and invalid examples.
- Phaser scenes are not unit-tested in v1; check them by playing.

## 12. Out of scope for v1

Online multiplayer (planned after v1, see §2), hot-seat / same-device two-player, accounts, custom grid sizes or fleets, "salvo" or other variant rules, mobile-specific features beyond the stacked layout (§3), persistence between sessions.

## 13. Open questions

- Should the computer have difficulty levels (e.g. Easy = pure random, Normal = hunt/target)?
- Which transport for online vs Player: a hosted realtime service, peer-to-peer WebRTC, or our own server? Decide before that work starts; it needs approval as a new dependency or service.
- Keyboard-only shooting (type `B7`) in addition to clicking?
