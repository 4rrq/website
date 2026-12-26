// we remove the scrollbar because it looks stupid and replace it
export function mountScrollbar(bar) {
  const root = document.documentElement;
  const extent = () => Math.max(0, root.scrollHeight - root.clientHeight);

  function sync() {
    const total = extent();
    const percent = total ? Math.max(0, Math.min(100, 100 * window.scrollY / total)) : 0;
    bar.hidden = percent === 0;
    bar.value = String(percent);
    bar.setAttribute('aria-valuetext', Math.round(percent) + '%');
    bar.style.setProperty('--progress', percent + '%');
  }

  bar.addEventListener('input', () => {
    window.scrollTo({top: extent() * bar.valueAsNumber / 100, behavior: 'instant'});
  });
  window.addEventListener('scroll', sync, {passive: true});
  window.addEventListener('resize', sync);
  window.addEventListener('pageshow', sync);
  new ResizeObserver(sync).observe(document.body);
  root.classList.add('top-scroll');
  sync();
}
