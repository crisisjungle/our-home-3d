# Tomášská 24/8, 25/6 and 26/4

From U Schnellů, follow the east side of Tomášská for 48.17 m. The south
reference is the shared corner (−472.519, −247.662). The 20.66 m front
of U Zlatého jelena uses OPL 1000262664925. The next 27.51 m follow
1000424566332 and 1000424566337. Positive depth points towards the street
in both local frames. Both house numbers and the shared arch occur in V33.

## Evidence and limits

- The ZPS line is the footprint. Openings, profile depths and the centre
  projection are estimated from the photographs and 2023 mesh. They are not
  a measured architectural section. The old street wall and a triangle
  crossing the middle dormer were retired at 26/4. Two overlapping internal
  walls reached the new windows at 24/8 and 25/6. Their ten retired triangles
  include the four street triangles. Both original roofs are retained.
- D0 sets the contours of the kneeling saint, stag, antlers and foliage.
  D8, D9, D15 and V47 give supporting views. V51 shows the carving above.
  The attribution is uncertain. The depths and hidden sides are approximate.
  Three unnamed busts at the top of the curved central gable use the visible
  silhouettes in D3, D6 and V22. No names or insignia were assigned.
- The western slope north of 26/4 has seven shallow dormers in the 2023
  IPR surface. The four northern caps and part of the fifth are visible
  in V44. The seven rounded tile ends per cap are clearest on the second
  and third. The 2023 survey puts their front heights near 26.4 m in
  project coordinates. Individual cap overhangs are estimates.
- V44 and V45 show the same red traffic disk. The pole uses the projected
  contact near (398,1200) at 960 px width, checked against the local terrain.
  V22 resolves the southern menu and black grille. The middle shop at 25/6
  is obscured in the IPR section. Omitted signage and inferred moulding
  profiles there require a better ground photograph.
- D4 and V44 show light mosaic rectangles with dark borders. The 22 former
  pale triangles cover 20.773 m². Their replacement follows the original
  ground triangles. The combined overlay has 122.076 m² of mosaic and
  8.294 m² of kerb. Materials are shared with the local St Thomas approach.
  Individual stones, paving joints and the kerb radius are approximate.
- See [credits](../../../../web/europe/prague/mala/tomasskaNorth/CREDITS.txt)
  for image rights, survey sources and the building record. The sources span
  several years. Cars and people in the reference photographs do not form
  part of this architectural mesh.

## Control projections

All measurements use uncropped photographs at 960 px width. Values are
residuals on manually identified points. They do not measure every rendered
pixel. The D6 maximum is at the cornice break above the two grilles. S4 uses the existing
hotel camera and is excluded from the fitting residual.

| Photo | Controls | RMS px | Maximum px | Role |
| --- | ---: | ---: | ---: | --- |
| D3 | 65 | 4.399 | 10.655 | South oblique |
| D4 | 16 | 2.699 | 4.862 | Close view of both portals |
| D6 | 60 | 4.993 | 26.232 | Wide southern view |
| V22 | 61 | 4.203 | 11.898 | Reverse direction |
| S4 | 23 | 6.384 | 9.949 | Fixed U Schnellů camera |
| V44 | 40 | 5.036 | 15.333 | First six axes of 24/8 |

Nine additional bust tips across D3, D6 and V22 determine three roof
positions after camera registration. They give a 3.705 px RMS residual
and a 4.759 px maximum for the rounded coordinates used by the mesh.

The documentary cameras preserve the photographic perspective, including
where the old coarse opposite wall or a lamp partly intersects a camera.
Separate walk-in views use the current ground and leave the opposite wall
clear. The older S4 reference sits under the opposite arcade, whose
separate walking logic takes account of the overhead gallery. Use the
fixed photographic pose for S4 in this check. D3 and V44 use a 3.25 m near plane for the documentary view.

## Reproduction

Use the Prague environment with NumPy, SciPy, OpenCV, Pillow and Shapely.
`WORK` denotes a dated temporary asset directory outside the checkout.
Place the reference files at the paths in `origins.json` under it. Keep
the two Praha 1 GeoPackages alongside the other Prague sources.

```sh
src="$PWD/scripts/europe/prague/tomasskaNorth"
mkdir -p "$WORK/check-north"
python "$src/registration.py" --output "$WORK/check-north/views.json"
python "$src/north.py" --output "$WORK/check-north/north_views.json"
python "$src/atlas.py" "$WORK" "$WORK/check-north"
(cd "$WORK/prague" && python "$src/pavement.py" --out "$WORK/check-north/paving.bin")
node "$src/check.cjs"
MLDIR="$WORK/check-north/images" node "$src/review.cjs"
```

The geometry regression checks 59 rays through the street and upper openings,
379 pavement samples, seven roof allowances, three sculpture heights, the
no-entry post, face owners, index bounds, triangle area and photo UV bounds.
The module contributes 41,247 triangles and 50,836 vertices in six shared
material batches. The main Malá Strana light bake must follow geometry changes.

