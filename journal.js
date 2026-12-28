const { year } = data;
const peak = data.busiest.key,
  peakDate = new Date(peak + 'T00:00:00Z');
const peakMonth = peakDate.getUTCMonth() + 1,
  peakDay = peakDate.getUTCDate();
const hourRange = (h) => pad(h) + ':00 – ' + pad(h + 1) + ':00';
const period = (h) => (h < 6 ? '凌晨' : h < 12 ? '上午' : h < 18 ? '下午' : '晚上');
const pad = (n) => String(n).padStart(2, '0');
const dayDate = (key) => new Date(key + 'T00:00:00Z');
const shortDate = dateLabel;
const number = (n) => n.toLocaleString('en-US');
const colors = ['#e4e2d9', '#a8c8ec', '#749fd6', '#477ac2', '#2c5293'];
const inkFor = (n) => colors[n === 0 ? 0 : n < 9 ? 1 : n < 22 ? 2 : n < 40 ? 3 : 4];
const $ = (s) => document.querySelector(s);
const journal = $('#journal'),
  spread = $('#spread'),
  frame = $('#frame');

const names = ['book', 'date', 'moon', 'letter'];
const icon = (name, cls = '') =>
  `<svg class="icon ${cls}" aria-hidden="true"><use href="#${name}"/></svg>`;
const postmark = `<svg class="postmark" viewBox="0 0 156 112" aria-hidden="true">
 <defs><path id="ptext" d="M72 61A34 34 0 1 1 140 61"/></defs>
 <g fill="none" stroke="currentColor" stroke-width="2">
 <circle cx="106" cy="56" r="45"/><circle cx="106" cy="56" r="41" stroke-width=".8"/>
 <path d="M79 57A27 27 0 1 1 133 57 M76 71H136" stroke-width="1.3"/>
 <path d="M3 43C27 27 41 59 70 43M2 52C26 36 40 68 69 52M3 61C26 45 40 77 69 61" />
 </g>
 <g fill="currentColor" text-anchor="middle" font-family="monospace" font-weight="bold">
 <text font-size="10" letter-spacing="1.55"><textPath href="#ptext" startOffset="50%">PROMPT DIARY</textPath></text>
 <text x="106" y="68" font-size="12" letter-spacing="1">${year}</text><text x="106" y="85" font-size="9">★ ★ ★</text>
 <path d="M94 52Q94 47 100 44Q105 36 111 44Q120 50 117 53Q116 56 109 54Q105 53 101 55Q95 57 94 52Z"/><ellipse cx="92" cy="43" rx="3" ry="4" transform="rotate(-30 92 43)"/><ellipse cx="100" cy="36" rx="3" ry="4"/><ellipse cx="111" cy="36" rx="3" ry="4"/><ellipse cx="119" cy="43" rx="3" ry="4" transform="rotate(30 119 43)"/>
 </g></svg>`;
const marks = `<svg class="marks" viewBox="0 0 47 49" aria-hidden="true"><path d="M6 24Q10 10 8 5M19 27L33 10M26 39L44 35" stroke="currentColor" stroke-width="4" stroke-linecap="round" fill="none"/></svg>`;
const cat = (tile, alt) =>
  `<div class="cat tile${tile}" role="img" aria-label="${alt}"><img alt="" src="${$('#cats').src}"/></div>`;
