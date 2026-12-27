# Brand art

Art shared by every theme. Theme-specific art lives in `public/themes/<theme>/`.

| File | Used for | Guidance |
|---|---|---|
| `logo.png` | Game logo on the main menu, in the top bar and as the browser-tab icon (both themes) | PNG with a **transparent background**; wider than tall. It's scaled to fit a 460 × 250 px area without stretching, and never enlarged, so supply it at least ~920 px wide for sharp high-DPI screens. |

| `background.jpg` | Page background behind the whole browser window (both themes) | Landscape JPEG (no transparency needed). Shown with CSS `cover`, so edges get cropped on tall or narrow windows: keep the important parts near the centre. The menu covers the left third on wide windows, and the image is dimmed and blurred behind the boards. At least ~1920 px wide looks best on large screens. |

If `logo.png` is missing, the menu shows the theme's text title instead; if `background.jpg` is missing, the page shows the theme's plain colour. Either way `npm test` fails so you notice.
