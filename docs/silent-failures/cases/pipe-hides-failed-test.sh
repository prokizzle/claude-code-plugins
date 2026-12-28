GOOD_RC=1
suite() { echo '1 failed'; return 1; }
bad() { suite | tail -1 >/dev/null && echo pushed; }
good() { set -o pipefail; suite | tail -1 >/dev/null && echo pushed; }
