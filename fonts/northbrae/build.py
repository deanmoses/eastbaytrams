#!/usr/bin/env python3
"""Build everything: python build.py

Writes fonts/*.otf, fonts/*.woff2 and tester/index.html. The tester's colors come
from style/colors.tokens.json.
"""
import base64
import json
import re
from pathlib import Path

import config
from src import fontfile
from src.weights import MASTERS

ROOT = Path(__file__).parent
TOKENS = json.loads((ROOT.parent.parent / "style" / "colors.tokens.json").read_text())


def token_hex(ref):
    """Turn a reference such as {color.lettering.paper} into its hex value."""
    node = TOKENS
    for part in ref.strip("{}").split("."):
        if part not in node:
            raise SystemExit(f"tester/template.html: {ref} is not a color in style/colors.tokens.json")
        node = node[part]
    return node["$value"]["hex"]


def main():
    fonts = ROOT / "fonts"
    fonts.mkdir(exist_ok=True)
    page = (ROOT / "tester/template.html").read_text()
    for style, weight in config.WEIGHTS.items():
        name, fb = fontfile.build(MASTERS[style](), config.FAMILY, style, weight, config.VERSION)
        fontfile.save(fb, fonts / name)
        data = base64.b64encode((fonts / f"{name}.woff2").read_bytes()).decode()
        page = page.replace(f"@@{style.upper()}@@", data)
        print(f"built {name}")
    # the template names its colors by token, such as {color.lettering.paper}
    page = re.sub(r"\{color\.[a-z0-9.-]+\}", lambda ref: token_hex(ref.group(0)), page)
    page = page.replace("@@FAMILY@@", config.FAMILY).replace("@@SHORT@@", config.SHORT)
    (ROOT / "tester/index.html").write_text(page)
    print("built tester/index.html")


if __name__ == "__main__":
    main()
