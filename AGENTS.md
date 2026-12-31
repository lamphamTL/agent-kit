# agent-kit

A single Claude Code plugin — tools, skills and agents for AI agents — that
is also its own one-plugin marketplace, so it installs the same way whether
added as a plugin or as a marketplace.

## Layout

```
.claude-plugin/plugin.json         this plugin's manifest
.claude-plugin/marketplace.json    lists this one plugin, source: "./"
skills/<name>/SKILL.md             one directory per skill
agents/<name>.md                   one file per subagent
hooks/hooks.json                   hooks, for Claude Code and Codex
hooks/model-fit/                   model-fit check scripts and the committed model file (models.json)
hooks/model-fit/hosts/             one class per host (Claude Code, Codex), registered in hosts/index.mjs
tests/                             tests, run with `node --test`
```

One manifest and one hooks file serve Claude Code and Codex. Codex falls back
to `.claude-plugin/plugin.json` and auto-loads `hooks/hooks.json`, so don't
add a `.codex-plugin/` manifest or a `hooks` key to the manifest. Hook scripts
detect the host from the event. Codex drops every hook in a file it can't
parse, so keep `hooks/hooks.json` to the keys both hosts accept. To support
another host, add a class to `hooks/model-fit/hosts/` and register it in
`hosts/index.mjs`.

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
