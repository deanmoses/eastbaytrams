"""Tests of traffic.py on a made-up store in a temporary folder. They read no token and nothing of the real store.

uv run --locked python analytics/test_traffic.py
"""

import argparse
import contextlib
import datetime as dt
import io
import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest import mock

import traffic

HERE = Path(__file__).resolve().parent
AGENTS = json.loads((HERE / "agents.json").read_text())["rules"]
NETWORKS = json.loads((HERE / "networks.json").read_text())["rules"]

SAFARI = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 Version/18.7 Mobile Safari/604.1"
CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/143.0.0.0 Safari/537.36"
CUBOT = "Mozilla/5.0 (Linux; Android 13; CUBOT KINGKONG 9) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36"
NEXTDOOR = SAFARI + " Nextdoor/4.120"
GOOGLEBOT = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html) Chrome/143 Safari/537.36"


class Days(unittest.TestCase):
    def test_a_day_is_the_east_bays_through_a_clock_change(self):
        hours = lambda day: (traffic.bounds(day)[1] - traffic.bounds(day)[0]) / dt.timedelta(hours=1)
        self.assertEqual(hours(dt.date(2027, 1, 5)), 24)
        self.assertEqual(hours(dt.date(2027, 3, 14)), 23)
        self.assertEqual(hours(dt.date(2027, 11, 7)), 25)

    def test_a_day_fetched_before_it_settled_is_fetched_again(self):
        now = dt.datetime(2027, 1, 3, 20, tzinfo=dt.UTC)
        early = dt.datetime(2027, 1, 2, 9, tzinfo=dt.UTC).isoformat()
        late = dt.datetime(2027, 1, 2, 11, tzinfo=dt.UTC).isoformat()
        fetched = {"2026-12-31": late, "2027-01-01": early, "2027-01-02": late}
        wanted = traffic.days_to_fetch(fetched, now, dt.date(2026, 12, 31))
        # 1 January ended at 08:00 UTC on the 2nd, and settles two hours later.
        self.assertEqual(wanted, [dt.date(2027, 1, 1), dt.date(2027, 1, 2), dt.date(2027, 1, 3)])

    def test_nothing_is_asked_for_further_back_than_the_api_reaches(self):
        now = dt.datetime(2027, 6, 1, 20, tzinfo=dt.UTC)
        self.assertEqual(len(traffic.days_to_fetch({}, now, traffic.LAUNCH, dt.timedelta(days=29))), 30)


class Sampling(unittest.TestCase):
    def test_a_window_is_asked_for_by_the_hour_and_in_order(self):
        start, end = traffic.bounds(dt.date(2027, 3, 14))
        with mock.patch.object(traffic, "ask", side_effect=lambda _, __, window: [window]):
            windows = traffic.requests_between("", start, end)
        self.assertEqual(len(windows), 23)
        self.assertEqual((windows[0]["start"], windows[-1]["end"]), (traffic.stamp(start), traffic.stamp(end)))
        self.assertEqual([w["end"] for w in windows[:-1]], [w["start"] for w in windows[1:]])

    def test_an_hour_is_not_replaced_by_one_sampled_more(self):
        row = lambda hour, sample, count: {"hour": f"2027-01-05T{hour}:00:00Z", "sample": sample, "count": count}
        fetched = dt.datetime(2027, 1, 5, 21, tzinfo=dt.UTC)
        old = [row("15", 1, 1), row("16", 1, 2), row("17", 10, 3), row("20", 1, 4)]
        new = [row("16", 10, 20), row("17", 2, 30), row("20", 10, 40), row("21", 1, 50)]
        # 15 is gone from the new answer, 16 is sampled more in it, 17 less, and 20 had not settled.
        self.assertEqual([r["count"] for r in traffic.keep_better(old, new, fetched)], [1, 2, 30, 40, 50])


class Sorting(unittest.TestCase):
    def test_a_persons_browser_is_no_bot(self):
        for user_agent in (SAFARI, CHROME, CUBOT, NEXTDOOR):
            self.assertIsNone(traffic.classify(user_agent, AGENTS), user_agent)

    def test_a_bot_is_named(self):
        self.assertEqual(traffic.classify(GOOGLEBOT, AGENTS), ("search crawler", "Google"))
        self.assertEqual(traffic.classify("curl/8.7.1", AGENTS), ("script", "curl"))
        self.assertEqual(traffic.classify("Mozilla/5.0 (compatible; SomeBot/1.0)", AGENTS)[0], "other bot")

    def test_people_read_from_these_networks(self):
        # Comcast, AT&T, Google Fiber, Google, Apple, Meta, and what carries Apple's Private Relay and Cloudflare's
        # WARP.
        for asn in ("7922", "7018", "16591", "15169", "714", "32934", "8075", "13335", "36183", "20940", "54113", ""):
            self.assertIsNone(traffic.network_kind(asn, NETWORKS), asn)

    def test_a_server_company_is_named(self):
        self.assertEqual(traffic.network_kind("16509", NETWORKS)[0], "cloud")
        self.assertEqual(traffic.network_kind("396982", NETWORKS)[0], "cloud")

    def test_an_ipv6_address_of_the_owners_is_listed_as_its_range(self):
        self.assertEqual(traffic.own_range("2001:db8:1:2:aaaa:bbbb:cccc:dddd"), "2001:db8:1:2::/64")
        self.assertEqual(traffic.own_range("192.0.2.7"), "192.0.2.7")


def read(at: str, path: str, ip: str, asn: str, user_agent: str = SAFARI, referrer: str = "") -> dict:
    return {
        "day": "2027-01-05",
        "read_at": f"2027-01-05T{at}:00Z",
        "sample": 1,
        "path": path,
        "referrer": referrer,
        "country": "US",
        "region": "California",
        "city": "Berkeley",
        "asn": asn,
        "network": "",
        "colo": "SJC",
        "ip": ip,
        "user_agent": user_agent,
        "metro": "807",
    }


