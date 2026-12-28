NEEDS=gh
bad() { gh api repos/cli/cli/labels --jq length; }
good() { gh api --paginate repos/cli/cli/labels --jq '.[].id' | wc -l; }