const pages = [
  () => `
    <div class="tape coverTape"></div>
    <div class="coverTitle">
      <div class="year"><span>${year}</span>${icon('star', 'spark1')}${icon('star', 'spark2')}${marks}</div>
      <h1>${tr('这一年，和 <b>AI</b> 一起', 'My year with AI')}</h1>
      ${icon('line', 'scribble')}
    </div>
    <img class="hero" src="${$('#typing').src}" alt="${tr('一只戴着蓝色耳机的橘猫趴在电脑前打字', 'A tabby cat in headphones typing on a laptop')}">
    <div class="partners">${data.sources.join(' <span>×</span> ')}</div><button data-page="1" class="startReading">${tr('翻开这 ' + data.active + ' 天', 'Open my diary')} ${icon('arrow')}</button>`,
  () => `
    <div class="summary">
      ${postmark}
      <h2>${tr('你和 AI 一起度过了', 'You showed up on')}</h2>
      <div class="big"><strong>${data.active}</strong> ${tr('天', data.active === 1 ? 'day' : 'days')}${icon('heart')}</div>
      <p>${tr('这一年，你一共写下了', 'You wrote')} <em>${number(data.total)}</em> ${tr('条消息。', data.total === 1 ? 'message this year.' : 'messages this year.')}</p>
      <div id="calendar" role="group" aria-label="${tr('全年日历，方向键选择日期', 'Activity calendar. Arrow keys select a day.')}"></div>
      <div class="legend"><span id="dayNote" aria-live="polite">${tr('点月份，放大看看', 'Tap a month to zoom')}</span><div>${tr('少', 'Less')} ${colors.map((c) => `<i style="background:${c}"></i>`).join('')} ${tr('多', 'More')}</div></div>
      <button class="sticky" data-page="2"><span class="tape"></span>${tr('最活跃的一天', 'Busiest day')} <b>${shortDate(data.busiest.key)}
      <svg viewBox="0 0 140 58" aria-hidden="true"><path d="M109 10C78 -5 1 6 4 32S128 61 136 29Q141 4 60 4" fill="none" stroke="currentColor" stroke-width="2.5"/></svg></b> ${icon('arrow')}</button>
    </div>`,
  () => `
    <div class="datePage">
      <h2>${tr('最活跃的一天', 'Your busiest day')}</h2>
      <div class="tearoff"><span>${en ? monthLabel(peakMonth) + ' ' + year : year + ' 年 ' + peakMonth + ' 月'}</span><b>${peakDay}</b><span>${en ? weekdays[peakDate.getUTCDay()] : '星期' + '日一二三四五六'[peakDate.getUTCDay()]}</span></div>
      ${cat(0, tr('橘猫挥着小旗跳起来', 'A tabby waving a flag'))}
      <p>${tr('这一天，你发了', 'You sent')} <em>${number(data.busiest.count)}</em> ${tr('条消息。', data.busiest.count === 1 ? 'message that day.' : 'messages that day.')}</p>
    </div>`,
  () =>
    data.demo
      ? `
    <div class="timeline">
      <div class="eyebrow">Sunday, Oct 18</div>
      <h2>${tr('还记得那张地图吗？', 'Remember that map?')}</h2>
      <p>${tr('早上，你想把散落在手机里的旅行照片，<br>放到一张能点开的地图上。', 'You wanted a map that opened your travel photos with a tap.')}</p>
      <ol>
        <li><time>09:12</time><p>${tr('“先从去年去过的那几个城市试试。”', '“Start with last year&#39;s trip.”')}</p></li>
        <li><time>16:40</time><p>${tr('第一张照片贴在了海边。你让 AI 把图钉换成手绘的小旗子。', 'A photo by the sea. Then you swapped the pins for hand-drawn flags.')}</p></li>
        <li><time>23:18</time><p>${tr('“好了，给我妈发过去看看。”', '“It works! Let&#39;s send it to Mom.”')}</p></li>
      </ol>
      <div class="place">${icon('heart')} ${tr('妈妈最先点开了哪座城呢？', 'Which city did she open first?')}</div>
    </div>`
      : personalPage(),
  () => `
    <div class="night">
      <h2>${en ? 'Your busiest hour' : data.hour >= 20 ? '你的灵感，喜欢晚一点来' : '你的灵感，常在' + period(data.hour) + '来'}</h2>
      <div class="clock">${pad(data.hour)}:00${icon('star')}</div>
      ${data.hour >= 18 || data.hour < 6 ? cat(1, tr('橘猫睡在合上的电脑上，天上挂着一弯月亮', 'A cat napping under the moon')) : cat(3, tr('橘猫坐着纸飞机飞向天空', 'A cat flying on a paper plane'))}
      <p>${en ? 'This hour had the most messages<br>across your year.' : '一年里，你最常在' + pad(data.hour) + ':00 到 ' + pad(data.hour + 1) + ':00<br>写下新的消息。'}</p>
    </div>`,
  () => `
    <div class="rhythm">
      <div class="eyebrow">Around the clock</div>
      <h2>${tr('把这一年，叠成一天', 'A year in 24 hours')}</h2>
      <p>${hourRange(data.hour)}${tr(' 这一小时，', '')}<br>${tr('你一共发出了', 'You sent')} <em>${number(data.hours[data.hour])}</em> ${tr('条消息。', data.hours[data.hour] === 1 ? 'message.' : 'messages.')}</p>
      <div class="chart" aria-label="${tr('每小时消息量', 'Messages by hour')}">${data.hours.map((n, i) => `<button class="${i === data.hour ? 'top' : ''}" aria-label="${hourRange(i)} · ${messages(n)}"><i style="height:${Math.max(1, (n / Math.max(...data.hours)) * 100)}%"></i>${i % 6 === 0 || i === 23 ? `<span>${pad(i)}</span>` : ''}</button>`).join('')}</div>
      <div class="readout" aria-live="polite"></div>
      <div class="streak"><span class="tape"></span>${tr('最长的一段连续记录', 'Your longest streak')}<br><b>${tr(data.longest + ' 天', plural(data.longest, 'day'))}</b><br>${shortDate(data.start)} — ${shortDate(data.end)}</div>
    </div>`,
  () => `
    <div class="dear">
      <div class="eyebrow">Dear future me,</div>
      <h2>${tr('写给明年的我', 'A note for next year')}</h2>
      <label for="memo">${tr('这一年，最想记住的是什么？', 'What do you want to remember?')}</label>
      <textarea id="memo" placeholder="${en ? 'That first little tool that worked.' : data.demo ? '比如，和妈妈一起重走那段海边的路。' : '比如，第一个真正用起来的小工具。'}" rows="3" maxlength="48" spellcheck="false"></textarea>
      <div class="memoNote">${tr('刷新后清空，不会出现在分享卡上。', 'Cleared on reload. Never added to postcards.')}</div>
      <button id="saveMemo" hidden>${tr('另存私信 · TXT', 'Save private note · TXT')}</button>
      ${cat(2, tr('橘猫执笔写信', 'A cat writing a letter'))}
    </div>`,
  () => `
    <div class="ending">
      ${icon('star', 'lastStar')}
      <h2>${tr('明年，还一起吗？', 'Same time next year?')}</h2>
      ${cat(3, tr('橘猫坐上蓝色纸飞机飞向明年', 'A cat flying into next year'))}
      <p>${tr('这一年的 <em>' + number(data.total) + '</em> 条消息里，<br>总有一句，后来成了真的。', 'Which idea from this year<br>will you take into the next?')}</p>
      <button class="sticky" id="makeCard"><span class="tape"></span>${tr('挑一张年度明信片', 'Pick a postcard')} ${icon('arrow')}</button>
    </div>`,
];

