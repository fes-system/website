# Deployment

The live site at https://fes-system.org always follows `main`.

1. Every push to `main` runs `.github/workflows/deploy.yml`: it builds the
   site, runs the link check, stamps `dist/build.txt` with the source commit,
   and force-pushes `dist/` as the single commit on the `deploy` branch.
   A failed build or link check publishes nothing.
2. On the VPS, `fes-web-sync.timer` runs `fes-web-sync` every two minutes as
   the unprivileged `fes-web` user. It downloads the `deploy` branch tarball
   and mirrors it into `/srv/fes-system.org` with `rsync --delete`, which also
   undoes any hand edits on the server.

GitHub holds no credentials for the VPS; the VPS only reads the public repo.

Check what is live: `curl https://fes-system.org/build.txt` prints the `main`
commit it was built from.

## Server setup (as root, once)

```sh
useradd --system --home-dir /nonexistent --shell /usr/sbin/nologin fes-web
chown -R fes-web:fes-web /srv/fes-system.org
install -m 755 deploy/fes-web-sync /usr/local/bin/fes-web-sync
install -m 644 deploy/fes-web-sync.service deploy/fes-web-sync.timer /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now fes-web-sync.timer
```

The Caddy site block is in `Caddyfile.fes-system.org`; keep the copy in
`/etc/caddy/Caddyfile` in step with it, then `caddy validate --config
/etc/caddy/Caddyfile && systemctl reload caddy`.

Deploy now instead of waiting: `systemctl start fes-web-sync.service`.
Logs: `journalctl -u fes-web-sync.service`.
