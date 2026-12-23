// The barbell. Real dimensions in metres: a 2.2 m bar and 450 mm plates.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, MeshStandardMaterial, MeshBasicMaterial, CylinderGeometry,
  LatheGeometry, RingGeometry, BoxGeometry, PlaneGeometry, Vector2, Vector3, CanvasTexture, PMREMGenerator, PointLight,
  SRGBColorSpace, ACESFilmicToneMapping, Color, BackSide,
} from 'three';

const R = 0.225, T = 0.062, SLEEVE_START = 0.69;
const LIGHT = 0xffc978, GOLD = 0xf2bd48;
const ease = (t) => 1 - (1 - t) ** 4;

function radialTexture(stops) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  stops.forEach(([at, color]) => g.addColorStop(at, color));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return new CanvasTexture(c);
}

function plateGeometry() {
  const h = T / 2;
  const p = [[0.026, -h], [0.06, -h], [0.066, -h + 0.008], [0.172, -h + 0.008], [0.18, -h], [R - 0.008, -h], [R, -h + 0.008], [R, h - 0.008], [R - 0.008, h], [0.18, h], [0.172, h - 0.008], [0.066, h - 0.008], [0.06, h], [0.026, h]];
  return new LatheGeometry(p.map(([x, y]) => new Vector2(x, y)), 96).rotateZ(-Math.PI / 2);
}

/** Letters around the plate: along the top reading clockwise, or along the bottom reading left to right. */
function arcText(ctx, text, size, bottom) {
  const radius = bottom ? 345 : 325;
  ctx.font = `800 ${size}px Anybody, sans-serif`;
  const angles = [...text].map((c) => (ctx.measureText(c).width + size * 0.08) / radius);
  let a = -angles.reduce((s, w) => s + w, 0) / 2;
  [...text].forEach((c, i) => {
    const mid = a + angles[i] / 2;
    ctx.save();
    ctx.translate(512, 512);
    ctx.rotate(bottom ? -mid : mid);
    ctx.fillText(c, 0, bottom ? radius : -radius);
    ctx.restore();
    a += angles[i];
  });
}