function personalPage() {
  const { first, last, hours } = data.peakTimes;
  const h = hours.indexOf(Math.max(...hours));
  const date = peakDate.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
  const one = data.busiest.count === 1;
  return `<div class="timeline personal">
    <div class="eyebrow">${date}</div>
    <h2>${tr('那天，你在忙些什么？', 'What were you making?')}</h2>
    <p>${shortDate(peak)} · ${messages(data.busiest.count)}</p>
    <ol>
      <li><time>${first}</time><p>${one ? tr('这一天，只有这一条记录。', 'One message that day.') : tr('你发出了当天的第一条消息。', 'Your first message of the day.')}</p></li>
      ${one ? '' : '<li><time>' + hourRange(h) + '</time><p>' + tr('最热闹的这一小时，有 ', 'Peak hour · ') + messages(hours[h]) + '</p></li><li><time>' + last + '</time><p>' + tr('这一天的消息，写到了这里。', 'Your last message of the day.') + '</p></li>'}
    </ol>
    <label for="memory">${tr('给这一天起个名字', 'Give this day a title')}</label>
    <input id="memory" maxlength="18" type="text" spellcheck="false" autocomplete="off" placeholder="${tr('只留在这次翻阅里', 'Only for this visit')}"/>
  </div>`;
}
let memory = '';
let current = 0,
  single,
  memo = '',
  selectedDay = data.days.findIndex((d) => d.key === peak);
$('#tabs').innerHTML = chapters
  .map(
    (name, i) =>
      `<button title="${name}" aria-label="${name}" data-page="${i * 2}">${icon(names[i])}</button>`,
  )
  .join('');
$('#loops').innerHTML = [56, 116, 176, 444, 504, 564]
  .map((n) => `<div class="loop" style="top:${n}px"><i></i></div>`)
  .join('');
