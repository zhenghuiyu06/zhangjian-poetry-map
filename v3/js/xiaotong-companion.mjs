// 小通在页面上的样子：右下角踩着球等人、滚动时带球跑、被拖动时手脚乱蹬；
// 打开聊天时趴在窗沿上。动作本身在 xiaotong-motion.mjs。
import {
  WebGLRenderer, Scene, OrthographicCamera, DirectionalLight, HemisphereLight, Mesh, PlaneGeometry,
  MeshBasicMaterial, CanvasTexture, SRGBColorSpace, ACESFilmicToneMapping, PCFShadowMap, GLTFLoader, MeshoptDecoder
} from '../vendor/xiaotong-webgl.mjs';
import { makeMotion, dress, clamp, LEDGE } from './xiaotong-motion.mjs';

const asset = new URL('../assets/xiaotong-wolf.glb?v=sculpt', import.meta.url);
const UNITS = 5.2;                       // 右下角那个方框，宽度对应模型里的多少
const lerp = (a, b, t) => a + (b - a) * t;

export async function makeCompanion(launcherSlot, chatSlot, dialog) {
  const canvas = document.createElement('canvas');
  canvas.className = 'xt-render';
  canvas.setAttribute('aria-hidden', 'true');
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
  if (!context) return null;
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  let model;
  try {
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    model = (await loader.loadAsync(asset.href)).scene;
  } catch {
    renderer.dispose();
    return null;
  }

  const scene = new Scene();
  model.traverse(node => {
    if (!node.isMesh) return;
    node.frustumCulled = false;
    node.castShadow = node.receiveShadow = true;
    dress(node.material);
    if (node.material.map) node.material.map.anisotropy = 4;
  });
  const key = new DirectionalLight('#fff0da', 2.75);
  key.position.set(-3, 6.5, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -2.6, right: 2.6, top: 4.6, bottom: -2.6, near: 1, far: 16 });
  key.shadow.normalBias = 0.03;
  key.shadow.bias = -0.0006;
  key.shadow.radius = 3;
  const back = new DirectionalLight('#cfe4ff', 1.3);
  back.position.set(4, 4, -5);
  scene.add(model, new HemisphereLight('#fffdf6', '#93a6a8', 1.95), key, back);

  // 脚下和球下的软影子：一张径向渐变，跳起来就变淡变大
  const spot = document.createElement('canvas');
  spot.width = spot.height = 128;
  const pen = spot.getContext('2d');
  const glow = pen.createRadialGradient(64, 64, 4, 64, 64, 64);
  glow.addColorStop(0, 'rgba(22,42,50,.62)');
  glow.addColorStop(0.55, 'rgba(22,42,50,.24)');
  glow.addColorStop(1, 'rgba(22,42,50,0)');
  pen.fillStyle = glow;
  pen.fillRect(0, 0, 128, 128);
  const blob = () => {
    const mesh = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: new CanvasTexture(spot), transparent: true, depthWrite: false, toneMapped: false }));
    mesh.rotation.x = -Math.PI / 2;
    mesh.renderOrder = -2;
    scene.add(mesh);
    return mesh;
  };
  const feet = blob();
  const under = blob();
  // 聊天时窗沿以下看不见：用一块只写深度、不上色的板挡住身体，手搭在板前面
  const ledge = new Mesh(new PlaneGeometry(20, 8), new MeshBasicMaterial({ colorWrite: false }));
  ledge.position.set(0, LEDGE - 4, 0.8);
  ledge.renderOrder = -1;
  scene.add(ledge);

  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 60);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const xt = makeMotion(model, { seed: 1 + Math.floor(performance.now()) % 9973 });
  const ball = model.getObjectByName('Football');
  const stage = model.getObjectByName('Stage') || model;
  const doc = document.documentElement;
  let slot = null;
  let frame = 0;
  let available = true;
  let last = 0;
  let awake = performance.now();
  let turn = 0;
  let turnTo = 0;
  let speed = 0;
  let scrolled = window.scrollY;
  let scrollAt = 0;
  let nextAct = performance.now() + 1500;
  let overUntil = 0;
  let dragging = false;
  let slow = 0;
  let pointer = null;

  const inChat = () => slot === chatSlot;
  function over(name, ms) { xt.over(name); overUntil = ms ? performance.now() + ms : Infinity; }
  function wake(time = performance.now()) {
    if (xt.state.over === 'doze') { xt.over(null); xt.nudge(0, 6, 0); nextAct = time + 2600; }
    awake = time;
  }

  // 页面停着的时候偶尔来点小动作
  function act(time) {
    if (inChat() || dragging || xt.state.shot || time < nextAct) return;
    if (time - awake > 50000) { if (xt.state.over !== 'doze') over('doze'); return; }
    if (xt.state.over) return;
    const roll = Math.random();
    if (roll < 0.42) over('wave', 2300);
    else if (roll < 0.62) over('think', 3000);
    else if (roll < 0.80) xt.shot('cheer', 1.45);
    else xt.lookAt(Math.random() * 1.6 - 0.8, Math.random() * 0.8 - 0.3);
    nextAct = time + 7000 + Math.random() * 7000;
  }

  function step(time, dt) {
    const state = xt.state;
    if (xt.state.over && time > overUntil) xt.over(null);
    if (dragging) state.clip = 'dangle';
    else if (inChat()) state.clip = 'lean';
    else {
      const moving = time - scrollAt < 420;
      speed = lerp(speed, moving ? speed : 0, 1 - Math.exp(-dt * 3));
      state.clip = moving && Math.abs(speed) > 60 ? 'run' : 'idle';
      const pace = clamp(Math.abs(speed) / 2600);
      state.runHz = lerp(1.18, 1.95, pace);
      state.runK = lerp(0.62, 1.05, pace);
      if (state.clip === 'run') { turnTo = speed > 0 ? 0.10 : -0.95; wake(time); if (state.over) xt.over(null); nextAct = Math.max(nextAct, time + 2500); } else turnTo = 0;
      act(time);
    }
    turn += (turnTo - turn) * (1 - Math.exp(-dt * 7));
    stage.rotation.y = inChat() ? 0 : turn;
    state.vx *= Math.exp(-dt * 6);
    xt.update(dt);
  }

  function place() {
    const chat = inChat();
    ledge.visible = chat;
    feet.visible = under.visible = !chat;
    if (chat) return;
    const lift = xt.bone.root.position.y;
    const hips = xt.bone.hips.position;
    const cos = Math.cos(stage.rotation.y);
    const sin = Math.sin(stage.rotation.y);
    const at = (mesh, x, z, size, alpha) => {
      mesh.position.set(x * cos + z * sin, 0.004, z * cos - x * sin);
      mesh.scale.set(size, size, 1);
      mesh.material.opacity = alpha;
    };
    at(feet, hips.x, hips.z + 0.08, 2.0 + lift * 0.5, clamp(0.95 - lift * 0.7));
    at(under, ball.position.x, ball.position.z, 1.02, clamp(1 - (ball.position.y - 0.31) * 0.8));
  }

  function render(time) {
    frame = 0;
    if (!available || document.hidden || !slot) return;
    const still = motion.matches;
    const nap = xt.state.over === 'doze' && xt.state.ow > 0.96;
    const gap = still ? 0 : nap ? 80 : inChat() || dragging ? 15 : slow > 6 ? 46 : 30;
    if (time - last < gap) { schedule(); return; }
    const dt = Math.min(0.06, (time - last) / 1000 || 0.016);
    last = time;
    if (still) {
      xt.set(inChat() ? 'lean' : 'idle', 0);
      stage.rotation.y = 0;
    } else step(time, dt);
    place();
    const began = performance.now();
    renderer.render(scene, camera);
    // 机器吃力就先关掉实时影子，再降一点帧率
    if (performance.now() - began > 14) { slow += 1; if (slow === 4) renderer.shadowMap.enabled = false, model.traverse(n => { if (n.isMesh) n.material.needsUpdate = true; }); } else if (slow > 0 && slow < 4) slow -= 0.25;
    if (!still) schedule();
  }

  function schedule() {
    if (available && !document.hidden && !frame) frame = requestAnimationFrame(render);
  }

  function resize() {
    if (!slot?.clientWidth || !available) return;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const chat = inChat();
    const unit = chat ? 3.42 / slot.clientHeight : UNITS / slot.clientWidth;   // 一像素是模型里的多少
    const halfW = width * unit / 2;
    const halfH = height * unit / 2;
    Object.assign(camera, { left: -halfW, right: halfW, top: halfH, bottom: -halfH });
    if (chat) {
      const drop = 26 * unit;                                                     // 画布比窗沿多出来的 26 像素，留给搭下来的手
      camera.position.set(-3.4, LEDGE - drop + halfH, 20);
      camera.lookAt(0, LEDGE - drop + halfH, 0);
    } else {
      const base = -0.15 - (canvas.offsetTop + height - slot.clientHeight) * unit;
      camera.position.set(-10, base + halfH + 2.4, 17);
      camera.lookAt(0, base + halfH, 0.12);
    }
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    last = 0;
    schedule();
  }

  const observer = new ResizeObserver(resize);
  function show(next) {
    if (!available || next === slot) return;
    if (slot) {
      observer.unobserve(slot);
      slot.classList.remove('is-live');
    }
    slot = next;
    slot.append(canvas);
    xt.over(null);
    const clip = inChat() ? 'lean' : 'idle';
    for (const name in xt.state.w) xt.state.w[name] = name === clip ? 1 : 0;
    xt.state.clip = clip;
    xt.lookAt(0, 0);
    wake();
    nextAct = performance.now() + 2600;
    observer.observe(slot);
    resize();
    render(performance.now());
    slot.classList.add('is-live');
  }

  canvas.addEventListener('webglcontextlost', () => {
    available = false;
    observer.disconnect();
    cancelAnimationFrame(frame);
    slot?.classList.remove('is-live');
    canvas.remove();
  }, { once: true });
  document.addEventListener('visibilitychange', () => { last = performance.now(); schedule(); });
  motion.addEventListener('change', () => { last = 0; schedule(); });
  window.addEventListener('scroll', () => {
    const now = performance.now();
    const gap = Math.max(8, now - scrollAt);
    const y = window.scrollY;
    const v = (y - scrolled) / Math.min(gap, 120) * 1000;
    speed = gap > 400 ? v * 0.5 : lerp(speed, v, 0.35);
    scrolled = y;
    scrollAt = now;
  }, { passive: true });
  // 眼睛跟着鼠标走
  window.addEventListener('pointermove', event => {
    wake();
    if (event.pointerType !== 'mouse' || dragging || !slot || motion.matches) return;
    const box = slot.getBoundingClientRect();
    const dx = event.clientX - (box.left + box.width * 0.5);
    const dy = event.clientY - (box.top + box.height * (inChat() ? 0.5 : 0.32));
    const far = 1 / (1 + Math.hypot(dx, dy) / 900);
    pointer = [clamp(dx / 420, -1, 1) * lerp(0.75, 1, far), clamp(-dy / 420, -1, 1) * lerp(0.75, 1, far)];
    // 镜头在他右前方，正对镜头时头要多转一点
    xt.lookAt(clamp(pointer[0] - (inChat() ? 0.10 : 0.28), -1, 1), pointer[1]);
  }, { passive: true });
  window.addEventListener('keydown', () => wake(), { passive: true });
  doc.addEventListener('pointerleave', () => xt.lookAt(0, 0));

  show(dialog.open && chatSlot.clientHeight ? chatSlot : launcherSlot);
  setTimeout(() => { if (available && !inChat() && !motion.matches && !xt.state.over) over('wave', 2400); }, 900);

  return {
    show,
    react(kind, ms) {
      if (!available || motion.matches) return;
      wake();
      if (kind === 'hello') over('wave', ms || 2200);
      else if (kind === 'thinking') over('think');
      else if (kind === 'reply') over('talk', ms || 1800);
      else if (kind === 'read') { if (!xt.state.over || xt.state.over === 'read') over('read', 1600); }
      else if (kind === 'poke') { xt.nudge(5 * (Math.random() < 0.5 ? -1 : 1), 7, 0); over('wave', 1500); }
      else if (kind === 'cheer' && !inChat()) xt.shot('cheer', 1.45);
      schedule();
    },
    // 拎起来 / 放下
    drag(on, vx = 0) {
      if (!available || motion.matches) return;
      if (on && !dragging) { xt.over(null); xt.state.rate = 14; }
      if (!on && dragging) { xt.state.rate = 7; for (const name in xt.state.w) xt.state.w[name] = name === 'cheer' ? 1 : 0; xt.state.clip = 'idle'; xt.shot('cheer', 1.5, null, 0.58); nextAct = performance.now() + 4000; }
      dragging = on;
      if (on) xt.state.vx = clamp(lerp(xt.state.vx, vx, 0.4), -1, 1);
      wake();
      schedule();
    }
  };
}
