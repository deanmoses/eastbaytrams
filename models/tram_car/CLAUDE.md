# The tram

The campaign's tram: one small, rigid, battery-powered car, drawn so that every poster, page and model shows the same vehicle. This folder holds its paint definitions, its flat drawings and a 3D viewer. This file says how the car looks, why, and how to change it.

It is a campaign illustration, not an engineering design. The size and wheel positions follow a real vehicle; everything else is styling.

The shape and the two liveries are settled. Don't change them, and don't bring back anything listed as rejected, unless asked. When a new choice is made, write it into the section it belongs to, with its reason.

## Shape

- **Size.** The published dimensions of the Coventry Very Light Rail vehicle: 11.0 m long, 2.637 m wide and 3.165 m tall, with two bogies 7.6 m apart. Sources are in `docs/research/comparables.md`.
- **Proportions.** These make the car read as small, as much as its size does. Windows are tall and panoramic, two between the doors, like the Coventry car. More and smaller windows, a high sill or over-tall doors make it look like a longer vehicle.
- **Nose.** Rounded and sloped, with cab glass that wraps toward it. A flat face looked boxy, and a rounded but upright nose was also rejected.
- **Headlight.** One, at the centre of each nose, not two. California's rule for light rail vehicles asks for "a headlight or headlights", so one is allowed. The rule is sourced in `docs/research/bay-area-today.md`.
- **Other lamps.** Slim red and amber lamps at the outer corners of each nose. The car runs in both directions, so each end is sometimes the rear and needs tail and stop lamps.
- **Roll sign.** It reads FOURTH STREET, set in Northbrae Bold. A modern car would use a display behind the windscreen; the roll sign is a deliberate retro touch. The 3D viewer loads the font from `fonts/northbrae/fonts/` and falls back to a system font without it. The drawings still use a system font: see "Not yet decided".
- **No marks.** No fleet number, which would confuse people, no operator panel and no agency marks.
- **Details for believability.** Body skirts over the wheels, a low roof fairing with a charging contact, and a dark bumper strip with a tow hatch.

## Liveries

Two are kept. Both have cream above the belt line and a charcoal roof.

- **Bow-tie.** Teal below, with an ochre belt line and a cream bow-tie on each nose, meeting at the headlight. Its outer points wrap onto the sides. It is the modern update of East Bay Street Railways car 352.
- **Hillside.** Dark green below, with a khaki belt line and one line of brick-red squares at headlight height. The squares run round the whole car, broken only by the doors and lamps, with two either side of each headlight. No bow-tie. The colors come from Berkeley Arts & Crafts revival poster lettering.

Rejected:

- **A livery that copies current AC Transit buses.** The precedent is Oakland's bus rapid transit line, which has its own brand and livery and not AC Transit's.
- **Orange, after the Key System's transbay trains.**
- **The Key System's key logo or name as branding on the car.** AC Transit took over the Key System and would probably own a new tram line, but using that identity uninvited would be presumptuous and could only create ill will. This is about branding only. Writing about the Key System as history is fine anywhere, and so is showing historical material that carries the key logo, such as an old photo or timetable.

### Adding or changing a livery

Each livery is an entry in `liveries.json`:

- `name` — the label on the viewer's button
- `lower` — body color below the belt line
- `door` — door frame color, a darker shade of `lower`
- `stripe` — the thin belt line
- `bowtie` — true for the cream bow-tie on each nose
- `squares` — true for the belt of brick squares round the car

Every color is a reference to a token in `style/colors.tokens.json`, such as `{color.livery.bay-teal}`. Add a new color there first. A livery that needs a new kind of marking needs code in both `build.py` and `viewer/template.html`.

## Making a change

`build.py` builds the drawings and the viewer from three sources: `liveries.json` for paint, its own code for the 2D shape, and `viewer/template.html` for the 3D model and its page. It needs Python 3 and only the standard library.

- Edit a source, then run `python build.py`. Never edit `drawings/` or `viewer/index.html` by hand.
- Never write a color value in `build.py` or the template. Name the token, such as `{color.lettering.paper}`, and the build swaps in the value.
- A change to the shape has to be made twice, as the last section explains.
- Look at the result in both liveries, in the drawings and in the 3D viewer, before calling a change done.

## What is built

- `drawings/tram-<livery>.svg` — front and side views. Each file has two groups, `front` and `side`. They are plain vectors on a transparent background and import into design tools as editable shapes.
- `viewer/index.html` — the 3D viewer. Open it in a browser. It needs a network connection, because it loads three.js 0.170.0 from the jsDelivr CDN.

## The 3D viewer

Drag to turn the car, scroll or pinch to zoom. Buttons switch livery, jump to preset views, switch between the rendered and flat looks, turn seeing inside on and off, hide the scale figure and save the current view as a PNG.

The model is a reference for shape and paint. It is not finished art, and its side and nose outlines are simpler than a real industrial design would be. Use a saved view as the reference for a painted illustration, so that the car stays the same from poster to poster.

It has two looks:

- **Rendered**, the default, is for believability: glossy glass, clear-coated paint, an open sky reflected in both, and raised parts.
- **Flat** is the plain paint under even light, for checking shape and color. It must keep working: every raised part sits over the same feature in the paint, so hiding the raised parts loses nothing.

