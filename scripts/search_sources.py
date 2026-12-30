"""Search the texts the research was read from: old newspapers, city directories, decisions, railfan magazines.

    python3 scripts/search_sources.py 'Euclid avenue' 'line|extension' --from 1911 --to 1913
    python3 scripts/search_sources.py 'Mission Blvd' car --then
    python3 scripts/search_sources.py --read berk/trib/1912-12-27.txt@45600

Each argument is a word or a phrase, and a passage has to hold them all. `|` parts alternatives and `*` ends a word
part, as `abandon*` or `abandon* service`. A street's name is also looked for in its other spellings: `12th Street`
finds "Twelfth st" too.
A hit shows its file and offset, which --read takes, to read on around it.

The texts are in `reference/research-sources/` of the main checkout, which git ignores, so they are on one machine only.
The first run builds an index beside them, which takes a minute or two, and later runs add only files that changed.
Every session shares it. It can be deleted at any time.

Earlier sessions' own notes are in the same folder. They are not sources, so they are left out unless --notes asks.

The texts are rough OCR. No hit does not show that a thing was not printed: try fewer words, then --fuzzy.

A PDF is searched only if its text is saved beside it. The PDFs with none are scans of decisions: read those by eye.

Standard library only.
"""

import argparse
import hashlib
import html
import json
import re
import sqlite3
import subprocess
import sys
import time
from collections.abc import Iterator
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
INDEX = ".search-index.sqlite"
# Raise it when what is stored changes, and every index is built afresh.
VERSION = 1
# A passage is this many characters, and begins this many after the one before, so words near a cut are still together.
PASSAGE, STEP = 1500, 1200

# The most words that a part of a word inside a phrase may stand for.
MOST_WORDS = 400

# The date of a book or issue whose file is named by an archive's number, as the Internet Archive's record gives it.
DATES = {
    "berkeleycaliforn0000ferr": "1933",
    "berkeleycaliforn00ferr": "1933",
    "berkeleyfirstsev00writrich": "1941",
    "cb_000001": "1943",
    "cb_000005": "1916",
    "cb_000007": "1918",
    "cb_000008": "1921",
    "cric_009247": "1903",
    "cric_009250": "1909",
    "cric_009253": "1912",
    "cric_009256": "1915",
    "cric_009257": "1916",
    "cric_009258": "1918",
    "cric_009260": "1921",
    "cric_009264": "1927",
    "cric_009268": "1932",
    "cric_009270": "1937",
    "cscrm_000379": "1924-12",
    "cscrm_002061": "1926-03",
    "cscrm_002063": "1926-04",
    "cscrm_002123": "1939-01",
    "cscrm_002127": "1939-02",
    "cscrm_002153": "1941-04",
    "cscrm_002164": "1942-03",
    "telephonedirecto0000vari_v9y9": "1928-05",
}

TYPES = {
    "avenue": ("avenue", "ave", "av"),
    "street": ("street", "st"),
    "boulevard": ("boulevard", "blvd", "boul"),
    "road": ("road", "rd"),
    "way": ("way",),
    "place": ("place", "pl"),
    "drive": ("drive", "dr"),
}
TYPE_OF = {short: kind for kind, shorts in TYPES.items() for short in shorts}
ONES = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth"]
TEENS = [
    "tenth",
    "eleventh",
    "twelfth",
    "thirteenth",
    "fourteenth",
    "fifteenth",
    "sixteenth",
    "seventeenth",
    "eighteenth",
    "nineteenth",
]
TENS = ["twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"]


def ordinals() -> dict[str, str]:
    """`12th` to `twelfth` and `24th` to `twenty fourth`, for 1 to 99."""
    words = {}
    for n in range(1, 100):
        ten, one = divmod(n, 10)
        if ten == 0:
            word = ONES[one - 1]
        elif ten == 1:
            word = TEENS[one]
        elif one == 0:
            word = TENS[ten - 2][:-1] + "ieth"
        else:
            word = f"{TENS[ten - 2]} {ONES[one - 1]}"
        suffix = "th" if ten == 1 else {1: "st", 2: "nd", 3: "rd"}.get(one, "th")
        words[f"{n}{suffix}"] = word
    return words


ORDINALS = ordinals()
NUMBERS = {word: number for number, word in ORDINALS.items()}


