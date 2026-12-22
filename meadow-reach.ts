// BB's scroll pane also contains the sticky composer. Measure the whole visible
// pane for the one-third target, then cap the blades at the space above the roots.
// Grass that shoots up all at once takes that whole space: it covers the chat.
export function watchChatSpan(host: HTMLElement, resize: () => void) {
  const pane = host.closest<HTMLElement>(".thread-scrollbar");
  const dock = host.closest<HTMLElement>(".sticky");
  const viewport = window.visualViewport;
  let frame = 0;

  function scheduleResize() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      resize();
    });
  }

  function visibleSpan() {
    const top = viewport?.offsetTop ?? 0;
    const bottom = top + (viewport?.height ?? window.innerHeight);
    const rect = pane?.getBoundingClientRect();
    return { top: Math.max(top, rect?.top ?? top), bottom: Math.min(bottom, rect?.bottom ?? bottom) };
  }

  function reach(ground: number, whole: boolean) {
    const { top, bottom } = visibleSpan();
    const space = ground - top;
    return Math.max(1, whole ? space : Math.min((bottom - top) / 3, space));
  }

  const observer = new ResizeObserver(scheduleResize);
  if (pane) observer.observe(pane);
  if (dock) observer.observe(dock);
  window.addEventListener("resize", scheduleResize);
  viewport?.addEventListener("resize", scheduleResize);
  viewport?.addEventListener("scroll", scheduleResize);
  return {
    reach,
    dispose() {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", scheduleResize);
      viewport?.removeEventListener("resize", scheduleResize);
      viewport?.removeEventListener("scroll", scheduleResize);
    },
  };
}
