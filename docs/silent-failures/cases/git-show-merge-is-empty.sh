NEEDS=git
setup() { git init -q -b main . && git config user.email a@b.c && git config user.name n && echo 1 > f && git add . && git commit -qm 1; git switch -qc t; echo 2 > g; git add .; git commit -qm 2; git switch -q main; echo 3 > h; git add .; git commit -qm 3; git merge -q --no-edit t; }
bad() { git show --name-only --format= HEAD; }
good() { git show --name-only --format= -m --first-parent HEAD; }
