set -eu
check() {
  node summary.ts "$1" > dist/node.txt
  PATH=/dev/null ./dist/summary "$1" > dist/native.txt
  printf '%s\n' "$2" > dist/expected.txt
  cmp dist/expected.txt dist/node.txt
  cmp dist/node.txt dist/native.txt
  cat dist/native.txt
}
check tasks.json 'Tasks: 3, total: 1m 5s'
echo '[]' > dist/empty.json
check dist/empty.json 'Tasks: 0, total: 0ms'
echo '[{"ms":250}]' > dist/short.json
check dist/short.json 'Tasks: 1, total: 250ms'
