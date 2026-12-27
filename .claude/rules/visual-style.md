---
paths:
    - 'style/**'
    - 'site/**'
    - 'models/**'
    - 'fonts/**'
---

# Visual style

The campaign's look. These rules load for the folders that hold visual work now. When a new folder holds visual work, such as posters, add it to `paths` above.

## Rules

- Illustration in the manner of 1920s travel posters. Never cartoony digital illustration.
- Lettering in the Berkeley Arts & Crafts revival style. Northbrae, in `fonts/northbrae/`, is the campaign typeface.
- Posters are portrait, at US letter proportions (8.5 x 11), at the largest size practical.
- Use only colors from `style/colors.tokens.json`. If a piece needs a new color, add it there first.

## Lettering

How Northbrae is dressed for headlines. This is a starting point, not a settled rule.

- Fill `{color.lettering.letter-green}` with an outline in `{color.lettering.outline-khaki}`, on `{color.lettering.paper}`.
- Outline: 0.034 em all round, with rounded corners. Set lines at 78% line height, so the outlines of neighboring lines lock together.
- A row of squares in `{color.lettering.brick-square}`, and square dots between words.
- Double border: a wide band in `{color.lettering.border-gold}` outside a thin green line, corners slightly rounded.

How the colors are stored and named is in `style/CLAUDE.md`.
