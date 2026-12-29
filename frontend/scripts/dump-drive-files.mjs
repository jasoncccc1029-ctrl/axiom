import fs from "node:fs";
import path from "node:path";

const folders = JSON.parse(fs.readFileSync(path.join("src", "lib", "mock-folders.json"), "utf8"));

function parse(html) {
  const files = [];
  const re = /id="entry-([^"]+)"[\s\S]*?<div class="flip-entry-title">([^<]*)<\/div>/g;
  let match;
  while ((match = re.exec(html))) {
    const id = match[1];
    const name = match[2].replaceAll("&amp;", "&").trim();
    const ext = (name.split(".").pop() || "").toLowerCase();
    files.push({ id, name, ext });
  }
  return files;
}

const out = {};
for (const folder of folders) {
  const url = `https://drive.google.com/embeddedfolderview?id=${folder.id}`;
  try {
    const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
    const html = await res.text();
    const files = parse(html);
    out[folder.id] = files;
    console.log(`${folder.name}\t${files.length}\t${res.status}`);
  } catch (err) {
    out[folder.id] = [];
    console.log(`${folder.name}\tERR\t${err.message}`);
  }
}

fs.writeFileSync(path.join("src", "lib", "mock-files.json"), JSON.stringify(out, null, 1));
console.log(`wrote ${Object.keys(out).length} folders`);