def folder() -> Path:
    """The texts, in this checkout or, from a worktree, in the main one."""
    common = subprocess.run(
        ["git", "rev-parse", "--path-format=absolute", "--git-common-dir"],
        cwd=REPO,
        capture_output=True,
        text=True,
        check=False,
    )
    for root in (REPO, Path(common.stdout.strip()).parent):
        texts = root / "reference/research-sources"
        if texts.is_dir():
            return texts
    sys.exit(
        "No reference/research-sources/ here or in the main checkout. Git ignores it, so it is on one machine only."
    )


def text_of(path: Path) -> str:
    """A file's text on one line, with words cut by a line's end put back together."""
    text = path.read_text(errors="ignore")
    if path.suffix == ".html":
        text = html.unescape(re.sub(r"(?is)<(script|style).*?</\1>|<[^>]+>", " ", text))
    # "Twelfth-" at a line's end before "street" is two words.
    text = re.sub(r"(\w)-[ \t]*\n\s*(?!(?:street|avenue|st|ave?)\b)([a-z])", r"\1\2", text)
    return re.sub(r"\s+", " ", text)


def texts_of(paths: list[Path]) -> Iterator[str]:
    """Each file's text in turn, read by several processes where there are enough files to be worth starting them."""
    if len(paths) < 50:
        yield from map(text_of, paths)
        return
    with ProcessPoolExecutor(4) as pool:
        yield from pool.map(text_of, paths, chunksize=8)


def is_note(path: str) -> bool:
    """Whether a file is a session's own: its notes, all in Markdown, a README, or the saved output of a search."""
    return path.endswith(".md") or Path(path).name.startswith("README") or path.startswith("berk/o-")


def date_of(path: str) -> str | None:
    """The date of a text, as far as its file's name gives one: `1912-12-03`, `1959-02` or `1911`."""
    name = Path(path).stem
    # A page of today's web has the years it is about in its name.
    if "web" in Path(path).parts:
        return None
    # The Southern Pacific Bulletin's issues have a prefix before the archive's number.
    if known := DATES.get(name.removeprefix("spb_")):
        return known
    # A Commission decision's: D30214_19371011_A19502.
    if m := re.search(r"_(1[89]\d\d)([01]\d)([0-3]\d)_", name):
        return "-".join(m.groups())
    if m := re.search(r"(?<!\d)1[89]\d\d-[01]\d(-[0-3]\d)?(?!\d)", name):
        return m[0]
    if m := re.search(r"(?<!\d)1[89]\d\d(?!\d)", name):
        return m[0]
    # Husted's directories of 1889-90 and 1892-93 are named by the two years' last digits.
    if m := re.search(r"hustedsoaklandal(\d\d)\d\dhust", name):
        return f"18{m[1]}"
    return None


def searchable(texts: Path) -> list[Path]:
    """Every text file, and a web page saved only as HTML."""
    found = [p for p in texts.rglob("*") if p.suffix in (".txt", ".md", ".wiki", ".html") and p.is_file()]
    return sorted(p for p in found if p.suffix != ".html" or not p.with_suffix(".txt").exists())


def connect(texts: Path) -> sqlite3.Connection:
    db = sqlite3.connect(texts / INDEX, timeout=300, isolation_level=None)
    db.create_function("is_note", 1, is_note, deterministic=True)
    # Taken before looking, so that of two sessions starting at once one builds and the other waits for it.
    db.execute("begin immediate")
    if db.execute("pragma user_version").fetchone()[0] != VERSION:
        for table in ("words", "passages", "files", "vocabulary"):
            db.execute(f"drop table if exists {table}")
        db.execute("create table files (id integer primary key, path text unique, stamp text, hash text, date text)")
        db.execute("create table passages (id integer primary key, file int, start int)")
        db.execute("create index passages_file on passages (file)")
        # The texts themselves are not stored again: a passage is read from its file.
        db.execute("create virtual table words using fts5(body, content='', tokenize='unicode61')")
        db.execute("create virtual table vocabulary using fts5vocab(words, row)")
        db.execute(f"pragma user_version = {VERSION}")
    update(db, texts)
    db.execute("commit")
    return db


