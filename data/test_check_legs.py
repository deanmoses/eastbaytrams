"""Test the check of legs against their tracks on a small town of its own, so that a change to its figures
cannot quietly stop it seeing a track cut short.

    python3 data/test_check_legs.py

Standard library only. `scripts/lint.sh` runs it. The town is one long street, `Main St`, with six cross
streets about 111 m apart, `0th St` to `5th St`; `Side St`, which runs beside it 88 m to the east from
`1st St` to `3rd St` and never meets it; `Loop Rd`, which leaves it at `0th St` and comes back at `4th St`;
`Far St`, in two pieces with a gap of 222 m; and `the cut`, a way on its own ground from the north end of
`Main St` to `6th St`.
"""

import unittest
from collections import defaultdict

import check_legs

WEST, EAST, FAR = -122.301, -122.3, -122.299


def north(blocks):
    """How far north a cross street is: 111 m to a block."""
    return 37.8 + blocks / 1000


def streets():
    blocks = defaultdict(set)

    def block(name, a, b):
        blocks[name].add(("Town", a, b))

    for at in range(5):
        block("Main St", (WEST, north(at)), (WEST, north(at + 1)))
    for at in range(6):
        block(f"{at}th St" if at != 1 else "1st St", (WEST, north(at)), (EAST, north(at)))
    for at in (1, 2):
        block("Side St", (EAST, north(at)), (EAST, north(at + 1)))
    block("Loop Rd", (WEST, north(0)), (-122.303, north(2)))
    block("Loop Rd", (-122.303, north(2)), (WEST, north(4)))
    block("Far St", (FAR, north(0)), (FAR, north(1)))
    block("Far St", (FAR, north(3)), (FAR, north(4)))
    block("0th St", (EAST, north(0)), (FAR, north(0)))
    block("4th St", (EAST, north(4)), (FAR, north(4)))
    # A right of way on from the end of Main St, bending on its way to 6th St.
    way = [[WEST, north(5)], [WEST, north(5.5)], [EAST, north(6)]]
    check_legs.Streets.add_own_ground(blocks, {"the cut": [{"points": way}]})
    block("6th St", (EAST, north(6)), (FAR, north(6)))
    return check_legs.Streets(blocks, {}, {"the north end": (WEST, north(5.5)), "nowhere": (WEST, north(20))})


def track(id, street, start, end, **more):
    return {"id": id, "street": street, "from": start, "to": end} | more


def service(*legs):
    return {"id": "service", "routings": [{"runs": [{"legs": [{"track": t, "between": list(b)} for t, b in legs]}]}]}


