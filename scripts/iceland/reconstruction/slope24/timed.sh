set -eu
id=$1
src=$2
mkdir -p "test$id" "orbit$id"
export NODE_PATH="$R/node_modules"
EXTRA="$PWD/times.json" WIDTH=896 node times.cjs "$src" "test$id" still "$(python -c 'import json;print(",".join(json.load(open("times.json"))))')" >"test$id/log"
EXTRA="$PWD/path24.json" WIDTH=960 SECONDS_PER=3 node "$R/scripts/iceland/survey.cjs" "$src" "orbit$id" motion "$(python -c 'import json;print(",".join(json.load(open("path24.json"))))')" >"orbit$id/log"
