"""Run with: uv run --with numpy,scipy,pillow python -B tools/ready/rooms_selftest.py"""

import unittest

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import label as components

import elevators
import furniture
import image_labels
import regions
import restrooms
import slanted
import stairs

TOP = 9.0


def label(mask):
    """Connected component ids of the pixels a wall mask leaves open."""
    return components(~mask)[0]


class ImageLabels(unittest.TestCase):
    def test_finds_similar_numbers_and_reads_through_a_drawn_line(self):
        rooms = [("212C", 146.86, 300, 200), ("212G", 54.99, 700, 200), ("218C", 94.63, 300, 500), ("218D", 86.12, 700, 500)]
        ink = np.zeros((800, 1200), dtype=np.float32)
        for code, sf, x, y in rooms:
            t = image_labels.template(code, f"{round(sf)} SF", 6.5, image_labels.FONTS[0])
            ink[y:y + t.shape[0], x:x + t.shape[1]] = t
        scale = image_labels.FIT * 800 / TOP
        frame = scale, 0, 0, TOP
        desk = [305 / scale, TOP - 205.5 / scale, 325 / scale, TOP - 205.5 / scale, 1, 0, 7]
        ink[204:207, 305:325] = 1  # over the first number
        dump = {"lines": [desk], "arcs": [], "cad": {"7": "A-FLOR-FURN"},
                "locs": [{"locations": [{"locationCode": c, "polySqft": sf, "bldg": "1"} for c, sf, *_ in rooms]}]}
        found, style = image_labels.find_labels(dump, ink, frame)
        self.assertEqual(style["decimals"], 0)
        for code, _, x, y in rooms:
            at = found[code]["at"]
            self.assertLess(abs(at[0] * scale - x - 17), 3, code)
            self.assertLess(abs((TOP - at[1]) * scale - y - 4.25), 3, code)
            self.assertGreater(found[code]["score"], 0.7, code)

    def test_alignment_recovers_the_offset_and_rejects_another_drawing(self):
        lines = [[1, 1, 7, 1], [7, 1, 7, 8], [7, 8, 1, 8], [1, 8, 1, 1], [3, 1, 3, 5], [3, 5, 7, 5]]
        dump = {"lines": lines, "bbox": {"max": {"x": 9, "y": TOP}}}
        scale = image_labels.FIT * 800 / 7
        image = Image.new("L", (1200, 800))
        for x, y, u, v in lines:
            ImageDraw.Draw(image).line([(x * scale + 90, (TOP - y) * scale - 60), (u * scale + 90, (TOP - v) * scale - 60)], fill=255)
        got = image_labels.align(dump, np.asarray(image, dtype=np.float32) / 255)
        self.assertEqual(got[1:3], (90, -60))
        noise = np.random.default_rng(1).random((800, 1200)).astype(np.float32)
        with self.assertRaises(ValueError):
            image_labels.align(dump, noise)


