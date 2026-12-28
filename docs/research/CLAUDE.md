# The research

What has been found out about the old network, the towns and other cities' systems. The root `CLAUDE.md` says what each file covers. This file is about the two that hold the research together: the claims and the open questions. The owner agreed to both on 27 December 2026, to make a fact easy to trace to its source and to stop a session searching where another already looked.

## Claims

`claims.json` holds what one source says about one event, in the source's own words. Every opening and closing date in `maps/network/network.json` names the claim it rests on, and `maps/network/check_dates.py`, which `scripts/lint.sh` runs, refuses a push where the two differ.

- **A claim has** an `event` (`opened` or `closed`), `about` (which line or part, in words), a `date` and where needed `when`, `as` and `from`, all written as `maps/network/CLAUDE.md` says for a line's dates; a `source`, the id of a source in `data/evidence/sources/`, and the `url` it was read at; `words`; `seen`; and `read`, the day it was read.
- **`words` is the source's own words,** copied exactly and kept to a sentence. Never a summary. Words read as OCR keep the OCR's misread letters, so read the scan before any go in front of a visitor. `remark` holds anything to say about them: that they are part of a sentence, or that they do not quite give the date.
- **`seen`** is how the source was read: `scan`, `OCR text`, `reader's OCR text`, `PDF text`, `web page`, `search snippet` or `not opened`. A claim whose source was not opened has no words.
- **`row`** is the first three cells of the claim's row in `line-dates-evidence.md`, where the same words are, among the rows for events the data does not use. The check finds a claim's words in that file.
- **An id** is the source, the date and the event, as `hanson-1959-03-1893-05-07-opened`, with a number after it where two would be the same. Once given it never changes.
- **A claim nothing rests on may stay.** A source that disagrees with the date the data uses is worth a claim of its own.
- **To add or change a date in the data:** read the source, write or change the claim, then the data. If the source cannot be opened, say so in `seen` and put the question in `open-questions.md`.
- **Not claims yet:** the streets a line ran on, which rest on the `evidence` of each run in `maps/network/network.json`; the old street names; and the rows of `line-dates-evidence.md` for events the data does not use.
- **A claim records the address and the day, not a copy of the page.** Most texts read for the street names and the line dates are kept, as "The texts that were read" below says, but not every page a claim names. One Railroad Commission decision has already gone from its address.

## The texts that were read

About 1.2 GB of old newspapers, city directories, Railroad Commission decisions, railfan magazines and saved web pages is in `reference/research-sources/` of the main checkout. Git ignores it, so it is on one machine only and a worktree does not show it. Its `README.md` says what is where.

- **Search it before the web,** with `python3 scripts/search_sources.py 'Euclid avenue' extension --from 1911 --to 1913`. It finds the main checkout from a worktree, looks for a street in its other spellings, and says what a street was called then. `--help` has the rest. Most of these texts were fetched for one question and never read for any other.
- **Never use grep for this.** It misses a name cut by a line's end, in capitals or shortened to "ave" or "av".
- **No hit is not proof.** The OCR is rough, the newspapers are only the issues that were fetched, and a decision that is a scan with no text is not searched. Say what was searched when writing down a dead end.
- **Keep what you fetch.** Save a source's text there as `.txt`, with its date in the file's name, as `1912-12-03`, and the next search finds it. Without a date in the name, `--from` and `--to` leave it out: for a file named by an archive's number, add the date to `DATES` in the script. Save a page of today's web under a folder named `web`, so that a year in its name is not taken for its date.
- **The Markdown files there are earlier sessions' notes, not sources.** The search leaves them out unless `--notes` asks. Cite the source a note names, never the note.

## Open questions

`open-questions.md` lists what is not known or not settled, each with what bears on it, what is known, where it was looked for, what blocks it and what would settle it.

- **Before searching for something, look there,** and in the "Not found" sections of `line-dates.md` and `line-dates-evidence.md`, which are older and not yet moved over.
- **After searching, write down where you looked and what you found,** with the day, even when it was nothing. A dead end not written down will be walked again.
- **When a question is settled,** move it to "Settled" with what settled it, and change the data and its `note`.
- **A doubt in a line's `note` or `caveat`** in `maps/network/network.json` should have a question here too.
