NEEDS=sqlite3
setup() { sqlite3 app.db 'create table t(x)'; }
bad() { sqlite3 ap.db .tables; }
good() { sqlite3 app.db .tables; }