class Regions(unittest.TestCase):
    """Raster of 100 px per unit at 10 m per unit, so 1 m is 10 px. Room A is cut in two by a stroke, B and C share an
    open boundary, and D is a closet whose number is printed outside it."""

    def setUp(self):
        self.outlines = np.zeros((400, 600), dtype=bool)
        self.fill = np.zeros((400, 600), dtype=np.uint8)
        for y0, y1, x0, x1 in ((20, 120, 20, 170), (20, 120, 180, 420), (200, 230, 40, 70), (260, 380, 200, 500)):
            self.fill[y0:y1, x0:x1] = regions.ROOM
        self.outlines[20:120, 90] = True  # through A
        self.outlines[20:120, 300] = True  # B | C
        self.areas = {"A": 150.0, "B": 120.0, "C": 120.0, "D": 9.0, "E": 360.0}
        self.labels = {"A": (50, 70), "B": (240, 70), "C": (360, 70), "D": (90, 215), "E": (350, 320)}

    def identify(self, scale=None, **scores):
        labels = {r: {"at": p, "score": 0.9, **scores.get(r, {})} for r, p in self.labels.items()}
        return regions.identify(self.outlines, self.outlines, self.fill, labels, self.areas, 100, label, scale)

    def test_joins_pieces_and_keeps_open_boundaries(self):
        fragments, shapes, scale, why = self.identify()
        self.assertAlmostEqual(scale, 10, delta=0.1)
        self.assertEqual({r: len(s) for r, s in shapes.items()}, {"A": 2, "B": 1, "C": 1, "D": 1, "E": 1})
        self.assertEqual(why, {})
        image, region, outside = regions.floor_raster(fragments, shapes, self.fill, 12)
        self.assertEqual(image[70, 90], region["A"])  # the stroke inside A is part of it
        self.assertNotEqual(region["B"], region["C"])
        self.assertEqual(image[5, 5], outside)

    def test_wrong_area_and_toss_ups_stay_unresolved(self):
        self.areas["A"] = 100.0
        self.assertEqual(self.identify(10.0)[3], {"A": "no shape of its area at the number"})
        self.areas.update(A=150.0, F=363.0)
        why = self.identify(10.0, E={"rivals": {"F": 0.895}})[3]
        self.assertIn(why.get("E"), (None, "number could also be F"))
        self.areas["F"], self.areas["E"] = 360.0, 354.0  # F fits the space better than E does
        self.assertEqual(self.identify(10.0, E={"rivals": {"F": 0.895}})[3]["E"], "number could also be F")

    def test_furniture_against_a_wall_is_filled_in(self):
        self.outlines[20:26, 40] = self.outlines[26, 40:50] = self.outlines[20:26, 50] = True
        fragments, shapes, *_ = self.identify(10.0)
        image, region, _ = regions.floor_raster(fragments, shapes, self.fill, 12)
        self.assertTrue((image[20:30, 38:54] == region["A"]).all())



class Doorways(unittest.TestCase):
    """20 px per meter: a hall along the bottom, two rooms above it, a lobby at its right end, walls 0.2 m thick with a
    stroke along each face."""

    def setUp(self):
        self.image = np.full((200, 400), 9, dtype=np.int32)  # 9 is outside
        self.ink = np.zeros((200, 400), dtype=np.uint8)
        self.rooms = {1: (10, 10, 100, 100), 2: (104, 10, 200, 100), 3: (10, 104, 300, 150), 4: (300, 10, 390, 170)}
        for rid, (x0, y0, x1, y1) in self.rooms.items():
            self.image[y0:y1, x0:x1] = rid
        self.bare = self.image != 9
        self.ink[[99, 104], 10:200] = 200
        self.ink[10:100, [99, 104]] = 200
        self.ink[[99, 104], 40:60] = 0  # room 1 to the hall, 1 m

    def find(self, leaves=()):
        gaps = regions.doorways(self.image, self.ink, self.bare, 9, 20, leaves)
        return gaps, regions.leaf_doors(self.image, 9, 20, leaves, gaps)

    def between(self, door):
        return {int(self.image[side]) for side in door["sides"]}

    def test_measures_the_doorway_and_leaves_the_open_end_of_the_hall_open(self):
        gaps, _ = self.find()
        door, hall = sorted(gaps, key=lambda g: g["kind"])
        self.assertEqual((door["kind"], door["axis"], self.between(door)), ("door", "h", {1, 3}))
        self.assertLess(abs(door["lo"] - 40), 3)
        self.assertLess(abs(door["hi"] - 60), 3)
        self.assertEqual((hall["kind"], hall["axis"], self.between(hall)), ("open", "v", {3, 4}))

    def test_uses_the_leaf_where_lettering_hides_the_gap_and_at_an_outside_door(self):
        # Hinges at the left jamb, each drawn from closed (angle 0, along the wall) to open.
        hidden, outer, measured = (140, 102, 20, 0, np.pi / 2), (330, 172, 20, 1.5 * np.pi, 2 * np.pi), (40, 102, 20, 0, np.pi / 2)
        gaps, leaves = self.find([hidden, outer, measured])
        self.assertEqual(len(gaps), 2)
        inside, outside = sorted(leaves, key=lambda d: d["exterior"])
        self.assertEqual((inside["axis"], inside["lo"], inside["hi"], self.between(inside)), ("h", 140, 160, {2, 3}))
        self.assertEqual((outside["exterior"], outside["axis"], self.between(outside)), (True, "h", {4, 9}))


