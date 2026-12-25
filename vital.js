// 바이탈 모니터: 모든 페이지 아래에 붙는 띠.
// 지금 보고 있는 구간과 "살아났는지"를 심전도로 보여 줍니다.
// - 홈: 인트로에서 로고가 완성되면 뛰기 시작
// - 케이스 페이지: BEFORE 구간에서는 평평하다가 RE:VIBE부터 뜁니다
(() => {
  // 케이스 페이지 주소에 섹션(#film 등)이 붙어 있으면, 이미지가 늦게 떠서 밀려도 그 섹션에 맞춰 둡니다. 직접 움직이면 멈춥니다.
  const target = location.pathname.includes('/work/') && document.getElementById(location.hash.slice(1));
  if (target) {
    const watch = new ResizeObserver(() => target.scrollIntoView({ behavior: 'instant' }));
    watch.observe(document.body);
    const stop = () => watch.disconnect();
    ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach((type) => addEventListener(type, stop, { once: true, passive: true }));
    setTimeout(stop, 8000);
  }

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bar = document.createElement('div');
  bar.className = 'vitalbar';
  bar.setAttribute('aria-hidden', 'true');
  bar.innerHTML = '<span class="vitalbar__status"></span><canvas></canvas><span class="vitalbar__where"></span>';
  document.body.appendChild(bar);

  // 밝은/어두운 화면 전환 버튼 (상단 바)
  // shortcut: 바꾸면 새로 열어서 캔버스·셰이더 색을 다시 잡습니다. 깜빡임이 거슬리면 각 캔버스가 색을 다시 읽게 바꿉니다.
  const hud = document.querySelector('.hud');
  if (hud) {
    const dark = document.documentElement.dataset.theme === 'dark';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'theme-btn';
    btn.textContent = dark ? '☀ 밝게 보기' : '☾ 어둡게 보기';
    btn.setAttribute('aria-label', dark ? '밝은 화면으로 보기' : '어두운 화면으로 보기');
    btn.addEventListener('click', () => {
      // 주소의 ?theme=도 같이 바꿔야 새로고침 뒤에 되돌아가지 않습니다
      const url = new URL(location.href);
      url.searchParams.set('theme', dark ? 'light' : 'dark');
      location.replace(url);
    });
    hud.appendChild(btn);
  }
  const statusEl = bar.children[0], canvas = bar.children[1], whereEl = bar.children[2];
  const ctx = canvas.getContext('2d');
  const zones = [...document.querySelectorAll('[data-vital]')];
  const intro = document.getElementById('intro');
  const revibe = document.getElementById('revibe');
  const hasBefore = !!document.getElementById('before');

  const WAVES = [[0.2, 0.035, 0.12], [0.37, 0.012, -0.16], [0.4, 0.012, 1], [0.435, 0.014, -0.3], [0.64, 0.06, 0.26]];
  const wave = (p) => WAVES.reduce((y, [c, w, a]) => y + a * Math.exp(-(((p - c) / w) ** 2)), 0);
  const D = 2, BEAT = 150, SPEED = 110;
  let w = 0, h = 0, x = 0, dist = 0, amp = 0, prevY = 0, last = 0, alive = false, label = '';

  const isAlive = () => {
    if (intro) return document.documentElement.dataset.alive === '1';
    if (hasBefore && revibe) return revibe.getBoundingClientRect().top < window.innerHeight * 0.6;
    return true;
  };
  const yAt = (d, a) => Math.round((h * 0.62 - wave((d / BEAT) % 1) * h * 0.5 * a) / D) * D;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    x = 0; prevY = yAt(dist, amp);
    if (reduce) { ctx.clearRect(0, 0, w, h); prevY = yAt(0, 1); paint(1); for (let px = 0; px < w; px += D) plot(px, yAt(px, 1)); }
  }
  const css = getComputedStyle(document.documentElement);
  const ACC = css.getPropertyValue('--acc').trim(), MUTED = css.getPropertyValue('--muted').trim();
  function paint(a) { ctx.fillStyle = a > 0.5 ? ACC : MUTED; }
  function plot(px, y) { ctx.fillRect(px, Math.min(y, prevY), D, Math.abs(y - prevY) + D); prevY = y; }

  function readout() {
    alive = reduce || isAlive();
    const mid = window.innerHeight / 2;
    let name = '';
    for (const z of zones) { const r = z.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) name = z.dataset.vital; }
    const text = alive ? 'REVIVED' : 'NO SIGNAL';
    if (statusEl.textContent !== text) { statusEl.textContent = text; bar.classList.toggle('is-alive', alive); }
    if (name !== label) { label = name; whereEl.textContent = name; }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    if (!last) last = now;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    readout();
    amp += ((alive ? 1 : 0) - amp) * Math.min(1, dt * 3);
    const target = x + SPEED * dt;
    ctx.clearRect(x, 0, target - x + 24, h);
    paint(amp);
    for (let px = Math.ceil(x / D) * D; px < target; px += D) plot(px, yAt(dist + (px - x), amp));
    dist += target - x; x = target;
    if (x > w) { x = 0; prevY = yAt(dist, amp); }
  }

  new ResizeObserver(resize).observe(canvas);
  readout();
  if (!reduce) requestAnimationFrame(frame);
  else window.addEventListener('scroll', readout, { passive: true });

  // 차트 카드: 화면에 들어오면 FLATLINE → REVIVED
  const cards = document.querySelectorAll('.case, .tile, .cf');
  if (reduce || !('IntersectionObserver' in window)) cards.forEach((c) => c.classList.add('is-alive'));
  else {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-alive'); io.unobserve(e.target); }
    }, { threshold: 0.45 });
    cards.forEach((c) => io.observe(c));
  }
})();

