// 首页：七境地图与站点卡、三条路线、诗画短片、诗路护照、贯穿全页的红线
(() => {
  'use strict';
  const catalogue = window.JIANGHAI_CATALOG;
  const stations = Object.fromEntries(window.JIANGHAI_DISTRICTS.map(d => [d.id, d]));
  const order = Object.keys(stations);
  const $ = id => document.getElementById(id);
  const mapUrl = id => 'exhibit.html#p=' + id;
  const regionUrl = id => 'exhibit.html#d=' + id;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const make = (tag, props = {}, ...kids) => { const node = Object.assign(document.createElement(tag), props); node.append(...kids); return node; };
  const svg = (tag, attrs = {}, ...kids) => { const node = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const key in attrs) node.setAttribute(key, attrs[key]); node.append(...kids); return node; };
  document.documentElement.classList.add('js');

  const pictures = {
    haimen: ['张謇纪念馆'], tongzhou: ['通州实景'],
    rugao: ['如皋水绘园', 'Howhowforever', 'CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0/', 'https://commons.wikimedia.org/wiki/File:%E6%B0%B4%E7%BB%98%E5%9B%AD.jpg'],
    rudong: ['如东小洋口滩涂', 'Alastair Rae', 'CC BY-SA 2.0', 'https://creativecommons.org/licenses/by-sa/2.0/'],
    haian: ['海安青墩遗址', 'Howhowforever', 'CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0/', 'https://commons.wikimedia.org/wiki/File:%E9%9D%92%E5%A2%A9%E9%81%97%E5%9D%80.jpg'],
    qidong: ['启东海堤观景台'], nantong: ['狼山风景名胜区']
  };
  const keywords = { haimen: '故里', tongzhou: '寻根', rugao: '慢游', rudong: '向海', haian: '探古', qidong: '追光', nantong: '读城' };
  const quotes = {
    haimen: ['十千吉贝资维耦，五万飞轳跂报章。', '《第三纺织厂开工祀土礼成有作》'],
    tongzhou: ['钟声随鸟远，河势趁林回。', '《过排河观》'],
    rugao: ['青苍一撮土，蟠郁百年根。', '《盆松》'],
    rudong: ['堤下潮痕堤上草，未妨早晚有高低。', '《沈堤》'],
    haian: ['林月濛濛天影压，岸风飒飒涨痕消。', '《过太平桥》'],
    qidong: ['新世界，垦牧乡。新少年，小学生。', '《垦牧乡小学校歌》'],
    nantong: ['乐工兴事，厚其生谓生。', '《题大生纱厂》题联']
  };

  /* ---------- 七境地图：按真实区界画，56 处地点也按坐标落位 ---------- */
  const mapBox = $('realmMap');
  const project = ([lon, lat]) => [(lon - 120.202) * 564, (32.712 - lat) * 667];
  const land = {}, label = {};
  let pins, tip, tie, knot, spotOf;
  function thin(points, limit) {                                      // 删掉肉眼看不出差别的点
    const keep = new Uint8Array(points.length); keep[0] = keep[points.length - 1] = 1;
    const stack = [[0, points.length - 1]];
    while (stack.length) {
      const [a, b] = stack.pop(); const [ax, ay] = points[a], [bx, by] = points[b], dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1e-9;
      let far = 0, at = 0;
      for (let i = a + 1; i < b; i++) { const d = len < 1e-6 ? Math.hypot(points[i][0] - ax, points[i][1] - ay) : Math.abs((points[i][0] - ax) * dy - (points[i][1] - ay) * dx) / len; if (d > far) { far = d; at = i; } }
      if (far > limit) { keep[at] = 1; stack.push([a, at], [at, b]); }
    }
    return points.filter((_, i) => keep[i]);
  }
  function outline(rings) {
    return rings.map(ring => {
      const all = ring.map(project), half = all.length >> 1;           // 首尾相接的环，分两段简化
      return 'M' + [...thin(all.slice(0, half + 1), 1.5), ...thin(all.slice(half), 1.5).slice(1)].map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z';
    }).join('');
  }
  // 地名标在哪：在区中心附近挪一挪，避免互相压住
  const nudge = { haimen: [8, -6], tongzhou: [0, -14], rugao: [-14, -16], rudong: [6, -12], haian: [-18, -14], qidong: [4, 0], nantong: [-30, -22] };
  function drawMap() {
    const bounds = window.NANTONG_BOUNDARIES;
    if (!bounds) return;
    const root = svg('svg', { viewBox: '-26 -44 1052 800', role: 'group', 'aria-label': '南通七境地图' });
    root.append(svg('defs', {},
      svg('pattern', { id: 'calico', width: 330, height: 330, patternUnits: 'userSpaceOnUse' }, svg('image', { href: 'assets/home/calico.webp', width: 330, height: 330 }))));
    root.append(svg('text', { class: 'water', x: 905, y: 150, transform: 'rotate(58 905 150)' }), svg('text', { class: 'water', x: 300, y: 640, transform: 'rotate(31 300 640)' }));
    root.querySelectorAll('.water')[0].textContent = '黄海'; root.querySelectorAll('.water')[1].textContent = '长江';
    const lands = svg('g'), names = svg('g');
    for (const id of [...order].sort((a, b) => bounds[b].center[1] - bounds[a].center[1])) {
      const d = outline(bounds[id].rings), district = stations[id];
      const group = svg('g', { class: 'rg', tabindex: 0, role: 'button', 'data-station': id, 'aria-label': '第' + (order.indexOf(id) + 1) + '站，' + district.name + '，' + keywords[id], style: '--c:' + district.color });
      for (let i = 0; i < 8; i++) group.append(svg('path', { class: 'wall', d, style: '--i:' + i }));
      group.append(svg('path', { class: 'top', d }), svg('path', { class: 'cloth', d }), svg('path', { class: 'edge', d }));
      lands.append(group); land[id] = group;
    }
    const spots = svg('g');
    for (const place of catalogue) { const [x, y] = project(place.coords); spots.append(svg('circle', { class: 'spot', cx: x.toFixed(1), cy: (y - 7).toFixed(1), r: 3.4 })); }
    const centers = order.map(id => { const [x, y] = project(bounds[id].center); return [x + nudge[id][0], y + nudge[id][1] - 7]; });
    order.forEach((id, i) => {
      const [x, y] = centers[i], number = svg('text', { class: 'no', x, y: y + 5.5 }), name = svg('text', { x, y: y + 52 });
      number.textContent = i + 1; name.textContent = stations[id].name;
      const group = svg('g', { class: 'rn' }, svg('circle', { cx: x, cy: y, r: 15 }), number, name); names.append(group); label[id] = group;
    });
    spotOf = Object.fromEntries(order.map((id, i) => [id, centers[i]]));
    tie = svg('path', { class: 'tie' }); knot = svg('circle', { class: 'knot', r: 6 });
    pins = svg('g', { class: 'pin' });
    root.append(lands, spots, names, pins, tie, knot); mapBox.replaceChildren(root);
    tip = make('span', { className: 'realm-tip', hidden: true }); mapBox.append(tip);
    root.addEventListener('pointerover', event => {
      const link = event.target.closest?.('.pin a'); if (!link) { tip.hidden = true; return; }
      const box = mapBox.getBoundingClientRect(), at = link.getBoundingClientRect(); tip.textContent = link.getAttribute('aria-label'); tip.hidden = false; tip.style.left = at.left + at.width / 2 - box.left + 'px'; tip.style.top = at.top - box.top + 'px';
    });
    root.addEventListener('pointerleave', () => { tip.hidden = true; });
  }
  // 一根红线，从选中的地方牵到它的卡片
  function pull(id) {
    if (!tie) return;
    const [x, y0] = spotOf[id], y = y0 - 19, side = innerWidth > 1080, frame = mapBox.firstChild.getScreenCTM(), card = $('stationPanel').getBoundingClientRect();
    const ex = side ? (card.left - frame.e) / frame.a : 500, ey = side ? (card.top + 232 - frame.f) / frame.d : (card.top - frame.f) / frame.d;
    const d = side ? `M${x + 17} ${y}C${x + 120} ${y - 60} ${ex - 150} ${ey + 46} ${ex} ${ey}` : `M${x} ${y + 70}C${x} ${y + 170} ${ex} ${ey - 150} ${ex} ${ey}`;
    tie.setAttribute('d', d); knot.setAttribute('cx', ex); knot.setAttribute('cy', ey);
    if (calm.matches) return;
    const length = tie.getTotalLength();
    tie.animate([{ strokeDasharray: '0 ' + length, opacity: 1 }, { strokeDasharray: length + ' 0' }], { duration: 760, easing: 'cubic-bezier(.4,0,.2,1)' });
    knot.animate([{ r: 0 }, { r: 0, offset: .7 }, { r: 9, offset: .88 }, { r: 6 }], { duration: 900 });
  }

  /* ---------- 站点卡 ---------- */
  let selected = 'haimen';
  function selectStation(id, animate = false) {
    selected = id;
    const entries = catalogue.filter(p => p.area === id), first = entries[0], [name, author, licence, licenceUrl, source] = pictures[id];
    for (const node of document.querySelectorAll('[data-station]')) { const on = node.dataset.station === id; node.classList.toggle('active', on); node.setAttribute('aria-pressed', String(on)); }
    for (const key in label) label[key].classList.toggle('active', key === id);
    $('stationNo').textContent = String(order.indexOf(id) + 1).padStart(2, '0');
    $('stationName').textContent = first.region;
    $('stationKeyword').textContent = keywords[id];
    const photo = $('stationPhotoImage'), caption = $('stationPhotoCaption');
    photo.src = 'assets/home/area-' + id + '.webp'; photo.alt = name;
    caption.replaceChildren(name);
    if (author) {
      caption.append(' · ' + author + ' · ', make('a', { href: licenceUrl, textContent: licence, target: '_blank', rel: 'noopener noreferrer' }));
      if (source) caption.append(' · ', make('a', { href: source, textContent: '原图', target: '_blank', rel: 'noopener noreferrer' }));
    }
    $('stationPoemQuote').replaceChildren('“' + quotes[id][0] + '”', make('small', { textContent: '张謇 ' + quotes[id][1] }));
    $('storyTrace').textContent = first.description.split('。').slice(0, 2).join('。') + '。';
    $('storyPlaces').replaceChildren(...entries.map(p => make('a', { href: mapUrl(p.id), textContent: p.name })));
    $('storyToday').textContent = '《' + first.title + '》' + (first.pages ? ' ' + first.pages : '') + (entries.length > 1 ? ' 等 ' + new Set(entries.map(p => p.title)).size + ' 种' : '');
    const task = window.JIANGHAI_FEATURED_WALKS[id];
    $('stationTask').textContent = window.JIANGHAI_WALKS[task].question;
    $('stationTaskLink').href = mapUrl(task) + '&walk=1';
    $('stationOpen').onclick = () => location.assign(regionUrl(id));
    $('stationFeature').onclick = () => location.assign(mapUrl(first.id));
    if (pins) {
      tip.hidden = true;
      pins.replaceChildren(...entries.map((p, k) => { const [x, y] = project(p.coords); return svg('a', { href: mapUrl(p.id), 'aria-label': p.name, style: '--k:' + k }, svg('circle', { cx: x.toFixed(1), cy: (y - 26).toFixed(1), r: 7 })); }));
    }
    pull(id);
    if (animate) window.ZJPolish?.animateSwap($('stationPanel'));
  }
  drawMap();
  for (const node of document.querySelectorAll('[data-station]')) {
    node.addEventListener('click', () => { selectStation(node.dataset.station, true); if (innerWidth < 720 && node.classList.contains('rg')) $('stationPanel').scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }); });
    if (node instanceof SVGElement) node.addEventListener('keydown', event => { if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); selectStation(node.dataset.station, true); } });
  }
  // 今天去哪：灯在七个地方之间转，越转越慢，停在哪儿就是哪儿
  let drawing = false;
  $('todayBtn').addEventListener('click', () => {
    if (drawing) return;
    const others = order.filter(id => id !== selected), pick = others[Math.floor(Math.random() * others.length)];
    const finish = () => { selectStation(pick, true); window.ZJPolish?.toast('今天去' + stations[pick].name); drawing = false; };
    if (calm.matches || !land[pick]) return finish();
    drawing = true; const realm = mapBox.closest('.realm'); realm.classList.add('is-draw');
    // 按时间走，不按次数走：机器慢时少闪几下，总时长不变
    const from = order.indexOf(selected), steps = 8 + (order.indexOf(pick) - from + 7) % 7, start = performance.now(); let shown = -1;
    (function hop() {
      const t = Math.min(1, (performance.now() - start) / 1500), at = Math.min(steps, 1 + Math.floor(steps * (1 - (1 - t) ** 2.4)));
      if (at !== shown || t === 1) { shown = at; Object.values(land).forEach(node => node.classList.remove('flash')); }
      if (t === 1) { realm.classList.remove('is-draw'); return finish(); }
      land[order[(from + at) % 7]].classList.add('flash');
      setTimeout(hop, 40);
    })();
  });

  /* ---------- 三条路线 ---------- */
  const routes = { city: [50, 51, 42], haimen: [2, 1, 3], coast: [45, 49, 48] };
  for (const card of document.querySelectorAll('[data-guide]')) {
    card.querySelector('ol').replaceChildren(...routes[card.dataset.guide].map(n => catalogue[n - 1]).map(p => make('li', {}, make('a', { href: mapUrl(p.id) }, p.name, make('span', { textContent: p.region })))));
  }

  /* ---------- 诗画短片：点开放大看 ---------- */
  let box;
  document.addEventListener('click', event => {
    const button = event.target.closest('.work-play'); if (!button) return;
    if (!box) {
      box = make('dialog', { className: 'film-box' }); box.setAttribute('aria-labelledby', 'film-box-title');
      box.append(make('header', {}, make('h2', { id: 'film-box-title' }), make('button', { type: 'button', textContent: '关闭', onclick: () => box.close() })), make('video', { controls: true, playsInline: true }));
      box.addEventListener('close', () => { const film = box.querySelector('video'); film.pause(); film.removeAttribute('src'); film.load(); });
      document.body.append(box);
    }
    const film = box.querySelector('video'); box.querySelector('h2').textContent = '《' + button.closest('.work').querySelector('h3').textContent + '》';
    film.poster = button.querySelector('img').currentSrc; film.src = button.dataset.film; box.showModal(); film.play().catch(() => {});
  });

  /* ---------- 护照：印章、观察卡（数据库、键名都沿用原来的） ---------- */
  const noteUrls = new Set();
  const glyphs = { haimen: '故', tongzhou: '根', rugao: '游', rudong: '海', haian: '古', qidong: '光', nantong: '城' };
  function stamp(district, index) {
    const button = make('button', { type: 'button', className: 'passport-stamp' }); button.setAttribute('aria-label', district.name + '到访印章');
    const mark = make('span', { className: 'passport-stamp-mark' }, make('span', { className: 'seal-number', textContent: String(index + 1).padStart(2, '0') }), make('span', { className: 'seal-glyph', textContent: glyphs[district.id] })); mark.setAttribute('aria-hidden', 'true');
    const action = make('small'); button.append(mark, make('strong', { textContent: district.name }), action);
    button.onclick = async () => {
      if (button.hasAttribute('aria-busy')) return;
      button.setAttribute('aria-busy', 'true'); const adding = button.getAttribute('aria-pressed') !== 'true';
      try {
        await localRecord('visits', 'readwrite', adding ? 'put' : 'delete', adding ? { key: district.id, checkedAt: Date.now() } : district.id);
        button.classList.toggle('just-stamped', adding); await window.refreshVisitMarkers(); dispatchEvent(new Event('zs:stamps'));
        window.ZJPolish?.toast(adding ? '已盖下「' + district.name + '」印章' : '已收回「' + district.name + '」印章');
      } catch { action.textContent = '保存失败，请重试'; } finally { button.removeAttribute('aria-busy'); }
    };
    return button;
  }
  async function refresh() {
    const holder = $('passportStamps'), districts = Object.values(stations);
    try {
      const keys = new Set((await localRecord('visits', 'readonly', 'getAll')).map(r => r.key));
      const notes = (await localRecord('observations', 'readonly', 'getAll')).filter(r => catalogue.some(p => p.id === r.id));
      $('visitCount').textContent = order.filter(id => keys.has(id)).length; $('observationCount').textContent = notes.length;
      if (!holder.querySelector('button')) holder.replaceChildren(...districts.map(stamp));
      districts.forEach((district, i) => { const on = keys.has(district.id), button = holder.children[i]; button.classList.toggle('visited', on); button.setAttribute('aria-pressed', String(on)); button.lastElementChild.textContent = on ? '已盖章' : '盖章'; });
      for (const url of noteUrls) URL.revokeObjectURL(url); noteUrls.clear();
      $('passportNotes').replaceChildren(...notes.map(r => {
        const place = catalogue.find(p => p.id === r.id), card = make('article', { className: 'passport-observation' }, make('a', { href: mapUrl(r.id) + '&note=1', textContent: place.region + ' · ' + place.name }), make('p', { textContent: r.note }));
        if (r.photo instanceof Blob && r.photo.type.startsWith('image/')) { const url = URL.createObjectURL(r.photo); noteUrls.add(url); card.append(make('img', { loading: 'lazy', alt: place.name + ' · 我的走读照片', src: url })); }
        return card;
      }));
      if (!notes.length) $('passportNotes').textContent = '在地点详情中填写观察卡，保存后可在这里重读。';
    } catch { holder.textContent = '当前浏览器未启用本机记录。'; }
  }
  // 画像脚本（catalog-profile.js）要用到这三样，并会在 refreshVisitMarkers 外面再包一层
  Object.assign(window, { stations, catalogue, refreshVisitMarkers: refresh });
  refresh(); addEventListener('pageshow', event => { if (event.persisted) window.refreshVisitMarkers(); });

  /* ---------- 读诗、寻迹、观察、传播 ---------- */
  const readings = [
    ['catalog-43', '《题大生纱厂》题联', '乐工兴事，厚其生谓生。'], ['catalog-05', '《第三纺织厂开工祀土礼成有作》', '十千吉贝资维耦，五万飞轳跂报章。'],
    ['catalog-07', '《过排河观》', '钟声随鸟远，河势趁林回。'], ['catalog-23', '《盆松》', '青苍一撮土，蟠郁百年根。'], ['catalog-24', '《沈堤》', '堤下潮痕堤上草，未妨早晚有高低。'],
    ['catalog-31', '《过太平桥》', '林月濛濛天影压，岸风飒飒涨痕消。'], ['catalog-40', '《垦牧乡小学校歌》', '新世界，垦牧乡。新少年，小学生。']
  ];
  const pick = $('trail-place'), draft = $('trail-copy-text'), status = $('trail-status'), drafts = new Map();
  for (const [id] of readings) { const place = catalogue.find(p => p.id === id); pick.add(new Option(place.region + ' · ' + place.name, id)); }
  function showStop() {
    const id = pick.value, place = catalogue.find(p => p.id === id), [, work, quote] = readings.find(row => row[0] === id);
    $('trail-verse').textContent = '“' + quote + '”　' + work;
    $('trail-read').href = mapUrl(id); $('trail-map').href = regionUrl(place.area); $('trail-note').href = mapUrl(id) + '&note=1';
    draft.value = drafts.get(id) ?? (place.region + ' · ' + place.name + '\n“' + quote + '”——张謇' + work + '\n参考书目：《' + place.title + '》' + (place.pages ? '，' + place.pages : '')); status.textContent = '';
  }
  const back = new URLSearchParams(location.search).get('trail'); if (readings.some(([id]) => id === back)) pick.value = back;
  pick.addEventListener('change', showStop); draft.oninput = () => drafts.set(pick.value, draft.value);
  $('trail-share-link').onclick = event => { event.preventDefault(); $('trail-share').open = true; draft.focus(); };
  $('trail-add-note').onclick = async () => {
    const id = pick.value;
    try {
      const saved = await localRecord('observations', 'readonly', 'get', id); if (id !== pick.value) return;
      if (!saved?.note) { status.textContent = '这站还没有笔记。点「观察」填写并保存后，就能加入分享稿。'; return; }
      const passage = '我的现场观察：' + saved.note; if (!draft.value.includes(passage)) draft.value += '\n' + passage; drafts.set(id, draft.value); status.textContent = '笔记已加入草稿，可编辑后复制。';
    } catch { status.textContent = '当前浏览器无法读取本机笔记，可以直接填写分享文字。'; }
  };
  $('trail-copy').onclick = async () => {
    try { await navigator.clipboard.writeText(draft.value); status.textContent = '文字已复制，可以发给朋友。'; }
    catch { draft.focus(); draft.select(); status.textContent = '已选中文字，请使用系统的复制操作。'; }
  };
  showStop(); selectStation(selected);
  addEventListener('resize', () => pull(selected));

  /* ---------- 一根红线：从动效版底边缝到书桌，跟着滚动往下走 ---------- */
  const main = $('top');
  (function thread() {
    const wrap = make('div', { className: 'thread' }); wrap.setAttribute('aria-hidden', 'true');
    const line = svg('path'), canvas = svg('svg', {}, line); wrap.append(canvas); main.append(wrap);
    const needle = make('div', { className: 'needle' }); needle.setAttribute('aria-hidden', 'true');
    needle.innerHTML = '<svg viewBox="0 0 13 74" width="13" height="74"><defs><linearGradient id="ndl"><stop offset="0" stop-color="#8d9aa0"/><stop offset=".45" stop-color="#f4f7f7"/><stop offset="1" stop-color="#76858c"/></linearGradient></defs><path d="M6.5 74C4 50 2.600 26 2.700 9 2.800 3 4.300 0 6.500 0s3.700 3 3.800 9c.1 17-1.300 41-3.800 65Z" fill="url(#ndl)" stroke="#5d6c73" stroke-width=".6"/><path d="M6.500 5v13" stroke="#c2412d" stroke-width="2.200" stroke-linecap="round"/></svg>';
    main.append(needle);
    let table = [], top = 0, bottom = 0, shown = -1, want = 0, frame = 0;
    function lay() {
      const w = main.clientWidth, base = main.getBoundingClientRect().top + scrollY, y = el => el.getBoundingClientRect().top + scrollY - base, small = w < 960;
      const gutter = Math.max(small ? 7 : 20, (w - 1240) / 4), L = gutter, R = w - gutter, at = [], pad = parseFloat(getComputedStyle(document.querySelector('.walks .sec-in')).paddingTop) * .86;
      const gate = document.querySelector('.gate'), S = ['route', 'explore', 'project', 'film', 'passport', 'method', 'desk'].map($);
      top = y(gate) + gate.offsetHeight; at.push([small ? w * .5 : w * .46, top]);
      S.forEach((s, i) => { const a = y(s), h = s.offsetHeight, x = i % 2 ? L : R; if (i === S.length - 1) { at.push([w * (small ? .5 : .62), a + Math.min(90, h * .2)]); return; } at.push([x, a + pad], [x, a + h - pad]); });
      bottom = at[at.length - 1][1];
      let d = 'M' + at[0]; for (let i = 1; i < at.length; i++) { const [px, py] = at[i - 1], [x, yy] = at[i], m = (yy - py) * .5; d += `C${px} ${py + m} ${x} ${yy - m} ${x} ${yy}`; }
      line.setAttribute('d', d); canvas.setAttribute('width', w); canvas.setAttribute('height', bottom); canvas.setAttribute('viewBox', `0 0 ${w} ${bottom}`); wrap.style.width = w + 'px';
      const total = line.getTotalLength(), n = Math.ceil(total / 40); table = Array.from({ length: n + 1 }, (_, i) => { const p = line.getPointAtLength(total * i / n); return [p.x, p.y]; }); shown = -1; aim();
    }
    function point(yy) { let a = 0, b = table.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (table[m][1] < yy) a = m; else b = m; } const p = table[a], q = table[b], t = Math.min(1, Math.max(0, (yy - p[1]) / ((q[1] - p[1]) || 1))); return [p[0] + (q[0] - p[0]) * t, Math.atan2(q[0] - p[0], q[1] - p[1])]; }
    function draw() {
      frame = 0; if (!table.length) return;
      if (shown < 0) shown = want; const gap = want - shown; shown += calm.matches ? gap : gap * .16; if (Math.abs(want - shown) < .6) shown = want;
      const [x, turn] = point(shown); wrap.style.height = shown + 'px'; needle.style.transform = `translate(${x}px,${shown}px) rotate(${-turn}rad)`; needle.style.visibility = shown > top + 6 && shown < bottom - 2 ? 'visible' : 'hidden';
      if (shown !== want) frame = requestAnimationFrame(draw);
    }
    function aim() { const base = main.getBoundingClientRect().top; want = calm.matches ? bottom : Math.max(top, Math.min(bottom, innerHeight * .66 - base)); if (!frame) frame = requestAnimationFrame(draw); }
    addEventListener('scroll', aim, { passive: true }); new ResizeObserver(lay).observe(main);
  })();

  /* ---------- 护照装订线在手机上落在两页之间；内容依次出场 ---------- */
  const seam = () => { const page = document.querySelector('.page-seal'); document.querySelector('.book').style.setProperty('--seam', page.offsetHeight - 1.5 + 'px'); };
  new ResizeObserver(seam).observe(document.querySelector('.page-seal'));
  if (!calm.matches && 'IntersectionObserver' in window) {
    const watcher = new IntersectionObserver(entries => { for (const entry of entries) if (entry.isIntersecting) { entry.target.classList.add('seen'); watcher.unobserve(entry.target); } }, { rootMargin: '0px 0px -8% 0px' });
    for (const [selector, step] of [['.sec-head', 0], ['.station', 0], ['.walk', 1], ['.works li', 1], ['.jh-film-body', 0], ['.book', 0], ['.steps-line li', 1]]) document.querySelectorAll(selector).forEach((node, i) => { if (node.getBoundingClientRect().top < innerHeight) return; node.classList.add('rise'); node.style.setProperty('--d', step ? i % 5 : 0); watcher.observe(node); });
  }
})();