class Slanted(unittest.TestCase):
    """Two rooms on either side of a diagonal wall 4 px thick with a doorway, and a round room, at 20 px per meter."""

    def setUp(self):
        y, x = np.mgrid[:300, :500]
        self.side = (x + 0.5 - (y + 0.5) / 2 - 100) * 2 / 5 ** 0.5  # distance from a line of slope 2
        self.round = np.hypot(x + 0.5 - 380, y + 0.5 - 150)
        self.labels = np.where(self.side < -2, 1, np.where(self.side > 2, 2, 0))
        self.labels[abs(self.round - 60) < 2] = 0
        self.labels[self.round < 58] = 3
        self.labels[:, 480:] = 9
        self.at = lambda s, off: (100 + s / 5 ** 0.5 + off * 2 / 5 ** 0.5, s * 2 / 5 ** 0.5 - off / 5 ** 0.5)
        self.strokes = [[self.at(a, off), self.at(b, off)] for off in (-2, 2) for a, b in ((20, 100), (120, 250))] * 2
        self.strokes += [slanted.arc_line(380, 150, r, 0, 2 * np.pi, 20) for r in (58, 62)]
        self.bare = (self.labels > 0) & (self.labels < 9)

    def test_finds_the_middle_line_thickness_and_doorway(self):
        faces = slanted.room_faces(self.strokes, self.labels, 9, self.bare, 20)
        paths, placed = slanted.slanted_walls(faces, [], [(*self.at(100, 0), *self.at(120, 0))], [], self.bare, 20)
        self.assertEqual(placed, [True])
        self.assertEqual(len(paths), 2)
        wall = next(p for p in paths if len(p["line"]) < 10)
        curve = next(p for p in paths if len(p["line"]) >= 10)
        self.assertAlmostEqual(wall["t"], 4, delta=0.1)
        ends = sorted(wall["line"].tolist())
        for got, want in zip((ends[0], ends[-1]), (self.at(20, 0), self.at(250, 0))):
            self.assertLess(np.hypot(*np.subtract(got, want)), 0.5)
        door, = wall["openings"]
        self.assertAlmostEqual(door["b"] - door["a"], 20, delta=0.5)
        self.assertLess(abs(np.hypot(*(curve["line"] - (380, 150)).T) - 60).max(), 0.5)

    def test_ignores_lines_inside_a_room_but_keeps_a_long_screen(self):
        tread = [[self.at(50, 100), self.at(90, 100)]]
        self.assertEqual(slanted.room_faces(tread, self.labels, 9, self.bare, 20), [])
        stall, screen = [*self.at(50, 60), *self.at(62, 60)], [*self.at(50, 60), *self.at(90, 60)]
        self.assertEqual([len(slanted.slanted_walls([], [k], [], [], self.bare, 20)[0]) for k in (stall, screen)], [0, 1])
        self.assertEqual(slanted.slanted_walls([], [screen], [], [], np.zeros_like(self.bare), 20)[0], [])

    def test_runs_the_walls_of_a_box_to_their_corner(self):
        paths = [{"line": np.array(k, dtype=float), "t": 4, "openings": []} for k in ([(0, 0), (40, 40)], [(48, 40), (90, 0)])]
        slanted.close_corners(paths, 20)
        self.assertEqual(paths[0]["line"][1].tolist(), paths[1]["line"][0].tolist())
        paths = [{"line": np.array(k, dtype=float), "t": 4, "openings": []} for k in ([(0, 0), (40, 20)], [(47, 24), (90, 45)], [(47, 32), (90, 53)])]
        slanted.close_corners(paths, 20)
        self.assertEqual(paths[0]["line"].tolist(), [[0, 0], [47, 24]])  # to the wall that goes on, not the one beside it


