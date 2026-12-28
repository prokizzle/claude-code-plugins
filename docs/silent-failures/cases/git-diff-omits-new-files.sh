NEEDS=git
setup() { git init -q -b main . && git config user.email a@b.c && git config user.name n && echo 1 > f && git add . && git commit -qm 1; echo new > g; }
bad() { git diff --stat; }
good() { git add -N . ; git diff --stat; }
