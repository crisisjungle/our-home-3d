#!/bin/sh
# Rebuild the measured Cihelná layers in a temporary Prague survey directory.
# Requires the inputs described in sources.md. Network use only with --fetch.
set -eu
here=$(CDPATH='' cd "$(dirname "$0")" && pwd)
root=$(CDPATH='' cd "$here/../../../.." && pwd)
case "$PWD/" in
  "$root/"*) echo 'Run in an external survey directory.' >&2; exit 2 ;;
esac
out=${1:?Supply an output directory separate from the city sources}
mkdir -p "$out"
out=$(CDPATH='' cd "$out" && pwd)
case "$out/" in
  "$root/"*) echo 'Build outside the repository before reviewing the changes.' >&2; exit 2 ;;
esac
export PYTHONPATH="$here/..:${PYTHONPATH:-}"
python_bin=${PYTHON:-python3}
run_measurement() {
  module="$1"
  shift
  printf '\n%s\n' "$module" >&2
  "$python_bin" "$here/$module.py" "$@"
}
if [ "${2:-}" = --fetch ]; then
  run_measurement plates fetch
  run_measurement arsenal fetch
fi
for strip in Bank Park; do
  for file in "ipr$strip.png" "ipr$strip.json" "height$strip.npz" cache.sqlite; do
    [ -s "$file" ] || { echo "Missing $file. Use --fetch to prepare the inputs." >&2; exit 2; }
  done
done
dest="$out/prague/cihelna"
mkdir -p "$dest" "$out/people"
run_measurement plates check
run_measurement plates pack "$dest"
run_measurement heights "$dest/heights.json"
run_measurement ribs "$dest/ribs.json"
run_measurement terrace "$dest/arches.json"
run_measurement flags "$dest/flags.webp"
run_measurement museum "$dest/courtViews.json"
run_measurement setts "$dest/setts.webp"
run_measurement court_heights "$dest/east.json"
run_measurement fronts "$dest/storeViews.json"
run_measurement street_camera "$dest/streetViews.json"
run_measurement crown "$dest/crown.json"
run_measurement north_roof "$dest/north.json"
run_measurement corner "$dest/corner.json"
run_measurement passage "$dest/lane.json"
run_measurement road "$dest/setts-road.webp"
run_measurement swan "$dest/swan.json"
run_measurement eagle "$dest/eagle.json"
run_measurement arsenal "$dest"
run_measurement arsenal "$dest" --atlas
for item in park_field park_camera river_steps foreshore park_canopy promenade park_setts; do
  run_measurement "$item" "$dest"
done
run_measurement traces "$dest/traces.json"
run_measurement river_people "$out/people"
