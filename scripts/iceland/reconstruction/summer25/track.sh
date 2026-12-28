set -eu
html=$1
export NODE_PATH="$R/node_modules"
for k in low sun; do
   file="route-$k.json"
   EXTRA="$PWD/$file" WIDTH=960 SECONDS_PER=3 node "$R/scripts/iceland/survey.cjs" "$html" "orbit-$k" motion "$(python -c 'import sys,json;print(",".join(json.load(open(sys.argv[1]))))' "$file")" >"orbit-$k.log"
done
