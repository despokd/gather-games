# AGENTS.md

A single-page Svelte 5 app (one component: `src/App.svelte`) that lists browser games for embedding in gather.town. Built with Rollup into `public/build/`. Scripts live in `package.json`.

## Adding a game

Add an entry to `src/games.json` with every field filled in (shape in `README.md`). If there's an image, save it as `public/img/g-<id>.png`. The `id` also appears in `?g=<id>` deep links, so never rename an existing one.

## Svelte 5 with Carbon

- Write `App.svelte` in runes mode (`$state`, `$derived`, `$effect`, callback props).
- `carbon-components-svelte` still ships Svelte 4 (legacy mode) components:
  - DOM events such as `onclick` and `onsubmit` work as callback props on Carbon components, because Carbon spreads `$$restProps` onto the element.
  - Events Carbon fires through `createEventDispatcher` (for example `HeaderSearch`'s `select`) still need `on:<event>`, with a `svelte-ignore event_directive_deprecated` comment.
  - Pass content to Carbon slots as snippets named after the slot, e.g. `{#snippet skipToContent()}`.
- Check the component source in `node_modules/carbon-components-svelte/src/` for prop and slot names; they change between 0.x releases.
- Import icons per file: `carbon-icons-svelte/lib/<Name>.svelte` (16px by default, `size={20}` for larger).

## Build

- Node >= 22.22 (Rollup 5). A build takes ~15 s because every Carbon component gets compiled before tree-shaking.
- `rollup.config.mjs` contains its own small `css` plugin, which bundles imported CSS into `bundle.css` in import order. It replaces `rollup-plugin-css-only`, which does not support Rollup 5.
- The build is expected to be warning-free. Compiler warnings from `node_modules` are filtered out, so any warning that does appear comes from our code and needs fixing.
- `prebuild`/`predev` run `scripts/fetch-legal.mjs`, which fetches the imprint and privacy policy (en-GB) from Directus (`API_SERVER`, default `https://directus.kdomaratius.de`, collection `global_translations`, the same texts as linky.kdomaratius.de) into the gitignored `src/legal.json`. In CI a failed fetch fails the build; locally it keeps the last fetched file.
- The theme follows the OS through `theme="system"` on `<html>` in `public/index.html`.
- The Content-Security-Policy in `public/index.html` blocks remote fonts. That is why IBM Plex Sans is served locally from `public/fonts/`, and why console errors about Carbon's CDN fonts are expected.

## Deploy

A push to `main` runs `.github/workflows/deploy.yml`, which builds the app and rsyncs `public/` to the server. The `deploy` npm script (gh-pages) is legacy and is not used.
