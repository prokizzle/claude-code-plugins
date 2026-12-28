NEEDS=jq
GOOD_RC=1
bad() { id=$(echo '{"ID":7}' | jq -r .id); [ -n "$id" ] && echo "id is $id"; }
good() { id=$(echo '{"ID":7}' | jq -er .id) && echo "id is $id"; }