function faceTexture(label, gold) {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const ctx = c.getContext('2d');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = gold ? '#2a1c04' : '#f0b83a';
  arcText(ctx, label, label.length > 9 ? 120 : 150, false);
  ctx.fillStyle = gold ? '#2a1c04' : '#e9e4dc';
  arcText(ctx, label === 'XTRA' ? 'BBF GYM' : 'XTRA BBF', 92, true);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** A dark room whose only content is warm light strips: this is what the steel and rubber reflect. */
function environment(renderer) {
  const room = new Scene();
  room.add(new Mesh(new BoxGeometry(12, 6, 12), new MeshBasicMaterial({ color: 0x15110e, side: BackSide })));
  const strip = (x, y, z, w, h, d, k) => {
    const m = new Mesh(new BoxGeometry(w, h, d), new MeshBasicMaterial({ color: new Color(LIGHT).multiplyScalar(k) }));
    m.position.set(x, y, z);
    room.add(m);
  };
  strip(-2, 2.8, 1, 0.25, 0.05, 9, 14);
  strip(1.4, 2.8, 0, 0.25, 0.05, 9, 16);
  strip(4.6, 2.6, 2, 0.2, 0.05, 7, 12);
  strip(5.8, 0.4, 1.8, 0.05, 3.4, 0.5, 5);
  strip(2.5, 0.6, 5.8, 5, 0.5, 0.05, 3);
  // Seen only as a reflection, in the plate faces turned towards the visitor.
  strip(5.2, -0.6, -4.6, 0.05, 2.6, 2.6, 2.2);
  strip(3, 0.9, -5.8, 2.2, 1.6, 0.05, 1.4);
  const pm = new PMREMGenerator(renderer);
  const tex = pm.fromScene(room, 0.02).texture;
  pm.dispose();
  return tex;
}

export function createBarbell(host, { reduced = false } = {}) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = ACESFilmicToneMapping;
  host.append(renderer.domElement);

  const scene = new Scene();
  scene.environment = environment(renderer);
  const camera = new PerspectiveCamera(35, 1, 0.05, 30);

  const steel = new MeshStandardMaterial({ color: 0xd8d2c8, metalness: 1, roughness: 0.24 });
  const rubber = new MeshStandardMaterial({ color: 0x2b2825, metalness: 0, roughness: 0.48 });
  const goldMat = new MeshStandardMaterial({ color: GOLD, metalness: 1, roughness: 0.26 });

  // The floor fades into the page background instead of ending on a horizon line.
  const pool = radialTexture([[0, '#fff'], [0.35, '#bbb'], [1, '#000']]);
  const floor = new Mesh(new PlaneGeometry(9, 9).rotateX(-Math.PI / 2), new MeshStandardMaterial({ color: 0x4b4845, roughness: 0.6, metalness: 0, envMapIntensity: 0.55, alphaMap: pool, transparent: true }));
  floor.position.x = 0.4;
  scene.add(floor);
  const ceiling = [[-4.2, -2.7, 6], [-3.6, -4.1, 6], [-3, -5.8, 6]].map(([x, z, len]) => {
    const m = new Mesh(new BoxGeometry(len, 0.03, 0.05), new MeshBasicMaterial({ color: LIGHT, transparent: true }));
    m.position.set(x, 1.5, z);
    scene.add(m);
    return m;
  });
  const lamp = new PointLight(0xffe6c4, 9, 9, 1.8);
  lamp.position.set(2.5, 1.6, 1.5);
  const rim = new PointLight(0xfff1de, 5, 7, 1.8);
  rim.position.set(0.4, 1.3, -1.4);
  scene.add(lamp, rim);

  const bar = new Group();
  scene.add(bar);
  const rod = (r, len, x) => {
    const m = new Mesh(new CylinderGeometry(r, r, len, 48).rotateZ(Math.PI / 2), steel);
    m.position.x = x;
    bar.add(m);
  };
  rod(0.0145, 1.32, 0);
  for (const s of [-1, 1]) { rod(0.025, 0.44, s * 0.88); rod(0.038, 0.03, s * 0.665); }

  // Contact shadow, painted once.
  const shadowTex = radialTexture([[0, 'rgba(0,0,0,.9)'], [1, 'rgba(0,0,0,0)']]);
  const shadows = [-1, 1].map((s) => {
    const m = new Mesh(new PlaneGeometry(0.6, 0.42).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
    m.position.set(s * 0.82, 0.002, 0);
    scene.add(m);
    return m;
  });

  const geo = plateGeometry();
  const faceGeo = new RingGeometry(0.066, 0.172, 96).rotateY(Math.PI / 2);
  const slots = [];
  const tweens = new Set();
  let light = reduced ? 1 : 0.12, lift = 0, dirty = true, visible = true, frame = 0;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

  const tween = (ms, fn) => new Promise((done) => {
    if (reduced) { fn(1); invalidate(); return done(); }
    tweens.add({ start: performance.now(), ms, fn, done });
    kick();
  });

  const drop = (s) => {
    s.pair.forEach(({ m }) => bar.remove(m));
    s.face.material.map.dispose();
    s.face.material.dispose();
  };

  function setPlate(i, label, gold = false) {
    const material = new MeshStandardMaterial({ map: faceTexture(label, gold), transparent: true, roughness: 0.5, metalness: 0.1 });
    if (slots[i]) {
      const { face } = slots[i];
      face.material.map.dispose();
      face.material.dispose();
      face.material = material;
      invalidate();
      return Promise.resolve();
    }
    const x = SLEEVE_START + T / 2 + i * (T + 0.003);
    const pair = [-1, 1].map((s) => {
      const m = new Mesh(geo, gold ? goldMat : rubber);
      bar.add(m);
      return { m, s };
    });
    const face = new Mesh(faceGeo, material);
    face.position.x = T / 2 - 0.0072;
    pair[1].m.add(face);
    slots[i] = { face, pair };
    const place = (t) => pair.forEach(({ m, s }) => { m.position.x = s * (x + (1 - ease(t)) * 1.1); });
    place(0);
    return tween(650, place);
  }

  function removeFrom(i) {
    slots.splice(i).forEach(drop);
    invalidate();
  }

  const raise = () => tween(1500, (t) => { lift = t === 1 ? 0 : Math.sin(Math.PI * t) ** 1.5 * 0.16; });
  const lightsOn = () => tween(1500, (t) => {
    ceiling.forEach((m, i) => { m.material.opacity = Math.min(1, Math.max(0, t * 5 - i)); });
    light = 0.12 + 0.88 * ease(t);
  });

  const target = new Vector3();
  function layout() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    invalidate();
  }

  function render() {
    // Wide: the loaded end sits right of the copy. Narrow: it fills the band between copy and form.
    if (camera.aspect > 1.15 && host.clientWidth > 1165) {
      camera.position.set(2.05, 0.62, 1.55);
      const squeeze = Math.max(0, 1.7 - camera.aspect); // squarer windows push the bar further right, clear of the copy
      target.set(0.14 - squeeze * 0.2, 0.3, 0.4 + squeeze * 0.35);
    } else {
      camera.position.set(1.95, 0.5, 1.12);
      target.set(0.44, 0.215, -0.16);
    }
    camera.position.x += pointer.x * 0.1;
    camera.position.y += pointer.y * 0.06;
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    bar.position.y = R + lift;
    shadows.forEach((s) => { s.material.opacity = 1 - lift * 4; });
    scene.environmentIntensity = light;
    lamp.intensity = 9 * light;
    rim.intensity = 5 * light;
    renderer.render(scene, camera);
  }

  function tick(now) {
    frame = 0;
    for (const t of tweens) {
      const k = Math.min(1, Math.max(0, (now - t.start) / t.ms));
      t.fn(k);
      if (k === 1) { tweens.delete(t); t.done(); }
    }
    pointer.x += (pointer.tx - pointer.x) * 0.08;
    pointer.y += (pointer.ty - pointer.y) * 0.08;
    const drifting = Math.abs(pointer.tx - pointer.x) + Math.abs(pointer.ty - pointer.y) > 0.002;
    if (tweens.size || drifting || dirty) { dirty = false; render(); }
    if (tweens.size || drifting) kick();
  }
  // Frames are only requested while something moves, so an idle page costs no battery.
  function kick() { if (!frame && (visible || tweens.size)) frame = requestAnimationFrame(tick); }
  function invalidate() { dirty = true; kick(); }

  new ResizeObserver(layout).observe(host);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) invalidate(); }).observe(host);
  if (!reduced && matchMedia('(hover: hover)').matches) {
    addEventListener('pointermove', (e) => { pointer.tx = e.clientX / innerWidth - 0.5; pointer.ty = 0.5 - e.clientY / innerHeight; kick(); }, { passive: true });
  }

  /** Renders a still at a given size (for the share image), then restores the page view. */
  function still(width, height) {
    const ratio = renderer.getPixelRatio();
    renderer.setPixelRatio(1);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    render();
    const copy = document.createElement('canvas');
    copy.width = width;
    copy.height = height;
    copy.getContext('2d').drawImage(renderer.domElement, 0, 0);
    renderer.setPixelRatio(ratio);
    layout();
    return copy;
  }

  layout();
  return { setPlate, removeFrom, raise, lightsOn, still };
}
