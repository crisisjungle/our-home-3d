"""Measure the eastern inner bay, Sant'Agnese.

Columns, sill and entablature follow the counterpart on the adjacent
sacristy wall (Nuovi Annali 2010, pp.204-206). Use its measurements as
priors, not as substitutions for the south frontal view. For Dall'Orto
5873 / 5874 scale the long side to 832 pixels. The comparison on page
192 is a rectified elevation measured on a 658 x 925 pixel copy.
"""

from common import HERE, read

# Chabe01 no.13, 3 September 2022. The photographer stood slightly
# to the south of the altar. Marks on 624 x 832 upright frame.
FRONT = {
    "outside": [(107, 481), (492, 481)],
    "inside": [(181, 481), (417, 481)],
    "outer neck": [(118, 287), (480, 287)],
    "inner neck": [(187, 287), (412, 287)],
    "outer abacus": [(119, 259), (478, 259)],
    "inner abacus": [(187, 259), (411, 259)],
    "pedestal": [(77, 493), (520, 493)],
    "statue base": [(143, 472), (453, 472)],
    "statue head": [(149, 348), (447, 348)],
    "roundel": [(161, 328), (441, 328)],
    "flute foot": [(220, 481), (377, 481)],
    "flute head": [(224, 345), (372, 345)],
    "bracket": [(224, 244), (376, 244)],
    "panel edge": [(240, 485), (357, 485)],
    "relief top": [(249, 265), (350, 265)],
    "plaque": [(252, 548), (345, 548)],
    "gate": [(134, 526), (452, 526)],
    "upper frieze": [(101, 243), (496, 243)],
    "cornice": [(84, 196), (516, 196)],
    "upper centre": [(236, 137), (372, 137)],
    "outer statues": [(126, 152), (474, 154)],
    "base floor": [(61, 691), (536, 691)],
    "gate foot": [(119, 729), (464, 729)],
}


