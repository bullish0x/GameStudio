import assert from "node:assert/strict";
import { test } from "node:test";
import guard from "../.opencode/plugins/gamestudio-guard/server.ts";

test("GameStudio guard protects Windows and POSIX environment files", async () => {
  let before;
  await guard.setup({
    tool: {
      hook(name, handler) {
        assert.equal(name, "execute.before");
        before = handler;
      },
    },
  });

  for (const tool of ["write", "edit", "patch"]) {
    for (const input of [
      { filePath: "C:\\game\\.env" },
      { path: "C:\\game\\.ENV.local" },
      { filePath: "/game/.env.production" },
    ]) {
      assert.throws(() => before({ tool, input }), /refusing to write environment files/);
    }
    before({ tool, input: { path: "C:\\game\\.env.example" } });
    before({ tool, input: { filePath: "/game/.env.template" } });
    before({ tool, input: { filePath: "/game/config.ts" } });
  }
  before({ tool: "read", input: { filePath: "/game/.env" } });
});
