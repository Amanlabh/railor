import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { strongEtagRules } from "./static-etags";

const dirs: string[] = [];
afterEach(() => { for (const dir of dirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true }); });

function publicDir(files: Record<string, string>) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "railor-etags-"));
  dirs.push(dir);
  for (const [name, body] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
    fs.writeFileSync(path.join(dir, name), body);
  }
  return dir;
}

describe("strongEtagRules", () => {
  it("gives every file a strong ETag from its bytes, including nested folders", () => {
    const dir = publicDir({ "video/a.mp4": "one", "video/how/b-1.mp4": "two", "images/c.png": "x" });
    const rules = strongEtagRules(dir, "video");
    expect(rules.map((rule) => rule.source).sort()).toEqual(["/video/a.mp4", "/video/how/b-1.mp4"]);
    for (const rule of rules) {
      const [header] = rule.headers;
      expect(header!.key).toBe("ETag");
      // Strong: quoted, no W/ prefix.
      expect(header!.value).toMatch(/^"[\w-]{27}"$/);
    }
  });

  it("keeps the tag when only the modified time changes, and changes it with the content", () => {
    const dir = publicDir({ "video/a.mp4": "one" });
    const before = strongEtagRules(dir, "video")[0]!.headers[0]!.value;
    fs.utimesSync(path.join(dir, "video/a.mp4"), new Date(2020, 0, 1), new Date(2020, 0, 1));
    expect(strongEtagRules(dir, "video")[0]!.headers[0]!.value).toBe(before);
    fs.writeFileSync(path.join(dir, "video/a.mp4"), "changed");
    expect(strongEtagRules(dir, "video")[0]!.headers[0]!.value).not.toBe(before);
  });

  it("skips names that are not safe as a literal route, and a missing folder", () => {
    const dir = publicDir({ "video/odd name (1).mp4": "x" });
    expect(strongEtagRules(dir, "video")).toEqual([]);
    expect(strongEtagRules(dir, "nothing")).toEqual([]);
  });
});
