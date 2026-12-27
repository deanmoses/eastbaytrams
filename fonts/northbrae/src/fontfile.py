"""Assemble glyphs, spacing and names into an OpenType font."""

import config
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.t2CharStringPen import T2CharStringPen
from fontTools.ttLib import TTFont

from .curves import draw_shape
from .drawing import CAP, moved
from .spacing import SIDE, WORD_SPACE, kerning

ASCENT, DESCENT = 820, -200

GLYPH_NAMES = {
    ".": "period",
    ",": "comma",
    ":": "colon",
    ";": "semicolon",
    "·": "periodcentered",
    "…": "ellipsis",
    "!": "exclam",
    "?": "question",
    "’": "quoteright",
    "‘": "quoteleft",
    "”": "quotedblright",
    "“": "quotedblleft",
    "-": "hyphen",
    "–": "endash",
    "—": "emdash",
    "+": "plus",
    "/": "slash",
    "(": "parenleft",
    ")": "parenright",
    "&": "ampersand",
    "0": "zero",
    "1": "one",
    "2": "two",
    "3": "three",
    "4": "four",
    "5": "five",
    "6": "six",
    "7": "seven",
    "8": "eight",
    "9": "nine",
}
# Typed characters that borrow another character's glyph.
BORROWED = {"'": "’", '"': "”", "•": "·", "\u00a0": " "}


def _name(key):
    return "space" if key == " " else GLYPH_NAMES.get(key, key)


def _missing_box():
    pen = T2CharStringPen(500, None)
    for ring in ([(50, 0), (450, 0), (450, 700), (50, 700)], [(110, 60), (110, 640), (390, 640), (390, 60)]):
        pen.moveTo(ring[0])
        for p in ring[1:]:
            pen.lineTo(p)
        pen.closePath()
    return pen.getCharString()


def build(glyphs, family, style, weight, version):
    drawings = {".notdef": _missing_box(), "space": T2CharStringPen(WORD_SPACE, None).getCharString()}
    metrics = {".notdef": (500, 50), "space": (WORD_SPACE, 0)}
    typed = {" ": " "}
    for key, shape in glyphs.items():
        x0, _, x1, _ = shape.bounds
        width = round(x1 - x0 + 2 * SIDE)
        pen = T2CharStringPen(width, None)
        draw_shape(moved(shape, SIDE - x0), pen)
        drawings[_name(key)] = pen.getCharString()
        metrics[_name(key)] = (width, SIDE)
        if len(key) == 1:  # skips alternates such as A.alt
            typed[key] = key
            typed[key.lower()] = key  # capitals only: lowercase keys type capitals
    typed |= BORROWED

    ps_name = f"{family.replace(' ', '')}-{style}"
    full_name = f"{family} {style}"
    is_bold = weight >= 700
    fb = FontBuilder(1000, isTTF=False)
    fb.setupGlyphOrder(list(drawings))
    fb.setupCharacterMap({ord(c): _name(key) for c, key in typed.items()})
    fb.setupCFF(ps_name, {"FullName": full_name, "Weight": style}, drawings, {})
    fb.setupHorizontalMetrics(metrics)
    fb.setupHorizontalHeader(ascent=ASCENT, descent=DESCENT)
    fb.setupNameTable(
        {
            "familyName": family,
            "styleName": style,
            "fullName": full_name,
            "psName": ps_name,
            "uniqueFontIdentifier": f"{ps_name}-{version}",
            "version": f"Version {version}",
            "copyright": config.COPYRIGHT,
            "licenseDescription": config.LICENSE,
            "licenseInfoURL": config.LICENSE_URL,
        }
    )
    fb.setupOS2(
        sTypoAscender=ASCENT,
        sTypoDescender=DESCENT,
        usWinAscent=ASCENT,
        usWinDescent=-DESCENT,
        sCapHeight=CAP,
        sxHeight=CAP,
        usWeightClass=weight,
        fsSelection=32 if is_bold else 64,
        fsType=0,
    )  # 0: no limits on embedding, as the Open Font License expects
    fb.setupPost()
    fb.font["head"].macStyle = int(is_bold)

    pairs = "\n".join(f"  pos {_name(a)} {_name(b)} {v};" for (a, b), v in kerning(glyphs).items())
    addOpenTypeFeaturesFromString(
        fb.font,
        f"""
languagesystem DFLT dflt;
languagesystem latn dflt;
feature ss01 {{ sub A by A.alt; }} ss01;
feature kern {{
{pairs}
}} kern;
""",
    )
    return ps_name, fb


def save(fb, path):
    """Write path.otf (for computers) and path.woff2 (for the web)."""
    fb.save(f"{path}.otf")
    font = TTFont(f"{path}.otf")
    font.flavor = "woff2"
    font.save(f"{path}.woff2")
