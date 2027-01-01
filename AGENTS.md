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
instructions/*.md                  instructions added to every session of a user who installs the plugin
hooks/hooks.json                   hooks, for Claude Code and Codex
hooks/instructions/main.py         SessionStart hook (Python 3) that adds instructions/*.md to the context
tests/                             tests, run with `node --test`
```

## Plugin instructions

Neither host loads an AGENTS.md or CLAUDE.md shipped in a plugin. Instead, a
SessionStart hook adds every `instructions/*.md` file, in name order, to the
context on startup, resume, clear, compact and fork. To change what users get,
edit or add a file in `instructions/`. Keep the text static, so the prompt
cache still hits, and keep it all under 10,000 characters: past that, Claude
Code replaces it with a preview.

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
