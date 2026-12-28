NEEDS=gh
bad() { gh pr list -R cli/cli --state merged --json number --jq length; }
good() { gh pr list -R cli/cli --state merged --limit 40 --json number --jq length; }
