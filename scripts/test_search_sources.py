"""Test the search of the research's texts on a small folder of its own, since CI has none of the texts.

    python3 scripts/test_search_sources.py

Standard library only. `scripts/lint.sh` runs it.
"""

import argparse
import contextlib
import io
import tempfile
import unittest
from pathlib import Path

import search_sources


class SearchTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.texts = Path(folder.name)

    def write(self, path: str, text: str) -> None:
        file = self.texts / path
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_text(text)

    def search(self, *terms: str, **options) -> str:
        """What a search prints."""
        args = {"since": None, "until": None, "within": None, "by_date": False, "most": 8, "width": 500}
        args |= {"then": False, "fuzzy": False, "notes": False} | options
        out = io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(io.StringIO()):
            db = search_sources.connect(self.texts)
            search_sources.search(db, self.texts, argparse.Namespace(terms=terms, **args))
            db.close()
        return out.getvalue()

    def test_street_in_its_other_spellings(self):
        self.write("a.txt", "a car on Twelfth-\nstreet")
        self.write("b.txt", "a car on 12th St.")
        self.write("c.txt", "a car on 13th St.")
        found = self.search("12th Street")
        self.assertIn("2 passages in 2 files", found)
        self.assertNotIn("c.txt", found)

    def test_word_cut_by_a_line_end(self):
        self.write("a.txt", "the line was aban-\ndoned")
        self.assertIn("[abandoned]", self.search("abandoned"))

    def test_part_of_a_word_anywhere_in_a_phrase(self):
        self.write("a.txt", "the company abandoned service")
        self.write("b.txt", "leave to abandon services")
        self.write("c.txt", "service was poor")
        self.assertIn("2 passages in 2 files", self.search("abandon* service*"))
        self.assertIn("[abandoned service]", self.search("abandon* service"))
        self.assertIn("0 passages", self.search("zzz* service"))

    def test_misread_letter(self):
        self.write("a.txt", "the Euclld line")
        self.assertIn("0 passages", self.search("euclid"))
        self.assertIn("[Euclld]", self.search("euclid", fuzzy=True))

    def test_old_street_name(self):
        self.write("a.txt", "cars on Castro street")
        self.assertIn("Once called: Castro St", self.search("Mission Blvd"))
        self.assertIn("[Castro street]", self.search("Mission Blvd", then=True))

    def test_notes_are_left_out_unless_asked_for(self):
        self.write("lines-oakland.md", "the line opened")
        self.write("berk/trib/1912-12-03.txt", "the line opened again")
        self.assertNotIn("lines-oakland.md", self.search("line opened"))
        self.assertIn("lines-oakland.md", self.search("line opened", notes=True))

    def test_dates(self):
        for path, date in {
            "berk/trib/oakland-tribune-1912-12-03.txt": "1912-12-03",
            "chk/cpuc/D30214_19371011_A19502.txt": "1937-10-11",
            "dl/wr/sim_western-railroader_1959-02_22_4.txt": "1959-02",
            "dirs/hustedsoaklandal8990hust.txt": "1889",
            "dirs/cb_000007.txt": "1918",
            "ia/spb_cscrm_002061.txt": "1926-03",
            "dl/web/trestle-glen-1922.txt": None,
        }.items():
            self.assertEqual(search_sources.date_of(path), date, path)

    def test_range_of_dates(self):
        self.write("1912-12-03.txt", "one line opened")
        self.write("1913.txt", "two lines and a line opened")
        self.write("undated.txt", "some line opened")
        found = self.search("line opened", since="1912-12", until="1912")
        self.assertIn("1 passages in 1 files", found)
        self.assertIn("1 more files match but have no date", found)

    def test_changed_and_deleted_files(self):
        self.write("a.txt", "horse cars")
        self.write("copy.txt", "horse cars")
        self.assertIn("1 passages in 1 files", self.search("horse"))
        # The copy, passed over until now, takes its place.
        self.write("a.txt", "cable cars now")
        self.assertIn("copy.txt", self.search("horse"))
        self.assertIn("a.txt", self.search("cable"))
        (self.texts / "copy.txt").unlink()
        self.assertIn("0 passages", self.search("horse"))

    def test_words_far_apart_are_both_shown(self):
        self.write("a.txt", "Euclid " + "x " * 500 + "opened")
        found = self.search("euclid", "opened", width=100)
        self.assertIn("[Euclid]", found)
        self.assertIn("[opened]", found)


if __name__ == "__main__":
    unittest.main()
