import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname } from "node:path";

const mime: Record<string, string> = {
  ".css": "text/css",
  ".js": "text/javascript",
  ".html": "text/html",
};
export function server() {
  return createServer(async (req, res) => {
    try {
      const path = new URL(req.url ?? "/", "http://localhost").pathname;
      if (path === "/health") {
        res.writeHead(200, { "content-type": "application/json" }).end('{"ok":true}');
        return;
      }
      const file = path === "/" ? "index.html" : path.slice(1);
      if (!/^(index\.html|assets\/[\w.-]+\.(js|css))$/.test(file)) {
        res.writeHead(404).end();
        return;
      }
      const data = await readFile(new URL(`../dist/${file}`, import.meta.url));
      res.writeHead(200, { "content-type": `${mime[extname(file)]}; charset=utf-8` }).end(data);
    } catch {
      res.writeHead(404).end();
    }
  });
}
if (import.meta.main)
  server().listen(Number(process.env.PORT ?? 3000), process.env.HOST ?? "127.0.0.1");
