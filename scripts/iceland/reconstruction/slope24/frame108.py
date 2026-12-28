"""Reproject the local 1920px reference into the inspection lens without grading."""

import cv2
import numpy as np
from views24 import K, read, save

eye = read("joint108.json")["pose"]
f, k, dx, dy = eye[6:]
raw = cv2.imread(str(K / "refs/field13/preview/g108.jpg"))
assert raw.shape[:2] == (1280, 1920)
field = read("fieldposes.json")["summer108"]
P = np.diag([1.5, 1.5, 1.0]) @ np.array(field["P"])
field["P"] = P.tolist()
save("native108.json", field)
y, x = np.mgrid[:1080, :1920].astype("f") + 0.5
fx = f * 1.026
u = (x - (960.0 + dx * 1.026)) / fx
v = (y - (640.0 + dy - 24.0) * 1.026) / fx
d = 1.0 + k * (u * u + v * v)
buf = cv2.remap(
    raw,
    np.float32(u * d * f + 960.0 + dx - 0.5),
    np.float32(v * d * f + 640.0 + dy - 0.5),
    cv2.INTER_LANCZOS4,
)
assert cv2.imwrite("reference/native108.png", buf)
b = cv2.resize(buf, (1280, 720), interpolation=cv2.INTER_AREA)
m = cv2.imread("reference/summer108.jpg")
print("scaled agreement", np.round(np.percentile(cv2.absdiff(b, m), [50, 90, 95]), 1))
