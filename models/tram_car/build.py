"""Build the tram drawings and the 3D viewer page.

    python3 build.py

Reads the paint from liveries.json, which refers to colors in
style/colors.tokens.json. Writes drawings/tram-<livery>.svg (front and side
views) and viewer/index.html. Uses only the Python standard library.

Drawing units: 30 px per foot (98.43 px per metre). The top of the rail is
y=600 and y grows downward, as in any SVG. The side view runs from x=440 to
x=1520 (36 ft, 11.0 m). The front view runs from x=82 to x=339 (8.7 ft).
The top of the car is y=289 (10.4 ft, 3.165 m above the rail).

The 3D viewer in viewer/template.html defines the same car again, in metres.
See CLAUDE.md, "The shape is defined twice", before changing either.
"""

import json
import re
from pathlib import Path

HERE = Path(__file__).parent
TOKENS_FILE = HERE.parent.parent / "style" / "colors.tokens.json"
TOKENS = json.loads(TOKENS_FILE.read_text())
PAINT = json.loads((HERE / "liveries.json").read_text())


def check_tokens(node, path=""):
    """Each color is stored as components and as hex. Stop if they disagree."""
    if not isinstance(node, dict):
        return
    if "$value" in node:
        value = node["$value"]
        from_hex = [int(value["hex"][i : i + 2], 16) / 255 for i in (1, 3, 5)]
        if any(abs(a - b) > 0.003 for a, b in zip(from_hex, value["components"])):
            raise SystemExit(f"style/colors.tokens.json: {path} has a hex that does not match its components")
        return
    for key, child in node.items():
        if not key.startswith("$"):
            check_tokens(child, f"{path}.{key}" if path else key)


def token_hex(ref):
    """Turn a reference such as {color.livery.bay-teal} into its hex value."""
    node = TOKENS
    for part in ref[1:-1].split("."):
        if not isinstance(node, dict) or part not in node:
            raise SystemExit(f"{ref} is not a color in style/colors.tokens.json")
        node = node[part]
    return node["$value"]["hex"]


def resolve(entry):
    """Swap token references for hex values. Other values pass through unchanged."""
    return {
        key: token_hex(value) if isinstance(value, str) and value.startswith("{") else value
        for key, value in entry.items()
    }


check_tokens(TOKENS)
C = resolve(PAINT["common"])
LIVERIES = {key: resolve(liv) for key, liv in PAINT["liveries"].items()}

# Body outlines. Everything painted on the body is clipped to these.
SIDE_OUTLINE = (
    "M476,588 C450,588 440,570 440,528 C440,436 462,342 492,312 C502,302 516,297 536,297 "
    "L1424,297 C1444,297 1458,302 1468,312 C1498,342 1520,436 1520,528 C1520,570 1510,588 1484,588 Z"
)
FRONT_OUTLINE = (
    "M112,588 C92,588 82,576 82,548 C78,476 84,370 100,322 C106,304 118,297 136,297 "
    "L285,297 C303,297 315,304 321,322 C337,370 343,476 339,548 C339,576 329,588 309,588 Z"
)

FONT = 'font-family="system-ui, sans-serif" font-weight="700"'

# Brick squares, 16 px (6.4 in) wide, at headlight height. x is the left edge.
SQUARES_BETWEEN_DOORS = range(768, 1190, 36)
SQUARES_AT_ENDS = (480, 516, 552, 1392, 1428, 1464)
SQUARES_ON_NOSE = (126, 162, 243, 279)


def square(x):
    return (
        f'<rect x="{x}" y="532" width="16" height="16" fill="{C["brick"]}" stroke="{C["cream"]}" stroke-width="2.5"/>'
    )


