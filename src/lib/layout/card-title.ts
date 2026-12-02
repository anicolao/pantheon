/** Keep names on one line, using the largest size that fits the title well. */
export function fitCardTitle(title: HTMLElement) {
  let frame = 0;
  let destroyed = false;
  function fit() {
    frame = 0;
    title.style.removeProperty('--title-fit');
    if (!title.clientWidth) return;
    if (title.scrollWidth > title.clientWidth) {
      title.style.setProperty('--title-fit', String((title.clientWidth - 1) / title.scrollWidth));
    }
  }
  function schedule() {
    if (!destroyed && !frame) frame = requestAnimationFrame(fit);
  }
  const resize = new ResizeObserver(schedule);
  resize.observe(title.parentElement!);
  const mutation = new MutationObserver(schedule);
  mutation.observe(title, { childList: true, characterData: true, subtree: true });
  document.fonts.addEventListener('loadingdone', schedule);
  void document.fonts.ready.then(schedule);
  schedule();
  return {
    destroy() {
      destroyed = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      mutation.disconnect();
      document.fonts.removeEventListener('loadingdone', schedule);
    }
  };
}
