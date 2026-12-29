import { createReadStream } from 'node:fs';
import { opendir, lstat } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import * as zlib from 'node:zlib';

const pad = (n) => String(n).padStart(2, '0');
export const dayKey = (date) => date.toISOString().slice(0, 10);

export function rollup(year, counts, hours) {
  const days = [];
  for (let i = 0; i < 366; i++) {
    const date = new Date(Date.UTC(year, 0, i + 1));
    if (date.getUTCFullYear() !== year) break;
    const key = dayKey(date);
    days.push({ key, count: counts.get(key) || 0 });
  }
  const active = days.filter((d) => d.count);
  if (!active.length) return null;
  const busiest = active.reduce((a, b) => (a.count >= b.count ? a : b));
  let longest = 0,
    streak = 0,
    end;
  for (const [i, d] of days.entries()) {
    streak = d.count ? streak + 1 : 0;
    if (streak > longest) {
      longest = streak;
      end = i;
    }
  }
  return {
    year,
    days,
    hours,
    active: active.length,
    total: active.reduce((n, d) => n + d.count, 0),
    busiest,
    longest,
    start: days[end - longest + 1].key,
    end: days[end].key,
    hour: hours.indexOf(Math.max(...hours)),
  };
}

async function* files(root, stats) {
  try {
    const info = await lstat(root);
    if (!info.isDirectory() || info.isSymbolicLink()) return;
    for await (const item of await opendir(root)) {
      const file = join(root, item.name);
      if (item.isDirectory() && item.name !== 'subagents') yield* files(file, stats);
      if (item.isFile() && /\.jsonl(?:\.zst)?$/.test(item.name) && !item.name.startsWith('agent-'))
        yield file;
    }
  } catch (error) {
    if (error.code !== 'ENOENT') stats.unreadable++;
  }
}

