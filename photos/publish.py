"""Stores the historic photographs in R2 and makes the copies the site shows.

For each photograph in data/rail/photos/ this fetches the picture as its holder serves it, keeps it in the private
bucket, cuts and sizes copies for the web, puts those in the public bucket, and writes where they are into
images.json, beside this file. It never writes a photograph's record. CLAUDE.md, beside this file, says what goes where.

It does only what is missing, so it is safe to run again. Run it by hand after adding photographs:

    uv run --with-requirements photos/requirements.txt photos/publish.py

Usage: publish.py [--originals DIR] [--dry-run] [id ...]
"""

import argparse
import hashlib
import http.client
import io
import json
import subprocess
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

import boto3
from PIL import Image, ImageOps

REPO = Path(__file__).resolve().parent.parent
PHOTOS = REPO / "data" / "rail" / "photos"
# What this script stored of each photograph, by its id. Only this script writes it.
IMAGES = REPO / "photos" / "images.json"
PUBLIC = "photos-derived"
ORIGINALS = "photos-originals"
# The widths of the web copies, in pixels. A picture narrower than one of these gets its own width in its place, and
# none above it: a copy is never wider than the picture it is cut from.
WIDTHS = (480, 960, 1920)
QUALITY = 80
# Part of every web copy's name. Raise it after changing how a copy is made, and every copy is made again.
RECIPE = 1
# The sites of scans printed a hundred years ago hold some very large pages.
Image.MAX_IMAGE_PIXELS = 400_000_000
TYPES = {".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".tif": "image/tiff", ".tiff": "image/tiff"}


def main_checkout() -> Path:
    """The repo's main checkout, which a worktree shares its git folder with."""
    common = subprocess.run(
        ["git", "rev-parse", "--path-format=absolute", "--git-common-dir"],
        cwd=REPO,
        capture_output=True,
        text=True,
        check=True,
    ).stdout.strip()
    return Path(common).parent


def r2():
    """A client for the account's R2, signed in as infra/tofu.sh signs in: any API token is an S3 key on R2, the
    access key its id and the secret the SHA-256 of its value."""
    account = (REPO / "infra" / "main.tf").read_text().split('account_id = "')[1].split('"')[0]
    env = REPO / "infra" / ".env"
    if not env.exists():
        env = main_checkout() / "infra" / ".env"
    token = ""
    for line in env.read_text().splitlines() if env.exists() else []:
        if line.startswith("CLOUDFLARE_TERRAFORM_API_TOKEN="):
            token = line.split("=", 1)[1].strip()
    if not token:
        sys.exit("infra/.env has no CLOUDFLARE_TERRAFORM_API_TOKEN; see infra/CLAUDE.md")
    request = urllib.request.Request(
        f"https://api.cloudflare.com/client/v4/accounts/{account}/tokens/verify",
        headers={"Authorization": f"Bearer {token}"},
    )
    with urllib.request.urlopen(request) as answer:
        token_id = json.load(answer)["result"]["id"]
    return boto3.client(
        "s3",
        endpoint_url=f"https://{account}.r2.cloudflarestorage.com",
        aws_access_key_id=token_id,
        aws_secret_access_key=hashlib.sha256(token.encode()).hexdigest(),
        region_name="auto",
    )


def keys(client, bucket: str) -> set[str]:
    found = set()
    for page in client.get_paginator("list_objects_v2").paginate(Bucket=bucket):
        found.update(item["Key"] for item in page.get("Contents", []))
    return found


def original(photo: dict, folder: Path) -> Path | None:
    """The photograph as its holder serves it, from the folder if it is there and fetched into it if not."""
    address = urllib.parse.urlparse(photo["file"])
    name = urllib.parse.unquote(address.path.rsplit("/", 1)[-1])
    ext = Path(name).suffix.lower()
    if ext not in TYPES:
        ext = ".jpg"
    path = folder / (photo["id"] + ext)
    if path.exists():
        return path
    # A file fetched by hand in a browser, from a site that turns a script away, keeps the holder's name for it at
    # the end of its own.
    for found in folder.glob("*" + name):
        found.rename(path)
        return path
    request = urllib.request.Request(
        photo["file"], headers={"User-Agent": "eastbaytrams-photos/1 (https://eastbaytrams.org)"}
    )
    # Wikimedia and the Internet Archive turn away a script that asks faster than a person would.
    time.sleep(2)
    try:
        with urllib.request.urlopen(request, timeout=120) as answer:
            data = answer.read()
    except (OSError, http.client.HTTPException) as error:
        print(f"  {photo['id']}: not fetched, {str(error)[:80]}")
        return None
    path.write_bytes(data)
    return path


def copies(data: bytes, crop: list[float] | None, turn: int = 0) -> tuple[tuple[int, int], dict[int, bytes]]:
    """The picture's size after the cut and the turn, and its web copies by width."""
    picture = ImageOps.exif_transpose(Image.open(io.BytesIO(data)))
    if picture.mode not in ("RGB", "L"):
        picture = picture.convert("RGB")
    if crop:
        w, h = picture.size
        picture = picture.crop((round(crop[0] * w), round(crop[1] * h), round(crop[2] * w), round(crop[3] * h)))
    if turn:
        # A plate printed sideways is turned upright: `turn` is in degrees clockwise, and Pillow counts the other way.
        picture = picture.rotate(-turn, expand=True)
    w, h = picture.size
    widths = [width for width in WIDTHS if width < w]
    if w <= WIDTHS[-1]:
        widths.append(w)
    made = {}
    for width in widths:
        sized = picture if width == w else picture.resize((width, round(h * width / w)), Image.Resampling.LANCZOS)
        out = io.BytesIO()
        sized.save(out, "WEBP", quality=QUALITY, method=6)
        made[width] = out.getvalue()
    return (w, h), made


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("ids", nargs="*", help="only these photographs")
    parser.add_argument("--originals", type=Path, default=main_checkout() / "photos" / "originals")
    parser.add_argument("--dry-run", action="store_true", help="say what would be done, and store nothing")
    args = parser.parse_args()
    args.originals.mkdir(parents=True, exist_ok=True)

    photos = [json.loads(path.read_text()) for path in sorted(PHOTOS.glob("*.json"))]
    images = json.loads(IMAGES.read_text())
    client = r2()
    have = {bucket: keys(client, bucket) for bucket in (PUBLIC, ORIGINALS)}
    kept = shown = 0
    waiting = []
    for photo in photos:
        # A film is not a picture, and the one in the list is over a gigabyte: it stays with its holder.
        if "file" not in photo or photo.get("kind") == "film" or (args.ids and photo["id"] not in args.ids):
            continue
        path = original(photo, args.originals)
        if not path:
            continue
        data = path.read_bytes()
        if path.name not in have[ORIGINALS] and not args.dry_run:
            client.put_object(Bucket=ORIGINALS, Key=path.name, Body=data, ContentType=TYPES[path.suffix])
        kept += 1
        stored = images.setdefault(photo["id"], {})
        if "original" not in stored:
            # Turned as the camera says, as the copies are, so that a `crop` reads on a file of this size.
            stored["original"] = list(ImageOps.exif_transpose(Image.open(io.BytesIO(data))).size)
        # A scan of a whole printed page is not shown until someone has said where on the page the picture is.
        crop = photo.get("crop")
        if photo.get("whole page") and not crop:
            waiting.append(photo["id"])
            continue
        turn = photo.get("turn", 0)
        # The turn is part of the name only where there is one, so that no other copy's name changes.
        recipe = [crop, WIDTHS, QUALITY, RECIPE] + ([turn] if turn else [])
        mark = hashlib.sha256(data + json.dumps(recipe).encode()).hexdigest()[:8]
        stem = f"{photo['id']}/{mark}"
        if stored.get("path") == stem and all(f"{stem}-{w}.webp" in have[PUBLIC] for w in stored["widths"]):
            shown += 1
            continue
        size, made = copies(data, crop, turn)
        for width, body in made.items():
            if not args.dry_run:
                client.put_object(
                    Bucket=PUBLIC,
                    Key=f"{stem}-{width}.webp",
                    Body=body,
                    ContentType="image/webp",
                    # The name changes whenever the picture does, so a browser may keep a copy for good.
                    CacheControl="public, max-age=31536000, immutable",
                )
        stored.update(path=stem, widths=sorted(made), pixels=list(size))
        shown += 1
        print(f"  {photo['id']}: {size[0]} by {size[1]}, widths {sorted(made)}")
    if not args.dry_run:
        ids = {photo["id"] for photo in photos}
        kept_images = {name: images[name] for name in sorted(images) if name in ids}
        IMAGES.write_text(json.dumps(kept_images, indent=4, ensure_ascii=False) + "\n")
    print(f"{kept} originals kept, {shown} photographs with web copies, {len(waiting)} whole pages waiting for a crop")


if __name__ == "__main__":
    main()
