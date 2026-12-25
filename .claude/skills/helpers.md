# Helpers

The skills ask for helpers by job, so they work with any coding agent. Use your tool's own subagents and the closest model it has. Never pass a model name your tool does not offer.

| Job | What it needs | Claude Code | Codex |
| --- | --- | --- | --- |
| builder | The strongest coding model. Same checkout, not an isolated worktree: it needs the gitignored `data/reference/` and `public/world/` | `general-purpose` agent, `model: "opus"` | `self` subagent |
| checker | A mid tier model at medium effort that never saw the builder's reasoning and edits no code | fresh `general-purpose` agent, `model: "sonnet"`, `effort: "medium"` | `research` subagent |
| collector | A mid tier model with web search and a browser | `general-purpose` agent, `model: "sonnet"` | `browser` subagent for pages, search in the main session |

- When a skill says "the same builder" or "the same checker", continue that helper (Claude Code: `SendMessage` with its id) instead of starting a new one: it keeps the code and pictures it has already read.
- No helpers available: do the jobs yourself, one at a time. A score you give your own work is not independent, so say so in the report.
- "Browser pane" means your tool's built-in browser. In Codex, use the `browser` subagent.
