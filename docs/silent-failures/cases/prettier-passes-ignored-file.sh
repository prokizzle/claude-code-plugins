NEEDS=npx
GOOD_RC=1
setup() { echo 'a.js' > .prettierignore; echo 'let  a=1' > a.js; npx -y prettier@3 --version; }
bad() { npx -y prettier@3 --check a.js; }
good() { npx -y prettier@3 --ignore-path /dev/null --check a.js 2>/dev/null; }
