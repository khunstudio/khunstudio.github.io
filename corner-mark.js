// 오른쪽 아래 구석에서 천천히 도는 KHUN 심볼. 히어로와 같은 리퀴드 메탈(크롬) 재질을 씁니다.
import { ShaderMount, liquidMetalFragmentShader, toProcessedLiquidMetal, getShaderColorFromString, ShaderFitOptions, LiquidMetalShapes } from './vendor/paper-shaders/index.js';

const root = new URL('./', import.meta.url);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const PAD = 0.06, LAYERS = 6;

const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

function ink(img, size) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d', { willReadFrequently: true });
  const f = (size * (1 - PAD * 2)) / Math.max(img.naturalWidth, img.naturalHeight);
  const w = img.naturalWidth * f, h = img.naturalHeight * f;
  x.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
  const p = x.getImageData(0, 0, size, size), d = p.data;
  for (let i = 0; i < d.length; i += 4) { const on = d[i + 3] > 127 && (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) < 128; d[i] = d[i + 1] = d[i + 2] = 0; d[i + 3] = on ? 255 : 0; }
  x.putImageData(p, 0, 0); return c;
}

(async () => {
  const wrap = document.createElement('div');
  wrap.className = 'corner-mark'; wrap.setAttribute('aria-hidden', 'true');
  const spin = document.createElement('div'); spin.className = 'corner-mark__spin';
  wrap.append(spin); document.body.append(wrap);

  const img = await load(new URL('assets/logo.png?v=3', root).href);
  const inkCanvas = ink(img, 600);
  const url = inkCanvas.toDataURL();
  // 두께: 같은 모양을 몇 겹 뒤로 쌓아 옆면을 만듭니다
  for (let i = 0; i < LAYERS; i++) {
    const l = document.createElement('img'); l.src = url; l.className = 'corner-mark__edge';
    l.style.transform = `translateZ(${(i - LAYERS) * 1.2}px)`; spin.append(l);
  }
  const face = document.createElement('div'); face.className = 'corner-mark__face'; spin.append(face);
  try {
    const blob = await new Promise((r) => inkCanvas.toBlob(r, 'image/png'));
    const { pngBlob } = await toProcessedLiquidMetal(new File([blob], 'logo.png', { type: 'image/png' }));
    const image = await load(URL.createObjectURL(pngBlob));
    new ShaderMount(face, liquidMetalFragmentShader, {
      u_colorBack: getShaderColorFromString('#00000000'), u_colorTint: getShaderColorFromString('#dcffee'),
      u_image: image, u_isImage: true, u_shape: LiquidMetalShapes.none, u_repetition: 2, u_softness: 0.1,
      u_distortion: 0.07, u_contour: 0.4, u_shiftRed: 0.3, u_shiftBlue: 0.3, u_angle: 70,
      u_fit: ShaderFitOptions.contain, u_scale: 1, u_rotation: 0, u_offsetX: 0, u_offsetY: 0,
      u_originX: 0.5, u_originY: 0.5, u_worldWidth: 0, u_worldHeight: 0,
    }, undefined, reduce ? 0 : 0.6, 0, 3, 400 * 400, ['u_image']);
  } catch { const l = document.createElement('img'); l.src = url; l.className = 'corner-mark__flat'; face.append(l); }

  // 홈에서는 인트로의 큰 로고가 끝난 뒤에 나타납니다
  const intro = document.getElementById('intro');
  const check = () => wrap.classList.toggle('is-on', !intro || intro.getBoundingClientRect().bottom < innerHeight * 0.6);
  addEventListener('scroll', check, { passive: true }); check();
})();