def front(liv):
    """The nose, seen head-on."""
    o = [
        # wheels and rail heads
        f'<rect x="106" y="600" width="30" height="5" fill="{C["ink"]}"/>',
        f'<rect x="286" y="600" width="30" height="5" fill="{C["ink"]}"/>',
        f'<rect x="110" y="580" width="22" height="20" fill="{C["ink"]}"/>',
        f'<rect x="290" y="580" width="22" height="20" fill="{C["ink"]}"/>',
        # roof fairing
        f'<path d="M140,298 Q146,289 162,289 L259,289 Q275,289 281,298 Z" fill="{C["fairing"]}"/>',
        '<g clip-path="url(#frontBody)">',
        f'<rect x="70" y="290" width="290" height="30" fill="{C["roof"]}"/>',
        f'<rect x="70" y="320" width="290" height="180" fill="{C["cream"]}"/>',
        f'<rect x="70" y="498" width="290" height="80" fill="{liv["lower"]}"/>',
        f'<rect x="70" y="498" width="290" height="5" fill="{liv["stripe"]}"/>',
    ]
    if liv["bowtie"]:
        o += [
            f'<path d="M70,508 Q150,520 200,540 Q150,556 74,576 Z" fill="{C["cream"]}"/>',
            f'<path d="M351,508 Q271,520 221,540 Q271,556 347,576 Z" fill="{C["cream"]}"/>',
        ]
    if liv["squares"]:
        o += [square(x) for x in SQUARES_ON_NOSE]
    o += [
        # tail and stop lamps (red) and turn indicators (amber)
        f'<rect x="92" y="532" width="7" height="18" rx="2" fill="{C["brick"]}"/>',
        f'<rect x="101" y="532" width="5" height="18" rx="2" fill="{C["amber"]}"/>',
        f'<rect x="322" y="532" width="7" height="18" rx="2" fill="{C["brick"]}"/>',
        f'<rect x="315" y="532" width="5" height="18" rx="2" fill="{C["amber"]}"/>',
        # bumper strip and tow hatch
        f'<rect x="70" y="576" width="290" height="16" fill="{C["valance"]}"/>',
        f'<rect x="194" y="579" width="33" height="7" rx="2" fill="{C["fairing"]}"/>',
        "</g>",
        # windscreen
        (
            f'<path d="M108,354 Q110,344 122,344 L299,344 Q311,344 313,354 L327,474 Q328,486 316,486 '
            f'L105,486 Q93,486 94,474 Z" fill="{C["glass"]}"/>'
        ),
        # roll sign
        f'<rect x="146" y="322" width="129" height="18" rx="4" fill="{C["ink"]}"/>',
        (
            f'<text x="210.5" y="335.5" text-anchor="middle" {FONT} font-size="12" letter-spacing="1" '
            f'fill="{C["cream"]}">FOURTH STREET</text>'
        ),
        # the single headlight
        f'<circle cx="210.5" cy="540" r="18" fill="{C["roof"]}"/>',
        f'<circle cx="210.5" cy="540" r="12" fill="{C["lamp"]}"/>',
    ]
    return "\n".join(o)