def request(path: str, ip: str, status: int) -> dict:
    return {
        "day": "2027-01-05",
        "hour": "2027-01-05T18:00:00Z",
        "host": "eastbaytrams.org",
        "path": path,
        "method": "GET",
        "country": "US",
        "colo": "SJC",
        "ip": ip,
        "user_agent": SAFARI,
        "device": "mobile",
        "verified_bot": "",
        "protocol": "HTTP/2",
        "status": status,
        "content_type": "html",
        "cache": "hit",
        "count": 1,
        "visits": 1,
        "edgeResponseBytes": 1000,
        "sample": 1,
    }


class Store(unittest.TestCase):
    """A made-up store in a temporary folder, which traffic.py is pointed at."""

    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = Path(folder.name)
        pointed = mock.patch.dict(os.environ, {"EASTBAYTRAMS_ANALYTICS_DIR": folder.name})
        pointed.start()
        self.addCleanup(pointed.stop)


class Readers(Store):
    def test_each_reader_gets_its_class(self):
        traffic.write_lines(
            self.folder / "raw/reads/2027-01-05.jsonl",
            [
                read("18:00", "/", "198.51.100.1", "7922", referrer="https://www.google.com/"),
                read("18:01", "/history", "198.51.100.1", "7922", referrer="https://eastbaytrams.org/"),
                read("18:02", "/nope", "198.51.100.1", "7922"),
                # Cloudflare kept one line in three of this reader's.
                {**read("19:00", "/", "198.51.100.2", "36183"), "sample": 3},
                read("19:30", "/", "198.51.100.3", "16509", CHROME),
                read("20:00", "/", "198.51.100.4", "15169", GOOGLEBOT),
                read("21:00", "/about", "2001:db8:1:2::99", "7922"),
            ],
        )
        traffic.write_lines(
            self.folder / "raw/requests/2027-01-05.jsonl",
            [request("/", "198.51.100.1", 200), request("/nope", "198.51.100.1", 404)],
        )
        traffic.write_lines(self.folder / "raw/pageloads/2027-01-05.jsonl", [])
        (self.folder / "own-ips.txt").write_text("2001:db8:1:2::/64  # home\n")
        db = traffic.connect()
        found = dict(db.execute("select ip, class from readers").fetchall())
        self.assertEqual(
            found,
            {
                "198.51.100.1": "human",
                "198.51.100.2": "human",
                "198.51.100.3": "bot",
                "198.51.100.4": "bot",
                "2001:db8:1:2::99": "own",
            },
        )
        reader = db.execute("select pages, came_from, bay_area from readers where ip = '198.51.100.1'").fetchone()
        self.assertEqual(reader, (3, "https://www.google.com/", True))
        self.assertEqual(db.execute("select pages from readers where ip = '198.51.100.2'").fetchone(), (3,))
        missing = db.execute("select path from reads_sorted where missing").fetchall()
        self.assertEqual(missing, [("/nope",)])

    def test_a_store_from_before_the_site_counted_still_reports(self):
        traffic.write_lines(self.folder / "raw/requests/2027-01-05.jsonl", [request("/", "198.51.100.1", 200)])
        traffic.write_lines(self.folder / "raw/pageloads/2027-01-05.jsonl", [])
        self.assertEqual(traffic.connect().execute("select count(*) from readers").fetchone(), (0,))


class Reporting(Store):
    def report(self, *options: str) -> str:
        said = io.StringIO()
        arguments = ["traffic.py", "report", "--to", "2027-01-05", *options]
        with mock.patch("sys.argv", arguments), contextlib.redirect_stdout(said):
            traffic.main()
        return said.getvalue()

    def test_what_is_kept_is_reported_when_nothing_can_be_collected(self):
        traffic.write_lines(
            self.folder / "raw/requests/2027-01-05.jsonl", [{**request("/", "198.51.100.1", 200), "sample": 10}]
        )
        traffic.write_lines(self.folder / "raw/pageloads/2027-01-05.jsonl", [])
        with mock.patch.object(traffic, "collect", side_effect=SystemExit("no token")):
            said = self.report()
        self.assertIn("no token", said)
        self.assertIn("estimate: 1 in 10", said)
        self.assertNotIn("Bots, by kind", said)
        self.assertIn("Bots, by kind", self.report("--full", "--no-collect"))


class Collecting(Store):
    """`collect` with Cloudflare stood in for: no token is read and nothing is asked of the network."""

    def collect(self, reads):
        stand_ins = {
            "token": mock.DEFAULT,
            "note_own_address": mock.DEFAULT,
            "requests_between": mock.Mock(return_value=[]),
            "ask": mock.Mock(return_value=[]),
            "reads_between": mock.Mock(side_effect=reads),
        }
        with mock.patch.multiple(traffic, **stand_ins), mock.patch("builtins.print"):
            traffic.collect(argparse.Namespace())

    def state(self) -> dict:
        return json.loads((self.folder / "state.json").read_text())

    def test_a_day_whose_count_could_not_be_fetched_is_asked_for_again(self):
        with self.assertRaises(SystemExit) as stopped:
            self.collect(lambda *_: None)
        self.assertNotIn(stopped.exception.code, (0, None))
        self.assertEqual(self.state().get("reads_fetched", {}), {})
        self.assertFalse(list((self.folder / "raw/reads").glob("*.jsonl")))

        self.collect(lambda *_: [])
        self.assertTrue(self.state()["reads_fetched"])


if __name__ == "__main__":
    unittest.main()
