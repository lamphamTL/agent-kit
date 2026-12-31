# agent-kit

A single Claude Code plugin — tools, skills and agents for AI agents — that
is also its own one-plugin marketplace, so it installs the same way whether
added as a plugin or as a marketplace.

## Layout

```
.claude-plugin/plugin.json         this plugin's manifest
.claude-plugin/marketplace.json    lists this one plugin, source: "./"
.codex-plugin/plugin.json          Codex manifest (see below)
skills/<name>/SKILL.md             one directory per skill
agents/<name>.md                   one file per subagent
hooks/hooks.json                   Claude Code hooks
hooks/codex.json                   Codex hooks
hooks/model-fit/                   model-fit check scripts and the committed model file (models.json)
tests/                             tests, run with `node --test`
```

`.codex-plugin/plugin.json` exists only so Codex loads the Codex-only
`hooks/codex.json` instead of the Claude Code `hooks/hooks.json`. Keep its
`name` and `version` in step with `.claude-plugin/plugin.json`.

Add `commands/*.md`, `hooks/hooks.json` or `.mcp.json` at the repo root for
any other capability. Full schema and path-override keys:
https://code.claude.com/docs/en/plugins/manifest-reference.md

## Add a skill or agent

1. Create `skills/<skill-name>/SKILL.md` (frontmatter: `name`, `description`
   at minimum) or `agents/<agent-name>.md`.
2. Run `claude plugin validate .` before committing.

## Agent skills

### Issue tracker

Issues live in GitHub Issues for lamphamTL/agent-kit, managed with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one root `GLOSSARY.md` plus `docs/adr/`. See `docs/agents/domain.md`.
