import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, symlink, rm, readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import * as zlib from 'node:zlib';
import { collect, rollup } from './collect.mjs';
import { exampleData } from './example.mjs';
import { render } from './build.mjs';

const secret = 'PRIVATE_TEST_PROMPT_51';
const timestamp = '2024-02-29T16:30:00Z';
const event = (time = timestamp) => ({
  timestamp: time,
  type: 'event_msg',
  payload: { type: 'user_message', message: secret },
});
const user = (time = timestamp) => ({
  timestamp: time,
  type: 'user',
  uuid: 'private-id',
  message: { role: 'user', content: secret },
});
async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'diary-fixture-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const env = { CODEX_HOME: join(root, 'x'), CLAUDE_CONFIG_DIR: join(root, 'c') };
  async function put(file, rows) {
    const loc = join(root, file);
    await mkdir(dirname(loc), { recursive: true });
    const text = rows.map((r) => (typeof r === 'string' ? r : JSON.stringify(r))).join('\n') + '\n';
    await writeFile(loc, file.endsWith('.zst') ? zlib.zstdCompressSync(text) : text);
  }
  const scan = async (opts = {}) => collect({ year: 2024, timeZone: 'UTC', env, ...opts });
  return { put, scan, root, env };
}

test('Codex picks one event representation, excludes child runs, and merges an archive copy', async (t) => {
  const { put, scan } = await fixture(t);
  const meta = { type: 'session_meta', payload: { id: 'not-for-export' } };
  const rows = [
    meta,
    event(),
    {
      type: 'event_msg',
      timestamp,
      payload: {
        type: 'item_completed',
        item: { type: 'UserMessage', content: [{ type: 'text', text: secret }] },
      },
    },
    {
      type: 'response_item',
      timestamp,
      payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text: secret }] },
    },
  ];
  await put('x/sessions/2024/02/rollout-a.jsonl', rows);
  await put('x/archived_sessions/copy.jsonl', rows);
  await put('x/sessions/child.jsonl', [
    { type: 'session_meta', payload: { source: { subagent: {} } } },
    event(),
  ]);
  await put('x/sessions/old.jsonl', [event('2023-07-02T10:30:00Z')]);
  assert.equal((await scan()).data.total, 1);
  assert.equal((await scan({ source: 'claude' })).data, null);
});

test('Codex completed event and response-only files, context filtering, broken line', async (t) => {
  const { put, scan } = await fixture(t);
  await put('x/sessions/a.jsonl', [
    {
      type: 'event_msg',
      timestamp,
      payload: {
        type: 'item_completed',
        item: { type: 'UserMessage', content: [{ type: 'text', text: secret }] },
      },
    },
  ]);
  const msg = (text) => ({
    type: 'response_item',
    timestamp,
    payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text }] },
  });
  await put('x/sessions/b.jsonl', [
    msg('<environment_context>'),
    msg('# AGENTS.md instructions for foo'),
    msg(secret),
    '{"type":"user",',
  ]);
  const result = await scan();
  assert.equal(result.stats.invalid, 1);
  assert.equal(result.data.total, 2);
});

test('Claude skips tool results, system metadata, side chains, repeated UUIDs and agents', async (t) => {
  const { put, scan, root } = await fixture(t);
  const u = user();
  const block = (type, id) => ({
    ...u,
    uuid: id,
    message: { role: 'user', content: [{ type, text: secret }] },
  });
  await put('c/projects/dir/stuff.jsonl', [
    u,
    u,
    { ...u, uuid: '1', isMeta: true },
    { ...u, uuid: '2', isSidechain: true },
    block('text', '3'),
    block('tool_result', '4'),
    { ...u, uuid: '5', isCompactSummary: true },
    user('bad'),
  ]);
  await put('c/projects/dir/subagents/x.jsonl', [{ ...u, uuid: '6' }]);
  await put('c/elsewhere.jsonl', [{ ...u, uuid: '7' }]);
  await symlink(join(root, 'c/elsewhere.jsonl'), join(root, 'c/projects/link.jsonl'));
  assert.equal((await scan()).data.total, 2);
  assert.equal((await scan({ source: 'codex' })).data, null);
});

test('zone, leap year, combined days and limited exported fields', async (t) => {
  const { put, scan, root } = await fixture(t);
  await put('x/sessions/secret-repo-name.jsonl', [
    event(),
    event('2024-02-29T16:00:00Z'),
    event('2024-12-31T16:01:00Z'),
  ]);
  await put('c/projects/folder/b.jsonl', [user('2024-02-29T17:31:00Z')]);
  const { data } = await scan({ timeZone: 'Asia/Shanghai' });
  assert.equal(data.days.length, 366);
  assert.deepEqual(data.busiest, { key: '2024-03-01', count: 3 });
  assert.deepEqual(data.sources, ['Codex', 'Claude Code']);
  assert.equal(data.active, 1);
  assert.equal(data.hour, 0);
  assert.equal(data.peakTimes.first, '00:00');
  assert.equal(data.peakTimes.last, '01:31');
  assert.equal((await scan()).data.busiest.key, '2024-02-29');
  const html = render(data);
  for (const term of [secret, 'secret-repo-name', root, 'private-id'])
    assert.equal(html.includes(term), false);
  assert.equal(html.includes('@asset('), false);
  assert.equal(html.includes('/* APP */'), false);
});

test('Zstandard inputs when supported', { skip: !zlib.zstdCompressSync }, async (t) => {
  const { put, scan } = await fixture(t);
  await put('x/sessions/rollout-1.jsonl.zst', [event()]);
  assert.equal((await scan()).data.total, 1);
});

test('stable ties and longest streak across months', () => {
  const data = rollup(
    2024,
    new Map([
      ['2024-02-29', 2],
      ['2024-03-01', 2],
      ['2024-01-05', 1],
    ]),
    [3, 1, 1],
  );
  assert.equal(data.hour, 0);
  assert.equal(data.busiest.key, '2024-02-29');
  assert.equal(data.longest, 2);
  assert.equal(data.end, '2024-03-01');
  assert.equal(data.start, '2024-02-29');
  assert.equal(data.total, 5);
});

test('CLI has an explicit demo and never replaces an existing file or invents a diary', async (t) => {
  const { root, env, put } = await fixture(t);
  const out = join(root, 'local.html');
  const run = (...args) =>
    spawnSync(
      process.execPath,
      [fileURLToPath(new URL('./diary.mjs', import.meta.url)), '--out', out, ...args],
      { env, encoding: 'utf8' },
    );
  assert.equal(run('--year', '2024').status, 1);
  assert.equal(run('--timezone', 'BAD/ZONE').status, 1);
  await put('x/sessions/session.jsonl', [event()]);
  assert.equal(run('--year', '2024').status, 0);
  const html = await readFile(out, 'utf8');
  assert.equal(run('--demo').status, 1);
  assert.equal(await readFile(out, 'utf8'), html);
  assert.equal(html.includes(secret), false);
  const data = exampleData();
  assert.equal(data.total, 5206);
  assert.equal(
    data.total,
    data.hours.reduce((a, b) => a + b),
  );
});
