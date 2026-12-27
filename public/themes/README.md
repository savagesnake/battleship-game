# Theme art brief

Each theme has its own folder: `public/themes/<theme>/` (`classic`, `pirate`). The files here are
**placeholders**: replace them with your own art using the **same file names**, and the game
picks them up with no code changes. If you switch formats (e.g. `.svg` → `.png`), update the one
path in `src/themes/<theme>.ts`.

File names below are the Classic theme's. Other themes name their ship files after their own ships
(e.g. Pirate: `galleon.png`, `frigate.png`, …); the sizes are the same.

| File | Size (px) | Notes |
|---|---|---|
| `ships/carrier.png` (+ `carrier-sunk.png`) | 320 long | 5 cells long × **2 cells wide** |
| `ships/dreadnought.png` (+ `-sunk`) | 256 long | 4 cells |
| `ships/cruiser.png` (+ `-sunk`) | 192 long | 3 cells |
| `ships/submarine.png` (+ `-sunk`) | 192 long | 3 cells |
| `ships/destroyer.png` (+ `-sunk`) | 128 long | 2 cells |
| `water.svg` | 64 × 64 | Only shown without WebGL (the water is normally a shader coloured by the theme); must tile seamlessly |
| `peg-hit.svg` | 64 × 64 | Hit marker, drawn over ships and water |
| `peg-miss.svg` | 64 × 64 | Miss marker |
| `background.jpg` | ~1920 wide, landscape | Page background behind the whole browser window. Shown with CSS `cover`, so edges get cropped on tall or narrow windows: keep the important parts near the centre. The menu covers the left third on wide windows, and the image is dimmed and blurred behind the boards. If it's missing, the page shows the theme's plain colour |

**Rules for all art**

- **64 px per grid cell.** On a 2× screen a cell can cover about 80 real pixels, so larger art looks slightly sharper there.
- **Ships are horizontal with the bow pointing right.** The game rotates them 90° for vertical placement.
- **Size = length × 64 by width × 64.** Most ships are one cell wide (64 px tall); the Carrier is two cells wide (128 px tall).
- **Transparent background** for ships and pegs. The water tile is opaque.
- **Leave a little margin.** Ships are drawn a few pixels inside their cells (`shipInset`).
- **Ship art keeps its own proportions.** It's drawn as long as the ship's cells and centred across them; art thinner than the cells looks slimmer rather than stretched. Ideal art matches the cells (length × 64 by width × 64), like the Carrier and Dreadnought.
- **Sunk ships:** a theme can supply damaged art per ship (`shipsSunk` in its theme file, e.g. `carrier-sunk.png`), shown when that ship is sunk. Ships without damaged art are tinted with the theme's `shipSunk` colour instead (multiplied), so light art reads best.

**Classic ships** are PNG cut-outs from `design/image-ship-spritte.png` (intact left, damaged right; x, y, width × height on the sheet), cropped and resized with macOS `sips`:

| Ship | Intact | Damaged |
|---|---|---|
| Carrier | 55, 68, 681 × 272 | 811, 53, 758 × 293 (bow touches the sheet edge) |
| Dreadnought | 58, 472, 728 × 184 | 819, 471, 750 × 190 (bow touches the sheet edge) |
| Cruiser | 67, 823, 687 × 119 | 846, 806, 691 × 146 |
| Destroyer | 94, 1138, 599 × 86 | 868, 1126, 634 × 110 |
| Submarine | 70, 1422, 631 × 116 | 809, 1416, 707 × 128 |

**Pirate ships** are PNG cut-outs from the transparent `design/pirate-ships.png` (1984 × 2128; intact left, damaged right), cropped to each ship's alpha bounds and resized to length × 64 px wide with macOS `sips`. Pirate hulls are chunkier than their cells, so `pirate.ts` sets `shipArtFit: 'fillLength'`: ships are drawn the full length of their cells and overhang a little sideways.

| Ship | Intact | Damaged |
|---|---|---|
| Galleon | 18, 23, 925 × 358 | 992, 26, 936 × 352 |
| Frigate | 28, 494, 861 × 311 | 1000, 503, 883 × 303 |
| Brigantine | 70, 934, 802 × 313 | 1008, 939, 826 × 310 |
| Schooner | 88, 1359, 720 × 287 | 1032, 1367, 720 × 271 |
| Sloop | 152, 1757, 608 × 278 | 1085, 1772, 586 × 250 |

To replace one, export it transparent and bow-right, and save it under the same file name.
- SVG or PNG both work. **SVG files must set `width` and `height` attributes** on the `<svg>` element
  to the sizes above (e.g. `<svg width="320" height="64" …>`); the game rasterises them at that size.

**Missing files don't break the game.** A missing image is logged as a warning in the browser
console and that piece falls back to a flat drawn shape. The unit tests (`npm test`) do fail on a
missing file, so you'll notice before deploying.
