const fs = require('node:fs');
const path = require('node:path');
const out = path.resolve(process.env.DIARY_PREVIEW || 'preview');
async function fixtures() {
  const { exampleData } = await import('./example.mjs');
  const { render } = await import('./build.mjs');
  const { rollup } = await import('./collect.mjs');
  fs.mkdirSync(out, { recursive: true });
  const write = (name, model, lang) =>
    fs.writeFileSync(path.join(out, name + '.html'), render(model, lang));
  write('index', exampleData(), 'zh');
  write('en', exampleData(), 'en');
  const hours = Array(24).fill(0);
  hours[8] = 2;
  hours[17] = 1;
  const model = {
    ...rollup(2024, new Map([['2024-02-29', 3]]), hours),
    sources: ['Claude Code'],
    zone: 'UTC',
    demo: false,
    peakTimes: { first: '08:12', last: '17:15', hours },
  };
  write('fixture', model, 'zh');
  write('fixture-en', model, 'en');
}
module.exports = fixtures;
