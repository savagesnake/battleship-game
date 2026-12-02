# Theme art brief

Each theme has its own folder: `public/themes/<theme>/` (currently `classic`). The files here are
**placeholders**: replace them with your own art using the **same file names**, and the game
picks them up with no code changes. If you switch formats (e.g. `.svg` → `.png`), update the one
path in `src/themes/<theme>.ts`.

File names below are the Classic theme's. Other themes name their ship files after their own ships
(e.g. Pirate: `galleon.svg`, `frigate.svg`, …); the sizes are the same.

| File | Size (px) | Notes |
|---|---|---|
| `ships/carrier.svg` | 320 × 128 | 5 cells long × **2 cells wide** |
| `ships/dreadnought.svg` | 256 × 64 | 4 cells |
| `ships/cruiser.svg` | 192 × 64 | 3 cells |
| `ships/submarine.svg` | 192 × 64 | 3 cells |
| `ships/destroyer.svg` | 128 × 64 | 2 cells |
| `water.svg` | 64 × 64 | One grid cell; must tile seamlessly (left/right and top/bottom edges match) |
| `peg-hit.svg` | 64 × 64 | Hit marker, drawn over ships and water |
| `peg-miss.svg` | 64 × 64 | Miss marker |

**Rules for all art**

- **64 px per grid cell.** The game draws cells at 32 px, so art at 64 px stays sharp on high-DPI screens.
- **Ships are horizontal with the bow pointing right.** The game rotates them 90° for vertical placement.
- **Size = length × 64 by width × 64.** Most ships are one cell wide (64 px tall); the Carrier is two cells wide (128 px tall).
- **Transparent background** for ships and pegs. The water tile is opaque.
- **Leave a little margin.** Ships are drawn a few pixels inside their cells (`shipInset`).
- **Sunk ships are tinted** with the theme's `shipSunk` colour (multiplied), so light art reads best.
- SVG or PNG both work. **SVG files must set `width` and `height` attributes** on the `<svg>` element
  to the sizes above (e.g. `<svg width="320" height="64" …>`); the game rasterises them at that size.

**Missing files don't break the game.** A missing image is logged as a warning in the browser
console and that piece falls back to a flat drawn shape. The unit tests (`npm test`) do fail on a
missing file, so you'll notice before deploying.
