# Style

The campaign's colors. The visual rules, including how lettering is dressed, are in `.claude/rules/visual-style.md`.

## Colors

`colors.tokens.json` holds every campaign color in the Design Tokens format, version 2025.10 (<https://www.designtokens.org/tr/2025.10/>). It is the only place a color value is written down. Everything else refers to a color by its token path, such as `{color.livery.bay-teal}`. The build scripts swap each reference in a template for its value. Plain black and white are the only colors that may be written directly.

- `color.livery` — from East Bay Street Railways car 352
- `color.lettering` — from Berkeley Arts & Crafts revival poster lettering
- `color.landscape` — from 1920s California travel posters
- `color.tram` — extra shades chosen for the tram drawings

Every value was estimated by eye from a reference photo, so treat the values as a starting point. Each token's `$description` gives its name and source.

The format stores each color twice: as `components` (red, green and blue from 0 to 1) and as `hex`. Change both together. `models/tram_car/build.py` stops with an error if they disagree.
