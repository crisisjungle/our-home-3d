"""Package only the standard offline house, the two Iceland launchers and credits."""
import hashlib
import json
import os
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

repo = Path(__file__).resolve().parents[2]
workspace = Path(os.environ["CAPTURE_ROOT"]).resolve()
book = "教会山·素材索引.html"
manual = (repo / "先读我.md").read_text().split("## 冰岛看极光\n", 1)[1]
manual = manual.split("## 开着飞屋去旅行", 1)[0].strip().replace(
    "详见[来源与还原范围](docs/modules/iceland.md)。",
    "素材出处和使用方式见[教会山·素材索引](教会山·素材索引.html)，署名见 THIRD-PARTY.txt。"
)
intro = """# 冰岛 · 落地漫步

把整个压缩包解压到同一个文件夹。用电脑上的 Chrome 打开「冰岛·落地漫步.html」。在家看极光、手动飞行和徒步可离线使用。素材索引中的外部原作链接需要联网。其他旅行目的地的附加网页不在这个包里。

"""
names = ["我们的家.html", "冰岛·落地漫步.html", "冰岛·从家出发.html", "THIRD-PARTY.txt"]
files = {name: (repo / name).read_bytes() for name in names}
files["开始游戏.md"] = (intro + manual + "\n").encode()
files[book] = (workspace / "watch" / book).read_bytes()
for name, body in files.items():
    for marker in ("私享版", "__PRIVATE_VIEW__", "/Users/", "/tmp/ai-runs/", "file:///", "docs/modules/iceland.md"):
        if marker.encode() in body:
            raise ValueError(f"Unexpected marker in {name}: {marker}")
for name, target in zip(names[1:3], ("#iceland-walk", "#iceland")):
    if ("./我们的家.html" + target + '"').encode() not in files[name]:
        raise ValueError(f"Wrong entry point in {name}")


def digest(data):
    return hashlib.sha256(data).hexdigest()


out = workspace / "delivery" / "冰岛落地漫步.zip"
out.parent.mkdir(parents=True, exist_ok=True)
# Use the allowlist above for both writes and validation. Never walk the build directory.
with ZipFile(out, "w") as z:
    for name, data in files.items():
        info = ZipInfo(name)
        info.external_attr = 0o100644 << 16
        z.writestr(info, data, compress_type=ZIP_DEFLATED, compresslevel=6)
with ZipFile(out) as z:
    if z.namelist() != list(files) or any(z.read(name) != body for name, body in files.items()):
        raise ValueError("Offline build differs from the requested files")
summary = {"name": out.name, "bytes": out.stat().st_size, "sha256": digest(out.read_bytes()),
           "files": {name: digest(body) for name, body in files.items()}}
out.with_suffix(".json").write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n")
print(out.name, summary["bytes"], summary["sha256"], summary["files"]["我们的家.html"])