class Furniture(unittest.TestCase):
    """An office at 1 m per sheet unit: a desk with a chair on its south side, a guest chair turned 30 degrees, a round
    table, and a sink on the equipment layer."""

    def setUp(self):
        box = lambda x, y, w, d: [[x, y, x + w, y], [x + w, y, x + w, y + d], [x + w, y + d, x, y + d], [x, y + d, x, y]]
        # Middle at the origin, back to the south: a seat, two arms and a thick back.
        chair = box(-0.25, -0.2, 0.5, 0.42) + box(-0.28, -0.25, 0.56, 0.05) + box(-0.27, -0.23, 0.54, 0.02) + box(-0.28, -0.2, 0.03, 0.3) + box(0.25, -0.2, 0.03, 0.3)
        turn = lambda lines, a, x, y: [[*(x + px * np.cos(a) + py * np.sin(a), y - px * np.sin(a) + py * np.cos(a)), *(x + qx * np.cos(a) + qy * np.sin(a), y - qx * np.sin(a) + qy * np.cos(a))] for px, py, qx, qy in lines]
        self.lines = box(2, 3, 1.5, 0.7) + turn(chair, 0, 2.7, 2.7) + turn(chair, np.radians(30), 5, 2)
        self.drawing = {"cad": {"1": "A-FLOR-FURN", "2": "A-FLOR-EQPM"}, "lines": [[*k, 0, 0, 1] for k in self.lines] + [[*k, 0, 0, 2] for k in turn(chair, 0, 1, 5)],
                        "arcs": [[5, 4, a, a + np.pi, 0.5, 0, 0, 1] for a in (0, np.pi)] + [[0.5, 0.5, 0, np.pi / 2, 0.9, 0, 0, 1]]}
        self.plan = {"metersPerSheetUnit": 1, "rooms": [{"id": "12", "use": "310", "bbox": [0, 0, 7, 6]}, {"id": "12L", "use": "XXF", "bbox": [4, 3, 6, 5]}]}

    def test_places_desks_chairs_and_round_tables(self):
        self.plan["rooms"].pop()
        got = {(p["kind"], round(p["at"][0]), round(p["at"][1])): p for p in furniture.pieces(self.drawing, self.plan)}
        self.assertEqual(sorted(got), [("chair", 3, 3), ("chair", 5, 2), ("roundTable", 5, 4), ("table", 3, 3)])
        self.assertEqual(got["chair", 3, 3]["turn"], 0)
        self.assertAlmostEqual(got["chair", 5, 2]["turn"], 30, delta=1)
        self.assertEqual(got["table", 3, 3]["turn"], 180)  # its sitter is to the south
        for side, want in zip(got["table", 3, 3]["size"], (1.5, 0.7)):
            self.assertAlmostEqual(side, want, delta=0.04)
        self.assertEqual(got["roundTable", 5, 4]["size"], [1.0])

    def test_leaves_restrooms_and_floors_without_a_furniture_layer_alone(self):
        self.assertNotIn("roundTable", [p["kind"] for p in furniture.pieces(self.drawing, self.plan)])
        self.assertEqual(furniture.pieces({**self.drawing, "cad": {"2": "A-FLOR-EQPM"}}, self.plan), [])


