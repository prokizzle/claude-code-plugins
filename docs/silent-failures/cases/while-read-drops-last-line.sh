setup() { printf 'a\nb' > list; }
bad() { while read -r x; do echo "$x"; done < list; }
good() { while read -r x || [ -n "$x" ]; do echo "$x"; done < list; }
