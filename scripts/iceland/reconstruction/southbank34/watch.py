import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

cv2.setNumThreads(2)
B = Path("qa")
F = Path("work/tides34/real")
font = "/System/Library/Fonts/STHeiti Medium.ttc"
book = "/System/Library/Fonts/STHeiti Light.ttc"


def face(size, bold=False):
    return ImageFont.truetype(font if bold else book, size)


def label(site, title, i):
    pad = Image.new("RGB", (1920, 86), (13, 26, 32))
    p = ImageDraw.Draw(pad)
    for j, (a, b) in enumerate(
        (
            site,
            ("上一版    /    同机位", title),
            ("本次    /    同机位", f"三维实录      0{i}   ·   04"),
        )
    ):
        x = j * 640
        p.rectangle(
            (x + 20, 23, x + 23, 62), fill=((239, 190, 121), (115, 154, 170), (79, 217, 179))[j]
        )
        p.text((x + 43, 12), a, fill=(244, 246, 245), font=face(26, True))
        p.text((x + 43, 47), b, fill=(174, 194, 204), font=face(18))
    return np.array(pad)[:, :, ::-1]


def clips(old, new, out, n, steps=False):
    records = [
        (
            68,
            1,
            (192, 56, 1536, 812),
            ("实拍照片    /    常水", "Simon Strehl    ·    CC BY 4.0"),
            "南岸水帘    ·    1 ×",
        ),
        (
            68,
            1,
            (896, 504, 1536, 864),
            ("实拍照片    /    局部", "Simon Strehl    ·    CC BY 4.0"),
            "水舌与贴壁细流    ·    0.5 ×",
        ),
        (
            137,
            2,
            (176, 80, 1520, 836),
            ("实拍照片    /    丰水", "Jakub Hałun    ·    CC BY-SA 4.0"),
            "南岸水帘    ·    1 ×",
        ),
        (
            137,
            2,
            (672, 368, 1536, 854),
            ("实拍照片    /    局部", "Jakub Hałun    ·    CC BY-SA 4.0"),
            "水帘与落点    ·    0.5 ×",
        ),
    ]
    if steps:
        # Match the first frame and crop for all columns, including the
        # unchanged photograph. Only the game columns show time evolution.
        for i, box in ((1, (564, 151, 1428, 637)), (3, (496, 39, 1360, 525))):
            k, flow, _, site, _ = records[i]
            records[i] = (k, flow, box, site, "草丘旁的两道跌坎    ·    0.5 ×")
    vid = B / (out + ".mp4")
    enc = subprocess.Popen(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-f",
            "rawvideo",
            "-video_size",
            "1920x446",
            "-pix_fmt",
            "bgr24",
            "-r",
            "30",
            "-i",
            "-",
            "-vcodec",
            "libx264",
            "-crf",
            "16",
            "-preset",
            "fast",
            "-pix_fmt",
            "yuv420p",
            "-movflags",
            "+faststart",
            str(vid),
        ],
        stdin=subprocess.PIPE,
    )
    montage = []
    for i, (k, flow, (l, t, r, b), site, descr) in enumerate(records, 1):

        def get(path, l=l, t=t, r=r, b=b):
            a = cv2.imread(str(path))
            assert a is not None
            return cv2.resize(a[t:b, l:r], (640, 360), interpolation=cv2.INTER_AREA)

        ref = get(F / f"sod{k}.jpg")
        top = label(site, descr, i)
        for j in range(n):
            name = f"sod{k}" + (f"-{j}" if j else "") + ".jpg"
            a, bg = [get(B / (d + f"-r{flow}") / name) for d in (old, new)]
            f = np.vstack((top, np.hstack([ref, a, bg])))
            if j == 9:
                montage.append(f)
            enc.stdin.write(f.tobytes() * (1 if i % 2 else 2))
    enc.stdin.close()
    assert enc.wait() == 0
    cv2.imwrite(str(vid.with_suffix(".jpg")), np.vstack(montage), [cv2.IMWRITE_JPEG_QUALITY, 95])


if __name__ == "__main__":
    clips(*sys.argv[1:4], int(sys.argv[4]), sys.argv[5:] == ["steps"])
