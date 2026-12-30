# Tested software records

These records make the [Games tested](https://fes-system.org/games/) page and
the "Software tested" table on each system page.

Each core keeps its own game and app test records. The website reads those
files at build time and joins them to a system page by `core_id`.

## Where the file lives

| Core home | Path the website reads |
| --- | --- |
| MiSTer fork, such as `NES_MiSTer` | `fes/tested.toml` on that repository's default branch |
| Native family repository, such as `fes-amiga` | `fes/tested.toml` on the default branch |
| Family still inside `fes-system/fes` | `sources/misteross/cores/fes-<family>/fes/tested.toml` on `main` |

The in-tree path sits beside `fes/core.toml`, so the file moves with the
family when that family gets its own repository. Until a core repository
publishes the file, the website uses the seed copy in this repository.
A file in the core repository overrides the seed.

Native family assembly currently copies only `fes/core.toml` and
`fes/core.mk` out of the repository `fes/` folder. A new `fes/tested.toml`
in a native family repository is outside the allowed assembly paths, so
`fes-system/fes` needs a small assembly change before that file can live
there. The path that already assembles is `cores/fes-<family>/fes/tested.toml`.
The website also looks there.

## Format

The file is TOML, version 1. One `[[tested]]` table is one result for a
title on one board.

Required fields: `title`, `kind`, `core_id`, `board`, `result`, `date`,
`evidence`.

- `kind`: `game`, `app`, `demo`, or `os`
- `board`: `de25-nano` or `de10-nano`
- `result`: `starts`, `playable`, `has-problems`, or `does-not-work`
- `date`: `YYYY-MM-DD`
- `evidence`: an `https` link to the record

Optional fields: `model`, `release`, `tested`, `known_issues`,
`core_version`, `commit`, `package`.

- `release`: the region or version of the game, such as `USA` or
  `Europe, version 1.1`, when the record says it.
- `tested`: one or two short sentences on how far the test went, such as
  "Ran for 60 seconds with picture and sound. Only Start was pressed." The
  website shows it under the result.
- `commit`: the core repository's commit.
- `package`: the first 8 or more digits of the id of the core package that ran.

`known_issues` is only for something a player would notice today: what
goes wrong, on which board, and a workaround if the source gives one.
The system page lists each record's `known_issues`. When several titles
share the same sentence, the page shows that sentence once and names
those titles.
Leave the field out when there is no known issue. The result label already
says whether the title starts, plays, has problems, or does not work.
Do not use `known_issues` for dates, run descriptions, frame counts,
measurement notes, or the history of a closed issue.

Good:

```toml
known_issues = "Runs slowly in busy scenes on DE25-Nano."
```

Bad:

```toml
known_issues = "The 8 November measurement run finished 969 frames. The issue was closed the same day."
```

Keep one entry per title, release and board: when a newer test of the same
title is recorded, replace the older entry.

One repository can serve several models. List them in `cores`, and set
`core_id` on each entry.

- `starts`: the software launched or reached a screen.
- `playable`: the record shows the title being played.
- `has-problems`: the title runs, and a player would notice a fault named in `known_issues`.
- `does-not-work`: the title does not run, and `known_issues` says what happens.

`has-problems` and `does-not-work` must include `known_issues`. Do not mark a boot check as playable.

The website checks the field names, the allowed results, that each entry
has an evidence link, and that `has-problems` and `does-not-work` include
`known_issues`. It does not try to judge the wording of `known_issues`.

## Worked example

```toml
version = 1
source = "fes-spectrum"
cores = ["fes.spectrum", "fes.spectrum128", "fes.spectrum-plus3", "fes.pentagon"]

[[tested]]
title = "Lost Orbit"
kind = "game"
core_id = "fes.pentagon"
model = "Pentagon"
board = "de10-nano"
result = "playable"
known_issues = "On DE10-Nano, a relaunch can stay on a black picture. A later cold start brings the game back."
date = "2026-12-14"
evidence = "https://github.com/fes-system/fes/blob/main/docs/validation/2026-12-14-lost-orbit-pentagon-acceptance/summary.md"
```

## Seed files in this repository

These copies are seed data. Move each one to the core home, drop
`seed = true`, and the website will prefer the core repository file.

| Seed file | Move to |
| --- | --- |
| `fes-spectrum.toml` | `fes-system/fes` `sources/misteross/cores/fes-spectrum/fes/tested.toml` |
| `fes-zx81.toml` | `fes-system/fes` `sources/misteross/cores/fes-zx81/fes/tested.toml` |
| `fes-c64.toml` | `fes-system/fes` `sources/misteross/cores/fes-c64/fes/tested.toml` |
| `fes-atari-st.toml` | `fes-system/fes` `sources/misteross/cores/fes-atari-st/fes/tested.toml` |
| `ColecoVision_MiSTer.toml` | `fes-system/ColecoVision_MiSTer` `fes/tested.toml` |
| `fes-pong.toml` | `fes-system/fes` `sources/misteross/cores/fes-pong/fes/tested.toml` |
| `fes-pcxt.toml` | `fes-system/fes` `sources/misteross/cores/fes-pcxt/fes/tested.toml` |
| `fes-pc286.toml` | `fes-system/fes` `sources/misteross/cores/fes-pc286/fes/tested.toml` |
| `fes-pc386.toml` | `fes-system/fes` `sources/misteross/cores/fes-pc386/fes/tested.toml` |
| `fes-pcp5.toml` | `fes-system/fes` `sources/misteross/cores/fes-pcp5/fes/tested.toml` |
| `NES_MiSTer.toml` | `fes-system/NES_MiSTer` `fes/tested.toml` |
| `SNES_MiSTer.toml` | `fes-system/SNES_MiSTer` `fes/tested.toml` |
| `GBA_MiSTer.toml` | `fes-system/GBA_MiSTer` `fes/tested.toml` |
| `Gameboy_MiSTer.toml` | `fes-system/Gameboy_MiSTer` `fes/tested.toml` |
| `NeoGeo_MiSTer.toml` | `fes-system/NeoGeo_MiSTer` `fes/tested.toml` |
| `PSX_MiSTer.toml` | `fes-system/PSX_MiSTer` `fes/tested.toml` |
| `N64_MiSTer.toml` | `fes-system/N64_MiSTer` `fes/tested.toml` |
| `Arcade-Arkanoid_MiSTer.toml` | `fes-system/Arcade-Arkanoid_MiSTer` `fes/tested.toml` |
| `Arcade-LadyBug_MiSTer.toml` | `fes-system/Arcade-LadyBug_MiSTer` `fes/tested.toml` |
| `Arcade-Pengo_MiSTer.toml` | `fes-system/Arcade-Pengo_MiSTer` `fes/tested.toml` |
| `Arcade-TimePilot_MiSTer.toml` | `fes-system/Arcade-TimePilot_MiSTer` `fes/tested.toml` |
| `Arcade-Pacman_MiSTer.toml` | `fes-system/Arcade-Pacman_MiSTer` `fes/tested.toml` |
| `Arcade-TaitoSystemSJ_MiSTer.toml` | `fes-system/Arcade-TaitoSystemSJ_MiSTer` `fes/tested.toml` |
| `SVI328_MiSTer.toml` | `fes-system/SVI328_MiSTer` `fes/tested.toml` |
| `MegaDrive_MiSTer.toml` | `fes-system/MegaDrive_MiSTer` `fes/tested.toml` |
| `fes-amiga.toml` | `fes-system/fes-amiga` `fes/tested.toml` |

These sources read their records directly from the core repository and have no seed file:

| Source | Reads |
| --- | --- |
| `fes-pce` | `fes-system/fes-pce` `fes/tested.toml` (main) |
| `MegaCD_MiSTer` | `fes-system/MegaCD_MiSTer` `fes/tested.toml` (fes) |
| `jtcores` | `fes-system/jtcores` `fes/tested.toml` (fes) |
| `Arcade-Sprint1_MiSTer` | `fes-system/Arcade-Sprint1_MiSTer` `fes/tested.toml` (fes) |
| `Arcade-Sprint2_MiSTer` | `fes-system/Arcade-Sprint2_MiSTer` `fes/tested.toml` (fes) |
| `Arcade-SuperBreakout_MiSTer` | `fes-system/Arcade-SuperBreakout_MiSTer` `fes/tested.toml` (fes) |
| `Arcade-Ultratank_MiSTer` | `fes-system/Arcade-Ultratank_MiSTer` `fes/tested.toml` (fes) |
| `Arcade-RushnAttack_MiSTer` | `fes-system/Arcade-RushnAttack_MiSTer` `fes/tested.toml` (fes) |
| `Arcade-SolomonsKey_MiSTer` | `fes-system/Arcade-SolomonsKey_MiSTer` `fes/tested.toml` (fes) |


A missing or invalid remote file does not fail the build. The website uses
the last committed snapshot, then the seed, and prints what it used.
