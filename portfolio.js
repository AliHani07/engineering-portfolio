const expand = document.querySelector('.expand');
const viewport = document.querySelector('.viewport');
if (expand && viewport) {
  expand.addEventListener('click', () => {
    const active = viewport.classList.toggle('expanded');
    viewport.closest('.screen').classList.toggle('zoomed', active);
    expand.setAttribute('aria-pressed', String(active));
    const label = active ? '适应屏幕' : '放大版面';
    expand.setAttribute('aria-label', label);
    expand.title = label;
    expand.textContent = active ? '⤡' : '⤢';
    if (!active) viewport.scrollTo({left: 0, top: 0});
  });
}

if (typeof HTMLDialogElement !== 'undefined') {
  const reading = document.querySelector('.reading');
  if (reading) document.querySelector('.read').addEventListener('click', () => reading.showModal());
  const viewer = document.createElement('dialog');
  viewer.className = 'viewer';
  viewer.setAttribute('aria-labelledby', 'asset-name');
  viewer.innerHTML = '<header><strong id="asset-name"></strong><button type="button">关闭</button></header><div class="contents"></div>';
  document.body.append(viewer);
  const contents = viewer.querySelector('.contents');
  viewer.querySelector('button').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', event => { if (event.target === viewer) viewer.close(); });
  viewer.addEventListener('close', () => contents.replaceChildren());
  for (const link of document.querySelectorAll('[data-zoom], [data-video]')) {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const photo = link.querySelector('img');
      const name = link.dataset.title || photo?.alt || '总体仿真';
      const media = document.createElement(link.hasAttribute('data-video') ? 'video' : 'img');
      media.src = link.href;
      if (link.hasAttribute('data-zoom')) media.alt = name;
      else {
        media.controls = true;
        media.autoplay = true;
        media.playsInline = true;
      }
      viewer.querySelector('strong').textContent = name;
      contents.replaceChildren(media);
      viewer.showModal();
    });
  }
}
