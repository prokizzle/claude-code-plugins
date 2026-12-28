NEEDS=npx
GOOD_RC=1
setup() {
  mkdir app; echo 'const n: number = "x";' > app/a.ts
  echo '{"files":[],"references":[{"path":"app"}]}' > tsconfig.json
  echo '{"compilerOptions":{"composite":true},"include":["*.ts"]}' > app/tsconfig.json
  npx -y -p typescript@5 tsc --version
}
bad() { npx -y -p typescript@5 tsc --noEmit && echo clean; }
good() { npx -y -p typescript@5 tsc -b && echo clean; }
