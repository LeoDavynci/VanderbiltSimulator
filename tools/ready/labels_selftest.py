"""Run with python3 -B tools/ready/labels_selftest.py."""

import unittest

from labels import recognize_label_bounds, recognize_label_codes, recognize_labels


def stroke(x, y, scale, outline):
    points = [(x + u * scale, y + v * scale) for u, v in outline]
    return [[*a, *b, 4, 0, 7] for a, b in zip(points, points[1:] + points[:1])]


def ones(x, y, scale, length):
    # An outlined 1 with a straight stem and an angled flag.
    outline = [(31, 0), (47, 0), (47, 128), (32, 128), (26, 114),
               (17, 106), (0, 96), (0, 85), (16, 91), (31, 101)]
    return [line for i in range(length) for line in stroke(x + 60 * i * scale, y, scale, outline)]


def label(x, y, scale=0.0005):
    return ones(x, y, scale, 3) + ones(x, y - 150 * scale, .75 * scale, 4)


class LabelsTest(unittest.TestCase):
    def setUp(self):
        self.dump = {
            "lines": label(1, 2),
            "cad": {"7": "A-SPAC-RMNO"},
            "locs": [{"locations": [{"locationCode": "111", "locId": "1"}]}],
        }

    def test_center_in_unscaled_positive_y_sheet_units(self):
        bounds = recognize_label_bounds(self.dump)
        self.assertEqual(set(bounds), {"111"})
        self.assertEqual([round(value, 5) for value in bounds["111"]], [1, 2, 1.0835, 2.064])
        self.assertEqual(recognize_label_codes(self.dump), {"111": [1.04175, 2.032]})
        self.assertEqual(recognize_labels(self.dump), {"1": [1.04175, 2.032]})
        self.dump["lines"] = label(2, 1, 0.0003)
        self.assertEqual(recognize_label_codes(self.dump), {"111": [2.02505, 1.0192]})

    def test_requires_the_companion_row_and_the_label_layer(self):
        self.dump["lines"] = ones(1, 2, 0.0005, 3)
        self.assertEqual(recognize_label_codes(self.dump), {})
        self.dump["lines"] = label(1, 2)
        self.dump["cad"]["7"] = "A-DOOR-ID"
        self.assertEqual(recognize_label_codes(self.dump), {})

    def test_drops_duplicate_readings_and_duplicate_codes(self):
        self.dump["lines"] += label(2, 3)
        self.assertEqual(recognize_label_codes(self.dump), {})
        self.dump["lines"] = label(1, 2)
        self.dump["locs"][0]["locations"].append({"locationCode": "111", "locId": "2"})
        self.assertEqual(recognize_label_codes(self.dump), {})

    def test_duplicate_id_still_allows_unique_location_code(self):
        self.dump["locs"][0]["locations"].append({"locationCode": "222", "locId": "1"})
        self.assertIn("111", recognize_label_codes(self.dump))
        self.assertEqual(recognize_labels(self.dump), {})

    def test_unknown_suffix_disqualifies_prefix(self):
        self.dump["lines"] += [
            [1.09, 2, 1.11, 2, 4, 0, 7],
            [1.11, 2, 1.11, 2.064, 4, 0, 7],
            [1.11, 2.064, 1.09, 2.064, 4, 0, 7],
            [1.09, 2.064, 1.09, 2, 4, 0, 7],
        ]
        self.assertEqual(recognize_label_codes(self.dump), {})

    def test_fragmented_suffix_also_disqualifies_prefix(self):
        self.dump["lines"] += [[1.093, 2.032, 1.103, 2.059, 4, 0, 7]]
        self.assertEqual(recognize_label_codes(self.dump), {})

    def test_upright_eight_nine_and_c(self):
        self.dump["locs"][0]["locations"] = [
            {"locationCode": code, "locId": str(i)}
            for i, code in enumerate(("189C", "198C", "189A", "198A"))
        ]
        scale = .0005
        self.dump["lines"] = ones(1, 2, scale, 1) + ones(1, 2 - 150 * scale, .75 * scale, 4)
        eight = [(24, 0), (9, 14), (2, 29), (0, 38), (2, 47), (15, 65),
                 (9, 81), (6, 99), (11, 114), (27, 128), (53, 128),
                 (70, 114), (77, 99), (73, 81), (67, 65), (81, 47),
                 (83, 38), (81, 29), (73, 14), (56, 0)]
        nine = [(35, 0), (9, 14), (3, 29), (24, 47), (5, 65), (1, 81),
                (0, 93), (2, 99), (9, 114), (29, 128), (56, 128),
                (69, 114), (78, 99), (82, 81), (82, 65), (81, 47), (77, 29),
                (69, 14), (46, 0)]
        c = [(37, 0), (19, 14), (8, 29), (2, 47), (0, 65), (1, 81),
             (7, 99), (20, 114), (42, 128), (71, 128), (94, 114),
             (104, 99), (109, 91), (19, 81), (17, 65), (19, 47),
             (109, 38), (105, 29), (95, 14), (68, 0)]
        for x, outline in zip((1.0295, 1.077, 1.124), (eight, nine, c)):
            self.dump["lines"] += stroke(x, 2, scale, outline)
        self.assertEqual(set(recognize_label_codes(self.dump)), {"189C"})


if __name__ == "__main__":
    unittest.main()
