"""Record the original addresses, files and hashes used for the V21 study.
This script performs no downloads. Inputs live next to the other survey files.
"""

import json
from hashlib import sha256

from frames import credit
from measure import HERE, WORK, image, source, write


def record():
    links = {
        7: "thumb/d/da/Milano%2C_Duomo%2CVetrate_absidali_del_Vecchio_Testamento%2C_XIX_secolo_10.JPG/960px-Milano%2C_Duomo%2CVetrate_absidali_del_Vecchio_Testamento%2C_XIX_secolo_10.JPG",
        39: "7/75/Interior_of_the_Duomo_%2833%29.jpg",
        40: "a/a1/Interior_of_the_Duomo_%2834%29.jpg",
        64: "9/9b/Milano_Cattedrale_di_Santa_Maria_Nascente_Innen_Chorfenster_4.jpg",
        66: "8/8b/Milano_Cattedrale_di_Santa_Maria_Nascente_Innen_Chorfenster_6.jpg",
    }
    for i, address, w in [(54, "2/29/", 1920), (55, "f/fe/", 1280)]:
        filename = "Milano_Cattedrale_di_Santa_Maria_Nascente_Chorfenster_%s.jpg" % (i - 49)
        links[i] = "thumb/" + address + filename + "/" + str(w) + "px-" + filename
    pages = json.loads((HERE.parent / "sources.json").read_text())
    archive = {}
    for number in [64, 66, 40, 153, 7, 54, 55, 39]:
        filename = source(number)
        data = (WORK / filename).read_bytes()
        dims = image(filename).shape[:2][::-1]
        if number == 153:
            address = pages["da153"]["image"]
        else:
            path = links[number]
            host = "thumb" if path.startswith("thumb/") else "upload"
            address = "https://" + host + ".wikimedia.org/wikipedia/commons/" + path
        archive[number] = dict(
            **credit(number),
            file="milan/" + filename,
            size=list(dims),
            url=address,
            sha256=sha256(data).hexdigest(),
        )
    file = HERE / "sources.json"
    if file.exists():
        previous = json.loads(file.read_text())
        for number, data in archive.items():
            if previous[str(number)]["sha256"] != data["sha256"]:
                raise ValueError("Source changed on disk: " + data["file"])
    write("sources", archive)


if __name__ == "__main__":
    record()