class Restrooms(unittest.TestCase):
    """A restroom at 1 m per sheet unit: two stalls and a urinal on the south wall, a counter with three faucets on the
    north wall, and another counter on the far side of that wall."""

    def setUp(self):
        box = lambda x0, y0, x1, y1: [[x0, y0, x1, y0], [x1, y0, x1, y1], [x1, y1, x0, y1], [x0, y1, x0, y0]]
        mark = lambda x, y, away: [[x - 0.02, y, x + 0.02, y], [x - 0.09, y, x - 0.07, y], [x + 0.07, y, x + 0.09, y], [x, y + away, x + 0.02, y + away]]
        bowl = lambda x, y: [[x, y, a, a + np.pi, r, 0, 0, 2] for a in (0, np.pi) for r in (0.19, 0.14)]
        self.walls = box(0, 0, 5, 4) + [[0, 4.2, 5, 4.2], [0, 3.4, 3, 3.4], [0, 4.8, 3, 4.8]] + [[x, 0, x, 1.5] for x in (1, 2)] + [[x + 0.2, 1.5, x + 0.8, 1.35] for x in (0, 1)]
        fixtures = [k for x in (0.5, 1.5) for k in ([x - 0.08, 0, x + 0.08, 0], [x - 0.08, 0, x - 0.19, 0.55], [x + 0.08, 0, x + 0.19, 0.55])]
        urinal = [[2.8, 0, 3.26, 0], [2.8, 0, 2.8, 0.15], [3.26, 0, 3.26, 0.15], [2.8, 0.15, 2.95, 0.35], [2.95, 0.35, 3.11, 0.35], [3.11, 0.35, 3.26, 0.15]] + box(2.84, 0.03, 3.22, 0.14)
        fixtures += urinal + [k for x in (0.5, 1.3, 2.1) for k in mark(x, 3.85, -0.2) + mark(x, 4.35, 0.2)]
        self.drawing = {"cad": {"1": "A-WALL-INTR", "2": "A-FLOR-EQPM"}, "lines": [[*k, 0, 0, 1] for k in self.walls] + [[*k, 0, 0, 2] for k in fixtures], "arcs": bowl(0.5, 0.55) + bowl(1.5, 0.55)}
        self.plan = {"metersPerSheetUnit": 1, "rooms": [{"id": "L1", "use": "XXM", "bbox": [0, 0, 5, 4]}, {"id": "L2", "use": "XXF", "bbox": [0, 4.2, 5, 8]}]}

    def test_reads_fixtures_with_their_backs_to_the_wall(self):
        got = {}
        for f in restrooms.fixtures(self.drawing, self.plan):
            got.setdefault((f["room"], f["kind"]), []).append(f)
        self.assertEqual({k: len(v) for k, v in got.items()}, {("L1", "toilet"): 2, ("L1", "urinal"): 1, ("L1", "stalls"): 1, ("L1", "sinkCounter"): 1, ("L2", "sinkCounter"): 1})
        self.assertEqual([f["turn"] for f in got["L1", "toilet"] + got["L1", "urinal"]], [0, 0, 0])
        (north,), (other,), (row,) = got["L1", "sinkCounter"], got["L2", "sinkCounter"], got["L1", "stalls"]
        self.assertEqual((north["turn"], north["count"], other["turn"], other["count"], row["count"]), (180, 3, 0, 3, 2))
        np.testing.assert_allclose(north["at"], (1.3, 3.7), atol=0.03)
        np.testing.assert_allclose(north["size"], (2.4, 0.6), atol=0.03)
        np.testing.assert_allclose(row["size"], (2, 1.45), atol=0.1)

    def test_leaves_other_rooms_and_open_floors_alone(self):
        self.assertEqual(restrooms.fixtures(self.drawing, {**self.plan, "rooms": [{"id": "1", "use": "310", "bbox": [0, 0, 5, 4]}]}), [])
        loose = {**self.drawing, "lines": [k for k in self.drawing["lines"] if k[-1] == 2]}  # no walls, partitions or counters
        self.assertEqual(restrooms.fixtures(loose, self.plan), [])


