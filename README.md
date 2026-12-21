# FES website

Public static site for [FES (FPGA Emulation System)](https://fes-system.org).
The production build is a pure static `dist/` directory: HTML, CSS, JS, and
assets only. No server-side runtime is required.

Public copy is written for players and retro-computer fans. System lists
follow the stable catalog at
[catalog.fes-system.org](https://catalog.fes-system.org/v2/stable/index.json)
and [fes-system/fes](https://github.com/fes-system/fes) `main`.

## Local preview

```sh
npm install
npm run dev
```

Then open the URL Astro prints (usually `http://localhost:4321`).

## Production build

```sh
npm ci
npm run build
npm run check:links
```

`npm run build` writes the deployable site to `dist/`.
`npm run check:links` confirms internal links resolve and that every
`fes-system/fes` documentation URL exists on `main`.

Preview the production output locally:

```sh
npm run preview
```

## Deployment

Merging to `main` deploys to https://fes-system.org automatically within a few
minutes. See [deploy/README.md](deploy/README.md) for how, and for the server
setup.

## Media slots

User-facing pages are Home, Hardware, Systems, Experience, Install & update,
and Docs. Home, hardware, and software pages include empty slots for real
DE25-Nano photos and gameplay capture. Add those files under `public/` and
replace the slot markup when the captures exist. Do not fill the slots with
stock images.
