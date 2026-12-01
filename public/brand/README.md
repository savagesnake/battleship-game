# Brand art

Art shared by every theme. Theme-specific art lives in `public/themes/<theme>/`.

| File | Used for | Guidance |
|---|---|---|
| `logo.png` | Game logo at the top of the main menu (both themes) | PNG with a **transparent background**; wider than tall. It's scaled to fit a 368 × 200 px area without stretching, and never enlarged, so supply it at least ~736 px wide for sharp high-DPI screens. |

If `logo.png` is missing, the menu shows the theme's text title instead (and `npm test` fails so you notice).
