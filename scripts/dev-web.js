const { spawn } = require("child_process");
const http = require("http");
const path = require("path");

const PORT = 5000;
const DIST_DIR = path.resolve(process.cwd(), "dist");

// Step 1: Build static web bundle via `npm run export` (which triggers postexport shim injection)
console.log("[dev-web] Running npm run export...");
const expo = spawn("npm", ["run", "export"], {
  cwd: process.cwd(),
  stdio: ["ignore", "pipe", "pipe"],
  shell: true,
});

let expoOutput = "";
expo.stdout.on("data", (d) => {
  expoOutput += d.toString();
  process.stdout.write(d);
});
expo.stderr.on("data", (d) => {
  expoOutput += d.toString();
  process.stderr.write(d);
});

expo.on("close", (code) => {
  if (code !== 0) {
    console.error(`[dev-web] expo export exited with code ${code}`);
    process.exit(code);
  }

  // Step 2: Serve dist/
  console.log(`[dev-web] Serving dist/ at http://localhost:${PORT}/`);

  const server = http.createServer((req, res) => {
    const fs = require("fs");
    const urlPath = req.url === "/" ? "/index.html" : req.url;
    const filePath = path.join(DIST_DIR, urlPath);

    fs.stat(filePath, (err, stat) => {
      if (err || !stat.isFile()) {
        res.writeHead(404, { "Content-Type": "text/plain" });
        res.end("404 Not Found");
        return;
      }

      const ext = path.extname(filePath).toLowerCase();
      const contentType =
        {
          ".html": "text/html",
          ".js": "application/javascript",
          ".css": "text/css",
          ".json": "application/json",
          ".png": "image/png",
          ".jpg": "image/jpeg",
          ".jpeg": "image/jpeg",
          ".gif": "image/gif",
          ".webp": "image/webp",
          ".db": "application/octet-stream",
          ".ttf": "font/ttf",
          ".otf": "font/otf",
          ".woff": "font/woff",
          ".woff2": "font/woff2",
        }[ext] || "application/octet-stream";

      res.writeHead(200, {
        "Content-Type": contentType,
        "Cache-Control": "no-cache",
      });
      fs.createReadStream(filePath).pipe(res);
    });
  });

  server.listen(PORT, () => {
    console.log(`[dev-web] Ready: http://localhost:${PORT}/`);
  });
});
