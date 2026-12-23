#!/bin/sh
# Double-click on macOS, or run with sh on Linux. No server or packages.
set -eu
cd "$(dirname "$0")"
export LC_ALL=C
test -f gift.txt && test -f index.html || { echo "Extract gift.txt and index.html first."; exit 1; }
grep -q 'file:gift.txt' index.html || { echo "Missing gift marker in index.html"; exit 1; }
iconv -f UTF-8 -t UTF-8 gift.txt >/dev/null
base64 <gift.txt | tr -d '\r\n' | awk '
  NR == FNR && FILENAME == "-" { payload = $0; next }
  { sub(/file:gift[.]txt/, payload); print }
' - index.html > Christmas.html
if [ "${1:-}" != "--no-open" ]; then
  case "$(uname)" in
    Darwin) open ./Christmas.html ;;
    Linux) xdg-open ./Christmas.html ;;
  esac
fi
