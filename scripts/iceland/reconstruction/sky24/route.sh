set -eu
folder=$1
src=$2
mkdir -p "$folder"
if ! test -e routes.json; then cp "$(dirname "$0")/routes.json" ./; fi
export EXTRA="$PWD/routes.json" WIDTH=960 SECONDS_PER=3
node "$R/scripts/iceland/survey.cjs" "$src" "$folder" motion "$(python -c 'import json;print(",".join(json.load(open("routes.json"))))')" >"$folder/log"
