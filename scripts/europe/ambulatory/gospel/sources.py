"""Local provenance. Full JPEGs stay outside the repository."""

from hashlib import sha256
from urllib.parse import unquote

from baseline import HERE, WORK, image, read, source, write

originals = {
    3: (
        "Carlo Dell’Orto · 2013",
        "3.0",
        "7/77/Milano%2C_Duomo%2CVetrate_absidali_del_Nuovo_Testamento%2C_XIX_secolo_06.JPG",
    ),
    5: (
        "Carlo Dell’Orto · 2013",
        "3.0",
        "6/6d/Milano%2C_Duomo%2CVetrate_absidali_del_Nuovo_Testamento%2C_XIX_secolo_05.JPG",
    ),
    19: ("Spens03 · 2012", "3.0", "5/53/Duomo_In_S12.jpg"),
    29: ("Darafsh · 2016", "3.0", "b/be/Interior_of_the_Duomo_%2819%29.jpg"),
    32: ("Darafsh · 2016", "3.0", "f/f5/Interior_of_the_Duomo_%2823%29.jpg"),
    51: ("Zairon · 2018", "4.0", "a/a7/Milano_Cattedrale_di_Santa_Maria_Nascente_Chorfenster_2.jpg"),
    65: ("Zairon · 2018", "4.0", "2/2b/Milano_Cattedrale_di_Santa_Maria_Nascente_Innen_Chorfenster_5.jpg"),
}


def credit(i):
    author, licence, where = originals[i]
    return {
        "author": author,
        "license": "CC BY-SA " + licence,
        "page": "https://commons.wikimedia.org/wiki/File:" + unquote(where.split("/")[-1]),
    }


def verify():
    entries = {}
    for code, (_, _, path) in originals.items():
        name = source(code)
        data = (WORK / name).read_bytes()
        assert data[:2] == b"\xff\xd8" and data[-2:] == b"\xff\xd9"
        record = {
            **credit(code),
            "file": "milan/" + name,
            "size": list(image(name).shape[:2][::-1]),
            "url": "https://upload.wikimedia.org/wikipedia/commons/" + path,
            "sha256": sha256(data).hexdigest(),
        }
        if (HERE / "sources.json").exists():
            assert read("sources")[str(code)]["sha256"] == record["sha256"], name
        entries[code] = record
        print(name, record["size"], record["sha256"])
    write("sources", entries)


if __name__ == "__main__":
    verify()
