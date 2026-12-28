// Use a separate public-data model. A card never serializes the journal DOM or reads the letter.
const shareModel = Object.freeze({
  year,
  demo: data.demo,
  sources: data.sources.slice(),
  active: data.active,
  total: data.total,
  counts: data.days.map((d) => d.count),
  date: data.busiest.key,
  peakCount: data.busiest.count,
  hour: data.hour,
  hours: data.hours.slice(),
});
const shareDialog = $('#shareDlg'),
  saveLink = $('#save');
const choices = [...document.querySelectorAll('.choices button')];
let drawID = 0,
  cardURL = '';
function openShare(card) {
  shareDialog.showModal();
  choose(card);
}
$('#shareButton').onclick = () => openShare(Math.floor(current / 2) % 3);
choices.forEach((button, i) => (button.onclick = () => choose(i)));
shareDialog.addEventListener('close', () => {
  drawID++;
  if (cardURL) URL.revokeObjectURL(cardURL);
  cardURL = '';
  saveLink.removeAttribute('href');
});
saveLink.addEventListener('click', () => {
  $('#saveStatus').textContent = tr(
    '已请求下载。如果没有自动保存，可长按图片。',
    'Download requested. You can also press and hold the image.',
  );
});
async function choose(which) {
  const id = ++drawID;
  choices.forEach((button, i) =>
    button.setAttribute('aria-pressed', i === which ? 'true' : 'false'),
  );
  $('#saveStatus').textContent = '';
  saveLink.removeAttribute('href');
  try {
    await Promise.all([
      $('#typing').decode(),
      $('#cats').decode(),
      document.fonts.load('700 80px Pen'),
      document.fonts.load('28px Diary'),
    ]);
    if (id !== drawID) return;
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1440;
    paintCard(shareModel, which, canvas);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('PNG unavailable');
    if (id !== drawID) return;
    if (cardURL) URL.revokeObjectURL(cardURL);
    cardURL = URL.createObjectURL(blob);
    const preview = $('#poster');
    preview.src = cardURL;
    preview.alt = choices[which].textContent + tr('，年度手帐分享卡', ' postcard');
    saveLink.download = 'prompt-diary-' + year + '-' + ['year', 'day', 'hour'][which] + '.png';
    saveLink.href = cardURL;
  } catch {
    $('#saveStatus').textContent = tr(
      '图片生成失败，请重新选择一张卡片。',
      'Could not render. Please select a card again.',
    );
  }
}
function paintCard(model, which, canvas) {
  const ctx = canvas.getContext('2d');
  const ink = '#273449',
    blue = '#305c9d',
    red = '#d9533b',
    gold = '#fed45b',
    cream = '#fffbee';
  const angle = (a) => (a * Math.PI) / 180;
  const group = (x, y, rotate, draw) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle(rotate));
    draw();
    ctx.restore();
  };
  const rect = (x, y, w, h, c, r = 0) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fillStyle = c;
    ctx.fill();
  };
  const shape = (d, c, stroke, width = 1) => {
    const p = new Path2D(d);
    if (c) {
      ctx.fillStyle = c;
      ctx.fill(p);
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke(p);
    }
  };
  const type = (str, x, y, size, family = 'Diary', color = ink, weight = 0, align = 'center') => {
    ctx.fillStyle = ctx.strokeStyle = color;
    ctx.textAlign = align;
    ctx.font = (family === 'Pen' ? '700 ' : '400 ') + size + 'px ' + family;
    ctx.fillText(str, x, y);
    if (weight) {
      ctx.lineWidth = weight;
      ctx.strokeText(str, x, y);
    }
  };
  const star = (x, y, r) => {
    group(x, y, 8, () => {
      ctx.scale(r, r);
      shape('M0 -20 Q4 -4 19 0 Q3 4 0 20 Q-4 4 -19 1 Q-3 -4 0 -20Z', gold, '#754a30', 1.7);
    });
  };
  const stamp = (x, y) => {
    group(x, y, 13, () => {
      ctx.globalAlpha = 0.83;
      const color = '#ca523e';
      for (const r of [43, 39]) {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, 2 * Math.PI);
        ctx.strokeStyle = color;
        ctx.lineWidth = r === 43 ? 1.7 : 0.8;
        ctx.stroke();
      }
      for (let k = -1; k <= 1; k++)
        group(0, k * 8, 0, () => shape('M-90 -2C-72 -15 -61 9 -35 -2', null, color, 1.7));
      [...'PROMPT DIARY'].forEach((letter, i) =>
        group(0, 0, -70 + i * 12.7, () => type(letter, 0, -28, 8.7, 'monospace', color, 0.25)),
      );
      shape('M-13 2 Q-13 -4 -8 -6 Q0 -18 7 -7 Q17 0 12 4 Q9 6 2 4 Q-13 7 -13 2', color);
      for (const [a, b] of [
        [-13, -8],
        [-6, -15],
        [5, -15],
        [13, -8],
      ]) {
        ctx.beginPath();
        ctx.ellipse(a, b, 2.6, 3.7, angle(a * 2), 0, 2 * Math.PI);
        ctx.fill();
      }
      type(String(model.year), 0, 19, 14, 'monospace', color, 0.45);
      shape('M-21 23 H21', null, color, 1.4);
      type('• • •', 0, 33, 9, 'monospace', color);
    });
  };
  ctx.scale(2, 2);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  rect(0, 0, 540, 720, cream);
  for (let x = 0; x < 540; x += 20) rect(x, 0, 0.65, 720, '#8298a420');
  for (let y = 0; y < 720; y += 20) rect(0, y, 540, 0.65, '#8298a420');
  group(40, 35, -36, () => {
    rect(-112, -20, 224, 40, ['#a3bc9e', '#ec9e83', '#91b2d7'][which]);
    for (let k = -112; k < 112; k += 19) rect(k, -20, 9.5, 40, '#fffae85e');
    for (let k = -20; k < 20; k += 19) rect(-112, k, 224, 9.5, '#fffae85e');
  });
  stamp(484, 55);
  group(270, 48, -3, () => {
    type(model.year + '', 0, 10, 44, 'Pen', blue, 0.45);
    shape('M-87 0L-60 1M60 1L86 0', null, blue, 2);
  });
  group(270, 113, -3, () => {
    if (en)
      type(
        ['My year with AI', 'My busiest day', 'My busiest hour'][which],
        0,
        0,
        41,
        'Pen',
        ink,
        0.5,
      );
    else
      type(
        [
          '这一年，和 AI 一起',
          '和 AI 聊得最多的一天',
          '我的灵感，常在' + period(model.hour) + '来',
        ][which],
        0,
        0,
        34,
        'Diary',
        ink,
        1.15,
      );
    shape('M-96 14Q-20 7 105 13Q49 13 -18 19', null, red, 2.1);
  });
  group(270, 212, -3, () => {
    const w = (en ? [126, 114, 116] : [102, 149, 116])[which];
    shape('M-' + w + ' -10 L' + w + ' -14 l-2 12 l4 9 L-' + w + ' 9 l3 -11Z', '#ffe78e');
    if (which === 0) {
      type(String(model.active), en ? -50 : -22, 0, 104, 'Pen', blue, 1);
      if (en) type(model.active === 1 ? 'day' : 'days', 70, 0, 51, 'Pen', ink, 0.4);
      else type('天', 73, 0, 42, 'Diary', ink, 1);
      group(en ? 158 : 132, -26, 12, () =>
        shape('M0 14Q-22 1 -13 -9Q-7 -14 0 -5Q7 -16 14 -8Q20 -1 0 14Z', '#ed6a53', '#a63228', 1.4),
      );
      star(en ? -158 : -135, -29, 0.7);
    } else if (which === 1) {
      if (en) type(dateLabel(model.date), 0, 0, 88, 'Pen', blue, 0.8);
      else {
        type(String(+model.date.slice(5, 7)), -112, 0, 90, 'Pen', blue, 0.8);
        type('月', -52, 0, 35, 'Diary', ink, 1);
        type(String(+model.date.slice(8)), 25, 0, 90, 'Pen', blue, 0.8);
        type('日', 94, 0, 35, 'Diary', ink, 1);
      }
      star(148, -45, 0.62);
    } else {
      type(pad(model.hour) + ':00', 0, 0, 99, 'Pen', blue, 1);
      star(-143, -37, 0.57);
      star(145, -40, 0.82);
    }
  });
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  if (which === 0) ctx.drawImage($('#typing'), 76, 235, 388, 259);
  else
    ctx.drawImage(
      $('#cats'),
      (which - 1) * 768,
      which === 2 && model.hour >= 6 && model.hour < 18 ? 512 : 0,
      768,
      512,
      72,
      225,
      396,
      264,
    );
  ctx.restore();
  const lines = en
    ? [
        'I sent ' + messages(model.total) + ' this year',
        'I sent ' + messages(model.peakCount) + ' that day',
        messages(model.hours[model.hour]) + ' during this hour',
      ]
    : [
        '我给 AI 写了 ' + number(model.total) + ' 条消息',
        '那天，我写下了 ' + model.peakCount + ' 条消息',
        '这个小时里，我写下了 ' + model.hours[model.hour] + ' 条消息',
      ];
  type(lines[which], 270, 530, en ? 21 : 24, 'Diary', ink, 0.48);
  if (which === 0) {
    const offset = (new Date(Date.UTC(model.year, 0, 1)).getUTCDay() + 6) % 7;
    model.counts.forEach((n, i) => {
      const pos = i + offset;
      rect(
        59 + 8 * Math.floor(pos / 7),
        553 + 8 * (pos % 7),
        6.4,
        6.4,
        i === (dayDate(model.date) - Date.UTC(model.year, 0, 1)) / 86400000 ? red : inkFor(n),
        1.35,
      );
    });
  } else if (which === 1) {
    const month = Number(model.date.slice(5, 7)),
      monthStart = Date.UTC(model.year, month - 1, 1);
    const start = (monthStart - Date.UTC(model.year, 0, 1)) / 86400000;
    const counts = model.counts.slice(
      start,
      start + new Date(Date.UTC(model.year, month, 0)).getUTCDate(),
    );
    counts.forEach((n, i) => {
      const h = Math.max(2, (60 * n) / model.peakCount);
      rect(70 + i * 13, 610 - h, 10, h, i === Number(model.date.slice(8)) - 1 ? red : '#709ace', 2);
    });
    const day = Number(model.date.slice(8));
    if (day > 4) type(pad(month) + '.01', 84, 627, 15, 'Pen');
    type(pad(month) + '.' + pad(day), 75 + 13 * (day - 1), 627, 15, 'Pen', red);
    if (day < counts.length - 3)
      type(pad(month) + '.' + counts.length, 75 + 13 * (counts.length - 1), 627, 15, 'Pen');
  } else {
    model.hours.forEach((n, i) => {
      const h = Math.max(2, (60 * n) / model.hours[model.hour]);
      rect(67 + i * 17, 610 - h, 13, h, i === model.hour ? red : '#709ace', 2);
      if (i % 6 === 0 || i === 23) type(pad(i), 73 + i * 17, 627, 15, 'Pen');
    });
  }
  ctx.setLineDash([4, 5]);
  shape('M42 649 L498 649', null, '#a6a796', 0.8);
  ctx.setLineDash([]);
  type('Prompt Diary', 42, 691, 27, 'Pen', ink, 0, 'left');
  type(
    model.sources.join(' × ') + (model.demo ? tr('  ·  示例手帐', '  ·  Demo') : ''),
    498,
    689,
    15,
    'Diary',
    '#50617a',
    0,
    'right',
  );
  // Faint paper grain. Keep it deterministic across exports.
  let seed = 238;
  const pixels = ctx.getImageData(0, 0, 1080, 1440);
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const delta = (seed / 4294967296) * 14 - 7;
    for (let c = 0; c < 3; c++) pixels.data[i + c] += delta;
  }
  ctx.putImageData(pixels, 0, 0);
}
