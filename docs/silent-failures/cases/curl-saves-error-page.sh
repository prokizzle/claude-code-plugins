NEEDS="curl python3"
GOOD_RC=22
# TCPServer and not HTTPServer, which looks up the host name when it starts and can take seconds on macOS.
setup() {
  python3 -c 'import http.server, socketserver
class H(http.server.BaseHTTPRequestHandler):
  def do_GET(s): s.send_response(404); s.end_headers(); s.wfile.write(b"Not Found")
  def log_message(s,*a): pass
h=socketserver.TCPServer(("127.0.0.1",0),H); h.timeout=10; print(h.server_address[1],flush=True); h.handle_request()' > port &
  for _ in $(seq 200); do [ -s port ] && return; sleep 0.05; done
  echo "the test server did not start"
  return 1
}
bad() { curl -s --max-time 5 -o data.json "http://127.0.0.1:$(cat port)/x" && echo saved; }
good() { curl -sf --max-time 5 -o data.json "http://127.0.0.1:$(cat port)/x" && echo saved; }
