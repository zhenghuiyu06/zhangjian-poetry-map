// 全站共用：页眉上的护照进度、“更多”菜单、搜索按钮
(() => {
  'use strict';
  const all = selector => [...document.querySelectorAll(selector)];

  for (const more of all('.zs-more')) {
    document.addEventListener('click', event => { if (more.open && !more.contains(event.target)) more.open = false; });
    more.addEventListener('keydown', event => { if (event.key === 'Escape') { more.open = false; more.querySelector('summary').focus(); } });
    window.addEventListener('blur', () => { more.open = false; });          // 点到嵌在页面里的动效版上
    more.addEventListener('click', event => { if (event.target.closest('a')) more.open = false; });
  }
  for (const button of all('.zs-find')) {
    button.addEventListener('click', () => {
      const field = document.getElementById('map-query') || document.getElementById('archiveSearch') || document.getElementById('library-query');
      if (field) { field.scrollIntoView({ block: 'center' }); field.focus({ preventScroll: true }); } else location.assign('exhibit.html#search');
    });
  }

  // 已盖几枚印章：只读不写，读不到就保持 0
  const marks = all('[data-stamps]');
  const areas = ['haimen', 'tongzhou', 'rugao', 'rudong', 'haian', 'qidong', 'nantong'];
  function count() {
    if (!marks.length || !('indexedDB' in window)) return;
    const request = indexedDB.open('zhangjian-poetry-observations-v2');
    let fresh = false;
    request.onupgradeneeded = () => { fresh = true; request.transaction.abort(); };   // 还没有记录时不替别的页面建库
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      if (fresh || !db.objectStoreNames.contains('visits')) { db.close(); return; }
      const ask = db.transaction('visits').objectStore('visits').getAllKeys();
      ask.onsuccess = () => {
        const n = ask.result.filter(key => areas.includes(key)).length;
        for (const mark of marks) { mark.textContent = n; mark.dataset.n = n; }
      };
      ask.transaction.oncomplete = () => db.close();
    };
    request.onerror = event => event.preventDefault();
  }
  count();
  window.addEventListener('pageshow', count);
  window.addEventListener('zs:stamps', count);
})();
