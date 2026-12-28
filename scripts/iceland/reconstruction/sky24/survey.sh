set -eu
folder=$1
src=$2
mkdir -p "$folder"
if ! test -e views.json; then cp "$(dirname "$0")/views.json" ./; fi
export EXTRA="$PWD/views.json" WIDTH=1280
node "$R/scripts/iceland/survey.cjs" "$src" "$folder" still "$(python -c 'import json;print(",".join(json.load(open("views.json"))))')" >"$folder/log"
