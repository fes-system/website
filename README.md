# FES website

Public static site for [FES (FPGA Emulation System)](https://fes-system.org).
The production build is a pure static `dist/` directory: HTML, CSS, JS, and
assets only. No server-side runtime is required.

Public copy is written for players and retro-computer fans. System status
comes from the stable and nightly catalogs and the optional
[Experimental cores catalog](https://catalog.fes-system.org/v2/experimental-cores/index.json)
at build time. Tested software
comes from each core's `fes/tested.toml`, with seed copies in this
repository until those files exist. See [docs/tested-toml.md](docs/tested-toml.md).

## Catalog data

Each build reads all three catalogs. For each core and board, Stable takes
precedence over Nightly, which takes precedence over Experimental.
`src/data/systems.json` holds the history and other descriptions of known
systems and groups their families. A new catalog model joins its existing
machine family when there is one matching system; other new cores get a
generated page and join the manufacturer or Arcade group when the catalog
provides enough information. Cores absent from all three catalogs are not
shown. Utility cores are omitted.

If a catalog cannot be fetched, or with `FES_OFFLINE=1`, the build uses
`src/data/snapshots/`. Run `npm run refresh:catalogs` to update all three
saved copies. It writes nothing unless all three catalogs were fetched.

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

User-facing pages are Home, Hardware, Systems, Games, Experience, Install & update,
and Docs. Home, hardware, and software pages include empty slots for real
DE25-Nano photos and gameplay capture. Add those files under `public/` and
replace the slot markup when the captures exist. Do not fill the slots with
stock images.
