// 展览页：分区导航跟着滚动走；年表和“第一”可以左右翻
(() => {
  'use strict';
  const nav = document.querySelector('.ex-nav');
  if (!nav) return;
  const links = [...nav.querySelectorAll('a')];
  const parts = links.map(link => document.querySelector(link.hash)).filter(Boolean);
  const row = nav.querySelector('div');
  let now = null;
  function mark() {
    const line = innerHeight * .34;
    let current = null;
    for (const part of parts) if (part.getBoundingClientRect().top <= line) current = part;
    if (current === now) return;
    now = current;
    links.forEach(link => {
      const on = !!current && link.hash === '#' + current.id;
      if (on) { link.setAttribute('aria-current', 'true'); row.scrollTo({ left: link.offsetLeft - row.clientWidth / 2 + link.offsetWidth / 2, behavior: 'smooth' }); } else link.removeAttribute('aria-current');
    });
  }
  addEventListener('scroll', mark, { passive: true });
  addEventListener('resize', mark);
  mark();

  for (const [id, label] of [['timeline-list', '年表'], ['first-list', '第一']]) {
    const list = document.getElementById(id);
    if (!list) continue;
    const box = document.createElement('div');
    box.className = 'ex-turn';
    for (const [step, sign, name] of [[-1, '‹', '往前'], [1, '›', '往后']]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = sign;
      button.setAttribute('aria-label', label + name + '翻');
      button.addEventListener('click', () => list.scrollBy({ left: step * list.clientWidth * .8, behavior: 'smooth' }));
      box.append(button);
    }
    const ends = () => { box.children[0].disabled = list.scrollLeft < 8; box.children[1].disabled = list.scrollLeft > list.scrollWidth - list.clientWidth - 8; };
    list.addEventListener('scroll', ends, { passive: true });
    new ResizeObserver(ends).observe(list);
    new MutationObserver(ends).observe(list, { childList: true });
    list.closest('.section').querySelector('.section-heading').append(box);
    ends();
  }
})();
