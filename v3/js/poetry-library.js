(() => {
  'use strict';
  const catalogById = new Map((window.JIANGHAI_CATALOG || []).map(p => [p.id, p]));
  const placesByTitle = new Map();
  for (const [placeId, listOfPoems] of Object.entries(window.JIANGHAI_POEM_READINGS || {})) {
    const place = catalogById.get(placeId);
    if (!place) continue;
    for (const poem of listOfPoems) {
      if (!placesByTitle.has(poem.title)) placesByTitle.set(poem.title, []);
      const arr = placesByTitle.get(poem.title);
      if (!arr.some(item => item.id === place.id)) arr.push(place);
    }
  }
  const readings = new Map(Object.values(window.JIANGHAI_POEM_READINGS || {}).flat().map(p => [p.title, p]));
  const media = new Map((window.JIANGHAI_POETRY_MEDIA || []).map(p => [p.title, p]));
  const titles = new Set([...media.keys(), ...readings.keys()]);
  const works = [...titles].map(title => {
    const reading = readings.get(title) || {};
    const work = { ...media.get(title), ...reading, title, linkedPlaces: placesByTitle.get(title) || [] };
    if (reading.pictures) {
      work.art = reading.pictures.map(([file, alt]) => ['assets/poem-readings/' + file + '.webp', alt]);
    }
    if (reading.podcast) {
      const [file, caption] = reading.podcast;
      work.talk = ['assets/poem-readings/' + file + '.mp3', caption];
    }
    return work;
  });
  for (const clip of (window.JIANGHAI_CHRONICLES || [])) {
    const path = 'assets/poetry-library/' + clip.file;
    const linked = Object.keys(clip.places || {}).map(id => catalogById.get(id)).filter(Boolean);
    works.push({ title: clip.title, chronicle: true, description: clip.description, linkedPlaces: linked,
      films: [{ src: path+'.mp4', poster: path+'.jpg', label: clip.title }] });
  }
  const byTitle = new Map(works.map(work => [work.title, work]));
  const query = document.querySelector('#library-query');
  const format = document.querySelector('#library-format');
  const list = document.querySelector('#library-titles');
  const reader = document.querySelector('#reader');
  const count = document.querySelector('#result-count');
  let current;
  let sink = reader;                       // 正在往哪个分区里放东西
  function part(name, title, fill) {
    const box = element('section');
    box.className = 'r-part r-' + name;
    if (title) box.append(element('h3', title));
    sink = box;
    fill();
    sink = reader;
    if (box.childElementCount > (title ? 1 : 0)) reader.append(box);
  }
  reader.addEventListener('play', event => {
    for (const control of reader.querySelectorAll('audio,video')) {
      if (control !== event.target) control.pause();
    }
  }, true);

  function element(tag, text) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    return node;
  }

  function notes(group, paragraphs) {
    if (!paragraphs?.length) return;
    const details = element('details');
    details.append(element('summary', group));
    for (const paragraph of paragraphs) details.append(element('p', paragraph));
    sink.append(details);
  }

  function player(tag, src, caption, poster) {
    const figure = element('figure');
    const control = element(tag);
    control.controls = true;
    control.preload = 'none';
    control.src = src;
    control.setAttribute('aria-label', caption);
    if (tag === 'video') { control.playsInline = true; control.poster = poster || src.replace(/\.mp4$/, '.jpg'); }
    figure.append(control, element('figcaption', caption));
    sink.append(figure);
  }

  function picture(src, alt) {
    const image = element('img');
    image.src = src;
    image.alt = alt;
    image.loading = 'lazy';
    image.decoding = 'async';
    const link = element('a');
    link.href = src;
    link.setAttribute('aria-label', '放大查看：' + alt);
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      window.ZJPolish?.openLightbox(src, alt);
    });
    link.append(image);
    const figure = element('figure');
    figure.className = 'zoomable-figure';
    const hint = element('span', '点击图片放大细读 ↗');
    hint.className = 'zoom-hint';
    figure.append(link, hint);
    sink.append(figure);
  }

  function renderLinkedPlaces(work) {
    if (!work.linkedPlaces?.length) return;
    const section = element('section');
    section.className = 'poetry-places-section';
    section.append(element('h3', '去诗中之地 · 南通文旅导览'));
    const grid = element('div');
    grid.className = 'poetry-places-grid';
    for (const place of work.linkedPlaces) {
      const card = element('a');
      card.className = 'poetry-place-card';
      card.href = 'exhibit.html#p=' + encodeURIComponent(place.id);
      const badge = element('span', place.region);
      badge.className = 'poetry-place-badge';
      const title = element('strong', place.name);
      const desc = element('p', (place.description || '').split('。')[0] + '。');
      const cta = element('span', '去地图看实景与出行攻略 →');
      cta.className = 'poetry-place-cta';
      card.append(badge, title, desc, cta);
      grid.append(card);
    }
    section.append(grid);
    sink.append(section);
  }

  function show(work) {
    if (current === work && reader.hasChildNodes()) return;
    current = work;
    reader.querySelectorAll('audio,video').forEach(control => control.pause());
    reader.replaceChildren();
    if (!work) {
      reader.append(element('p', '没有找到相符的作品。可更换关键词或呈现形式。'));
      return;
    }
    const head = element('header');
    head.className = 'r-head';
    head.append(element('h2', work.title));
    if (work.selection) head.append(element('p', work.selection));
    reader.append(head);
    if (work.lines?.length) part('verse', '', () => {
      const toolbar = element('div');
      toolbar.className = 'verse-toolbar';
      const label = element('span', '张謇原诗');
      label.className = 'verse-toolbar-label';
      const toggle = element('button');
      toggle.type = 'button';
      toggle.className = 'verse-mode-btn';
      toolbar.append(label, toggle);
      const stage = element('div');
      stage.className = 'verse-stage';
      stage.tabIndex = 0;
      const verse = element('div');
      verse.className = 'library-verse';
      // 竖排时一句一列：逗号、句号后面断开
      for (const line of work.lines) {
        const row = element('div');
        for (const half of line.split(/(?<=[，。？！；])/)) if (half) row.append(element('span', half));
        verse.append(row);
      }
      stage.append(verse);
      const halves = verse.querySelectorAll('span').length;
      sink.classList.toggle('is-long', halves > 8);
      const turn = vertical => {
        stage.classList.toggle('is-vertical', vertical);
        toggle.setAttribute('aria-pressed', String(vertical));
        toggle.textContent = vertical ? '切换横排' : '切换竖排';
        if (vertical) stage.scrollLeft = stage.scrollWidth;
      };
      toggle.addEventListener('click', () => turn(!stage.classList.contains('is-vertical')));
      // 竖排的列宽跟着纸宽走，一首诗尽量一眼看全
      new ResizeObserver(() => { if (stage.clientWidth) stage.style.setProperty('--col', Math.max(38, Math.min(56, Math.floor((stage.clientWidth - 60) / halves))) + 'px'); }).observe(stage);
      sink.append(toolbar, stage);
      if (work.source) sink.append(Object.assign(element('p', work.source), { className: 'r-source' }));
      turn(matchMedia('(min-width: 900px)').matches && halves <= 24);
    });
    if (work.description) part('about', '', () => sink.append(element('p', work.description)));
    if (work.films?.length) part('films', work.chronicle ? '年谱影像' : '看视频', () => {
      for (const film of work.films) player('video', film.src, [film.label, film.credit].filter(Boolean).join(' · '), film.poster);
    });
    if (work.audio || work.talk) part('listen', '听一听', () => {
      if (work.audio) player('audio', work.audio, '《' + work.title + '》朗读');
      if (work.talk) player('audio', work.talk[0], '播客 · ' + work.talk[1]);
    });
    part('places', '', () => renderLinkedPlaces(work));
    if (work.art?.length) part('art', '诗画配图', () => { for (const [src, alt] of work.art) picture(src, alt); });
    if (work.graph) part('graph', '诗歌关系图', () => picture(work.graph, '《' + work.title + '》关系图'));
    part('notes', '', () => {
      if (work.note) notes('阅读提示', [work.note]);
      notes('《张謇诗画人生》选注', work.bookNotes);
      const annotations = Object.entries(work.annotations || {}).filter(([group]) => group !== '创作背景');
      if (annotations.length) sink.append(element('h3', '项目阅读札记'));
      for (const [group, paragraphs] of annotations) notes(group, paragraphs);
    });
    const step = works.filter(item => [...list.children].some(link => link.dataset.title === item.title)), at = step.indexOf(work);
    if (step.length > 1 && at >= 0) part('step', '', () => {
      for (const [other, word] of [[step[at - 1], '上一首'], [step[at + 1], '下一首']]) {
        if (!other) { sink.append(element('span')); continue; }
        const link = element('a');
        link.href = '#' + encodeURIComponent(other.title);
        link.append(element('small', word), other.title);
        sink.append(link);
      }
    });
    window.ZJPolish?.animateSwap(reader);
  }

  function hashTitle() {
    // 早先诗题误作「琅山」，旧链接仍指到《狼山》
    try { return decodeURIComponent(location.hash.slice(1)).replace(/^琅山$/, '狼山'); } catch { return ''; }
  }

  function update(preferred) {
    const term = query.value.trim().replace(/紫?琅山/g, '狼山');
    const filtered = works.filter(work => (!format.value || work[format.value]) &&
      (work.title.includes(term) || work.lines?.some(line => line.includes(term)) || work.description?.includes(term)));
    const selected = filtered.includes(preferred) ? preferred : filtered[0];
    const chronicleCount = filtered.filter(work => work.chronicle).length;
    const poemCount = filtered.length - chronicleCount;
    count.textContent = filtered.length ? [
      poemCount && poemCount+' 个诗歌篇目', chronicleCount && chronicleCount+' 段年谱影像'
    ].filter(Boolean).join(' · ') : '没有找到相符的作品';
    const fragment = document.createDocumentFragment();
    for (const work of filtered) {
      const link = element('a', work.title);
      link.href = '#' + encodeURIComponent(work.title);
      link.dataset.title = work.title;
      const has = [work.films && '看', (work.audio || work.talk) && '听', (work.art || work.graph) && '图'].filter(Boolean);
      if (has.length) link.append(element('small', has.join(' ')));
      if (work === selected) link.setAttribute('aria-current', 'true');
      fragment.append(link);
    }
    list.replaceChildren(fragment);
    show(selected);
    const mark = list.querySelector('[aria-current]');
    if (mark) list.scrollTo({ top: mark.offsetTop - list.clientHeight / 3, left: mark.offsetLeft - list.clientWidth / 3 });
  }

  function search() {
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    update(current);
  }

  function navigate() {
    const requested = byTitle.get(hashTitle());
    if (requested && ![...list.children].some(link => link.dataset.title === requested.title)) {
      query.value = '';
      format.value = '';
    }
    update(requested);
  }

  list.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    update(byTitle.get(link.dataset.title));
    reader.focus({ preventScroll: true });
    if (window.matchMedia('(max-width:720px)').matches) reader.scrollIntoView({ block: 'start' });
  });
  window.addEventListener('hashchange', navigate);
  query.addEventListener('input', search);
  format.addEventListener('change', search);
  navigate();
})();
