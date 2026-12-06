for (const carousel of document.querySelectorAll('.social-carousel')) {
  const track = carousel.querySelector('.social-carousel__track');
  const controls = carousel.querySelector('.social-carousel__controls');
  const [prev, next] = controls.querySelectorAll('button');
  const count = controls.querySelector('output');
  const last = track.childElementCount - 1;
  // 이미지 위에 화살표 · 장수 · 점을 올리는 무대
  const stage = document.createElement('div');
  stage.className = 'social-carousel__stage';
  track.before(stage);
  stage.append(track, controls);
  const dots = document.createElement('div');
  dots.className = 'social-carousel__dots';
  dots.setAttribute('aria-hidden', 'true');
  for (let i = 0; i <= last; i++) dots.append(document.createElement('i'));
  stage.append(dots);
  const current = () => Math.max(0, Math.min(last, Math.round(track.scrollLeft / (track.clientWidth || 1))));

  function update() {
    const index = current();
    const label = `${index + 1} / ${last + 1}`;
    if (count.value !== label) count.value = label;
    [...dots.children].forEach((d, i) => d.classList.toggle('is-on', i === index));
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
