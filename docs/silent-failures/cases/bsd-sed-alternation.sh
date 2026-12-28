ONLY_ON=Darwin
bad() { echo 'foo bar' | sed 's/foo\|bar/X/g'; }
good() { echo 'foo bar' | sed -E 's/foo|bar/X/g'; }
