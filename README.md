# FES website

Public static site for [FES (Fogger Expandable System)](https://fes-system.org).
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

## Deploy `dist/` to an existing static host

Build first, then copy `dist/` to the host. Examples:

```sh
rsync -av --delete dist/ user@host:/var/www/fes-system.org/
```

nginx:

```nginx
server {
  listen 80;
  server_name fes-system.org;
  root /var/www/fes-system.org;
  index index.html;

  location / {
    try_files $uri $uri/ $uri/index.html =404;
  }
}
```

Caddy:

```caddy
fes-system.org {
  root * /var/www/fes-system.org
  encode gzip
  file_server
  try_files {path} {path}/ {path}/index.html
}
```

Point the host document root at the contents of `dist/`, not at the repository
root. After each content change, rebuild and replace the deployed files.

## Media slots

Home, hardware, and software pages include empty slots for real DE25-Nano
photos and gameplay capture. Add those files under `public/` and replace the
slot markup when the captures exist. Do not fill the slots with stock images.
