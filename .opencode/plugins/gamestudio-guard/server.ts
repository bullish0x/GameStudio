type GuardEvent = { tool: string; input: { filePath?: string; path?: string } }
type GuardContext = {
  tool: { hook(name: "execute.before", handler: (event: GuardEvent) => void): unknown }
}

// GameStudio guard: the deterministic safety rule from .agents/hooks.json
// that can be enforced at the tool boundary. Secret-bearing files are never
// written by an agent; project conventions and approvals stay in the prompt.
export default {
  id: "gamestudio.guard",
  async setup(ctx: GuardContext) {
    await ctx.tool.hook("execute.before", (event) => {
      const tool = event.tool
      if (tool !== "edit" && tool !== "write" && tool !== "patch") return
      const p = event.input.filePath ?? event.input.path ?? ""
      const base = p.split(/[\\/]/).pop()?.toLowerCase() ?? ""
      const safeTemplates = new Set([".env.example", ".env.sample", ".env.template", ".env.dist", ".env.defaults"])
      const isSecretEnv = base === ".env" || (base.startsWith(".env.") && !safeTemplates.has(base))
      if (isSecretEnv) {
        throw new Error("GameStudio: refusing to write environment files")
      }
    })
  },
}
