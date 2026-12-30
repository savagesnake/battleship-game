# CLAUDE.md

Guidance for Claude (and humans) working in this repo.

## Project

Browser naval grid game **Ironclad Grid**. Web-first, built with **TypeScript + Phaser**, hosted on **Vercel**.

## Source of truth

- **`SPEC.md` is the source of truth for features and rules.** Read it before starting any feature.
- If a request conflicts with `SPEC.md`, point it out and ask before proceeding.
- When a feature changes, update `SPEC.md` in the same change as the code.
- Don't build features that aren't in `SPEC.md` (see its "Out of scope" section).

## Stack

The approved stack is listed in `SPEC.md` §10:

- TypeScript (strict mode)
- Phaser (game framework / rendering)
- Vite (dev server and build)
- Zod (schemas and validation)
- Vitest (unit tests)
- Vercel (hosting, static deploy of `dist/`)

### Dependencies rule

**Don't add packages beyond the stack in `SPEC.md` without a clear reason and asking first.** When asking, say what the package does, why the existing stack can't reasonably do it, and its size/maintenance status. This applies to dev dependencies too.

## Commands

<!-- Fill in once the project is scaffolded. Suggested: -->

```bash
npm install          # install dependencies
npm run dev          # start Vite dev server
npm run build        # type-check and build to dist/
npm run preview      # serve the production build locally
npm test             # run Vitest once
npm run test:watch   # run Vitest in watch mode
npm run typecheck    # tsc --noEmit
```

## Project structure

```
src/
  main.ts          # Phaser game config and boot
  theme.ts         # shared tokens: sizes, spacing, timings (same in every theme)
  themes/          # per-theme colours, fonts, player-facing text, sound recipes; activeTheme()
  game/            # pure game logic — NO Phaser imports
  schemas/         # Zod schemas + inferred types
  scenes/          # Phaser scenes (Boot, Menu, Placement, Battle, GameOver)
  audio/           # sound effects and music: recipe types, Web Audio generator, playSound(), on/off settings
  view/            # everything that draws: layout, boards (GridView), water shader, effects, buttons
tests/             # or co-located *.test.ts next to the code
public/themes/     # per-theme sprite art + README.md art brief
public/music/      # background song, the same in every theme
public/brand/      # art shared by every theme (game logo) + README.md
```

## Architecture rules

- **Keep game logic pure.** Everything in `src/game/` is plain TypeScript: no Phaser, no DOM, no globals, no `Math.random()` called directly (inject a random source so tests can seed it).
- Functions return new state rather than mutating, e.g. `fireShot(state, coord) → { state, result }`.
- **Scenes render state; they don't own rules.** A scene calls game functions and draws the result.
- **Zod schemas are the single definition of core data shapes.** Derive TypeScript types with `z.infer<>` instead of writing parallel interfaces.
- Validate with Zod at boundaries (loading state, external/debug input), not on every internal call.

## Visuals

- Visuals come from the active theme: sprites in `public/themes/<theme>/` (see its README.md art brief), with flat drawn shapes as a fallback when an image is missing.
- **No hard-coded colours, sizes, fonts or player-facing text outside `src/theme.ts` (sizes, spacing, timings) and `src/themes/` (colours, fonts, copy).** Game logic never imports themes; text it needs (e.g. announcements) is passed in as data.
- Drawing goes through `src/view/` helpers only; they pick the sprite or the fallback shape.
- Layout is derived from theme values (cell size, gaps), not magic numbers.

## Testing

- **Unit-test every Zod schema** with valid and invalid examples.
- **Unit-test every pure helper** in `src/game/` (placement, shooting, sunk/win detection, turn passing, AI). See `SPEC.md` §11 for the minimum cases.
- Use seeded/injected randomness for anything random.
- Phaser scenes aren't unit-tested; verify them by running the game.
- Run `npm test` and `npm run typecheck` before considering a change done.

## Code style

- TypeScript `strict: true`; avoid `any` (use `unknown` + Zod parsing if needed).
- Small, focused modules; named exports.
- Prefer clear names over comments; comment the *why*, not the *what*.

## Deployment (Vercel)

- Framework preset: **Vite**. Build command `npm run build`, output directory `dist`.
- No server code or environment variables are needed for v1.
- Every push to a branch gets a preview deploy; `main` deploys to production.

## Working agreements

- Keep changes small and focused on one feature or fix.
- Ask before adding dependencies, changing the stack, or deviating from `SPEC.md`.
- Don't commit build output (`dist/`) or `node_modules/`.