class Stairs(unittest.TestCase):
    """A switchback at 1 m per sheet unit, turned 20 degrees: nine steps up, five down with the rest cut away, and some hatching."""

    def test_finds_flights_at_any_angle_and_leaves_hatching_alone(self):
        a = np.radians(20)
        turn = lambda x, y: (5 + x * np.cos(a) - y * np.sin(a), 5 + x * np.sin(a) + y * np.cos(a))
        lines = [(0.28 * i, 0, 0.28 * i, 1.2) for i in range(9)] + [(0.28 * i, 1.4, 0.28 * i, 2.6) for i in range(5)]
        lines += [(0.28 * i, 0, 0.28 * i, 1.2) for i in range(2)]  # drawn twice
        lines += [(3 + 0.1 * i, 0, 3 + 0.1 * i, 1.2) for i in range(8)] + [(0, 0, 2.24, 0), (0, 1.2, 2.24, 1.2)]
        plan = {"metersPerSheetUnit": 1, "rooms": [{"id": "S1", "use": "W07", "bbox": [3.8, 4.6, 9, 9]}, {"id": "9", "use": "310", "bbox": [3.8, 4.6, 9, 9]}, {"id": "S2", "use": "W07", "bbox": [0, 0, 12, 12]}]}
        got = stairs.flights({"lines": [[*turn(x, y), *turn(u, v), 1, 0, 1] for x, y, u, v in lines]}, plan)
        self.assertEqual([(f["room"], f["lines"], f["tread"], f["width"]) for f in got], [("S1", 9, 0.28, 1.2), ("S1", 5, 0.28, 1.2)])
        ends = sorted(tuple(np.mean(got[0][k], axis=0)) for k in ("start", "end"))
        np.testing.assert_allclose(ends, sorted(turn(x, 0.6) for x in (0, 2.24)), atol=0.01)


class Elevators(unittest.TestCase):
    """A 2.4 m shaft at 1 m per sheet unit. Its wall is 0.3 m thick, with a doorway of 1.1 m drawn as two strokes across it."""

    def read(self, sides, turn=0, extra=()):
        a = np.radians(turn)
        lines = [(-1.2 + i * 2.4, -1.2, -1.2 + i * 2.4, 1.2) for i in (0, 1)] + [(-0.95, -0.95, 0.95, -0.95), (-0.95, 0.95, 0.95, 0.95)]
        for way in (1, -1):
            lines += [(-1.5, way * 1.2, 1.5, way * 1.2), (-1.5, way * 1.5, 1.5, way * 1.5)]
            if way in sides:
                lines += [(x, way * 1.2, x, way * 1.5) for x in (-0.5, 0.6)]
        lines += extra
        spin = lambda x, y: (5 + x * np.cos(a) + y * np.sin(a), 5 - x * np.sin(a) + y * np.cos(a))
        plan = {"metersPerSheetUnit": 1, "rooms": [{"id": "E1", "use": "W02", "bbox": [4, 4, 6, 6]}, {"id": "9", "use": "310", "bbox": [4, 4, 6, 6]}], "unmatchedRooms": ["E2"]}
        locs = [{"locations": [{"locationCode": "E2", "locType": "W02"}]}]
        return elevators.elevators({"lines": [[*spin(x, y), *spin(u, v), 1, 0, 1] for x, y, u, v in lines], "locs": locs}, plan)

    def test_finds_the_doorway_its_side_and_width(self):
        got, lost = self.read([1])
        self.assertEqual((got["room"], lost), ("E1", {"room": "E2", "doors": []}))
        self.assertEqual(got["doors"], [{"at": [5.05, 6.35], "facing": 0.0, "width": 1.1}])

    def test_reads_a_turned_car_that_opens_on_two_sides(self):
        doors = self.read([1, -1], 30)[0]["doors"]
        self.assertEqual(sorted((d["facing"], d["width"]) for d in doors), [(30.0, 1.1), (210.0, 1.1)])

    def test_takes_the_doorway_and_not_the_strokes_round_it(self):
        doors = self.read([1], extra=[(1.3, 1.2, 1.3, 1.5), (-0.5, 2.3, -0.5, 2.6), (0.6, 2.3, 0.6, 2.6)])[0]["doors"]
        self.assertEqual([(d["facing"], d["width"]) for d in doors], [(0.0, 1.1)])
        self.assertEqual(self.read([])[0]["doors"], [])


if __name__ == "__main__":
    unittest.main()