def update(db: sqlite3.Connection, texts: Path) -> None:
    """Bring the index up to date with the files. A passage no longer listed is never found, though its words stay."""
    known = {path: (id, stamp) for id, path, stamp in db.execute("select id, path, stamp from files")}
    now = {}
    for p in searchable(texts):
        s = p.stat()
        now[str(p.relative_to(texts))] = f"{s.st_size} {s.st_mtime_ns}"
    # What a name says may be read differently since a file was indexed, and that needs no new index.
    for path, date in db.execute("select path, date from files").fetchall():
        if date != date_of(path):
            db.execute("update files set date = ? where path = ?", (date_of(path), path))
    gone = [path for path, (_, stamp) in known.items() if now.get(path) != stamp]
    new = [path for path, stamp in now.items() if known.get(path, (0, None))[1] != stamp]
    for path in gone:
        # Another copy of its text was passed over while this one was indexed, so it is taken up now.
        copies = db.execute(
            """select path from files f where hash = (select hash from files where path = ?) and path != ?
               and not exists (select 1 from passages where file = f.id)""",
            (path, path),
        ).fetchall()
        for (copy,) in copies:
            if copy in now and copy not in new:
                new.append(copy)
                db.execute("delete from files where path = ?", (copy,))
        db.execute("delete from passages where file = ?", (known[path][0],))
        db.execute("delete from files where path = ?", (path,))
    if not new:
        return
    began = time.time()
    print(f"Indexing {len(new)} new or changed files ...", file=sys.stderr)
    # The same text saved in two folders is found once.
    held = {
        h for (h,) in db.execute("select f.hash from files f where exists (select 1 from passages where file = f.id)")
    }
    next_id = (db.execute("select max(rowid) from words_docsize").fetchone()[0] or 0) + 1
    for path, text in zip(new, texts_of([texts / path for path in new]), strict=True):
        digest = hashlib.sha1(text.encode()).hexdigest()
        file = db.execute(
            "insert into files (path, stamp, hash, date) values (?, ?, ?, ?)",
            (path, now[path], digest, date_of(path)),
        ).lastrowid
        if digest in held:
            continue
        held.add(digest)
        for start in range(0, len(text), STEP):
            db.execute("insert into passages values (?, ?, ?)", (next_id, file, start))
            db.execute("insert into words (rowid, body) values (?, ?)", (next_id, text[start : start + PASSAGE]))
            next_id += 1
    print(f"Indexed in {time.time() - began:.0f} s.", file=sys.stderr)


def spellings(phrase: str) -> set[str]:
    """A phrase and, where it is a street's name, the other ways to write it."""
    words = re.findall(r"\w+\*?", phrase.lower())
    if not words:
        sys.exit(f"Nothing to look for in {phrase!r}")
    ends = [[w] for w in words]
    if len(words) > 1 and words[-1] in TYPE_OF:
        ends[-1] = list(TYPES[TYPE_OF[words[-1]]])
    found = {""}
    for options in ends:
        found = {f"{a} {b}".strip() for a in found for b in options}
    for way in list(found):
        numbered = re.sub(r"\b(\d+(?:st|nd|rd|th))\b", lambda m: ORDINALS.get(m[1], m[1]), way)
        # The longest first, so that "twenty fourth" is not read as twenty and "fourth".
        worded = re.sub(
            r"\b(" + "|".join(sorted(NUMBERS, key=len, reverse=True)) + r")\b", lambda m: NUMBERS[m[1]], way
        )
        found |= {numbered, worded}
    return found


def old_names(phrase: str) -> list[dict]:
    """What the records in data/rail/streets/ say a street of today was called in the trams' time."""
    asked = spellings(phrase)
    streets = [json.loads(path.read_text()) for path in sorted((REPO / "data/rail/streets").glob("*.json"))]
    return [entry for street in streets if asked & spellings(street["street"]) for entry in street["formerly"]]


def misread(db: sqlite3.Connection, word: str) -> set[str]:
    """The words of the texts one letter away from a word of five letters or more."""
    if len(word) < 5 or word.endswith("*"):
        return {word}
    letters = "abcdefghijklmnopqrstuvwxyz0123456789"
    cuts = [(word[:i], word[i:]) for i in range(len(word) + 1)]
    near = {a + b[1:] for a, b in cuts if b}
    near |= {a + c + b[1:] for a, b in cuts if b for c in letters}
    near |= {a + c + b for a, b in cuts for c in letters}
    marks = ",".join("?" * len(near))
    return {word} | {t for (t,) in db.execute(f"select term from vocabulary where term in ({marks})", list(near))}


