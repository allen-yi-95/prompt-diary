# Prompt Diary

**What were you working on the day you sent the most messages?** Turn a year of Codex and Claude Code sessions into an illustrated, offline scrapbook. Open the calendar, flip back to that day, and save a postcard.

[中文说明](#中文说明) · [Use with a coding agent](SKILL.md) · [How the numbers work](#what-counts)

![An illustrated diary with an orange cat in headphones and a calendar of 248 active days, using fictional data](docs/year.jpg)

## Try it

Use Node.js 20 or newer. The generator uses only built-in Node modules. There is no install step, API key or server.

```sh
git clone https://github.com/allen-yi-95/prompt-diary.git
cd prompt-diary
node diary.mjs --demo --lang en
```

Open `prompt-diary-demo.html` in your browser. The demo uses a fictional year and a made-up story about a photo map. It never scans your files.

### Make your own

```sh
node diary.mjs --lang en
```

Open the file path printed by the command. Your diary contains a calendar, your busiest day and hour, the longest run of active days, and a page for a letter to yourself. On a phone, swipe between pages. On a keyboard, use ← and →. Pick a month for a larger calendar.

**Recognized automations are skipped by default.** A scheduled run at 3 a.m. won't move your peak hour if the log identifies it as automated. This also skips `codex exec` runs, even when you started one by hand. You can include those runs in a separate diary with `--include-automations`.

```sh
node diary.mjs --year 2026 --include-automations --lang en --out 2026-with-automations.html
```

If you generated a diary with an earlier version, rerun the command without `--include-automations` and use a new filename with `--out`. Existing diaries stay unchanged.

In **Codex or Claude Code**, open this repository and give it this request.

> Follow SKILL.md to make my Prompt Diary for 2026 in English. Run the local generator and give me the HTML path. Keep my transcripts out of the chat.

This example uses only Claude Code and groups events by Paris time.

```sh
node diary.mjs --year 2026 --source claude --timezone Europe/Paris --lang en --out paris.html
```

| Option | Default | Choices |
| --- | --- | --- |
| `--year` | Current year | Four-digit calendar year |
| `--source` | `all` | `codex`, `claude`, `all` |
| `--include-automations` | Off | Count recognized automations and batch runs. `--interactive` explicitly selects the default. |
| `--lang` | `zh` | `zh` or `en` |
| `--timezone` | Local zone | IANA name such as `Asia/Shanghai` |
| `--out` | `prompt-diary-YYYY.html` | A new HTML file in an existing directory |
| `--demo` | Off | Fixed example data, works with `--lang` and `--out` |

## Three postcards

Choose **Share** to preview and download one 1080 × 1440 PNG. No publishing service is connected.

<p align="center">
  <img width="31%" src="docs/card-year.jpg" alt="Year postcard with a cat at a laptop and an activity calendar">
  <img width="31%" src="docs/card-day.jpg" alt="Busiest day postcard showing October 18">
  <img width="31%" src="docs/card-hour.jpg" alt="Peak hour postcard with a cat sleeping under a crescent moon">
</p>

The diary stays useful with just one tool. Its busiest-day page shows times and counts from your records and lets you name the day yourself. It never invents a story about your work. Notes disappear when you reload. Save the letter separately as a private text file if you want to keep it.

## What counts

- Codex reads supported session files in `$CODEX_HOME/sessions` and `$CODEX_HOME/archived_sessions` (default home `~/.codex`). It prefers user-message events, then completed user items, then user-role responses, using one representation per file. See [Codex rollout examples](https://github.com/openai/codex/blob/main/codex-rs/rollout/src/tests.rs).
- Claude Code reads `$CLAUDE_CONFIG_DIR/projects` (default `~/.claude/projects`). It looks for user text, skipping tool results, known metadata, side chains and subagent paths. See [Claude Code sessions](https://code.claude.com/docs/en/how-claude-code-works).
- **Automation filtering** happens before the calendar, streaks and peak times are calculated. Codex session metadata identifies `exec`, `codex_exec`, automation, agent-created or agent-forked threads and guardian reviews. Claude Code user records with `isAutomation: true` or `source: "automation"` are also skipped. Unmarked jobs can still appear. Subagent sessions and tool results stay excluded even with `--include-automations`.
- **Duplicate messages** count once. Codex message IDs are scoped to their session, so an archived copy counts once and two sessions that both use `item-1` count separately. Claude Code uses the message UUID. Missing message IDs fall back to the session and timestamp.
- The reader handles local JSONL, plus `.jsonl.zst` when Node provides Zstandard support. Counts are estimates. Retention, version changes, partial copies and forked histories can affect totals.
- A day with one or more detected messages counts once across both tools. The busiest date and hour use message counts in the selected zone. Ties go to the earliest date or hour. The calendar starts on Monday. Colors represent 0, 1–8, 9–21, 22–39 and 40+ messages. The red mark identifies the busiest day.
- If the scan comes up empty, check the year, the environment variables above and whether the machine has local sessions. The command stops without writing a diary.

## Privacy

The CLI reads log contents locally to classify events. It writes aggregate counts, dates, tool names, time zone and the first and last minute of the busiest day into the HTML. No prompt text, responses, paths, repository names or session IDs are included. Both the CLI and HTML work offline. Your coding agent has its own data practices. Run the command directly in a terminal if you prefer.

**Treat the HTML as private.** A postcard can reveal activity times and dates. Inspect the preview before sharing. The PNG contains the visible design only. Notes are separate.

## 中文说明

把 Codex 和 Claude Code 的本地记录做成一本可以翻页的年度手帐。只用其中一个工具也可以。需要 Node.js 20 或以上版本。

```sh
git clone https://github.com/allen-yi-95/prompt-diary.git
cd prompt-diary
node diary.mjs --demo
node diary.mjs --year 2026
```

第一条生成命令只使用虚构数据。第二条读取本机可用的会话记录，生成 `prompt-diary-2026.html`。也可以让 Codex 或 Claude Code 在仓库里执行下面这句话。

> 按 SKILL.md 生成我的 2026 年中文手帐。直接运行本地生成器，把 HTML 路径给我，别把对话原文贴进聊天。

![年度手帐示例，左页是打字的橘猫，右页是全年活跃日历](docs/year-zh.jpg)

点击月份放大日历，点击黄色便签回到最活跃的一天。真实手帐只根据已有记录显示消息时间和数量，你可以自己给那天起个名字。示例里的旅行照片故事是虚构的。

### 哪些消息会计入手帐

**默认过滤可识别的自动化任务。** 例如，凌晨三点有定时任务运行，只要日志里有对应标记，它就不会影响最活跃时段或连续天数。默认会跳过 Codex 中由代理创建或派生的会话、自动审查，以及 Claude Code 中带自动化标记的消息。所有 `codex exec` 批处理也会跳过，包括你手动启动的任务。没有标记的自动化任务仍可能计入。

要把这些任务也算进去，可以另存一份手帐。子代理会话和工具返回结果仍然排除。

```sh
node diary.mjs --year 2026 --include-automations --out 2026-with-automations.html
```

Codex 按会话和消息 ID 去重。同一会话的归档副本只算一次，不同会话中编号相同的消息分别计算。Claude Code 按消息 UUID 去重。缺少消息 ID 时，两者都用会话和时间戳去重。

统计按所选时区计算。同一天使用两个工具只计一个活跃日。最活跃日期和时段按消息数排序，并列时取最早的日期或时段。历史清理及格式变化可能影响结果。没有可用记录时不会生成手帐。旧版 HTML 会保留原统计结果，更新后可用 `node diary.mjs --year 2026 --out 2026-updated.html` 按默认规则重新生成。

手帐和分享图都在本机生成。HTML 包含活跃日期和时间，请自行保管。点「分享手帐」预览图片，确认展示的信息后再保存。给明年的信可以单独保存为 TXT，刷新后页面会清空留言。

## Contributing

Run `node --test test.mjs` for synthetic parser and CLI tests. For optional UI checks, make Playwright and its Chromium browser available, then run `node verify.cjs`. Use `CHROME_PATH` for a custom Chromium binary. The browser suite runs offline and writes fictional previews into `preview/`. Please include only synthetic transcripts in bug reports.

[MIT](LICENSE) for the code. Original cat illustrations were generated with OpenAI image generation for this project. Bundled font subsets retain their own licenses — [Xiaolai](assets/Xiaolai-OFL.txt) from [LXGW](https://github.com/lxgw/kose-font) and [Caveat](assets/Caveat-OFL.txt) from [Google Fonts](https://github.com/google/fonts/tree/main/ofl/caveat).