class LegsTest(unittest.TestCase):
    def wrong(self, tracks, services=(), accepted=(), ridden=True):
        """What the check says. Unless `ridden` is False, a stub rides every track whole, so no part is unridden."""
        rails = {"id": "rails", "stub": {"tracks": [{"track": each["id"]} for each in tracks]}}
        services = [*services, rails] if ridden else list(services)
        return check_legs.Check(streets(), tracks, services, list(accepted)).run()

    def assertOne(self, found, words):
        self.assertEqual(len(found), 1, found)
        self.assertIn(words, found[0])

    def test_a_leg_on_its_track(self):
        main = track("main", "Main St", "0th St", "5th St", use=[{"between": ["1st St", "3th St"]}])
        legs = service(("main", ("4th St", "1st St")))
        self.assertEqual(self.wrong([main], [legs]), [])

    def test_a_part_no_service_rides(self):
        main = track("main", "Main St", "0th St", "5th St")
        found = self.wrong([main], [service(("main", ("0th St", "3th St")))], ridden=False)
        self.assertOne(found, "track main: 223 m of it is ridden by no service's leg and no stub")
        stub = {"id": "stub", "stub": {"tracks": [{"track": "main", "between": ["3th St", "5th St"]}]}}
        self.assertEqual(self.wrong([main], [service(("main", ("0th St", "3th St"))), stub], ridden=False), [])

    def test_stretches_that_lie_over_each_other(self):
        over = [{"between": ["0th St", "3th St"]}, {"between": ["2th St", "5th St"]}]
        found = self.wrong([track("main", "Main St", "0th St", "5th St", stretches=over)])
        self.assertOne(found, "lies over another of its `stretches`")
        apart = [{"between": ["0th St", "2th St"]}, {"between": ["2th St", "5th St"]}]
        self.assertEqual(self.wrong([track("main", "Main St", "0th St", "5th St", stretches=apart)]), [])

    def test_a_track_cut_short(self):
        main = track("main", "Main St", "0th St", "3th St")
        found = self.wrong([main], [service(("main", ("0th St", "4th St")))])
        self.assertOne(found, "`4th St` is not on track main")
        self.assertIn("111 m beyond its end", found[0])

    def test_a_track_cut_short_in_a_use_and_a_stub(self):
        main = track("main", "Main St", "0th St", "3th St", use=[{"between": ["0th St", "5th St"]}])
        stub = {"id": "stub", "stub": {"tracks": [{"track": "main", "between": ["2th St", "5th St"]}]}}
        found = self.wrong([main], [stub])
        self.assertEqual(len(found), 2, found)
        self.assertIn("a `use` entry", found[0])
        self.assertIn("its stub on main", found[1])

    def test_an_end_that_never_meets_the_street(self):
        found = self.wrong([track("side", "Side St", "1st St", "Main St")])
        self.assertOne(found, "`Main St` does not meet `Side St`: they come no nearer than 88 m")

    def test_a_name_that_is_no_street(self):
        main = track("main", "Main St", "0th St", "9th St")
        self.assertOne(self.wrong([main]), "`9th St` is no street")

    def test_an_end_that_meets_the_street_twice(self):
        found = self.wrong([track("main", "Main St", "Loop Rd", "5th St")])
        self.assertOne(found, "which mark 2 stretches of it and not one")

    def test_two_ends_at_one_spot(self):
        found = self.wrong([track("main", "Main St", "0th St", "0th St")])
        self.assertOne(found, "meet `Main St` at one spot")

    def test_a_use_against_the_tracks_order(self):
        main = track("main", "Main St", "0th St", "5th St", use=[{"between": ["3th St", "1st St"]}])
        self.assertOne(self.wrong([main]), "runs against its `from` and `to`")

    def test_legs_that_join_by_name_and_not_on_the_ground(self):
        tracks = [track("main", "Main St", "0th St", "5th St"), track("side", "Side St", "1st St", "3th St")]
        legs = service(("main", ("0th St", "2th St")), ("side", ("2th St", "3th St")))
        self.assertOne(self.wrong(tracks, [legs]), "begins 88 m from where the leg before it")

    def test_runs_that_stand_apart(self):
        main = track("main", "Main St", "0th St", "5th St")
        fourth = track("fourth", "4th St", "Main St", "Far St")

        def runs(*each, **more):
            legs = [{"legs": [{"track": t, "between": list(b)} for t, b in run]} for run in each]
            return {"id": "service", "routings": [{"runs": legs} | more]}

        south, north_ = [("main", ("0th St", "1st St"))], [("main", ("3th St", "5th St"))]
        self.assertOne(self.wrong([main], [runs(south, north_)]), "make 2 pieces that do not meet")
        # A routing that says part of its path is missing may stand apart.
        self.assertEqual(self.wrong([main], [runs(south, north_, incomplete={"basis": {"reasoning": "-"}})]), [])
        # So may one whose every piece says it goes on.
        on = {"goes on": [{"at": "1st St", "where": "-"}]}
        found = runs(south, north_)
        found["routings"][0]["runs"][0] |= on
        self.assertOne(self.wrong([main], [found]), "make 2 pieces that do not meet")
        found["routings"][0]["runs"][1] |= on
        self.assertEqual(self.wrong([main], [found]), [])
        # A branch leaves the middle of a leg, and two runs may meet end to end.
        whole, branch = [("main", ("0th St", "5th St"))], [("fourth", ("Main St", "Far St"))]
        self.assertEqual(self.wrong([main, fourth], [runs(whole, branch)]), [])
        self.assertEqual(self.wrong([main], [runs(south, [("main", ("1st St", "5th St"))])]), [])
        self.assertOne(self.wrong([main, fourth], [runs(south, branch)]), "make 2 pieces that do not meet")

    def test_a_gap_in_a_street_is_bridged(self):
        far = track("far", "Far St", "0th St", "4th St")
        self.assertEqual(self.wrong([far]), [])

    def test_a_place_is_its_streets_nearest_point(self):
        main = track("main", "Main St", "0th St", "the north end")
        self.assertEqual(self.wrong([main], [service(("main", ("5th St", "0th St")))]), [])
        self.assertOne(self.wrong([track("main", "Main St", "0th St", "nowhere")]), "the place `nowhere` is")

    def test_a_way_on_its_own_ground_meets_streets_at_its_ends(self):
        tracks = [track("main", "Main St", "0th St", "the cut"), track("cut", "the cut", "Main St", "6th St")]
        legs = service(("main", ("0th St", "the cut")), ("cut", ("Main St", "6th St")))
        self.assertEqual(self.wrong(tracks, [legs]), [])
        self.assertOne(self.wrong([track("cut", "the cut", "Main St", "1st St")]), "`1st St` does not meet `the cut`")

    def named(self, towns=("Town",), between=None):
        entry = {"names": ["First St"], "towns": list(towns)} | ({"between": between} if between else {})
        record = {"id": "main-st", "street": "Main St", "formerly": [entry]}
        return check_legs.Check(streets(), [], [], [], [record]).run()

    def test_a_historic_name_on_its_street(self):
        self.assertEqual(self.named(), [])
        self.assertEqual(self.named(between=["1st St", "3th St"]), [])

    def test_a_historic_name_in_a_town_the_street_is_not_in(self):
        self.assertIn("is in Elsewhere", self.named(towns=("Elsewhere",))[0])

    def test_a_historic_name_between_streets_that_do_not_meet_it(self):
        self.assertIn("`Side St`, which does not meet", self.named(between=["1st St", "Side St"])[0])
        self.assertIn("`No St`, which does not meet", self.named(between=["No St", "2th St"])[0])
        self.assertIn("one spot", self.named(between=["2th St", "2th St"])[0])

    def test_two_tracks_over_each_other(self):
        south = track("south", "Main St", "0th St", "3th St")
        north_ = track("north", "Main St", "2th St", "5th St")
        self.assertOne(self.wrong([south, north_]), "111 m of `Main St` is in both")
        # Two companies' rails side by side say so, and two tracks that meet end to end share nothing.
        self.assertEqual(self.wrong([south | {"beside": ["north"]}, north_ | {"beside": ["south"]}]), [])
        self.assertEqual(self.wrong([south, track("north", "Main St", "3th St", "5th St")]), [])

    def test_two_last_days_on_one_stretch(self):
        def closed(day, between=None, **more):
            return ({"between": between} if between else {}) | {"when": {"to": {"date": day}}} | more

        def main(*use):
            return [track("main", "Main St", "0th St", "5th St", use=list(use))]

        found = self.wrong(main(closed("1948"), closed("1937", ["0th St", "2th St"])))
        self.assertOne(found, "ends the whole of it on 1948 and `0th St` to `2th St` on 1937, and 223 m is in both")
        self.assertEqual(
            self.wrong(main(closed("1948", ["2th St", "5th St"]), closed("1937", ["0th St", "2th St"]))), []
        )
        # The same day twice, the horses' last day beside the rails', and a part told only in words are all let be.
        self.assertEqual(self.wrong(main(closed("1948"), closed("1948", ["0th St", "2th St"]))), [])
        self.assertEqual(self.wrong(main(closed("1948"), closed("1903", power="horse"))), [])
        self.assertEqual(self.wrong(main(closed("1948"), closed("1937", part="the south end"))), [])

    def test_a_fault_said_once(self):
        main = track("main", "Main St", "0th St", "5th St")
        legs = service(("main", ("0th St", "9th St")), ("main", ("9th St", "5th St")))
        self.assertOne(self.wrong([main], [legs]), "`9th St` is no street")

    def test_a_fault_let_stand(self):
        side = track("side", "Side St", "1st St", "Main St")
        entry = {"fault": "apart", "streets": ["Main St", "Side St"], "reason": "Made up."}
        self.assertEqual(self.wrong([side], accepted=[entry]), [])

    def test_an_entry_with_no_fault_or_no_reason(self):
        main = track("main", "Main St", "0th St", "5th St")
        entry = {"fault": "apart", "streets": ["Main St", "Side St"], "reason": "Made up."}
        self.assertOne(self.wrong([main], accepted=[entry]), "matches no fault any more")
        side = track("side", "Side St", "1st St", "Main St")
        self.assertOne(self.wrong([side], accepted=[entry | {"reason": " "}]), "has no reason")

    def test_several_spots_let_stand_take_the_nearer(self):
        main = track("main", "Main St", "Loop Rd", "5th St")
        entry = {"fault": "several spots", "track": "main", "name": "Loop Rd", "reason": "Made up."}
        # The nearer meeting is at 4th St, so 3rd St is beyond the track's end by a block.
        found = self.wrong([main], [service(("main", ("3th St", "5th St")))], [entry])
        self.assertOne(found, "`3th St` is not on track main")


if __name__ == "__main__":
    unittest.main()