def whole_words(db: sqlite3.Connection, phrase: str) -> set[str]:
    """A phrase with each part of a word written out as the texts' words, save at its end, where the index takes it."""
    *words, last = phrase.split()
    found = {""}
    for word in words:
        options = [word]
        if word.endswith("*"):
            start = word[:-1]
            rows = db.execute("select term from vocabulary where term >= ? and term < ?", (start, start + "\U0010ffff"))
            options = [term for (term,) in rows]
            if len(options) > MOST_WORDS:
                sys.exit(
                    f"{word} in {phrase!r} stands for {len(options)} words of the texts. Give more of its letters."
                )
        found = {f"{a} {b}".strip() for a in found for b in options}
    return {f"{a} {last}".strip() for a in found}


def ways(db: sqlite3.Connection, term: str, then: bool, fuzzy: bool) -> set[str]:
    """Every phrase that counts as a hit for one argument."""
    found = set()
    for part in term.split("|"):
        found |= spellings(part)
        if then:
            for entry in old_names(part):
                for name in entry["names"]:
                    found |= spellings(name)
    if fuzzy:
        for way in list(found):
            grown = {""}
            for word in way.split():
                grown = {f"{a} {b}".strip() for a in grown for b in misread(db, word)}
            found |= grown
    return {whole for way in found for whole in whole_words(db, way)}


def tell_old_names(term: str) -> None:
    """Say what a street asked for was called in the trams' time."""
    told = [
        f"{'; '.join(e['names'])} ({' and '.join(e['towns'])}{', until ' + e['until']['date'] if 'until' in e else ''})"
        for part in term.split("|")
        for e in old_names(part)
    ]
    if told:
        print(f"Once called: {'; '.join(told)}. --then looks for these too.")


def as_query(phrase: str) -> str:
    """A phrase as FTS5 writes it: `"abandon" *` for the start of a word."""
    if phrase.endswith("*"):
        return f'"{phrase[:-1]}" *'
    return f'"{phrase}"'


def as_pattern(found: set[str]) -> re.Pattern:
    each = ["[\\W_]+".join(re.escape(w).replace(r"\*", r"\w*") for w in way.split()) for way in found]
    return re.compile(r"\b(?:" + "|".join(sorted(each, key=len, reverse=True)) + r")\b", re.IGNORECASE)


