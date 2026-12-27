# Northbrae

The campaign typeface: a capitals-only display font in the tradition of the Berkeley Arts & Crafts revival. Two weights, Regular and Bold. It is a working draft, and its version number is in `config.py`.

This file says why the letters look the way they do, and how to change and build them. The design choices below are settled. Don't reopen one unless asked. When a new choice is made, add it to "The design", with its reason.

## The name

Northbrae is a North Berkeley neighborhood. Electric trains ran through its tunnel, now part of Solano Avenue, from 1912 to 1958, as sourced in `docs/research/bay-area-history.md`.

On 26 December 2026 no font called Northbrae was found on MyFonts, Fontspring, Font Squirrel, dafont, Adobe Fonts or Google Fonts. The trademark registers have not been searched.

The font's name is kept separate from the campaign's, which may change. Rename the font only through `config.py`.

## The design

The aim is the tradition, not a copy of any one artist's lettering. The letters have a high waist and kicked legs.

- **The A is broad and low.** B, E, F, H, K, P and R divide high, while the A's crossbar sits low and sags slightly. That contrast gives words their rhythm. A raised crossbar, spurred tops, and arched or mirrored forms were tried and rejected.
- **The kicked A is an alternate,** stylistic set 1, for logos and headlines. In words with several A's it gets busy.
- **No leaning letters.** A leaning A and M suggested motion, but moved away from Berkeley.
- **Nothing is mirrored.** Left and right diagonals differ in thickness. An early M built from identical halves looked machine-made.
- **The 3 has a flat top,** to match T, 7 and Z. It can look like a Z at a glance, so watch it in phone numbers and addresses. Accepted for now.
- **Bold is grown from Regular** by calculation, not drawn separately, so the two always match. An earlier Bold with its own drawings lost the kicked R and K. The cost is that Bold is thickened evenly, so M, W and & may need adjusting by eye.

## Making a change

Every letter is drawn as code. Edit the source, then build. Never edit `fonts/` or `tester/index.html` by hand.

1. Copy the current `.otf` files somewhere outside the repo.
2. Edit `src/letters.py` for a letter, or `tester/template.html` for the tester page. The template names each color by its token, such as `{color.lettering.paper}`, and the build swaps in the value from `style/colors.tokens.json`. Never write a color value in the template.
3. Build, with Python 3.10 or later. It takes under a minute and rewrites `fonts/` and `tester/index.html`.

       pip install -r requirements.txt
       python build.py

4. Run `python compare.py old.otf new.otf` for each weight, so you know exactly which letters moved.
5. Look at the result in the tester, in both weights, in real words and at small sizes, before calling the change done.

The outlines depend on the versions of the geometry libraries, so `requirements.txt` pins every one. Build only with those versions. With them, two builds from the same source give the same letters and spacing. If you must change a version, run `compare.py` before and after, because a different version can move letters and spacing by a few units.

## What is here

Source:

- `src/letters.py` — the letters. Capitals are 700 units high, and y points up.
- `src/weights.py` — eases the corners, and grows Bold
- `src/spacing.py` — works out the gap between every pair of letters, with a few exceptions listed in the file
- `src/curves.py`, `src/fontfile.py` — turn shapes into font files
- `config.py` — font name, version, weights, and the copyright and license text written into each font file
- `tester/template.html` — the tester's source
- `compare.py` — lists what differs between two font files
- `OFL.txt` — the font's license, the SIL Open Font License 1.1

Built:

- `fonts/` — `.otf` to install, `.woff2` for the web
- `tester/index.html` — a page for typing words in the font. It opens in any browser and has the fonts embedded. Its own text is set in Sorts Mill Goudy, loaded from Google Fonts, and falls back to Georgia without a network connection.

## Using the font

    @font-face {
      font-family: "Northbrae";
      src: url("Northbrae-Bold.woff2") format("woff2");
      font-weight: 700;
    }
    h1 { font-family: "Northbrae"; font-weight: 700; }
    .kicked { font-feature-settings: "ss01"; }   /* the alternate A */

How lettering is outlined, bordered and colored is in `.claude/rules/visual-style.md`.

## Known limits

- Capitals only. Lowercase keys type capitals.
- No accents, and no @ # $ % or similar.
- Q's tail runs into the line below when lines are set tight.
