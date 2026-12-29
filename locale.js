const en = document.documentElement.lang === 'en';
const tr = (zh, english) => (en ? english : zh);
const plural = (n, noun) => n.toLocaleString('en-US') + ' ' + noun + (n === 1 ? '' : 's');
const messages = (n) => tr(n.toLocaleString('en-US') + ' 条消息', plural(n, 'message'));
const monthLabel = (m) =>
  tr(m + ' 月', 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[m - 1]);
const dateLabel = (key) =>
  monthLabel(+key.slice(5, 7)) + ' ' + Number(key.slice(8)) + tr(' 日', '');
const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const chapters = en
  ? ['My year', 'Busiest day', 'Peak hour', 'Next year']
  : ['全年足迹', '最忙一天', '灵感时刻', '明年见'];
function localize() {
  const find = (s) => document.querySelector(s);
  if (!data.demo) {
    find('#about').firstChild.textContent = tr('统计说明 ', 'About ');
    find('#aboutDlg p').textContent = tr(
      '统计来自本机可读取的 ' +
        data.year +
        ' 年记录。时区为 ' +
        data.zone +
        '。已删除、未同步或格式不支持的对话可能缺失。',
      'Based on available ' +
        data.year +
        ' sessions in ' +
        data.zone +
        ' time. Missing or unsupported records can affect these counts.',
    );
    find('#aboutDlg p').textContent +=
      data.interactiveOnly !== false
        ? tr(
            ' 已排除可识别的自动化任务和 Codex 批处理。',
            ' Excludes recognized automations and Codex exec runs.',
          )
        : tr(
            ' 统计范围包括自动化任务和 Codex 批处理。',
            ' Includes automations and Codex exec runs.',
          );
  }
  find('main').setAttribute('aria-label', data.year + tr(' 年度手帐', ' diary'));
  if (!en) return;
  document.title = 'Prompt Diary · My year with AI';
  if (data.demo) {
    find('#about').firstChild.textContent = 'Demo ';
    find('#aboutDlg p').textContent =
      'This demo uses fictional 2026 activity and a made-up story. It does not read your sessions.';
  }
  find('#shareButton').lastChild.textContent = 'Share';
  find('#tabs').setAttribute('aria-label', 'Chapters');
  find('#prev').setAttribute('aria-label', 'Previous page');
  find('#next').setAttribute('aria-label', 'Next page');
  for (const button of document.querySelectorAll('.close'))
    button.setAttribute('aria-label', 'Close');
  find('#peakLink').textContent = 'Go to this day →';
  find('#aboutTitle').textContent = 'About this diary';
  const notes = [
    [
      'How to read',
      'Swipe, use the left and right arrow keys, or pick a colored tab. Select a month to see daily counts.',
    ],
    [
      'How it counts',
      'One day with at least one detected message counts once across both tools. The busiest day has the most messages. Ties go to the earliest day.',
    ],
    [
      'What you share',
      'Save the exact card you see. It shows your activity patterns and omits conversations, project names and personal notes. Nothing is posted.',
    ],
  ];
  document.querySelectorAll('#aboutDlg h3').forEach((h, i) => {
    h.textContent = notes[i][0];
    h.nextElementSibling.textContent = notes[i][1];
  });
  find('#shareTitle').textContent = 'Pick a postcard';
  find('.choices').setAttribute('aria-label', 'Choose a card');
  document.querySelectorAll('.choices button').forEach((b, i) => (b.textContent = chapters[i]));
  find('#poster').alt = 'Preview';
  find('.caption').textContent = 'Only the card is saved. Your notes stay private.';
  find('#save').childNodes[1].textContent = 'Save image ';
}
localize();
