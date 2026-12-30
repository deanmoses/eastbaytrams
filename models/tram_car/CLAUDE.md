# The tram

The campaign's tram, as flat drawings and a 3D model, so that every poster, page and model shows the same car. It is an illustration, not an engineering design: its size and the places of its wheels are the Coventry vehicle's, from `docs/research/comparables.md`, and the rest is styling.

**The shape and the two liveries are settled.** Don't change them, or bring back anything rejected below or in the code's comments, unless asked.

## Using it

- **In a page or a layout,** use `drawings/tram-<livery>.svg`. Its groups `front` and `side` are the two views.
- **For a painted illustration,** open `viewer/index.html` in a browser, save a view as a PNG and draw from that. The model is a reference for shape and paint, not finished art. It needs a network connection, for three.js.
- **Which livery leads the campaign is undecided.** `default` in `liveries.json` is only the one the viewer opens with.

## Making a change

1. Edit a source: `liveries.json` for paint, `build.py` for the drawings, `viewer/template.html` for the 3D model and its page.
2. Run `python3 build.py`. Never edit `drawings/` or `viewer/index.html` by hand.
3. Look at both liveries, in the drawings and in the viewer, in its Rendered and Flat looks.
4. Commit the built files with the change. **No check catches a stale one.**

**The website shows the drawings,** so a push that changes one publishes it. `site/src/lib/tram/ScaleDrawing.svelte` and `site/src/lib/share/card.ts` cut the side view out by its coordinates: if the car moves in the drawing or its `viewBox` changes, change them too.

### The shape is defined twice

`build.py` draws the car in pixels and `viewer/template.html` builds it in metres. They share no geometry, so make every change to the shape, the doors, the glass, the lamps or the markings in both.

To turn a drawing's pixels into the model's metres:

- height above the rail = (600 - y) / 98.43
- distance along the side from the car's centre = (x - 980) / 98.43
- distance across the nose from its centre = (x - 210.5) / 98.43

### Colors and liveries

- **Name a color by its token,** such as `{color.lettering.paper}`, in `liveries.json` and the template. `build.py` takes its colors from `liveries.json`.
- **To add a livery,** add an entry to `liveries.json`. `door` is a darker shade of `lower`. A new kind of marking needs code in both `build.py` and the template.

## The shape

- **It must read as small,** and its proportions do that as much as its size. More and smaller windows, a high sill or over-tall doors make it look like a longer vehicle. So does equipment on the roof, and a clean roof shows that there are no wires.
- **The nose is rounded and sloped.** A flat face looked boxy, and a rounded but upright one was rejected too.
- **One headlight on each nose, not two.** California's rule allows one, as `docs/research/bay-area-today.md` says.
- **Red and amber lamps on both ends,** because the car runs in both directions and either end can be the rear.
- **The roll sign is a deliberate retro touch,** where a modern car would have a display. It is set in Northbrae Bold. The drawings still use a system font, because an SVG cannot rely on Northbrae being installed: its letters would have to be written in as outlines.
- **No marks:** no fleet number, operator panel or agency marks.

## The liveries

- **Bow-tie** is the modern update of East Bay Street Railways car 352.
- **Hillside** takes its colors from Berkeley Arts & Crafts revival poster lettering.

Rejected:

- **A copy of AC Transit's bus livery.** Oakland's bus rapid transit line has a livery of its own too.
- **Orange,** after the Key System's transbay trains.
- **The Key System's name or key logo as branding on the car.** AC Transit took over the Key System and would probably own a new tram line, so using that identity uninvited could only create ill will. Writing about the Key System as history is fine, and so is showing historical material that carries the logo.