def nearest(passage: str, patterns: list[re.Pattern]) -> list[int]:
    """Where in a passage each term stands, taking the places closest together."""
    spots = [[m.start() for m in p.finditer(passage)] for p in patterns]
    if not all(spots):
        # The index splits a few words where the pattern does not. Show the middle.
        return [len(passage) // 2]
    return sorted(
        min(
            ([min(s, key=lambda x: abs(x - at)) for s in spots] for at in spots[0]),
            key=lambda near: max(near) - min(near),
        )
    )


def extract(text: str, places: list[int], width: int) -> str:
    """The text around the places: one piece where they fit in the width, and a piece for each where they do not."""
    if places[-1] - places[0] < width * 0.8:
        places = [(places[0] + places[-1]) // 2]
    half = width // (2 * len(places))
    pieces = []
    for at in places:
        if pieces and at - half <= pieces[-1][1]:
            pieces[-1][1] = at + half
        else:
            pieces.append([max(0, at - half), at + half])
    return " ... ".join(text[start:end].strip() for start, end in pieces)


def address(path: str) -> str:
    """Where a newspaper issue can be seen as a scan, which is what to read before quoting it."""
    name = Path(path).stem
    if re.fullmatch(r"oakland-tribune-\d{4}-\d\d-\d\d", name):
        return f"  https://archive.org/details/{name}"
    if re.search(r"(^|/)trib/", path) and re.fullmatch(r"\d{4}-\d\d-\d\d", name):
        return f"  https://archive.org/details/oakland-tribune-{name}"
    return ""


def search(db: sqlite3.Connection, texts: Path, args: argparse.Namespace) -> None:
    if not args.then:
        for term in args.terms:
            tell_old_names(term)
    terms = [ways(db, term, args.then, args.fuzzy) for term in args.terms]
    if not all(terms):
        print("0 passages: a part of a word begins no word of the texts.")
        return
    query = " AND ".join("(" + " OR ".join(map(as_query, sorted(term))) + ")" for term in terms)
    where, values = ["words match ?"], [query]
    if args.within:
        where.append("f.path like ?")
        values.append(f"%{args.within}%")
    if not args.notes:
        # is_note() in SQL, so that a count of what is found leaves them out too.
        where.append("not is_note(f.path)")
    undated_values = list(values)
    dated = []
    # A year or a month stands for all its days, so each side is cut to the shorter of the two.
    for limit, sign in ((args.since, ">="), (args.until, "<=")):
        if limit:
            dated.append(f"substr(f.date, 1, ?) {sign} substr(?, 1, length(f.date))")
            values += [len(limit), limit]
    rows = db.execute(
        f"""select f.path, f.date, p.start from words join passages p on p.id = words.rowid
            join files f on f.id = p.file where {" and ".join(where + dated)} order by bm25(words)""",
        values,
    ).fetchall()
    if dated:
        undated = db.execute(
            f"""select count(distinct f.id) from words join passages p on p.id = words.rowid
                join files f on f.id = p.file where {" and ".join(where)} and f.date is null""",
            undated_values,
        ).fetchone()[0]
        if undated:
            print(f"{undated} more files match but have no date in their name. Drop --from and --to to see them.")

    best = {}
    for path, date, start in rows:
        best.setdefault(path, [date, start, 0])[2] += 1
    shown = list(best.items())
    print(f"{len(rows)} passages in {len(shown)} files, best {min(args.most, len(shown))} shown.")
    if not rows:
        print(f"The texts are rough OCR: try fewer words{'' if args.fuzzy else ', or --fuzzy'}.")
    shown = shown[: args.most]
    if args.by_date:
        shown.sort(key=lambda hit: hit[1][0] or "9999")
    patterns = [as_pattern(term) for term in terms]
    for path, (date, start, count) in shown:
        text = text_of(texts / path)
        places = [start + at for at in nearest(text[start : start + PASSAGE], patterns)]
        shown_text = extract(text, places, args.width)
        for pattern in patterns:
            shown_text = pattern.sub(lambda m: f"[{m[0]}]", shown_text)
        more = f"  +{count - 1} more passages" if count > 1 else ""
        print(f"\n{path}@{places[0]}  {date or 'no date'}{address(path)}{more}\n  {shown_text}")


def read(texts: Path, place: str, width: int) -> None:
    path, _, at = place.rpartition("@")
    if not path or not at.isdigit():
        sys.exit("--read takes a file and an offset as a hit shows them, as berk/trib/1912-12-27.txt@45600")
    file = (texts / path).resolve()
    if not file.is_relative_to(texts.resolve()) or not file.is_file():
        sys.exit(f"No {path} in {texts}")
    text = text_of(file)
    print(text[max(0, int(at) - width // 2) : int(at) + width // 2])


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("terms", nargs="*", help="words or phrases, all of which a passage must hold")
    parser.add_argument("--from", dest="since", metavar="DATE", help="as 1912, 1912-05 or 1912-05-19")
    parser.add_argument("--to", dest="until", metavar="DATE", help="the same, and that day, month or year counts")
    parser.add_argument(
        "--in", dest="within", metavar="PART", help="only files with this in their path, as trib or dirs/"
    )
    parser.add_argument(
        "--then", action="store_true", help="look for a street's historic names too, from data/rail/streets/"
    )
    parser.add_argument(
        "--fuzzy", action="store_true", help="let a word of five letters or more have one misread letter"
    )
    parser.add_argument("--notes", action="store_true", help="search earlier sessions' own notes too")
    parser.add_argument("--by-date", action="store_true", help="show the hits oldest first")
    parser.add_argument("--most", type=int, default=8, help="how many files to show (8)")
    parser.add_argument("--width", type=int, help="how many characters of each to show (500, or 3000 with --read)")
    parser.add_argument("--read", metavar="FILE@OFFSET", help="print the text around a hit")
    args = parser.parse_args()
    for date in (args.since, args.until):
        if date and not re.fullmatch(r"\d{4}(-\d\d){0,2}", date):
            parser.error(f"{date} is not a date as 1912, 1912-05 or 1912-05-19")
    texts = folder()
    if args.read:
        read(texts, args.read, args.width or 3000)
    elif args.terms:
        args.width = args.width or 500
        search(connect(texts), texts, args)
    else:
        parser.error("give words to look for, or --read")


if __name__ == "__main__":
    main()
