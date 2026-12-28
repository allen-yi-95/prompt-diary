import { readFileSync } from 'node:fs';
const source = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const dir = new URL('./assets/', import.meta.url);
const asset = (path) => readFileSync(new URL(path, dir));
const embed = (name) =>
  'data:' +
  (name.endsWith('.webp') ? 'image/webp' : 'font/woff2') +
  ';base64,' +
  asset(name).toString('base64');

export function render(data, lang = 'zh') {
  const model = JSON.stringify(data).replaceAll('<', '\\u003c');
  const scripts = [
    'const data = ' + model + ';',
    source('locale.js'),
    source('journal.js'),
    source('postcard.js'),
  ];
  return source('journal.html')
    .replace('lang="zh-Hans"', lang === 'en' ? 'lang="en"' : 'lang="zh-Hans"')
    .replace('/* STYLE */', () => source('journal.css'))
    .replace('/* APP */', () => scripts.join('\n'))
    .replaceAll(/@asset\(([\w.-]+)\)/g, (_, name) => embed(name))
    .replace(
      '<!-- LICENSE -->',
      () =>
        '<script type="text/plain" id="licenses">\n' +
        ['Xiaolai', 'Caveat'].map((n) => asset(n + '-OFL.txt').toString()).join('\n') +
        '\n</script>',
    );
}