const metaText =
  /^\s*(?:<(?:system-reminder|command-name|command-message|local-command-|environment_context|permissions instructions|turn_aborted|task-notification|subagent_notification|user_instructions|INSTRUCTIONS|ide_|teammate-message)|# AGENTS\.md instructions for |This session is being continued from a previous conversation)/i;

function textInput(value) {
  if (typeof value === 'string') return value.trim() && !metaText.test(value);
  return (
    Array.isArray(value) &&
    value.some(
      (block) =>
        (block?.type === 'text' || block?.type === 'input_text') &&
        typeof block.text === 'string' &&
        block.text.trim() &&
        !metaText.test(block.text),
    )
  );
}

// Multiple representations of a Codex turn can coexist. Prefer one complete
// representation per transcript instead of counting the same prompt three times.
function codexTier(row) {
  const p = row.payload;
  if (!p) return -1;
  if (row.type === 'event_msg') {
    if (p.type === 'user_message' && textInput(p.message)) return 0;
    if (
      p.type === 'item_completed' &&
      ['UserMessage', 'user_message'].includes(p.item?.type) &&
      textInput(p.item.content)
    )
      return 1;
  }
  if (
    row.type === 'response_item' &&
    p.type === 'message' &&
    p.role === 'user' &&
    textInput(p.content)
  ) {
    const kinds = p.internal_chat_message_metadata_passthrough?.content_item_kinds;
    if (!kinds || (Array.isArray(kinds) && kinds.includes('user.text'))) return 2;
  }
  return -1;
}

function claudeTurn(row, interactiveOnly) {
  return (
    row.type === 'user' &&
    row.message?.role === 'user' &&
    !(interactiveOnly && (row.isAutomation === true || row.source === 'automation')) &&
    !row.isMeta &&
    !row.isSidechain &&
    !row.isCompactSummary &&
    !row.toolUseResult &&
    !row.isVisibleInTranscriptOnly &&
    !(
      Array.isArray(row.message.content) &&
      row.message.content.some((item) => item?.type === 'tool_result')
    ) &&
    textInput(row.message.content)
  );
}

const automatedThreads = new Set([
  'automation',
  'agent_created_thread',
  'agent_forked_thread',
  'guardian_review',
]);

function skipCodexSession(p, interactiveOnly) {
  if (
    p.source?.subagent ||
    p.source === 'subagent' ||
    p.thread_source === 'subagent' ||
    p.parent_thread_id ||
    p.agent_role
  )
    return true;
  return (
    interactiveOnly &&
    (p.source === 'exec' ||
      p.source === 'automation' ||
      p.originator === 'codex_exec' ||
      automatedThreads.has(p.thread_source))
  );
}

async function readFile(file, tool, stats, interactiveOnly) {
  const compressed = file.endsWith('.zst');
  if (compressed && !zlib.createZstdDecompress) {
    stats.compressed++;
    return [];
  }
  const raw = createReadStream(file);
  const input = compressed ? raw.pipe(zlib.createZstdDecompress()) : raw;
  if (compressed) raw.once('error', (err) => input.destroy(err));
  const lines = createInterface({ input, crlfDelay: Infinity });
  const tiers = [[], [], []];
  let session = file,
    forkStart = 0;
  try {
    for await (const line of lines) {
      if (!line.trim() || !/user|UserMessage|session_meta/.test(line)) continue;
      let row;
      try {
        row = JSON.parse(line);
      } catch {
        stats.invalid++;
        continue;
      }
      if (!row || typeof row !== 'object') continue;
      if (tool === 'Codex' && row.type === 'session_meta') {
        const p = row.payload || {};
        if (skipCodexSession(p, interactiveOnly)) return [];
        session = p.id || p.session_id || file;
        if (p.forked_from_id) forkStart = Date.parse(p.timestamp || row.timestamp) || 0;
        continue;
      }
      const tier = tool === 'Codex' ? codexTier(row) : claudeTurn(row, interactiveOnly) ? 0 : -1;
      if (tier < 0) continue;
      const timestamp = typeof row.timestamp === 'string' ? Date.parse(row.timestamp) : NaN;
      if (!Number.isFinite(timestamp)) {
        stats.invalid++;
        continue;
      }
      if (timestamp < forkStart) continue;
      const id = tool === 'Claude Code' ? row.uuid : row.payload?.id || row.payload?.item?.id;
      // Older Codex releases restart message IDs in each thread.
      const key =
        tool === 'Codex'
          ? JSON.stringify([session, id ?? timestamp])
          : id || (row.sessionId || session) + '@' + timestamp;
      tiers[tier].push({ timestamp, id: key });
    }
  } catch {
    stats.unreadable++;
  } finally {
    lines.close();
    input.destroy();
    raw.destroy();
  }
  return tiers.find((t) => t.length) || [];
}

export async function collect({
  year,
  source = 'all',
  timeZone,
  env = process.env,
  interactiveOnly = true,
}) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const codex = env.CODEX_HOME || join(homedir(), '.codex');
  const claude = env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude');
  const roots = [];
  if (source !== 'claude')
    roots.push(['Codex', join(codex, 'sessions')], ['Codex', join(codex, 'archived_sessions')]);
  if (source !== 'codex') roots.push(['Claude Code', join(claude, 'projects')]);
  const stats = { files: 0, unreadable: 0, invalid: 0, compressed: 0 };
  const counts = new Map(),
    hours = Array(24).fill(0),
    details = new Map(),
    seen = new Set();
  const sources = new Set();
  for (const [tool, dir] of roots) {
    for await (const file of files(dir, stats)) {
      stats.files++;
      for (const { id, timestamp } of await readFile(file, tool, stats, interactiveOnly)) {
        const parts = Object.fromEntries(
          formatter.formatToParts(timestamp).map((f) => [f.type, f.value]),
        );
        if (+parts.year !== year || seen.has(tool + '|' + id)) continue;
        seen.add(tool + '|' + id);
        sources.add(tool);
        const key = parts.year + '-' + parts.month + '-' + parts.day;
        const h = Number(parts.hour),
          clock = pad(h) + ':' + parts.minute;
        counts.set(key, (counts.get(key) || 0) + 1);
        hours[h]++;
        if (!details.has(key))
          details.set(key, { first: clock, last: clock, hours: Array(24).fill(0) });
        const day = details.get(key);
        day.hours[h]++;
        if (day.first > clock) day.first = clock;
        if (day.last < clock) day.last = clock;
      }
    }
  }
  const data = rollup(year, counts, hours);
  if (data) {
    data.sources = [...sources];
    data.peakTimes = details.get(data.busiest.key);
    data.zone = formatter.resolvedOptions().timeZone;
    data.demo = false;
    data.interactiveOnly = interactiveOnly;
  }
  return { data, stats };
}
