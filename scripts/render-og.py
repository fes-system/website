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
draw.text((72, 220), "Real FPGA retro computers", font=ImageFont.truetype(FONT_BOLD, 52), fill="#e8eef6")
draw.text((72, 286), "and consoles, built for your TV.", font=ImageFont.truetype(FONT_BOLD, 52), fill="#e8eef6")
draw.text(
    (72, 400),
    "Open source  ·  living-room UI  ·  catalog installs  ·  HDMI play",
    font=ImageFont.truetype(FONT_REG, 26),
    fill="#3ee0c4",
)
draw.text(
    (72, 530),
    "fes-system.org",
    font=ImageFont.truetype(FONT_REG, 22),
    fill="#93a3b5",
)
img.save(OUT, "PNG")
print(f"wrote {OUT}")
