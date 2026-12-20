#!/usr/bin/env python3
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "og.png"
FONT_REG = "/usr/share/fonts/truetype/macos/Inter-Regular.ttf"
FONT_BOLD = "/usr/share/fonts/truetype/macos/Inter-Bold.ttf"

img = Image.new("RGB", (1200, 630), "#07090d")
draw = ImageDraw.Draw(img)
draw.rectangle((0, 0, 1200, 8), fill="#3ee0c4")
draw.rounded_rectangle((72, 72, 148, 148), radius=16, fill="#0d1a22", outline="#2b6d62", width=2)
draw.text((96, 88), "F", font=ImageFont.truetype(FONT_BOLD, 42), fill="#3ee0c4")
draw.text((168, 88), "FES", font=ImageFont.truetype(FONT_BOLD, 36), fill="#e8eef6")
draw.text((168, 128), "FOGGER EXPANDABLE SYSTEM", font=ImageFont.truetype(FONT_REG, 16), fill="#93a3b5")
draw.text((72, 230), "Classic machines,", font=ImageFont.truetype(FONT_BOLD, 64), fill="#e8eef6")
draw.text((72, 310), "rebuilt in FPGA logic.", font=ImageFont.truetype(FONT_BOLD, 64), fill="#e8eef6")
draw.text(
    (72, 420),
    "Open FPGA platform  ·  DE25-Nano focus  ·  catalog  ·  living-room UI",
    font=ImageFont.truetype(FONT_REG, 26),
    fill="#3ee0c4",
)
draw.text(
    (72, 530),
    "fes-system.org   ·   status as of 20 December 2026",
    font=ImageFont.truetype(FONT_REG, 22),
    fill="#93a3b5",
)
img.save(OUT, "PNG")
print(f"wrote {OUT}")
