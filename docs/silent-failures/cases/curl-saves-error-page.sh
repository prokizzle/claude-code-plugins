NEEDS="curl python3"
GOOD_RC=22
serve() {
  python3 -c 'import http.server
class H(http.server.BaseHTTPRequestHandler):
  def do_GET(s): s.send_response(404); s.end_headers(); s.wfile.write(b"Not Found")
  def log_message(s,*a): pass
h=http.server.HTTPServer(("127.0.0.1",0),H); h.timeout=10; print(h.server_port,flush=True); h.handle_request()' > port &
  for _ in $(seq 100); do [ -s port ] && break; sleep 0.05; done
}
bad() { serve; curl -s --max-time 5 -o data.json "http://127.0.0.1:$(cat port)/x" && echo saved; }
good() { serve; curl -sf --max-time 5 -o data.json "http://127.0.0.1:$(cat port)/x" && echo saved; }
