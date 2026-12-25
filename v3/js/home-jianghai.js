// 首页：装载动效版展示、宣传片分章。动效版打不开时，换回原来的 31 页图片。
(() => {
  const stage = document.getElementById('jh-stage');
  const gallery = document.getElementById('prologue-gallery');
  const openOriginal = document.getElementById('jh-original');
  const root = document.documentElement;
  let galleryLoaded = null;
  const peer = location.origin === 'null' ? '*' : location.origin;

  // 原来的图片展阅脚本：只在需要时才载入
  function loadGallery() {
    return galleryLoaded ||= new Promise((done, fail) => {
      const s = document.createElement('script');
      s.src = 'js/home-prologue.js?v=ppt-reader-20261127';
      s.onload = done; s.onerror = fail; document.head.append(s);
    });
  }
  function fallback() {
    if (!stage || stage.hidden) return;
    stage.hidden = true; stage.replaceChildren();
    if (gallery) gallery.hidden = false;
    loadGallery();
  }

  if (stage) {
    const frame = document.createElement('iframe');
    frame.title = '跟着状元公张謇游南通 · 动效版';
    frame.allow = 'autoplay; fullscreen';
    frame.allowFullscreen = true;
    let ready = false;
    const introOver = () => !root.classList.contains('intro') || root.classList.contains('intro-reveal') || root.classList.contains('intro-done');
    const play = () => { if (ready && introOver()) frame.contentWindow?.postMessage({ deckCmd: 'play' }, peer); };
    addEventListener('message', (event) => {
      if (event.source !== frame.contentWindow || !event.data) return;
      if (event.data.deck === 'ready') { ready = true; stage.classList.add('is-ready'); play(); }
      if (event.data.deck === 'nogl') fallback();
    });
    new MutationObserver(play).observe(root, { attributes: true, attributeFilter: ['class'] });
    frame.addEventListener('error', fallback);
    // 先把首页文字和封面图画出来，再去取动效版（约 2 MB）
    const start = () => {
      if (frame.isConnected) return;
      frame.src = stage.dataset.src; stage.append(frame);
      setTimeout(() => { if (!ready) fallback(); }, 30000);
    };
    if (document.readyState === 'complete') start();
    else { window.addEventListener('load', start, { once: true }); setTimeout(start, 2500); }
  }

  openOriginal?.addEventListener('click', async () => {
    const button = document.getElementById('prologue-open');
    try { await loadGallery(); } catch { return; }
    button?.click();
  });

  // ---- 宣传片 ----
  const box = document.getElementById('jh-player');
  if (!box) return;
  const video = box.querySelector('video');
  const chapters = [...document.querySelectorAll('.jh-chapters button')];
  const start = (t) => {
    box.classList.add('is-on'); video.controls = true;
    const go = () => { if (t != null) video.currentTime = t; video.play().catch(() => {}); };
    if (video.readyState >= 1 || t == null) go(); else { video.addEventListener('loadedmetadata', go, { once: true }); video.load(); }
  };
  box.querySelector('.jh-play').addEventListener('click', () => start(null));
  chapters.forEach((b) => b.addEventListener('click', () => { start(+b.dataset.t); if (innerWidth < 1040) box.scrollIntoView({ block: 'center', behavior: 'smooth' }); }));
  video.addEventListener('timeupdate', () => {
    const t = video.currentTime;
    chapters.forEach((b) => b.classList.toggle('on', box.classList.contains('is-on') && t >= +b.dataset.t - .05 && t < +b.dataset.e));
  });
  // 播放宣传片时，让上面的动效版安静下来
  video.addEventListener('play', () => stage?.querySelector('iframe')?.contentWindow?.postMessage({ deckCmd: 'pause' }, peer));
})();
