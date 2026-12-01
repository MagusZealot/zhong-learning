const fs = require("fs");
const path = require("path");

const distDir = path.resolve(process.cwd(), "dist");
const indexHtml = path.join(distDir, "index.html");

if (!fs.existsSync(indexHtml)) {
  console.error(`[inject-require-shim] ${indexHtml} not found, skipping`);
  process.exit(0);
}

let html = fs.readFileSync(indexHtml, "utf8");

// Idempotent: skip if shim already present
if (html.includes("window.require = function")) {
  console.log("[inject-require-shim] shim already present, skipping");
  process.exit(0);
}

const shim =
  `<script>
  // Shim global ` +
  "`" +
  `require` +
  "`" +
  ` for raw polyfill code that references @babel/runtime helpers
  // outside of Metro's module system (Windows path filter excludes console.js incorrectly).
  if (typeof require === 'undefined') {
    window.require = function (m) {
      if (m && String(m).indexOf('@babel/runtime/helpers/') === 0) {
        return function () {};
      }
      return null;
    };
  }
</script>`;

// Insert the shim right before the app bundle script tag
const bundleMarker = '<script src="/_expo/static/js/web/';
const idx = html.indexOf(bundleMarker);
if (idx === -1) {
  console.error(
    "[inject-require-shim] could not find app bundle script tag in index.html"
  );
  process.exit(1);
}

html = html.slice(0, idx) + shim + "\n" + html.slice(idx);

fs.writeFileSync(indexHtml, html);
console.log("[inject-require-shim] shim injected into dist/index.html");
