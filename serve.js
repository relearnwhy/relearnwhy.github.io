// Dev only: serves this folder on http://127.0.0.1:<port>, with byte ranges so the video can seek. Usage: node serve.js 8765
const http = require("http"), fs = require("fs"), path = require("path");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".mp4": "video/mp4" };
http.createServer((req, res) => {
  const file = path.join(__dirname, path.normalize(decodeURIComponent(req.url.split("?")[0])).replace(/^(\.\.[/\\])+/, ""));
  const target = fs.existsSync(file) && fs.statSync(file).isDirectory() ? path.join(file, "index.html") : file;
  if (!target.startsWith(__dirname) || !fs.existsSync(target)) { res.writeHead(404); return res.end("not found"); }
  const size = fs.statSync(target).size, head = { "Content-Type": TYPES[path.extname(target)] || "application/octet-stream", "Accept-Ranges": "bytes", "Cache-Control": "no-store" };
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || "");
  if (!m) { res.writeHead(200, { ...head, "Content-Length": size }); return fs.createReadStream(target).pipe(res); }
  const start = m[1] ? +m[1] : size - +m[2], end = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
  res.writeHead(206, { ...head, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": end - start + 1 });
  fs.createReadStream(target, { start, end }).pipe(res);
}).listen(+process.argv[2] || 8765, "127.0.0.1");
