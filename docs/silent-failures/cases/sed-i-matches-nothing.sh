GOOD_RC=1
setup() { echo 'port = 80' > conf; }
bad() { sed -i.bak 's/port=80/port=81/' conf && echo updated; }
good() { grep -q 'port=80' conf && sed -i.bak 's/port=80/port=81/' conf && echo updated; }
