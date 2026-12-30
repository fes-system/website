# Tested-software snapshots

When a core repository publishes `fes/tested.toml`, a later website commit
can store that file here. If a later fetch fails or the remote file is
invalid, or the build is offline, the build uses this snapshot and reports it.
Without a snapshot, the build uses the seed files in `../tested-seed/`.