How the rendered look is made:

- **Finish and relief.** The paint layout is drawn three times: color, finish (clear coat, roughness and metalness) and relief (height). A part drawn with a name, such as `glass` or `door`, gets a style in each; a part drawn with a plain color is paint only. Relief raises the belt line and cuts the fine joints.
- **Glass.** Each window has a raised dark seal round the glass and a fine joint outside it. The seal's lip is what makes the edge of the glass read. Fully flush glass with no seal, as on a modern tram, was tried and rejected: the windows lost their edge and looked less like glass. Each pane is its own sheet of geometry, stopping just short of the seal, so glass can reflect more than paint does. `sideGlass()` and `noseGlass()` list the panes for both the paint and the sheets.
- **Inside.** With "See inside" on, the default, the glass is a tint and the interior shows. A fourth drawing of the paint layout, the cut, marks the glass; it cuts the window openings in the body and in a cream lining just inside it. With it off, the glass is opaque and the body is whole. The interior is styling, not a seating plan:
    - a floor 0.35 m above the rail;
    - seats two and one across between the doors, facing the nearer end. Each is a deep rounded cushion and a reclined rounded back on one slim post, with a steel grab handle on the corner by the aisle. Seats made of plain boxes were rejected as hard and cheap;
    - seat cloth in the livery's lower body color, with a faint weave a shade darker. A pattern of squares in the belt line color was rejected as distracting. `weaveCloth()` draws one 6 cm repeat;
    - a bench of three behind each windscreen, because there is no cab;
    - few fittings, in brushed steel tube bent round each corner and never jointed: a pole in each doorway, a grab bar on each door post, and the handles on the seats. There are no rails along the aisle: hoops of post, rail and post each side were tried and read as a cage. Ochre tube with ball joints and square corners was rejected as old-fashioned, and so were hanging straps, which new trams do not have;
    - two lit strips along the ceiling;
    - warm lamp-colored light from the ceiling, so the inside glows against the daylight outside.
- **Reflected sky.** The glass and paint reflect a plain sky made from the campaign colors: paper at the horizon, bluer overhead, a dim ground, and a bright patch round the sun for a glint. A studio room was tried first, and made the glass nearly black with hard white rectangles in it.
- **Recesses.** The rendered body is a second mesh with real recesses: the doors set back 4.5 cm and lined with a dark seal, and a 3.5 cm box for each roll sign. The flat body is the plain shape. Add a recess to `RECESSES`.
- **Raised parts.** The headlight, corner lamps, bumper, tow hatch, door sills and roll signs are real geometry, placed by the same distance-round-the-car and height that the paint uses, so they stay in step with it. Add a new one with `pad()`, or `frame()` for a surround in one piece. Each roll sign is a lettered face on the floor of its box, with a slim surround in one piece on the body. A sign standing proud in a frame was rejected: it looked stuck on.
- **Under the skirt.** Only the lowest 12 cm of the running gear shows: flanged steel wheels, and a bogie frame and track brake each side. The skirts have no wheel arches, because arches would change the settled shape.
- **Roof.** The fairing is a low slab with rounded ends, and the charging contact sits on it. Nothing else goes on the roof: equipment there makes the car look bigger, and a clean roof shows that there are no wires.
- **Distances round the car.** A point between two ring points lies on the straight line between them, so paint and parts keep their true distances. Only the lighting direction is taken from the nose curve itself. Placing points on the curve was tried and smeared the lettering at the nose tip.
- **Rails.** Grooved rail: a steel head with a groove inside it for the wheel flange.

The body is one lofted surface, built from a table of heights, half-lengths and half-widths. The paint is drawn flat on a canvas, in metres, with distance round the car across and height above the rail up, and is then wrapped onto the body. That is why markings such as the bow-tie turn the corners of the nose correctly.

## The shape is defined twice

`build.py` draws the 2D views in pixels and `viewer/template.html` builds the 3D model in metres. They share no geometry, so change both and keep them in step.

In the drawings, 30 px is one foot (98.43 px is one metre) and the top of the rail is y=600, so a height in metres is (600 - y) / 98.43. These numbers must agree:

| What                 | `build.py`                    | `viewer/template.html`               |
| -------------------- | ----------------------------- | ------------------------------------ |
| Top of car           | y=289                         | fairing top at 3.165                 |
| Roof band starts     | y=320                         | 2.845                                |
| Belt line            | y=498 to 503                  | 0.985 to 1.036                       |
| Bumper strip top     | y=576                         | 0.244                                |
| Window sill and head | y=486, y=338                  | 1.158, 2.662                         |
| Doors along the side | x=600 to 740 and 1220 to 1360 | 2.438 to 3.861 either side of centre |
| Headlight centre     | y=540                         | 0.61                                 |
| Squares              | y=532 to 548, 36 px apart     | 0.53 to 0.69, 0.366 apart            |

## Not yet decided

- Which livery leads.
- How the drawings should carry the roll sign's Northbrae lettering. An SVG cannot rely on the font being installed, so the letters would have to be written into it as outlines.
