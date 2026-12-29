# The photographs' files

The historic photographs that have a record in `data/rail/photos/` are stored in Cloudflare R2, not in git. The owner decided this on 27 December 2026. The originals are large, and the repo's license, which `README.md` gives, does not cover them: each photograph is in the public domain or under its own license, as its record's `rights` says. Never commit a photograph's file.

## Where they are

`infra/photos.tf` makes two buckets in the campaign's Cloudflare account.

- **`photos-originals`** holds each photograph as its holder served it, named with the photograph's `id` and the file's own ending, as `oakland-cable-car-no-1.jpg`. It is private. It is there so that a web copy can be made again after the holder's address has gone.
- **`photos-derived`** holds the copies the site shows. Everything in it is public at `https://photos.eastbaytrams.org/`.

A web copy is a WebP file named `<id>/<mark>-<width>.webp`. The mark is eight characters worked out from the original, the crop and how copies are made, so a copy's address changes whenever the picture does, and a browser is told to keep it for a year. The widths are 480, 960 and 1920 pixels, and a picture narrower than one of those has its own width in its place.

`photos/images.json` says where each photograph's copies are, by its id. `publish.py` alone writes it, and `data/schemas/photo-images.schema.json` is its shape: `path` is the address up to the width, `widths` lists them, and `pixels` is the width and height of the picture they are cut from. So a copy's address is `https://photos.eastbaytrams.org/` then `path`, a hyphen, a width and `.webp`. The site reads these and never opens a bucket.

## Publishing

`publish.py` does all of it, and only what is missing, so it is safe to run again:

```bash
uv run --with-requirements photos/requirements.txt photos/publish.py
```

Run it by hand after adding photographs or a `crop`, then commit `photos/images.json`, where it has written what it stored. It never writes a record. No check or build runs it. `--dry-run` stores nothing, and an `id` or several after the command limits it to those.

- **It signs in with the token in `infra/.env`,** which `infra/CLAUDE.md` describes, from this checkout or the main one.
- **It fetches a file from the record's `file`** into `photos/originals/` in the main checkout, which git ignores, and reads it from there on a later run.
- **A site that turns a script away needs a person's browser.** The Bancroft Library's does. Save the file into that folder under the name the holder gives it, with anything before, and the script finds it by that name and renames it to the `id`.
- **Wikimedia Commons turns away a script that asks too fast.** The script waits two seconds between files. If some are refused, wait a few minutes and run it again.
- **A film is left with its holder.**

## The crop

A record's `crop` cuts the picture out of its file: the left, top, right and bottom edges, each as a part of the file's width or height from 0 to 1.

- **A record with `whole page` gets no web copy until it has a `crop`.** Its original is stored all the same. Every one has a crop now.
- **The Bancroft Library's scans show a color bar and the album page** around the print, so each needs a `crop` too.
- **Look at a crop before keeping it.** It holds the photograph alone: no caption, page margin, printed rule or neighboring picture.
- **A record's `turn` turns the cut picture upright,** by 90, 180 or 270 degrees clockwise, for a plate printed sideways on its page. The `crop` is still read on the file as it is, before the turn.

## Not done

- **Nothing takes a copy away.** A web copy whose record has changed or gone stays in the bucket until someone deletes it.
- **AC Transit's files are the 1,024-pixel ones.** Its originals need a Flickr sign-in. Save one into the folder under the record's `id` and the next run stores it and makes new copies.
- **A page that shows a photograph under a license must show its `credit` and name the license.**
