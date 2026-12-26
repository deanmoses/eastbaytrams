"""Copy the campaign's shared assets into the site.

The pages in public/ are written by hand. This script only refreshes
public/built/, which holds what the site borrows from the rest of the repo:

  colors.css      every color in style/colors.tokens.json, as a CSS variable
  Northbrae-*.woff2   the campaign typeface, from fonts/northbrae/fonts/
  tram-*.svg      the tram drawings, from models/tram_car/drawings/

Run it after a change to the colors, the font or the tram. It needs Python 3
and only the standard library.
"""
import json
import shutil
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parent
OUT = HERE / "public" / "built"


def color_variables(node, path):
    """Yield (css variable name, hex) for every color under node."""
    if "$value" in node:
        yield "--" + "-".join(path), node["$value"]["hex"]
        return
    for key, child in node.items():
        if isinstance(child, dict):
            yield from color_variables(child, path + [key])


def main():
    OUT.mkdir(parents=True, exist_ok=True)

    tokens = json.loads((REPO / "style" / "colors.tokens.json").read_text())
    lines = ["/* Built by site/build.py from style/colors.tokens.json. Do not edit. */", ":root {"]
    lines += [f"  {name}: {value};" for name, value in color_variables(tokens["color"], ["color"])]
    lines += ["}", ""]
    (OUT / "colors.css").write_text("\n".join(lines))
    print("wrote public/built/colors.css")

    copies = sorted((REPO / "fonts" / "northbrae" / "fonts").glob("*.woff2"))
    copies += sorted((REPO / "models" / "tram_car" / "drawings").glob("tram-*.svg"))
    for source in copies:
        shutil.copyfile(source, OUT / source.name)
        print("copied", f"public/built/{source.name}")


if __name__ == "__main__":
    main()
