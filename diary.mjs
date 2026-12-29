#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { collect } from './collect.mjs';
import { render } from './build.mjs';
import { exampleData } from './example.mjs';

async function run() {
  const { values: args } = parseArgs({
    options: {
      year: { type: 'string' },
      source: { type: 'string', default: 'all' },
      out: { type: 'string' },
      timezone: { type: 'string' },
      lang: { type: 'string', default: 'zh' },
      interactive: { type: 'boolean' },
      'include-automations': { type: 'boolean' },
      demo: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  });
  if (args.help) {
    console.log(`Prompt Diary · local yearly scrapbook
  node diary.mjs [--year YYYY] [--source all|codex|claude] [--include-automations] [--timezone Asia/Shanghai] [--lang zh|en] [--out FILE]
  node diary.mjs --demo [--lang zh|en] [--out FILE]    Generate a fictional 2026 diary without reading any sessions.
Uses CODEX_HOME/sessions, CODEX_HOME/archived_sessions and CLAUDE_CONFIG_DIR/projects.
Skips recognized automations and Codex exec runs by default (--interactive).
Use --include-automations to count them too. Subagents and tool results stay excluded.
Defaults to the current year and local time zone. Existing files are never overwritten.`);
    return;
  }
  if (!['zh', 'en'].includes(args.lang)) throw new Error('Use --lang zh or en.');
  if (!['all', 'codex', 'claude'].includes(args.source))
    throw new Error('Use --source all, codex or claude.');
  if (args.interactive && args['include-automations'])
    throw new Error('Choose either --interactive or --include-automations.');
  if (
    args.demo &&
    (args.year ||
      args.timezone ||
      args.source !== 'all' ||
      args.interactive ||
      args['include-automations'])
  )
    throw new Error('The demo uses fixed 2026 data. Use --demo alone or with --lang and --out.');
  const zone = new Intl.DateTimeFormat('en-US', { timeZone: args.timezone, year: 'numeric' });
  const year = args.demo ? 2026 : Number(args.year ?? zone.format(new Date()));
  if (!Number.isInteger(year) || year < 1900 || year > 9999)
    throw new Error('Use a four-digit year from 1900 to 9999.');
  const file = resolve(args.out || 'prompt-diary-' + (args.demo ? 'demo' : year) + '.html');
  if (!file.toLowerCase().endsWith('.html')) throw new Error('Use an .html output path.');
  let data;
  if (args.demo) data = exampleData();
  else {
    const result = await collect({
      year,
      source: args.source,
      interactiveOnly: !args['include-automations'],
      timeZone: zone.resolvedOptions().timeZone,
    });
    const { files, invalid, unreadable, compressed } = result.stats;
    console.log(
      'Local scan: ' +
        files +
        ' files, ' +
        invalid +
        ' invalid records, ' +
        unreadable +
        ' unreadable paths.',
    );
    if (compressed)
      console.warn(
        'Skipped ' +
          compressed +
          ' Zstandard files. Use a Node runtime with zlib.createZstdDecompress.',
      );
    data = result.data;
    if (!data)
      throw new Error(
        'No supported messages in ' +
          year +
          '. Check the year, CODEX_HOME and CLAUDE_CONFIG_DIR, or try --demo.' +
          (args['include-automations']
            ? ''
            : ' To count automated runs, add --include-automations.'),
      );
  }
  await writeFile(file, render(data, args.lang), { mode: 0o600, flag: 'wx' });
  console.log('Open ' + file);
}
run().catch((error) => {
  console.error(
    error.code === 'EEXIST' ? 'Output already exists. Pick a new path with --out.' : error.message,
  );
  process.exitCode = 1;
});
