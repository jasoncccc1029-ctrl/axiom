import fs from "node:fs";
import path from "node:path";

const folders = JSON.parse(fs.readFileSync(path.join("src", "lib", "mock-folders.json"), "utf8"));
const target = path.join("src", "lib", "mock-files.json");
const previous = fs.existsSync(target) ? JSON.parse(fs.readFileSync(target, "utf8")) : {};
const MAX_DEPTH = 3;
const MIME_EXT = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/zip": "zip",
  "application/x-zip-compressed": "zip",
};

function decode(text) {
  return text
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&")
    .trim();
}

function parse(html) {
  const entries = [];
  for (const chunk of html.split('id="entry-').slice(1)) {
    const id = chunk.slice(0, chunk.indexOf('"'));
    const title = chunk.match(/<div class="flip-entry-title">([^<]*)<\/div>/);
    const href = chunk.match(/href="([^"]+)"/)?.[1] ?? "";
    if (!id || !title) continue;
    const name = decode(title[1]);
    if (href.includes("/drive/folders/")) {
      entries.push({ id, name, ext: "folder" });
      continue;
    }
    const fromName = name.match(/\.([a-z0-9]{2,5})$/i)?.[1].toLowerCase();
    const mime = chunk.match(/\/type\/([^"]+)"/)?.[1] ?? "";
    entries.push({ id, name, ext: fromName || MIME_EXT[mime] || "" });
  }
  return entries;
}

async function list(id) {
  const url = `https://drive.google.com/embeddedfolderview?id=${id}`;
  const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return parse(await res.text());
}

// Subfolders are flattened into their files. A subfolder that cannot be
// expanded stays as a "folder" entry, which the page opens in Drive.
async function collect(id, group = "", depth = 0) {
  const files = [];
  for (const entry of await list(id)) {
    const tagged = group ? { ...entry, group } : entry;
    if (entry.ext !== "folder" || depth >= MAX_DEPTH) {
      files.push(tagged);
      continue;
    }
    const label = group ? `${group} / ${entry.name}` : entry.name;
    let inner = [];
    try {
      inner = await collect(entry.id, label, depth + 1);
    } catch (err) {
      console.log(`  ${label}\tERR\t${err.message}`);
    }
    if (inner.length) files.push(...inner);
    else files.push(tagged);
  }
  return files;
}

const out = {};
for (const folder of folders) {
  try {
    const files = await collect(folder.id);
    if (!files.length && previous[folder.id]?.length) throw new Error("empty listing");
    out[folder.id] = files;
    console.log(`${folder.name}\t${files.length}`);
  } catch (err) {
    out[folder.id] = previous[folder.id] ?? [];
    console.log(`${folder.name}\tERR\t${err.message}\tkept previous listing`);
  }
}

fs.writeFileSync(target, JSON.stringify(out, null, 1));
console.log(`wrote ${Object.keys(out).length} folders`);