function calendar() {
  const grid = $('#calendar');
  let index = 0;
  for (let month = 0; month < 12; month++) {
    const days = data.days.filter((d) => dayDate(d.key).getUTCMonth() === month);
    const offset = (dayDate(days[0].key).getUTCDay() + 6) % 7;
    const sheet = document.createElement('div');
    sheet.className = 'month';
    sheet.innerHTML =
      `<button class="monthName" aria-label="${tr('放大' + (month + 1) + '月', 'Zoom into ' + monthLabel(month + 1))}">${monthLabel(month + 1)}</button>` +
      days
        .map((d, i) => {
          const label = shortDate(d.key) + ' · ' + messages(d.count);
          const n = index++;
          return `<button tabindex="${n === selectedDay ? 0 : -1}" data-day="${n}" style="--color:${inkFor(d.count)};${i === 0 ? 'grid-column-start:' + (offset + 1) : ''}" aria-label="${label}" class="${d.key === peak ? 'peak' : ''}"></button>`;
        })
        .join('');
    sheet.querySelector('.monthName').onclick = () => monthView(days);
    grid.append(sheet);
  }
  const cells = [...grid.querySelectorAll('[data-day]')];
  const show = (cell) => {
    grid.querySelector('.on')?.classList.remove('on');
    cell.classList.add('on');
    $('#dayNote').textContent = cell.getAttribute('aria-label');
  };
  const select = (cell) => {
    cells[selectedDay].tabIndex = -1;
    selectedDay = +cell.dataset.day;
    cell.tabIndex = 0;
    show(cell);
  };
  for (const cell of cells) {
    cell.onpointerenter = () => show(cell);
    cell.onfocus = () => select(cell);
    cell.onclick = () => {
      select(cell);
      if (cell.classList.contains('peak')) move(2);
      else if (single || matchMedia('(pointer: coarse)').matches) {
        const key = data.days[selectedDay].key;
        monthView(
          data.days.filter((d) => d.key.slice(0, 7) === key.slice(0, 7)),
          key,
        );
      }
    };
    cell.onkeydown = (e) => {
      const delta = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: -7, ArrowDown: 7 }[e.key];
      if (delta) {
        e.preventDefault();
        e.stopPropagation();
        cells[Math.min(cells.length - 1, Math.max(0, selectedDay + delta))].focus();
      }
    };
  }
  grid.onpointerleave = () => {
    if (grid.contains(document.activeElement) && document.activeElement.hasAttribute('data-day'))
      show(document.activeElement);
    else {
      grid.querySelector('.on')?.classList.remove('on');
      $('#dayNote').textContent = tr('点月份，放大看看', 'Tap a month to zoom');
    }
  };
}
function monthView(days, key) {
  const dlg = $('#monthDlg'),
    dates = $('#dates'),
    link = $('#peakLink');
  const month = Number(days[0].key.slice(5, 7));
  const start = (dayDate(days[0].key).getUTCDay() + 6) % 7;
  $('#monthTitle').textContent = en
    ? monthLabel(month) + ' ' + year
    : year + ' 年 ' + month + ' 月';
  dates.innerHTML =
    [...tr('一二三四五六日', 'MTWTFSS')].map((label) => '<span>' + label + '</span>').join('') +
    days
      .map(
        (d, i) =>
          '<button aria-label="' +
          shortDate(d.key) +
          ' · ' +
          messages(d.count) +
          '" style="background:' +
          (d.key === peak ? '#cf523e' : inkFor(d.count)) +
          ';color:' +
          (d.count >= 22 ? 'white' : '#142332') +
          ';' +
          (i ? '' : 'grid-column-start:' + (start + 1)) +
          '">' +
          (i + 1) +
          '</button>',
      )
      .join('');
  const buttons = [...dates.querySelectorAll('button')];
  const select = (i) => {
    buttons.forEach((b, n) => b.setAttribute('aria-pressed', n === i ? 'true' : 'false'));
    const day = days[i];
    $('#dateNote').textContent =
      (en ? shortDate(day.key) : Number(day.key.slice(8)) + ' 日') +
      ' · ' +
      messages(day.count) +
      (day.key === peak ? tr(' · 全年最多', ' · Peak') : '');
    link.hidden = day.key !== peak;
  };
  buttons.forEach((b, i) => {
    b.onclick = () => select(i);
    b.onfocus = () => select(i);
  });
  link.onclick = () => {
    dlg.close();
    move(2);
  };
  select(
    key
      ? days.findIndex((d) => d.key === key)
      : days.indexOf(days.reduce((a, b) => (a.count >= b.count ? a : b))),
  );
  dlg.showModal();
}
function render(dir = 0) {
  const first = single ? current : current - (current % 2);
  const count = single ? 1 : 2;
  const indices = Array.from({ length: count }, (_, i) => first + i);
  spread.innerHTML = indices
    .map(
      (
        i,
        j,
      ) => `<section class="page p${i} ${j === 0 ? 'left' : 'right'} ${i % 2 ? 'grid' : 'blank'}" aria-label="${chapters[Math.floor(i / 2)]} · ${i + 1}">
  ${pages[i]()}<div class="folio">— &nbsp;${pad(i + 1)}&nbsp; —</div></section>`,
    )
    .join('');
  if (dir && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const page = dir > 0 ? spread.lastElementChild : spread.firstElementChild;
    page.animate(
      [
        {
          transform: 'perspective(1600px) rotateY(' + (dir > 0 ? -18 : 18) + 'deg)',
          opacity: 0.4,
          filter: 'brightness(.9)',
        },
        { transform: 'none', opacity: 1, filter: 'none' },
      ],
      { duration: 310, easing: 'ease-out' },
    );
  }
  if ($('#calendar')) {
    calendar();
    if (data.total >= 100000) $('.summary em').classList.add('large');
  }
  if ($('#memory')) {
    $('#memory').value = memory;
    $('#memory').oninput = (e) => {
      memory = e.target.value;
    };
  }
  if ($('#memo')) {
    $('#memo').value = memo;
    const save = $('#saveMemo');
    save.hidden = !memo.trim();
    $('#memo').oninput = (e) => {
      memo = e.target.value;
      save.hidden = !memo.trim();
    };
    save.onclick = () => {
      const text = year + ' · Prompt Diary\n\n' + memo.trim() + '\n';
      const file = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
      const link = document.createElement('a');
      link.download = 'private-note-' + year + '.txt';
      link.href = file;
      link.click();
      setTimeout(() => URL.revokeObjectURL(file), 30000);
    };
  }
  if ($('#makeCard')) $('#makeCard').onclick = () => openShare(0);
  if ($('.chart')) {
    const columns = [...document.querySelectorAll('.chart button')];
    columns.forEach((bar, i) => {
      const read = () => {
        columns.forEach((b) => b.classList.toggle('chosen', b === bar));
        $('.readout').textContent = hourRange(i) + '  ·  ' + messages(data.hours[i]);
      };
      bar.onfocus = read;
      bar.onclick = read;
      bar.onpointerenter = read;
    });
    columns[data.hour].onclick();
  }
  [...$('#tabs').children].forEach((button, i) => {
    if (i === Math.floor(current / 2)) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  $('#progress').innerHTML =
    `<span>${pad(first / count + 1)}</span><i>/</i>${pad(pages.length / count)}`;
  $('#prev').disabled = first === 0;
  $('#next').disabled = first + count >= pages.length;
}
function move(to) {
  const before = current;
  current = Math.min(pages.length - 1, Math.max(0, to));
  if (single ? current !== before : current >> 1 !== before >> 1) render(current - before);
}
function turn(dir) {
  move(single ? current + dir : current - (current % 2) + dir * 2);
}
function layout() {
  const main = $('main');
  const w = main.clientWidth,
    h = main.clientHeight;
  const changed = single !== (w < 820 && h / w > 0.78);
  single = w < 820 && h / w > 0.78;
  const width = single ? 500 : 1000;
  const tall = single && h / w > 1.31;
  const height = tall ? 770 : 620;
  journal.classList.toggle('tall', tall);
  const scale = Math.min(
    (w - (single ? 24 : 76)) / (width + (single ? 55 : 88)),
    (h - 46) / height,
    single ? 1.08 : 1.24,
  );
  journal.classList.toggle('single', single);
  journal.style.transform = 'scale(' + scale + ')';
  frame.style.width = width * scale + 'px';
  frame.style.height = height * scale + 'px';
  if (changed) render();
}
new ResizeObserver(layout).observe($('main'));
layout();
$('#prev').onclick = () => turn(-1);
$('#next').onclick = () => turn(1);
journal.addEventListener('click', (e) => {
  const target = e.target.closest('[data-page]');
  if (target) move(+target.dataset.page);
});
document.addEventListener('keydown', (e) => {
  if (e.target.matches('textarea,input') || $('dialog[open]') || e.ctrlKey || e.altKey || e.metaKey)
    return;
  if (e.key === 'ArrowLeft') turn(-1);
  if (e.key === 'ArrowRight') turn(1);
});
let startTouch;
spread.addEventListener(
  'touchstart',
  (e) => {
    startTouch =
      e.touches.length === 1 && !e.target.closest('textarea,input') ? e.touches[0] : null;
  },
  { passive: true },
);
spread.addEventListener(
  'touchend',
  (e) => {
    if (!startTouch) return;
    const x = e.changedTouches[0].clientX - startTouch.clientX,
      y = e.changedTouches[0].clientY - startTouch.clientY;
    if (Math.abs(x) > 44 && Math.abs(x) > Math.abs(y) * 1.3) turn(x < 0 ? 1 : -1);
    startTouch = null;
  },
  { passive: true },
);
$('#about').onclick = () => $('#aboutDlg').showModal();
for (const dlg of document.querySelectorAll('dialog')) {
  dlg.querySelector('.close').onclick = () => dlg.close();
  dlg.addEventListener('click', (e) => {
    const { left, right, top, bottom } = dlg.getBoundingClientRect();
    if (
      e.target === dlg &&
      (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom)
    )
      dlg.close();
  });
}
