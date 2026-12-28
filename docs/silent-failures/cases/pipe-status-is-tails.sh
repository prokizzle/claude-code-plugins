suite() { echo '1 failed'; return 1; }
bad() { suite | tail -1; echo "EXIT=$?"; }
good() { set -o pipefail; suite | tail -1; echo "EXIT=$?"; }
