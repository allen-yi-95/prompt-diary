---
name: prompt-diary
description: Create a private, illustrated year in review from local Codex and Claude Code sessions. Use for a personal AI activity recap, 年度手帐, or a fictional preview of the shareable cards.
---

# Prompt Diary

Use the bundled Node.js CLI. Resolve diary.mjs relative to this file. No package installation is needed.

- For a preview, run `node diary.mjs --demo --lang en`. This uses only fictional activity.
- For a personal recap, run `node diary.mjs --lang en` in the project directory. Use `--lang zh` for Chinese. Honor the requested `--year YYYY`, `--timezone Asia/Shanghai` or `--source codex` / `--source claude`. Defaults are the current local year and both tools.
- The default skips recognized automations and Codex exec runs. Add `--include-automations` only when the user wants these included. Unmarked jobs may still count.
- Use `--out` with a new absolute HTML path in the user's preferred output directory. If it exists, pick a fresh filename. Invoke the local collector directly. Do not paste session logs, personal HTML or screenshots into a chat or repository.
- Report the HTML path and any skipped-input warnings. If there are no supported sessions, explain that and keep demo output separate. The user can open the HTML offline, preview a postcard and save it locally.
