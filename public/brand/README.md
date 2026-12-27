# Brand art

Art shared by every theme. Theme-specific art lives in `public/themes/<theme>/`.

| File | Used for | Guidance |
|---|---|---|
| `logo.png` | Game logo on the main menu, in the top bar and as the browser-tab icon (both themes) | PNG with a **transparent background**; wider than tall. It's scaled to fit a 460 × 250 px area without stretching, and never enlarged, so supply it at least ~920 px wide for sharp high-DPI screens. |

If `logo.png` is missing, the menu shows the theme's text title instead, and `npm test` fails so you notice.
