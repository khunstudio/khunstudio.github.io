for (const carousel of document.querySelectorAll('.social-carousel')) {
  const track = carousel.querySelector('.social-carousel__track');
  const controls = carousel.querySelector('.social-carousel__controls');
  const [prev, next] = controls.querySelectorAll('button');
  const count = controls.querySelector('output');
  const last = track.childElementCount - 1;
  const current = () => Math.max(0, Math.min(last, Math.round(track.scrollLeft / (track.clientWidth || 1))));

  function update() {
    const index = current();
    const label = `${index + 1} / ${last + 1}`;
    if (count.value !== label) count.value = label;
    prev.setAttribute('aria-disabled', index === 0);
    next.setAttribute('aria-disabled', index === last);
  }

  function step(delta) {
    const index = current() + delta;
    if (index >= 0 && index <= last) track.scrollTo({ left: index * track.clientWidth });
  }

  prev.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  track.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  controls.hidden = false;
  update();
}
