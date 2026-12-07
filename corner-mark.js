// 오른쪽 아래 구석에서 천천히 도는 KHUN 심볼 (진짜 3D).
// 심볼 SVG를 두께 있게 뽑아내고(extrude), 크롬 금속 재질에 주변 반사를 입힙니다.
const root = new URL('./', import.meta.url);
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

const wrap = document.createElement('div');
wrap.className = 'corner-mark';
wrap.setAttribute('aria-hidden', 'true');
document.body.append(wrap);

// 홈에서는 인트로의 큰 로고가 끝난 뒤에 나타납니다
const intro = document.getElementById('intro');
let shown = false;
const check = () => {
  shown = !intro || intro.getBoundingClientRect().bottom < innerHeight * 0.6;
  wrap.classList.toggle('is-on', shown);
};
addEventListener('scroll', check, { passive: true });
check();

const idle = window.requestIdleCallback || ((f) => setTimeout(f, 600));
idle(async () => {
  try {
    const [THREE, { SVGLoader }, { RoomEnvironment }, svgText] = await Promise.all([
      import('./vendor/three/three.module.min.js'),
      import('./vendor/three/SVGLoader.js'),
      import('./vendor/three/RoomEnvironment.js'),
      fetch(new URL('assets/studiokhun/khun-mark.svg', root)).then((r) => r.text()),
    ]);

    const canvas = document.createElement('canvas');
    wrap.append(canvas);
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;

    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
    camera.position.set(0, 0, 4.2);

    // 심볼 모양 → 두께 + 둥근 모서리(베벨)
    const data = new SVGLoader().parse(svgText);
    const shapes = data.paths.flatMap((p) => SVGLoader.createShapes(p));
    const geo = new THREE.ExtrudeGeometry(shapes, {
      depth: 70, curveSegments: 36,
      bevelEnabled: true, bevelThickness: 16, bevelSize: 7, bevelSegments: 8,
    });
    geo.scale(1, -1, 1); // SVG는 y가 아래로 커집니다
    { // 뒤집으면서 바뀐 면 방향을 되돌립니다 (안 그러면 안쪽 면이 보입니다)
      const a = geo.attributes.position.array;
      for (let i = 0; i < a.length; i += 9) for (let j = 0; j < 3; j++) { const t = a[i + j]; a[i + j] = a[i + 6 + j]; a[i + 6 + j] = t; }
    }
    geo.computeBoundingBox();
    const box = geo.boundingBox, size = new THREE.Vector3(), mid = new THREE.Vector3();
    box.getSize(size); box.getCenter(mid);
    geo.translate(-mid.x, -mid.y, -mid.z);
    geo.computeVertexNormals();

    // 살짝 그린이 도는 크롬 (히어로 리퀴드 메탈과 같은 톤)
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0xf2fbf6, metalness: 1, roughness: 0.1,
      clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.8,
    });
    const mesh = new THREE.Mesh(geo, mat);
    const s = 1.9 / Math.max(size.x, size.y);
    mesh.scale.setScalar(s);
    const pivot = new THREE.Group();
    pivot.add(mesh);
    scene.add(pivot);

    // 바이탈 그린 반사광 하나: 돌 때 옆면에 초록이 스칩니다
    const rim = new THREE.PointLight(0x3dffa2, 2.2, 10);
    rim.position.set(-2.2, 1.2, 1.5);
    scene.add(rim);
    const key = new THREE.DirectionalLight(0xffffff, 2.4);
    key.position.set(2, 3, 4);
    scene.add(key);

    const resize = () => {
      const r = wrap.getBoundingClientRect();
      renderer.setSize(r.width, r.height, false);
      camera.aspect = r.width / r.height;
      camera.updateProjectionMatrix();
    };
    new ResizeObserver(resize).observe(wrap);
    resize();

    let t0 = performance.now(), angle = 0.5;
    const draw = (now) => {
      const dt = Math.min((now - t0) / 1000, 0.05); t0 = now;
      if (!reduce.matches) angle += dt * (Math.PI * 2 / 8); // 8초에 한 바퀴
      pivot.rotation.y = angle;
      pivot.rotation.x = Math.sin(angle * 0.5) * 0.12; // 살짝 흔들리며 빛이 굴러갑니다
      renderer.render(scene, camera);
    };
    const loop = (now) => {
      requestAnimationFrame(loop);
      if (!shown || document.hidden) { t0 = now; return; }
      draw(now);
    };
    draw(performance.now());
    requestAnimationFrame(loop);
    wrap.classList.add('is-live');
  } catch (err) {
    // WebGL을 못 쓰면 정지된 크롬 로고 이미지를 보여 줍니다
    const img = document.createElement('img');
    img.src = new URL('assets/studiokhun/logo-chrome.png', root).href;
    img.alt = '';
    wrap.append(img);
    console.warn('코너 심볼 3D를 띄우지 못했습니다:', err);
  }
});
