setup() { mkdir src dst; echo new > src/f; echo old > dst/f; }
bad() { cp -R src dst; cat dst/f; }
good() { cp -R src/. dst; cat dst/f; }
