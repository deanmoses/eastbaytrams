"""Make the site's pictures: the tab icon, the phone icon and the link-preview picture.

Each picture is a small page in art/, drawn with the campaign's colors, font and tram drawing. This script opens each
page in Chrome, with no window, and saves what it shows into static/built/:

  favicon.ico           the tab icon: 16 px                      from art/icon-tiny.html
                                      32 and 48 px               from art/icon-small.html
  icon-192.png          the same, larger, for search results     from art/icon.html
  apple-touch-icon.png  the icon on a phone's home screen        from art/touch-icon.html
  og.png                the picture in a shared link's preview   from art/og.html

Run it by hand after changing a page in art/, the colors, the font or the tram, then commit what it writes. No check
runs it: it needs a Mac with Google Chrome, and two runs do not give the same bytes. The pages use the copies of the
colors, the font and the tram in static/built/, so it first has assets.ts refresh them, which needs Node.

Usage: python3 site/render.py
"""

import functools
import http.server
import os
import struct
import subprocess
import tempfile
import threading
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE / "static" / "built"
CHROME = os.environ.get("CHROME", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")


def photograph(base, page, width, height, target, clear=False):
    """Save what Chrome shows of art/<page> at this size. clear leaves the background see-through."""
    command = [
        CHROME,
        "--headless=new",
        "--disable-gpu",
        "--hide-scrollbars",
        "--force-device-scale-factor=1",
        f"--window-size={width},{height}",
        # Lets the font finish loading before the picture is taken.
        "--virtual-time-budget=4000",
        f"--screenshot={target}",
    ]
    if clear:
        command.append("--default-background-color=00000000")
    subprocess.run(command + [f"{base}/art/{page}"], check=True, capture_output=True)


def shrink(source, size, target):
    """A square copy of a picture at a smaller size, made by sips, which every Mac has."""
    subprocess.run(
        ["sips", "-z", str(size), str(size), str(source), "--out", str(target)], check=True, capture_output=True
    )


def ico(pictures):
    """An .ico file that holds each PNG as it is, which every current browser reads. pictures: (size, bytes)."""
    header = struct.pack("<HHH", 0, 1, len(pictures))
    entries, offset = b"", 6 + 16 * len(pictures)
    for size, data in pictures:
        # width, height, palette, reserved, color planes, bits a pixel, length, where it starts
        entries += struct.pack("<BBBBHHII", size, size, 0, 0, 1, 32, len(data), offset)
        offset += len(data)
    return header + entries + b"".join(data for _, data in pictures)


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main():
    subprocess.run(["node", "assets.ts"], cwd=HERE, check=True, capture_output=True)
    # The pages are read over http, because Chrome refuses to load a font into a page opened as a file.
    handler = functools.partial(QuietHandler, directory=str(HERE))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_address[1]}"

    with tempfile.TemporaryDirectory() as scratch:
        scratch = Path(scratch)
        # Chrome will not open a window as small as an icon, so each is drawn large and shrunk.
        # The full drawing turns to mush in a tab. So 32 and 48 px get a simplified drawing of the tram, and 16 px,
        # where even that is too much, gets the bow-tie of its nose alone.
        photograph(base, "icon-tiny.html", 512, 512, scratch / "tiny.png", clear=True)
        photograph(base, "icon-small.html", 512, 512, scratch / "small.png", clear=True)
        small = []
        for size, source in ((16, "tiny.png"), (32, "small.png"), (48, "small.png")):
            shrink(scratch / source, size, scratch / f"{size}.png")
            small.append((size, (scratch / f"{size}.png").read_bytes()))
        (OUT / "favicon.ico").write_bytes(ico(small))
        photograph(base, "icon.html", 512, 512, scratch / "icon.png", clear=True)
        shrink(scratch / "icon.png", 192, OUT / "icon-192.png")

        photograph(base, "touch-icon.html", 512, 512, scratch / "touch.png")
        shrink(scratch / "touch.png", 180, OUT / "apple-touch-icon.png")

        photograph(base, "og.html", 1200, 630, OUT / "og.png")

    server.shutdown()
    for name in ("favicon.ico", "icon-192.png", "apple-touch-icon.png", "og.png"):
        print("wrote", f"static/built/{name}", f"({(OUT / name).stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
