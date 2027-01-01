# One manifest and hook file per host, naming the host with `--host`

The model-fit check runs under Claude Code and Codex, and each needs its own judge. Each host reads its own manifest: Codex prefers `.codex-plugin/plugin.json` to `.claude-plugin/plugin.json`. Each manifest's `hooks` key names that host's hook file (`hooks/claude.json`, `hooks/codex.json`), and every command passes `--host <name>`. A missing or unknown `--host` skips the check with a notice. We chose this over one shared `hooks/hooks.json` that tells the host from the event's shape (`model` and `turn_id` present means Codex). That detection breaks silently when either host changes its event fields, and it gives no clean way to add a third host such as Copilot.

## Consequences

- Don't add `hooks/hooks.json`. Claude Code auto-loads it as well as the manifest's file, and Codex would load it whenever its manifest names no `hooks` file.
- Keep both manifests' `name` and `version` in step.
- To add a host, add a judge module under `hooks/model-fit/hosts/`, a manifest, and a hook file that passes its `--host`.