def landmarks(p):
    shaft = p["sill"] + p["foot"]
    cap = shaft + p["ss"]
    top = cap + p["cap"]
    s = p["sill"]
    q = []

    def both(key, u, h, d, a=None, b=None, c=None, sd=2.3):
        for j, sign in enumerate([-1, 1]):
            q.append(
                (
                    key,
                    [sign * u, h, d],
                    sd,
                    [row[j] if row else None for row in [a, b, c, FRONT.get(key)]],
                )
            )

    both(
        "outside", p["outside"], shaft, p["dc"], [(158, 372), (746, 369)], None, [(106, 611), (562, 608)]
    )
    both("inside", p["inside"], shaft, p["dc"], [(267, 372), (633, 370)], None, [(190, 611), (476, 611)])
    both(
        "outer neck",
        p["outside"],
        cap,
        p["dc"],
        [(194, 102), (697, 101)],
        None,
        [(113, 374), (555, 372)],
        3.5,
    )
    both(
        "inner neck",
        p["inside"],
        cap,
        p["dc"],
        [(286, 101), (607, 99)],
        None,
        [(198, 374), (470, 372)],
        3.3,
    )
    both(
        "outer abacus",
        p["outside"],
        top,
        p["dc"],
        [(194, 65), (696, 61)],
        None,
        [(113, 341), (555, 341)],
    )
    both(
        "inner abacus", p["inside"], top, p["dc"], [(287, 64), (606, 60)], None, [(198, 341), (470, 341)]
    )
    both("pedestal", p["outer"], s, p["trim"], [(104, 388), (795, 389)], None, [(77, 626), (593, 630)])
    both(
        "statue base",
        p["ax"],
        s + 0.243,
        p["ad"],
        [(205, 361), (693, 360)],
        None,
        [(148, 603), (518, 605)],
    )
    both(
        "statue head",
        p["ax"],
        s + p["ah"],
        p["ad"],
        [(224, 182), (665, 181)],
        None,
        [(151, 457), (518, 456)],
        4.3,
    )
    both(
        "roundel",
        p["dot"],
        s + p["oy"],
        p["od"],
        [(241, 160), (647, 159)],
        None,
        [(158, 421), (512, 424)],
    )
    both(
        "flute foot",
        p["cx"],
        s + 0.176,
        p["da"],
        [(325, 368), (574, 367)],
        [(25, 719), None],
        [(239, 611), (425, 615)],
        3.0,
    )
    both(
        "flute head",
        p["cx"],
        s + p["dy"],
        p["da"],
        [(332, 168), (564, 167)],
        [(36, 306), (511, 297)],
        [(241, 456), (423, 460)],
    )
    both(
        "bracket",
        p["cx"],
        s + p["dt"],
        p["corbel"],
        [(338, 28), (558, 23)],
        [(44, 14), (494, 3)],
        [(238, 325), (430, 324)],
        4.3,
    )
    both(
        "panel edge",
        p["pit"],
        s + 0.119,
        p["pitd"],
        [(352, 376), (542, 376)],
        [(82, 735), (476, 729)],
        [(263, 615), (403, 615)],
        3.6,
    )
    both(
        "relief top",
        p["pit"],
        top - 0.035,
        p["pitd"],
        [(371, 68), (522, 64)],
        [(114, 96), (422, 87)],
        [(267, 348), (400, 349)],
        4.0,
    )
    both("plaque", 0.641, 1.744, 1.043, [(375, 482), (523, 482)], None, [(277, 694), (385, 694)], 3.8)
    both(
        "gate",
        p["gateWidth"],
        p["rail"],
        p["gate"],
        [(177, 424), (747, 422)],
        None,
        [(169, 668), (498, 673)],
        3.5,
    )
    both(
        "upper frieze",
        p["outer"],
        top + 0.225,
        0.966,
        [(163, 43), (729, 39)],
        None,
        [(78, 318), (592, 318)],
        4,
    )
    both("cornice", 3.226, 6.94, 1.134, None, None, [(59, 256), (619, 256)], 3.9)
    both("upper centre", 1.09, 8.159, 0.805, None, None, [(251, 167), (433, 169)], 4)
    both("outer statues", 2.751, 7.863, 0.815, None, None, [(109, 194), (568, 195)], 4)
    both("base floor", 3.116, 0.04, 1.023, None, None, [(72, 842), (590, 842)], 4.5)
    both("gate foot", p["gateWidth"], 0.168, p["gate"], None, None, [(168, 857), (493, 856)], 4)
    return q


def prior():
    ref = read_north()
    d = {
        "outside": 0.069,
        "inside": 0.054,
        "dc": 0.102,
        "sill": 0.045,
        "foot": 0.026,
        "cap": 0.048,
        "cx": 0.045,
        "da": 0.082,
        "dy": 0.068,
        "dt": 0.086,
        "corbel": 0.124,
        "ax": 0.079,
        "ad": 0.153,
        "ah": 0.119,
        "dot": 0.085,
        "oy": 0.097,
        "od": 0.087,
        "outer": 0.083,
        "trim": 0.117,
    }
    result = {k: (ref[k], sd) for k, sd in d.items()}
    return {
        **result,
        "pit": (0.867, 0.052),
        "pitd": (0.561, 0.122),
        "gateWidth": (1.799, 0.182),
        "rail": (2.102, 0.165),
        "gate": (3.718, 0.185),
    }


def read_north():
    return read(HERE.parent / "tecla" / "alignment.json")["measures"]


# Nuovi Annali 2010, p.191 n.51 explicitly gives 2.84 m (58 once)
# for the columns here and on the corresponding altar. Interpret this
# as the stone shaft between the separately visible base and capital.
FIXED = {"ss": 2.84}
NAMES = ["tr26", "tr27", "ann192", "chabe13"]
START = [
    [0.278, 1.624, 8.5, -0.085, 0.202, 0.002, 820, 416, 265],
    [0.243, 1.58, 6.12, -0.044, 0.445, 0.005, 1156, 260, 416],
    [-0.18, 1.69, 32, 0.003, 0.0, 0.005, 2599, 329, 711],
    [0.139, 1.61, 9.95, 0.012, 0.264, 0.0, 642, 312, 416],
]
