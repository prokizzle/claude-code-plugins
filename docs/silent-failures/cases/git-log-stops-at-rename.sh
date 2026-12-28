NEEDS=git
setup() { git init -q -b main . && git config user.email a@b.c && git config user.name n && echo 1 > f && git add . && git commit -qm 1; git mv f f2; git commit -qm rename; }
bad() { git log --format=%s -- f2; }
good() { git log --follow --format=%s -- f2; }
