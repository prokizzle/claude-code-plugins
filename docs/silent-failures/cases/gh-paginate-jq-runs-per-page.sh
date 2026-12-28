NEEDS=gh
bad() { gh api --paginate repos/cli/cli/contributors --jq length; }
good() { gh api --paginate repos/cli/cli/contributors --jq '.[].id' | wc -l; }