// 사용 영상: 화면에 보일 때만 재생, 움직임 줄이기 설정이면 포스터만
(() => {
  const vids = document.querySelectorAll('video[data-autoplay]');
  if (!vids.length || matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause())), { threshold: 0.4 });
  vids.forEach((v) => io.observe(v));
})();

// 케이스 페이지 작업물 등장: 화면에 들어올 때 스르륵 떠오르고, 같은 줄은 차례로
(() => {
  if (!location.pathname.includes('/work/') || matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  // 자체 움직임(뒤집기·캐러셀·궤도)이 있는 곳은 건드리지 않음
  const skip = '.skycard, .social-carousel, .lf-item, [class*="kg-"], .tile, .hud, .vitalbar';
  const els = [...document.querySelectorAll('main img, main video')].filter((e) => !e.closest(skip));
  document.documentElement.classList.add('rv');
  // 숨긴 이미지 대신 감싼 부모를 지켜봄
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.querySelectorAll(':scope > .rv-i').forEach((i) => i.classList.add('is-in')); io.unobserve(e.target); } }), { threshold: 0, rootMargin: '0px 0px -8% 0px' });
  els.forEach((e) => {
    const sib = [...e.parentElement.parentElement.children].indexOf(e.parentElement);
    e.style.transitionDelay = `${Math.max(0, sib) % 6 * 70}ms`;
    e.classList.add('rv-i'); io.observe(e.parentElement);
  });
})();

// 전체 메뉴(상단 ≡ 버튼) + 케이스 페이지 아래 이전·다음 작업 카드. 썸네일로 골라 갈 수 있게
(() => {
  const BASE = (document.currentScript?.getAttribute('src') || '').replace(/vital\.js.*$/, '');
  const CASES = [
    ['airforce', 'CHART 01', '대한민국 공군'], ['wingspeaking', 'CHART 02', '윙스피킹'], ['relev', 'CHART 03', 'RE:LEV'],
    ['reboot', 'CHART 04', 'RE:BOOT'], ['mogak', 'CHART 05', '모각'], ['studiokhun', 'CHART 06', 'KHUN studio'],
  ];
  const thumb = (k) => `${BASE}assets/cards/t-${k}.webp`;
  const hud = document.querySelector('.hud');

  if (hud) {
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'menu-btn';
    btn.setAttribute('aria-label', '전체 메뉴'); btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'site-menu');
    btn.innerHTML = '<i></i><i></i><i></i>';
    const menu = document.createElement('nav');
    menu.id = 'site-menu'; menu.className = 'site-menu'; menu.hidden = true; menu.setAttribute('aria-label', '전체 메뉴');
    menu.innerHTML = `<p class="site-menu__k">CASE FILES</p><div class="site-menu__cases">${CASES.map(([k, no, name]) =>
      `<a href="${BASE}work/${k}.html"><img src="${thumb(k)}" alt="" loading="lazy"><span>${no}</span><b>${name}</b></a>`).join('')}</div>
      <div class="site-menu__links"><a href="${BASE}index.html">Home</a><a href="${BASE}index.html#work">Case Files</a><a href="${BASE}index.html#skills">Vital Signs</a><a href="${BASE}work/skills.html">역량별 보기</a><a href="${BASE}index.html#about">Operator</a><a href="${BASE}index.html#contact">Contact</a></div>`;
    const set = (open) => {
      menu.hidden = !open; btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? '메뉴 닫기' : '전체 메뉴');
      document.documentElement.classList.toggle('menu-open', open);
      if (open) menu.querySelector('a').focus(); else btn.focus();
    };
    btn.addEventListener('click', () => set(menu.hidden));
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) set(false); });
    // 밝게 보기 버튼과 한 묶음으로 오른쪽 끝에
    const end = document.createElement('div'); end.className = 'hud__end';
    const theme = hud.querySelector('.theme-btn');
    if (theme) end.append(theme);
    end.append(btn); hud.append(end);
    document.body.append(menu);
  }

  // 케이스 페이지: RE:LEV와 RE:BOOT는 서로를 이전·다음으로 걸지 않음
  const key = (location.pathname.match(/\/work\/([a-z]+)\.html$/) || [])[1];
  const i = CASES.findIndex(([k]) => k === key);
  const nav = document.querySelector('.cp-next');
  if (i < 0 || !nav) return;
  const pair = { relev: 'reboot', reboot: 'relev' };
  const step = (d) => { let j = i; do j = (j + d + CASES.length) % CASES.length; while (CASES[j][0] === pair[key]); return CASES[j]; };
  const card = ([k, no, name], dir) => `<a class="cpn cpn--${dir}" href="${k}.html"><img src="${thumb(k)}" alt="" loading="lazy"><span><em>${dir === 'prev' ? '← PREV' : 'NEXT →'} · ${no}</em><b>${name}</b></span></a>`;
  nav.classList.add('cp-next--cards');
  nav.innerHTML = card(step(-1), 'prev') + `<a class="cpn-all" href="../index.html#work">ALL CASE FILES</a>` + card(step(1), 'next');
})();
