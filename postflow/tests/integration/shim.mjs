// Emulates Supabase's gateway: strips /rest/v1 and forwards to a local PostgREST. Test-only.
import http from "node:http";
const [,, listen = "3002", target = "3001"] = process.argv;
http.createServer((req, res) => {
  const p = http.request({ host: "127.0.0.1", port: target, method: req.method, path: req.url.replace(/^\/rest\/v1/, ""), headers: req.headers }, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
  p.on("error", () => { res.writeHead(502); res.end(); }); req.pipe(p);
}).listen(listen, "127.0.0.1");
