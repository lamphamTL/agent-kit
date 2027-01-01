"""SessionStart hook: adds every instructions/*.md file to the session's context.

Fails open: any error prints nothing, so the session still starts.
"""
import json
import os
from pathlib import Path


def instructions(root):
    files = sorted((Path(root) / "instructions").glob("*.md"))
    texts = (f.read_text(encoding="utf-8").strip() for f in files)
    return "\n\n".join(t for t in texts if t)


try:
    text = instructions(os.environ["CLAUDE_PLUGIN_ROOT"])
    if text:
        print(json.dumps({"hookSpecificOutput": {"hookEventName": "SessionStart", "additionalContext": text}}))
except Exception:
    pass
