# Brand art

Art shared by every theme. Theme-specific art lives in `public/themes/<theme>/`.

| File | Used for | Guidance |
|---|---|---|
| `logo.png` | Game logo at the top of the main menu (both themes) | PNG with a **transparent background**; wider than tall. It's scaled to fit a 368 × 200 px area without stretching, and never enlarged, so supply it at least ~736 px wide for sharp high-DPI screens. |

| `background.jpg` | Page background behind the whole browser window (both themes) | Landscape JPEG (no transparency needed). Shown with CSS `cover`, so edges get cropped on tall or narrow windows: keep the important parts near the centre. The game sits in the middle over a dark see-through panel. At least ~1920 px wide looks best on large screens. |

If `logo.png` is missing, the menu shows the theme's text title instead; if `background.jpg` is missing, the page shows the theme's plain colour. Either way `npm test` fails so you notice.
