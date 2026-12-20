import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const urls = ["https://example.org/.well-known/skills/"];
const existing = { action: "skill", resource: "custom", effect: "allow" };
const cases = [
  ["fresh install", undefined, path => [path]],
  ["array", ["./custom"], path => ["./custom", path]],
  ["object", { paths: ["./custom"], urls }, path => ({ paths: ["./custom", path], urls })],
  ["URLs only", { urls }, path => ({ paths: [path], urls })],
];

for (const [name, skills, expected] of cases) {
  test(`OpenCode config: ${name}`, t => {
    const out = mkdtempSync(join(tmpdir(), "gs-adapter-"));
    t.after(() => rmSync(out, { recursive: true, force: true, maxRetries: 5 }));
    const file = join(out, "opencode.json");
    const backups = () => readdirSync(out).filter(f => f.startsWith("opencode.json.bak."));
    const build = () => execFileSync(process.execPath, ["tools/build-opencode-adapter.mjs", "--out", out], {
      cwd: new URL("../", import.meta.url),
    });
    const original = JSON.stringify({ skills, permissions: [existing], model: "custom/model" });
    if (skills) writeFileSync(file, original);

    build();
    const first = readFileSync(file, "utf8");
    const config = JSON.parse(first);
    assert.deepEqual(config.skills, expected(join(out, "vendor", "gamestudio", "skills")));
    assert.deepEqual(config.permissions, [
      ...(skills ? [existing] : []),
      { action: "skill", resource: "gs-*", effect: "deny" },
      { action: "subagent", resource: "gs-*", effect: "deny" },
    ]);
    assert.equal(backups().length, skills ? 1 : 0);
    if (skills) {
      assert.equal(config.model, "custom/model");
      assert.equal(readFileSync(join(out, backups()[0]), "utf8"), original);
    }

    build();
    assert.equal(readFileSync(file, "utf8"), first);
    assert.equal(backups().length, skills ? 1 : 0);
  });
}
