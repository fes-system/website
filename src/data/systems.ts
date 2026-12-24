// System pages now read catalog data and src/data/systems.json.
// This file remains only so older imports keep a typed shape if needed.

export type SystemStatus = "available" | "development" | "soon";

export interface SystemEntry {
  name: string;
  detail: string;
  status: SystemStatus;
}

export const homeComputers: SystemEntry[] = [
  {
    name: "ZX Spectrum",
    detail: "48K, 128K, +3, and Pentagon",
    status: "available",
  },
  {
    name: "Sinclair ZX80 & ZX81",
    detail: "Plus Timex Sinclair TS1000 and TS1500",
    status: "available",
  },
  {
    name: "Commodore 64",
    detail: "C64 and C64C — PAL, NTSC, and PAL-N",
    status: "available",
  },
  {
    name: "Atari ST",
    detail: "520ST-class machine with disk, keyboard, and mouse",
    status: "available",
  },
  {
    name: "Apple II",
    detail: "Disk-based Apple II",
    status: "available",
  },
];

export const pcSystems: SystemEntry[] = [
  {
    name: "IBM PC/XT",
    detail: "DOS PC with floppy disk",
    status: "available",
  },
  {
    name: "386/486-class PC",
    detail: "Up to 32 MB RAM",
    status: "available",
  },
  {
    name: "PC/286",
    detail: "AT-class 286 PC",
    status: "development",
  },
  {
    name: "Pentium-class PC",
    detail: "A later PC for DOS and early Windows games",
    status: "development",
  },
];

export const consoles: SystemEntry[] = [
  {
    name: "NES",
    detail: "Nintendo Entertainment System and Famicom",
    status: "available",
  },
  {
    name: "ColecoVision",
    detail: "Cartridge console",
    status: "available",
  },
  {
    name: "Pong",
    detail: "The original paddle game",
    status: "available",
  },
  {
    name: "Sega Master System",
    detail: "8-bit Sega console",
    status: "soon",
  },
  {
    name: "Sega SG-1000",
    detail: "Sega's first home console",
    status: "soon",
  },
  {
    name: "SNES",
    detail: "Super Nintendo",
    status: "soon",
  },
  {
    name: "Game Boy Advance",
    detail: "Handheld",
    status: "soon",
  },
  {
    name: "PlayStation",
    detail: "CHD disc images",
    status: "soon",
  },
  {
    name: "Neo Geo",
    detail: "Cartridge games",
    status: "soon",
  },
];

export function statusLabel(status: SystemStatus): string {
  if (status === "available") return "Available now";
  if (status === "development") return "In development";
  return "Coming soon";
}
