const fs = require("fs");
const path = require("path");

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

const source =
  "https://fonts.googleapis.com/css2?family=Unbounded:wght@300..700&family=Manrope:wght@300..800&family=Cormorant+Garamond:ital,wght@1,300..700&family=JetBrains+Mono:wght@400&display=swap";

const outDir = path.join(__dirname, "..", "fonts");

(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const res = await fetch(source, { headers: { "User-Agent": UA } });
  if (!res.ok) throw new Error("Google Fonts responded " + res.status);
  const css = await res.text();
  fs.writeFileSync(path.join(outDir, "_google.css"), css);

  const chunks = css.split(/\/\*\s*([a-z-]+)\s*\*\//);
  const faces = [];
  const downloads = new Map();

  for (let i = 1; i < chunks.length; i += 2) {
    const subset = chunks[i];
    const block = chunks[i + 1];
    if (subset !== "cyrillic" && subset !== "latin") continue;

    const family = (block.match(/font-family:\s*'([^']+)'/) || [])[1];
    const style = (block.match(/font-style:\s*([a-z]+)/) || [])[1] || "normal";
    const weight = (block.match(/font-weight:\s*([0-9. ]+);/) || [])[1] || "400";
    const url = (block.match(/url\((https:[^)]+\.woff2)\)/) || [])[1];
    const unicodeRange = (block.match(/unicode-range:\s*([^;]+);/) || [])[1];
    if (!family || !url) continue;

    const slug = (family + "-" + style + "-" + weight.trim().replace(/\s+/g, "_"))
      .replace(/[^a-zA-Z0-9_-]/g, "")
      .toLowerCase();
    const file = `${slug}-${subset}.woff2`;
    downloads.set(url, file);

    faces.push({ family, style, weight: weight.trim(), unicodeRange, file });
  }

  for (const [url, file] of downloads) {
    const r = await fetch(url);
    if (!r.ok) throw new Error("Font download failed: " + url);
    const buf = Buffer.from(await r.arrayBuffer());
    fs.writeFileSync(path.join(outDir, file), buf);
    console.log("saved", file, buf.length, "bytes");
  }

  const out = faces
    .map(
      (f) => `@font-face {
  font-family: "${f.family}";
  font-style: ${f.style};
  font-weight: ${f.weight};
  font-display: swap;
  src: url("./${f.file}") format("woff2");
${f.unicodeRange ? `  unicode-range: ${f.unicodeRange};\n` : ""}}`
    )
    .join("\n\n");

  fs.writeFileSync(path.join(outDir, "fonts.css"), out);
  fs.unlinkSync(path.join(outDir, "_google.css"));
  console.log("faces:", faces.length);
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
