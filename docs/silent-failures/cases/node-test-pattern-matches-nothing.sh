NEEDS=node
GOOD_RC=1
setup() { echo 'require("node:test")("adds", () => {})' > a.test.js; }
bad() { node --test --test-name-pattern=subtracts >/dev/null && echo passed; }
good() { node --test --test-reporter=tap --test-name-pattern=subtracts | command grep -q '^ *# Subtest: .*subtracts' && echo passed; }
