# agent-kit

A single Claude Code plugin — tools, skills and agents for AI agents — that
is also its own one-plugin marketplace, so it installs the same way whether
added as a plugin or as a marketplace.

## Layout

```
.claude-plugin/plugin.json         Claude Code manifest; `hooks` names hooks/claude.json
.claude-plugin/marketplace.json    lists this one plugin, source: "./"
.codex-plugin/plugin.json          Codex manifest; `hooks` names hooks/codex.json
skills/<name>/SKILL.md             one directory per skill
agents/<name>.md                   one file per subagent
hooks/claude.json, hooks/codex.json  each host's hooks, passing `--host <name>`
hooks/model-fit/                   model-fit check scripts, judge prompt and the committed model file (model-fit.json)
hooks/model-fit/hosts/             one judge module per host, registered in hosts/index.mjs
tests/                             tests, run with `node --test`
```

Each host reads its own manifest: Codex prefers `.codex-plugin/plugin.json`
to `.claude-plugin/plugin.json`. Keep both manifests' `name` and `version` in
step. Don't add `hooks/hooks.json`: Claude Code auto-loads it alongside the
manifest's file. Codex drops every hook in a file it can't parse, so keep
`hooks/codex.json` to the keys Codex accepts. To support another host, add a
judge module to `hooks/model-fit/hosts/`, register it in `hosts/index.mjs`,
and give the host a manifest and hook file that pass its `--host`.

Add `commands/*.md`, hooks or `.mcp.json` at the repo root for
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
