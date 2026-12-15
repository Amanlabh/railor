import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

/**
 * Strong ETags for big files in public/, read from their bytes.
 *
 * Next serves public/ with a weak ETag built from size and modified time. Google's Cloud CDN only
 * caches a large file in byte ranges when the origin sends a strong validator, and it checks each
 * range with If-Match: with a weak tag every range came back 412, so the films were never cached
 * and every visitor pulled them from Cloud Run. Next's static server keeps an ETag that is already
 * set, so these headers become the file's validator. A hash of the content stays the same across
 * builds and instances, unlike a modified time.
 */
export function strongEtagRules(publicDir: string, folder: string): { source: string; headers: { key: string; value: string }[] }[] {
  const root = path.join(publicDir, folder);
  if (!fs.existsSync(root)) return [];
  const rules: { source: string; headers: { key: string; value: string }[] }[] = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      // Path-to-regexp source: only plain names are safe to use as a literal route.
      else if (/^[\w.-]+$/.test(entry.name)) {
        const hash = createHash("sha256").update(fs.readFileSync(full)).digest("base64url").slice(0, 27);
        const route = "/" + path.relative(publicDir, full).split(path.sep).join("/");
        rules.push({ source: route, headers: [{ key: "ETag", value: `"${hash}"` }] });
      }
    }
  };
  walk(root);
  return rules;
}
