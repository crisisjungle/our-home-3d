"""Sample the same ground and OSM anchors as the renderer."""

import json

from geo import ROOT, Ground

ground = Ground(True)
map_data = json.loads((ROOT / "web/iceland/map.json").read_bytes())
