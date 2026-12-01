/** A tablist owns its keys and one shared panel; unrelated controls keep theirs. */
export function wireTabs(list, panel, selected, activate) {
  if (!list || !panel) return () => {};
  const tabs = [...list.querySelectorAll('[role="tab"]')];
  const sync = () => {
    const index = selected();
    tabs.forEach((tab,i) => { tab.id ||= list.id + '-tab-' + i; tab.tabIndex = i === index ? 0 : -1; tab.setAttribute('aria-controls', panel.id); tab.setAttribute('aria-selected', String(i === index)); });
    panel.setAttribute('role','tabpanel'); panel.setAttribute('aria-labelledby', tabs[index]?.id ?? '');
  };
  list.id ||= 'tabs-' + panel.id;
  const keydown = event => {
    const tab = event.target.closest('[role="tab"]');
    if (!tabs.includes(tab)) return;
    const current = tabs.indexOf(tab);
    const next = event.key === 'ArrowRight' ? (current+1)%tabs.length : event.key === 'ArrowLeft' ? (current+tabs.length-1)%tabs.length : event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length-1 : null;
    if (next === null) return;
    event.preventDefault(); activate(next); sync(); tabs[next].focus();
  };
  const click = () => sync();
  list.addEventListener('keydown',keydown); list.addEventListener('click',click); sync();
  return () => { list.removeEventListener('keydown',keydown); list.removeEventListener('click',click); };
}

/** Intersection, document visibility and live Reduced Motion control one RAF. */
export function startAmbient(canvas, draw, win = window, doc = document) {
  let frame = null, intersecting = false, disposed = false;
  let size = {width:1,height:1};
  const query = win.matchMedia('(prefers-reduced-motion: reduce)');
  const visible = () => !disposed && intersecting && !doc.hidden;
  const stop = () => { if (frame !== null) win.cancelAnimationFrame(frame); frame = null; };
  const tick = () => { frame = null; if (!visible() || query.matches) return; draw(size,true); frame = win.requestAnimationFrame(tick); };
  const reconcile = () => {
    if (!visible()) { stop(); return; }
    if (query.matches) { stop(); draw(size,false); }
    else if (frame === null) frame = win.requestAnimationFrame(tick);
  };
  const resize = () => {
    const rect = canvas.getBoundingClientRect(), dpr = Math.min(win.devicePixelRatio || 1,2);
    size = {width:Math.max(1,rect.width),height:Math.max(1,rect.height)};
    canvas.width = Math.floor(size.width*dpr); canvas.height = Math.floor(size.height*dpr);
    canvas.getContext('2d')?.setTransform(dpr,0,0,dpr,0,0); reconcile();
  };
  const observer = new win.IntersectionObserver(entries => { intersecting = entries.some(entry => entry.isIntersecting); reconcile(); });
  observer.observe(canvas); win.addEventListener('resize',resize); doc.addEventListener('visibilitychange',reconcile); query.addEventListener('change',reconcile); resize();
  return () => { disposed = true; stop(); observer.disconnect(); win.removeEventListener('resize',resize); doc.removeEventListener('visibilitychange',reconcile); query.removeEventListener('change',reconcile); };
}
