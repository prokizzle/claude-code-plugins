RUN_IN=zsh
bad() { files="a.ts b.ts"; for f in $files; do echo "[$f]"; done; }
good() { files="a.ts b.ts"; for f in ${=files}; do echo "[$f]"; done; }
