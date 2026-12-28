import fs from "node:fs/promises";
import path from "node:path";
import { createReadStream } from "node:fs";
import { createHash } from "node:crypto";
import { query } from "./db.js";
import { requireAdmin } from "./auth.js";

export async function diskOf(dir) {
  try {
    const { blocks, bfree, bavail, bsize } = await fs.statfs(dir);
    if (!(blocks > 0 && bsize > 0)) return null;
    const total = blocks * bsize,
      free = Math.max(0, bavail * bsize),
      used = (blocks - bfree) * bsize;
    return {
      total,
      free,
      used,
      reserved: Math.max(0, total - free - used),
      percent: (100 * (total - free)) / total,
    };
  } catch {
    return null;
  }
}
const type = (n) =>
  /\.(jpg|jpeg|webp|png|gif|avif|svg)$/i.test(n)
    ? "image"
    : /\.(ogg|mp3|wav|m4a|aac)$/i.test(n)
      ? "audio"
      : "other";
const visible = (n) =>
  /^[a-z0-9_-][a-z0-9._-]*$/i.test(n) &&
  !/^(selfie|published|private)-/i.test(n) &&
  ["image", "audio"].includes(type(n));
const stamp = (s) => [s.dev, s.ino, s.size, s.mtimeMs, s.ctimeMs].join(":");
const empty = () => ({ files: 0, size: 0, last: 0 });
function add(o, s) {
  o.files++;
  o.size += s.size;
  o.last = Math.max(o.last, s.mtimeMs);
}
export async function inventory(upload, backup, mount) {
  const categories = Object.fromEntries(
    ["image", "audio", "backup", "variants", "private", "other"].map((k) => [
      k,
      empty(),
    ]),
  );
  const files = [],
    uploads = empty(),
    backups = empty();
  let incomplete = false;
  async function walk(dir, group) {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    for (const e of entries) {
      const p = path.join(dir, e.name);
      if (e.isSymbolicLink()) continue;
      try {
        if (e.isDirectory()) {
          const sub =
            p === upload
              ? "upload"
              : p === backup
                ? "backup"
                : dir === upload && e.name === ".v"
                  ? "variants"
                  : dir === upload && e.name === ".private"
                    ? "private"
                    : group;
          await walk(p, sub);
        } else if (e.isFile()) {
          const s = await fs.lstat(p);
          if (!s.isFile()) continue;
          const key = group === "upload" ? type(e.name) : group;
          add(categories[key], s);
          if (group === "backup") add(backups, s);
          if (group === "upload" && key !== "other") add(uploads, s);
          if (dir === upload && visible(e.name))
            files.push({
              name: e.name,
              kind: key,
              size: s.size,
              modified: s.mtimeMs,
              stamp: stamp(s),
              url: "/media/" + e.name,
            });
        }
      } catch (err) {
        if (err.code !== "ENOENT") incomplete = true;
      }
    }
  }
  if (
    mount &&
    mount !== "/" &&
    upload.startsWith(mount + "/") &&
    backup.startsWith(mount + "/")
  )
    await walk(mount, "other");
  else {
    await walk(upload, "upload");
    await walk(backup, "backup");
  }
  return { categories, uploads, backups, incomplete, files };
}
const hashes = new Map();
async function digest(dir, f) {
  const key = f.name + ":" + f.stamp;
  if (hashes.has(key)) return hashes.get(key);
  const h = createHash("sha256");
  for await (const buf of createReadStream(path.join(dir, f.name)))
    h.update(buf);
  const value = h.digest("hex");
  if (hashes.size >= 10000) hashes.clear();
  hashes.set(key, value);
  return value;
}
async function references(files) {
  const names = new Map(files.map((f) => [f.name.toLowerCase(), f]));
  const { rows } =
    await query(`SELECT entity AS source, data::text AS body FROM records
 UNION ALL SELECT 'Villa', doc::text FROM villa_production
 UNION ALL SELECT 'Experience 365', data::text FROM experience365
 UNION ALL SELECT 'Κρατήσεις', data::text FROM site23_records
 UNION ALL SELECT 'Notification', url FROM notifications WHERE url IS NOT NULL`);
  for (const { source, body } of rows) {
    for (const token of body.replace(/%2[eE]/g, ".").match(/[a-z0-9_.-]+/gi) ||
      []) {
      const f = names.get(token.toLowerCase());
      if (f) f.refs.add(source);
    }
  }
}
export function manager(app, upload, backup, mount, removeVariants = async () => {}) {
  let pending;
  async function summary() {
    const data = await (pending ??= inventory(upload, backup, mount).finally(
      () => {
        pending = null;
      },
    ));
    return {
      ...data,
      disk: await diskOf(upload),
      volume: !!mount && upload.startsWith(mount + "/"),
    };
  }
  const route = (method, suffix, fn) =>
    app[method](
      "/api/admin/storage" + suffix,
      requireAdmin,
      async (req, res) => {
        res.set("Cache-Control", "no-store");
        try {
          await fn(req, res);
        } catch (e) {
          console.error("[storage]", e.code || e.message);
          res
            .status(503)
            .json({ error: "Αδυναμία ελέγχου χώρου. Δοκίμασε ξανά." });
        }
      },
    );
  route("get", "", async (req, res) => {
    const { files, ...info } = await summary();
    res.json(info);
  });
  route("get", "/scan", async (req, res) => {
    const { files, incomplete } = await summary();
    if (incomplete)
      return res.status(503).json({ error: "Ελλιπής ανάγνωση δίσκου." });
    const list = files.map((f) => ({ ...f, refs: new Set() }));
    await references(list);
    const sizes = new Map(),
      groups = new Map();
    for (const f of list) sizes.set(f.size, (sizes.get(f.size) || 0) + 1);
    for (const f of list) {
      f.refs = [...f.refs];
      if (sizes.get(f.size) < 2) continue;
      const hash = await digest(upload, f);
      if (!groups.has(hash)) groups.set(hash, []);
      groups.get(hash).push(f);
    }
    let group = 0;
    for (const items of groups.values())
      if (items.length > 1) {
        group++;
        for (const f of items) f.group = group;
      }
    res.json({ files: list.sort((a, b) => b.size - a.size) });
  });
  route("post", "/remove", async (req, res) => {
    const { name, version, confirm } = req.body || {};
    if (typeof name !== "string" || !visible(name) || confirm !== name)
      return res.status(400).json({ error: "Απαιτείται επιβεβαίωση αρχείου." });
    const f = { name, refs: new Set() };
    await references([f]);
    if (f.refs.size)
      return res
        .status(409)
        .json({ error: "Το αρχείο έχει αναφορές. Η διαγραφή ακυρώθηκε." });
    const p = path.join(upload, name),
      s = await fs.lstat(p).catch(() => null);
    if (!s?.isFile() || version !== stamp(s))
      return res
        .status(409)
        .json({ error: "Το αρχείο άλλαξε. Επανάλαβε τη σάρωση." });
    await fs.unlink(p);
    await removeVariants(name); // και οι ελαφριές εκδόσεις της
    res.json({ removed: name });
  });
  return summary;
}
