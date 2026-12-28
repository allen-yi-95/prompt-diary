import { rollup, dayKey as dateKey } from './collect.mjs';
// Synthetic 2026 fixture. No local session history or account information is read.
// A message means one user-authored turn, excluding suggestions and automation.
const year = 2026,
  peak = '2026-10-18';
export function exampleData() {
  let seed = 236;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const days = [],
    hours = Array(24).fill(0);
  const weights = [6, 2, 1, 0, 0, 0, 1, 2, 4, 6, 9, 8, 4, 6, 8, 7, 9, 8, 4, 8, 12, 16, 21, 13];
  const sum = weights.reduce((a, b) => a + b);
  for (let i = 0; i < 365; i++) {
    const d = new Date(Date.UTC(year, 0, 1 + i)),
      key = dateKey(d);
    const rank =
      key === peak || (key >= '2026-09-03' && key <= '2026-09-19')
        ? -1
        : key < '2026-01-03' || key === '2026-09-02' || key === '2026-09-20'
          ? 5
          : rand() + ([0, 6].includes(d.getUTCDay()) ? 0.13 : 0);
    days.push({ key, rank, count: 0 });
  }
  for (const d of [...days].sort((a, b) => a.rank - b.rank).slice(0, 248)) {
    d.count = d.key === peak ? 126 : 1 + Math.floor(rand() ** 1.5 * 55);
    for (let i = 0; i < d.count; i++) {
      let r = rand() * sum;
      const h = weights.findIndex((w) => (r -= w) < 0);
      hours[d.key === peak ? Math.min(23, Math.max(9, h)) : h]++;
    }
  }
  return {
    ...rollup(year, new Map(days.map((d) => [d.key, d.count])), hours),
    demo: true,
    sources: ['Codex', 'Claude Code'],
  };
}
