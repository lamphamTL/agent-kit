# agent-kit

Tools, skills and agents for AI agents, as a Claude Code plugin.

See [AGENTS.md](AGENTS.md) for the repo layout and how to add a skill or agent.

## Install

Claude Code:
```bash
claude plugin marketplace add lamphamTL/agent-kit
claude plugin install agent-kit@agent-kit
```

GitHub Copilot CLI:
```bash
copilot plugin marketplace add lamphamTL/agent-kit
copilot plugin install agent-kit@agent-kit
```

Codex:
```bash
codex plugin marketplace add lamphamTL/agent-kit
```
then enable it in `.codex/config.toml`:
```toml
[plugins."agent-kit@agent-kit"]
enabled = true
```
Codex runs plugin hooks only once you trust them: review them with `/hooks`.
Without that, the plugin's instructions aren't added to your sessions.
