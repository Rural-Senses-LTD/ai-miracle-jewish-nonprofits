"""Build the self-contained GJIN Fellowship session deck, "The AI Miracle of Jewish Nonprofits".

Stitches the source files in src/ into one index.html next to this script:

- src/viewport-base.css  viewport base styles from the skills-slides skill (verbatim)
- src/base.css           layout, navigation and notes styles shared with the community-listening talk
- src/deck.css           this deck's colours (from Yau's Hanukkah talk slides) and slide styles
- src/slides.html        the slides and their speaker notes
- src/base.js            slide navigation and presenter notes (N key)
- src/deck.js            this deck's start-up code

Every {{IMG:<file>}} is inlined from images/ as a base64 data URI, so the deck
works offline as a single file. Run:

    python build.py
"""

from __future__ import annotations

import base64
import mimetypes
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
IMAGES = ROOT / "images"
OUTPUT = ROOT / "index.html"

TITLE = "The AI Miracle of Jewish Nonprofits"
DESCRIPTION = "Rural Senses at the GJIN Fellowship, Startup Nation Central, Tel Aviv, 30 November 2026."

PAGE = """<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="{description}">
    <title>{title}</title>
    <!-- Poppins for display and body (Yau's choice). Helvetica Neue / Arial fall back when offline. -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Poppins:ital,wght@0,300;0,400;0,500;0,600;0,700;1,300;1,400&family=Varela+Round&display=swap" rel="stylesheet">
    <style>
{viewport}
{base_css}
{deck_css}
    </style>
</head>
<body>
    <nav class="nav-dots" id="navDots" aria-label="Slide navigation"></nav>
    <div class="notes-panel" id="notesPanel" hidden aria-live="polite">
        <div class="notes-meta"><span id="notesSlot"></span><span id="notesClock">0:00</span></div>
        <p class="notes-text" id="notesText"></p>
    </div>
{slides}
    <script>
{base_js}
{deck_js}
    </script>
</body>
</html>
"""


def read(name: str) -> str:
    return (SRC / name).read_text(encoding="utf-8")


def data_uri(name: str) -> str:
    """Return the image as a data URI so the deck works offline as a single file."""
    path = IMAGES / name
    mime = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
    return f"data:{mime};base64,{base64.b64encode(path.read_bytes()).decode('ascii')}"


def main() -> None:
    html = PAGE.format(
        title=TITLE,
        description=DESCRIPTION,
        viewport=read("viewport-base.css"),
        base_css=read("base.css"),
        deck_css=read("deck.css"),
        slides=read("slides.html"),
        base_js=read("base.js"),
        deck_js=read("deck.js"),
    )
    html = re.sub(r"\{\{IMG:([^}]+)\}\}", lambda m: data_uri(m.group(1)), html)
    leftover = re.findall(r"\{\{[^}]+\}\}", html)
    if leftover:
        raise SystemExit(f"Unfilled placeholders: {leftover}")
    OUTPUT.write_text(html, encoding="utf-8")
    print(f"wrote {OUTPUT} ({OUTPUT.stat().st_size / 1024:.0f} KB)")


if __name__ == "__main__":
    main()
