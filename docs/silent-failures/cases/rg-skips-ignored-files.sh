NEEDS="rg git"
BAD_RC=1
setup() { git init -q .; echo gen/ > .gitignore; mkdir gen; echo needle > gen/f; }
bad() { rg -l needle .; }
good() { rg -l --no-ignore needle .; }
