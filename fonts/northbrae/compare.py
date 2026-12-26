#!/usr/bin/env python3
"""List what differs between two font files: python compare.py old.otf new.otf

Useful after editing, to confirm that only the letters you meant to change did.
"""
import sys

from fontTools.pens.recordingPen import RecordingPen
from fontTools.ttLib import TTFont


def outlines(font):
    glyphs, out = font.getGlyphSet(), {}
    for name in font.getGlyphOrder():
        pen = RecordingPen()
        glyphs[name].draw(pen)
        out[name] = (glyphs[name].width, pen.value)
    return out


def kerning(font):
    out = {}
    for lookup in font["GPOS"].table.LookupList.Lookup:
        for table in lookup.SubTable:
            if table.LookupType == 9:
                table = table.ExtSubTable
            if table.LookupType == 2 and table.Format == 1:
                for left, pairs in zip(table.Coverage.glyphs, table.PairSet):
                    for pair in pairs.PairValueRecord:
                        out.setdefault((left, pair.SecondGlyph), pair.Value1.XAdvance)
            elif table.LookupType == 2:
                raise SystemExit("This font uses class kerning, which compare.py doesn't read.")
    return out


def main(old, new):
    a, b = TTFont(old), TTFont(new)
    changed = False
    for label, x, y in [("letters", outlines(a), outlines(b)), ("typed characters", a.getBestCmap(), b.getBestCmap()),
                        ("spacing pairs", kerning(a), kerning(b))]:
        diff = sorted(str(k) for k in x.keys() | y.keys() if x.get(k) != y.get(k))
        changed |= bool(diff)
        print(f"{label}: " + (f"{len(diff)} differ: {', '.join(diff[:20])}" if diff else f"all {len(x)} the same"))
    return int(changed)


if __name__ == "__main__":
    sys.exit(main(*sys.argv[1:3]))