def side(liv):
    """The car seen from the side. Both sides are the same."""
    o = [
        f'<rect x="420" y="600" width="1120" height="5" fill="{C["ink"]}"/>',
        # wheels: two bogies 7.6 m apart, mostly hidden by the body skirts
        "".join(f'<circle cx="{x}" cy="578" r="22" fill="{C["ink"]}"/>' for x in (557, 655, 1305, 1403)),
        # roof fairing and charging contact
        f'<path d="M650,298 Q658,289 684,289 L1276,289 Q1302,289 1310,298 Z" fill="{C["fairing"]}"/>',
        f'<rect x="720" y="289" width="80" height="5" rx="2" fill="{C["contact"]}"/>',
        '<g clip-path="url(#sideBody)">',
        f'<rect x="430" y="290" width="1100" height="30" fill="{C["roof"]}"/>',
        f'<rect x="430" y="320" width="1100" height="180" fill="{C["cream"]}"/>',
        f'<rect x="430" y="498" width="1100" height="80" fill="{liv["lower"]}"/>',
        f'<rect x="430" y="498" width="1100" height="5" fill="{liv["stripe"]}"/>',
    ]
    if liv["squares"]:
        o += [square(x) for x in list(SQUARES_BETWEEN_DOORS) + list(SQUARES_AT_ENDS)]
    if liv["bowtie"]:
        # the outer points of the bow-tie, wrapping round from the nose
        o += [
            f'<path d="M430,508 Q520,524 594,540 Q520,554 434,576 Z" fill="{C["cream"]}"/>',
            f'<path d="M1530,508 Q1440,524 1366,540 Q1440,554 1526,576 Z" fill="{C["cream"]}"/>',
        ]
    o += [
        f'<ellipse cx="443" cy="540" rx="5" ry="10" fill="{C["brick"]}"/>',
        f'<ellipse cx="1517" cy="540" rx="5" ry="10" fill="{C["brick"]}"/>',
        f'<rect x="430" y="576" width="1100" height="16" fill="{C["valance"]}"/>',
        "</g>",
        # cab side glass
        (
            f'<path d="M450,486 C452,440 470,376 496,344 Q501,338 510,338 L564,338 Q572,338 572,346 '
            f'L572,478 Q572,486 564,486 Z" fill="{C["glass"]}"/>'
        ),
        (
            f'<path d="M1510,486 C1508,440 1490,376 1464,344 Q1459,338 1450,338 L1396,338 Q1388,338 1388,346 '
            f'L1388,478 Q1388,486 1396,486 Z" fill="{C["glass"]}"/>'
        ),
        # two panoramic windows between the doors
        f'<rect x="756" y="338" width="216" height="148" rx="14" fill="{C["glass"]}"/>',
        f'<rect x="988" y="338" width="216" height="148" rx="14" fill="{C["glass"]}"/>',
    ]
    for x in (600, 1220):  # two double doors
        o += [
            f'<rect x="{x}" y="330" width="140" height="248" rx="12" fill="{liv["door"]}"/>',
            f'<rect x="{x + 8}" y="340" width="58" height="228" rx="8" fill="{C["glass"]}"/>',
            f'<rect x="{x + 74}" y="340" width="58" height="228" rx="8" fill="{C["glass"]}"/>',
        ]
    o += [
        f'<rect x="906" y="321" width="148" height="15" rx="4" fill="{C["ink"]}"/>',
        (
            f'<text x="980" y="332.5" text-anchor="middle" {FONT} font-size="11" letter-spacing="1" '
            f'fill="{C["cream"]}">FOURTH STREET</text>'
        ),
    ]
    return "\n".join(o)


def drawing(key, liv):
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="60 270 1500 350" width="1500" height="350" '
        f'role="img" aria-label="Front and side views of the tram in the {liv["name"]} livery">\n'
        f"<title>Tram, {liv['name']} livery: front and side</title>\n"
        "<defs>\n"
        f'<clipPath id="sideBody"><path d="{SIDE_OUTLINE}"/></clipPath>\n'
        f'<clipPath id="frontBody"><path d="{FRONT_OUTLINE}"/></clipPath>\n'
        "</defs>\n"
        f'<g id="front">\n{front(liv)}\n</g>\n'
        f'<g id="side">\n{side(liv)}\n</g>\n'
        "</svg>\n"
    )


def main():
    out = HERE / "drawings"
    out.mkdir(exist_ok=True)
    for key, liv in LIVERIES.items():
        (out / f"tram-{key}.svg").write_text(drawing(key, liv))
        print("wrote", f"drawings/tram-{key}.svg")
    template = (HERE / "viewer" / "template.html").read_text()
    for marker in ("__LIVERIES__", "__COMMON__", "__DEFAULT__"):
        assert marker in template, f"viewer/template.html has lost its {marker} marker"
    page = (
        template.replace("__LIVERIES__", json.dumps(LIVERIES, indent=2))
        .replace("__COMMON__", json.dumps(C, indent=2))
        .replace("__DEFAULT__", json.dumps(PAINT["default"]))
    )
    # the template names its other colors by token, such as {color.lettering.paper}
    page = re.sub(r"\{color\.[a-z0-9.-]+\}", lambda ref: token_hex(ref.group(0)), page)
    (HERE / "viewer" / "index.html").write_text(page)
    print("wrote viewer/index.html")


if __name__ == "__main__":
    main()
