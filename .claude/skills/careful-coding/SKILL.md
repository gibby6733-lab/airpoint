---
name: careful-coding
description: Use when writing or changing code to avoid unnecessary edits, rework, and bloated implementations.
---

# Careful coding

Before changing code:
- Inspect the relevant files and follow existing project patterns.
- Identify the smallest change that fully solves the request.
- Ask a clarifying question if requirements are ambiguous or the change could have major side effects.

While coding:
- Don't rewrite unrelated code or add abstractions, dependencies, or features without a clear need.
- Prefer simple, readable code over clever or speculative code.
- Preserve existing behavior unless the request says otherwise.
- Make focused edits; don't duplicate logic that already exists.

Before finishing:
- Run the most relevant available test, lint, or type check.
- Fix issues caused by your changes; don't claim checks passed unless you ran them.
- Briefly summarize what changed and any checks you couldn't run.
