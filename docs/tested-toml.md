# Tested software records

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

The file is TOML, version 1. One `[[tested]]` table is one test session
result. A person or a bot can append one table after a run.

Required fields: `title`, `kind`, `core_id`, `board`, `result`, `date`,
`evidence`.

- `kind`: `game`, `app`, `demo`, or `os`
- `board`: `de25-nano` or `de10-nano`
- `result`: `starts`, `playable`, `has-problems`, or `does-not-work`
- `date`: `YYYY-MM-DD`
- `evidence`: an `https` link to the record

Optional fields: `model`, `notes`, `core_version`, `commit`.

One repository can serve several models. List them in `cores`, and set
`core_id` on each entry.

`starts` means the software launched or reached a screen. `playable` means
the record shows real play. Do not mark a boot check as playable.

## Worked example

```toml
version = 1
source = "fes-spectrum"
cores = ["fes.spectrum", "fes.spectrum128", "fes.spectrum-plus3", "fes.pentagon"]

[[tested]]
title = "Bubble Bobble"
kind = "game"
core_id = "fes.spectrum"
model = "48K"
board = "de10-nano"
result = "playable"
notes = "Played on DE10-Nano and compared with Fuse. Round 1 cleared."
date = "2026-11-08"
core_version = "0.6.0"
evidence = "https://github.com/fes-system/fes/blob/main/docs/validation/2026-11-08-spectrum-game-acceptance/summary.md"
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
| `fes-apple2.toml` | `fes-system/fes` `sources/misteross/cores/fes-apple2/fes/tested.toml` |
| `fes-coleco.toml` | `fes-system/fes` `sources/misteross/cores/fes-coleco/fes/tested.toml` |
| `fes-pong.toml` | `fes-system/fes` `sources/misteross/cores/fes-pong/fes/tested.toml` |
| `fes-pcxt.toml` | `fes-system/fes` `sources/misteross/cores/fes-pcxt/fes/tested.toml` |
| `fes-pc286.toml` | `fes-system/fes` `sources/misteross/cores/fes-pc286/fes/tested.toml` |
| `fes-pc386.toml` | `fes-system/fes` `sources/misteross/cores/fes-pc386/fes/tested.toml` |
| `fes-pcp5.toml` | `fes-system/fes` `sources/misteross/cores/fes-pcp5/fes/tested.toml` |
| `fes-sms.toml` | `fes-system/fes` `sources/misteross/cores/fes-sms/fes/tested.toml` |
| `fes-sg1000.toml` | `fes-system/fes` `sources/misteross/cores/fes-sg1000/fes/tested.toml` |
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
| `fes-dreamcast.toml` | stays here until Dreamcast has a core repository or an in-tree family folder |
| `fes-megacd.toml` | stays here until Mega CD has a core repository |
| `fes-pce.toml` | stays here until PC Engine has a core repository |

A missing or invalid remote file does not fail the build. The website uses
the last committed snapshot, then the seed, and prints what it used.
