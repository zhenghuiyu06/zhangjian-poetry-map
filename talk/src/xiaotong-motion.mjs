// 小通的动作。先把每个动作写成一串姿势数，再按骨骼解出来（脚用两节反算，手臂给方向），
// 最后耳朵、尾巴、脸边的毛按惯性自己晃。不依赖 three，只往骨头上写 position / quaternion / scale。
const { sin, cos, PI, min, max, abs, sqrt, exp, acos, floor } = Math, TAU = PI * 2;
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = a => sqrt(dot(a, a)), nrm = a => mul(a, 1 / (len(a) || 1)), mixv = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qinv = q => [-q[0], -q[1], -q[2], q[3]];
const qrot = (q, v) => { const t = mul(cross(q, v), 2), c = cross(q, t); return [v[0] + q[3] * t[0] + c[0], v[1] + q[3] * t[1] + c[1], v[2] + q[3] * t[2] + c[2]]; };
const qax = (ax, a) => { const s = sin(a / 2); return [ax[0] * s, ax[1] * s, ax[2] * s, cos(a / 2)]; };
const qe = (x, y, z) => qmul(qax([0, 1, 0], y), qmul(qax([1, 0, 0], x), qax([0, 0, 1], z)));   // 先侧倾、再俯仰、再转身
const qft = (a, b) => { const d = dot(a, b); if (d < -.9999) return qax(nrm(cross(abs(a[0]) > .8 ? [0, 1, 0] : [1, 0, 0], a)), PI); const c = cross(a, b), q = [c[0], c[1], c[2], 1 + d], l = 1 / Math.hypot(...q); return q.map(v => v * l); };
// 把一组正交的（a1,b1）整个转到（a2,b2）
const qbasis = (a1, b1, a2, b2) => { const q = qft(a1, a2), b = qrot(q, b1); let p = sub(b2, mul(a2, dot(a2, b2))); const l = len(p); if (l < 1e-4) return q; p = mul(p, 1 / l); const s = dot(cross(b, p), a2), c = dot(b, p); return qmul(qax(a2, Math.atan2(s, c)), q); };

const CH = { root: 7, hips: 6, spine: 3, chest: 3, neck: 3, head: 3, clavL: 2, clavR: 2, armL: 14, armR: 14, legL: 8, legR: 8, face: 15, ear: 6, tail: 5, ball: 5 };
const OFF = {}; let SIZE = 0; for (const k in CH) { OFF[k] = SIZE; SIZE += CH[k]; }
export const makePose = () => new Float32Array(SIZE);
const put = (p, k, v) => p.set(v, OFF[k]);
const MASK = { all: Object.keys(CH), upper: ['spine', 'chest', 'neck', 'head', 'clavL', 'clavR', 'armL', 'armR', 'face', 'ear'], right: ['clavR', 'armR'], left: ['clavL', 'armL'], face: ['face'], head: ['neck', 'head', 'face', 'ear'] };
function blend(out, a, w, keys = MASK.all) { for (const k of keys) for (let i = OFF[k], e = i + CH[k]; i < e; i++) out[i] += (a[i] - out[i]) * w; }

const ADD = { spine: 1, chest: 1, neck: 1, head: 1 };
function lay(out, a, w, keys, still) { for (const k of keys) { if (ADD[k]) { if (still && (k === 'spine' || k === 'chest')) continue; for (let i = OFF[k], e = i + CH[k]; i < e; i++) out[i] += a[i] * w; } else blend(out, a, w, [k]); } }
/* ---------- 姿势的写法：x 朝身体外侧为正，左右两边共用 ---------- */
const side = s => s > 0 ? 'L' : 'R';
const SH = [.47, 2.50, -.02], L1 = .549, L2 = .433;
function arm(p, s, u, v, d, n, curl = .35, th = .25) { u = nrm(u); v = nrm(v); d = nrm(d || v); put(p, 'arm' + side(s), [u[0] * s, u[1], u[2], v[0] * s, v[1], v[2], d[0] * s, d[1], d[2], n[0] * s, n[1], n[2], curl, th]); }
// 给手腕一个目标位置（胸口坐标），反算上臂和前臂朝哪
function reach(to, pole) { const D = sub(to, SH), L = clamp(len(D), .30, L1 + L2 - .004), h = nrm(D), a = acos(clamp((L1 * L1 + L * L - L2 * L2) / (2 * L1 * L), -1, 1)); let q = sub(pole, mul(h, dot(pole, h))); q = nrm(q); const u = add(mul(h, cos(a)), mul(q, sin(a))); return [u, nrm(sub(mul(h, L), mul(u, L1)))]; }
const HIP = [0, 1.5, -.02], SPN = [0, 1.8, -.01], CHS = [0, 2.14, 0];
function chestOf(p) { const h = OFF.hips, a = OFF.spine, c = OFF.chest, Qh = qe(p[h + 3], p[h + 4], p[h + 5]), Ph = add(HIP, [p[h], p[h + 1], p[h + 2]]), Qs = qmul(Qh, qe(p[a], p[a + 1], p[a + 2])), Qc = qmul(Qs, qe(p[c], p[c + 1], p[c + 2])), Pc = add(add(Ph, qrot(Qh, sub(SPN, HIP))), qrot(Qs, sub(CHS, SPN))); return { Qh, Ph, Qc, Pc }; }
// 世界里的一点 / 一个方向，换成胸口坐标（左右手都按“外侧为正”写）
const inChest = (F, s, v) => { const q = add(qrot(qinv(F.Qc), sub([v[0] * s, v[1], v[2]], F.Pc)), CHS); return [q[0] * s, q[1], q[2]]; };
const dirChest = (F, s, v) => { const q = qrot(qinv(F.Qc), [v[0] * s, v[1], v[2]]); return [q[0] * s, q[1], q[2]]; };
function hold(p, s, F, at, pole, d, n, curl, th) { const [u, v] = reach(inChest(F, s, at), dirChest(F, s, pole)); arm(p, s, u, v, dirChest(F, s, d), dirChest(F, s, n), curl, th); }
const leg = (p, s, x, y, z, pitch = 0, yaw = 0, roll = 0, toe = 0, knee = 0) => put(p, 'leg' + side(s), [x * s, y, z, pitch, yaw * s, roll * s, toe, knee * s]);
// 脸：张嘴、鼻尖、左右眉（抬、斜）、左右上眼皮、左右下眼皮、眼珠横、竖、瞳孔大小、脸颊
const face = (p, o = {}) => put(p, 'face', [o.jaw || 0, o.nose || 0, 0, o.bl || 0, o.blr || 0, o.br || 0, o.brr || 0, o.ll || 0, o.lr || 0, o.dl || 0, o.dr || 0, o.px || 0, o.py || 0, o.ps || 1, o.cheek || 0]);
const AX = .2966, AY = .2332;                                   // 站直时脚踝的位置
function key(K, t) {                                               // 首尾相接的平滑曲线
  const n = K.length; t = ((t % 1) + 1) % 1; let i = 0; while (i < n - 1 && K[i + 1][0] <= t) i++;
  const g = j => { const m = ((j % n) + n) % n, k = K[m]; return [k[0] + floor(j / n), k]; }, [t1, b] = g(i), [t2, c] = g(i + 1), [t0, a] = g(i - 1), [t3, d] = g(i + 2), h = t2 - t1, u = (t - t1) / h, u2 = u * u, u3 = u2 * u, o = [];
  for (let k = 1; k < b.length; k++) { const m1 = (c[k] - a[k]) / (t2 - t0) * h, m2 = (d[k] - b[k]) / (t3 - t1) * h; o.push((2 * u3 - 3 * u2 + 1) * b[k] + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * c[k] + (u3 - u2) * m2); }
  return o;
}

/* ---------- 动作 ---------- */
// 一条腿跑一圈：脚踝前后、高低、脚掌俯仰、脚尖弯
const RUN = [[0, .50, .255, -.26, 0], [.07, .36, .235, -.02, 0], [.20, -.02, .233, 0, 0], [.32, -.40, .300, .42, -.38], [.40, -.64, .470, .92, -.30], [.52, -.74, .850, 1.42, 0], [.64, -.36, .900, 1.05, 0], [.76, .16, .720, .42, 0], [.88, .56, .470, -.10, 0]];
const BALLR = .31;
export const LEDGE = 2.02;                                          // 聊天时趴着的窗沿高度
export const CLIPS = {
  // 站着：右脚踩着球慢慢碾，左手叉腰
  idle(p, t, o) {
    const b = sin(t * TAU / 3.4), r = sin(t * TAU / 4.6), r2 = sin(t * TAU / 4.6 + .5), w = sin(t * TAU / 7.3), roll = .085 * r;
    put(p, 'root', [0, 0, 0, 0, 0, 0, 0]);
    put(p, 'hips', [.075 + .018 * w, -.062 + .010 * b, -.01, .01, -.10 - .03 * r2, .075 + .015 * w]);
    put(p, 'spine', [-.035 + .012 * b, .05, -.055 - .012 * w]); put(p, 'chest', [-.02 + .022 * b, .06 + .02 * r2, -.045]);
    put(p, 'neck', [.02, .02, .02]); put(p, 'head', [.02 - .012 * b, .03, .045 + .02 * w]);
    leg(p, 1, .345, AY, -.07, 0, .30, 0, 0, .20);
    leg(p, -1, .325, .615 - .02 * r, .20 + 1.5 * roll, -.46 - .10 * r, .14, 0, -.10, .22);
    put(p, 'ball', [-.335, BALLR, .70 + roll, roll / BALLR, 0]);
    put(p, 'clavL', [.05 + .02 * b, .02]); put(p, 'clavR', [.015 + .03 * b, .0]);
    const F = chestOf(p), hp = add(F.Ph, qrot(F.Qh, [.665, .24, -.03])); hold(p, 1, F, hp, [.90, -.05, -.60], [-.30, -.34, .88], [-.93, .10, -.30], .48, 0);
    arm(p, -1, [.42, -.90, -.02 + .05 * r2], [.16, -.93, .30 + .06 * r2], [.05, -.93, .28], [-.92, -.05, .30], .55 + .05 * b, .35);
    face(p, {}); put(p, 'ear', [0, 0, 0, 0, 0, 0]); put(p, 'tail', [.06 + .03 * b, .10, .05, .30, 1.05]);
  },
  // 不带球的站姿：重心在左腿，右脚尖点着地
  stand(p, t, o) {
    CLIPS.idle(p, t, o); const r = sin(t * TAU / 4.6);
    put(p, 'hips', [.055, -.045 + .010 * sin(t * TAU / 3.4), -.01, 0, -.08 - .02 * r, .060]); put(p, 'spine', [-.03, .04, -.045]); put(p, 'chest', [-.02 + .022 * sin(t * TAU / 3.4), .05 + .02 * r, -.035]);
    leg(p, -1, .40, AY + .085, .10, .34, .34, 0, -.30, .30);
    const F = chestOf(p), hp = add(F.Ph, qrot(F.Qh, [.665, .24, -.03])); hold(p, 1, F, hp, [.90, -.05, -.60], [-.30, -.34, .88], [-.93, .10, -.30], .48, 0);
  },
  // 带球跑。t 是“跑了几圈”，o.k 是步子大小
  run(p, t, o) {
    const k = o.k ?? 1, a = t * TAU, L = key(RUN, t), R = key(RUN, t + .5), bob = -cos(2 * (a - .75)), sw = sin(a + .35), st = .55 + .45 * k;
    put(p, 'root', [0, 0, 0, 0, 0, 0, .018 * -cos(2 * (a - .55))]);
    put(p, 'hips', [.035 * sin(a - .3), -.115 + .068 * bob * st, .02, .13 * k, -.20 * cos(a) * st, .050 * sin(a - .4)]);
    put(p, 'spine', [.075 * k - .02 * bob, .16 * cos(a) * st, -.030 * sin(a - .4)]); put(p, 'chest', [.055 * k - .02 * bob, .20 * cos(a) * st, -.045 * sin(a - .4)]);
    put(p, 'neck', [-.10 * k, -.09 * cos(a) * st, .01]); put(p, 'head', [-.13 * k + .035 * -cos(2 * (a - 1.25)), -.08 * cos(a) * st, .035 * sin(a - .9)]);
    leg(p, 1, .235, L[1], L[0] * st, L[2], .06, 0, L[3], .05); leg(p, -1, .235, R[1], R[0] * st, R[2], .06, 0, R[3], .05);
    for (const s of [1, -1]) {                                       // 手和对侧的腿同向
      const f = -s * cos(a - .28) * .5 + .5, e = lerp(f, ss(0, 1, f), .5), q = clamp(st);
      const u = mixv([.40, -.52, -.80 * q], [.20, -.80, .62 * q], e), v = mixv([.05, -.42, .92], [-.20, .56, .78], e); arm(p, s, u, v, add(v, [-.04, .06, 0]), [-.94, -.12, .10], .98, .75); put(p, 'clav' + side(s), [.03 + .02 * bob, lerp(-.10, .12, e)]);
    }
    const tp = ((t + .06) % 1 + 1) % 1, near = 1 - ss(0, .10, tp) * (1 - ss(.55, 1, tp)), bz = 1.20 + .40 * (1 - near) ; // 右脚每圈点一下球
    put(p, 'ball', [-.13, BALLR + .015 * exp(-tp * 9), bz * lerp(.93, 1, k), t * 5.6 + (1 - near) * .9, 0]);
    face(p, { jaw: .05 + .025 * bob, bl: .02, br: .02, py: -.02, dl: .12, dr: .12 }); put(p, 'ear', [-.20 * k, .06, 0, -.20 * k, .06, 0]); put(p, 'tail', [.20 * k, 0, -.04, .34, 0]);
    p.tailPhase = a;
  },
  // 被拎起来：手脚乱蹬
  dangle(p, t, o) {
    const a = t * TAU * 1.9, vx = clamp(o.vx || 0, -1, 1);
    put(p, 'root', [0, .55, 0, .06, 0, vx * .55, .02]); put(p, 'hips', [0, 0, 0, .16 + .05 * sin(a), .10 * sin(a * .5), .06 * sin(a)]);
    put(p, 'spine', [-.05, 0, -.05 * sin(a)]); put(p, 'chest', [-.08, .05 * sin(a), 0]); put(p, 'neck', [.05, 0, 0]); put(p, 'head', [.08, .06 * sin(a * .5), .05 * sin(a * .5 + 1)]);
    for (const s of [1, -1]) { const q = a + (s > 0 ? 0 : PI); leg(p, s, .26, .42 + .16 * sin(q), .30 * cos(q) + .06, .55 + .35 * sin(q + .6), .10, 0, .1, .10); const w = a * 1.15 + (s > 0 ? .6 : 2.6); arm(p, s, [.86, .30 + .30 * sin(w), .18], [.62, .74, .20 + .40 * cos(w)], [.45, .85, .20], [-.10, -.10, 1], .10 + .12 * sin(w), 0); put(p, 'clav' + side(s), [.20, 0]); }
    face(p, { jaw: .17 + .04 * sin(a), bl: .05, br: .05, blr: -.18, brr: -.18, ps: .78 }); put(p, 'ear', [-.10, .16, 0, -.10, .16, 0]); put(p, 'tail', [-1.05, 0, -.20, .45, 2.2]);
    put(p, 'ball', [-.45, BALLR, .55, 0, 0]);
  },
  // 趴在窗沿上聊天
  lean(p, t, o) {
    const b = sin(t * TAU / 3.6), w = sin(t * TAU / 6.1);
    put(p, 'root', [0, 0, 0, 0, 0, 0, 0]); put(p, 'hips', [.02 * w, -.09, -.18, .12, 0, .015 * w]); put(p, 'spine', [.13 + .010 * b, 0, -.01 * w]); put(p, 'chest', [.09 + .018 * b, .02 * w, 0]); put(p, 'neck', [-.13, .01, 0]); put(p, 'head', [-.20 - .010 * b, .03 * w, .03 * w]);
    leg(p, 1, .30, AY, -.12, 0, .1); leg(p, -1, .30, AY, -.05, 0, .1);
    const F = chestOf(p), e = LEDGE, tp = max(0, sin(t * 7.5)) * max(0, sin(t * .9 - .6)) * .5;
    hold(p, 1, F, [.50, e + .135, .62], [.85, -.50, -.30], [-.42, -.10, .90], [-.05, -.97, -.18], .66, .25); hold(p, -1, F, [.62, e + .135, .60], [.85, -.50, -.30], [-.34, -.10 + .10 * tp, .93], [-.05, -.97, -.18], .62 - .35 * tp, .25);
    put(p, 'clavL', [.12 + .02 * b, .10]); put(p, 'clavR', [.12 + .02 * b, .10]); face(p, { dl: .10, dr: .10 }); put(p, 'ear', [0, 0, 0, 0, 0, 0]); put(p, 'tail', [.10, 0, .04, .45, 1.6]); put(p, 'ball', [-2.2, BALLR, -1, 0, 0]);
  },
  // 抡腿射门，t 是 0–1，脚背在 0.46 前后碰到球
  kick(p, t, o) {
    const io = x => ss(0, 1, x), w = io(t / .40) * (1 - io((t - .36) / .10)), h = io((t - .37) / .10) * (1 - io((t - .70) / .30)), f = clamp((t - .36) / .30), a = io((t - .02) / .3) * (1 - io((t - .74) / .26));
    put(p, 'root', [0, .05 * h, 0, 0, 0, 0, -.03 * w + .03 * h]); put(p, 'hips', [.07 * a, -.10 - .05 * w, .04 * h, .10 * w - .24 * h, -.42 * w + .52 * h, .06 * a]);
    put(p, 'spine', [.10 * w - .02 * h, .20 * w - .26 * h, -.05 * a]); put(p, 'chest', [.08 * w + .02 * h, .24 * w - .34 * h, -.03 * a]); put(p, 'neck', [.04 * a, -.06 * w + .12 * h, 0]); put(p, 'head', [.16 * w + .02 * h, -.06 * w + .10 * h, -.04 * h]);
    leg(p, 1, .30, AY, .06, 0, .16, 0, 0, .10);
    const K = [[0, AX, AY, -.02, 0], [.36, .36, .98, -.80, 1.35], [.46, .22, .34, .46, .42], [.60, .06, 1.02, 1.02, -.42], [.72, .05, 1.06, .98, -.46], [1, AX, AY, -.02, 0]];
    let i = 0; while (i < K.length - 2 && K[i + 1][0] <= t) i++; const [t0, ...A] = K[i], [t1, ...B] = K[i + 1], u = clamp((t - t0) / (t1 - t0)), q = i === 1 ? u * u : i === 2 ? u * (2 - u) : io(u), v = A.map((x, k) => lerp(x, B[k], q)); leg(p, -1, v[0], v[1] + (i === 1 ? -.10 * sin(u * PI) : 0), v[2], v[3], 0, 0, .10 * w, .10);
    for (const s of [1, -1]) { const k = s > 0 ? w - h : h - w, e = .5 + .5 * k; arm(p, s, mixv([.80, -.34, -.62], [.82, -.18, .60], e), mixv([.62, -.30, -.30], [.44, .30, .84], e), mixv([.6, -.3, -.2], [.4, .5, .7], e), [-.30, -.90, .1], .30, .1); put(p, 'clav' + side(s), [.12 * a, .06 * k]); }
    face(p, { bl: -.02 * w + .05 * h, br: -.02 * w + .05 * h, blr: .10 * w, brr: .10 * w, jaw: .02 + .16 * h, dl: .22 * w + .30 * h, dr: .22 * w + .30 * h, ll: .12 * w, lr: .12 * w, py: -.25 * w }); put(p, 'ear', [-.16 * w - .1 * h, .05, 0, -.16 * w - .1 * h, .05, 0]); put(p, 'tail', [.25 * h, -.3 * w + .4 * h, .04, .3, 1.4]);
    put(p, 'ball', [-.20, BALLR, .98 + (t > .46 ? (t - .46) * 22 : 0), t > .46 ? (t - .46) * 60 : 0, 0]);
  },
  // 原地起跳欢呼，t 是 0–1
  cheer(p, t, o) {
    const c = ss(0, .12, t) * (1 - ss(.16, .26, t)), air = clamp((t - .20) / .44), y = t > .20 && t < .64 ? 4 * air * (1 - air) : 0, land = ss(.60, .68, t) * (1 - ss(.72, .92, t)), up = ss(.14, .28, t) * (1 - ss(.70, .94, t)), a = t * TAU * 3;
    put(p, 'root', [0, .80 * y, 0, 0, 0, 0, -.13 * c - .12 * land + .07 * y]); put(p, 'hips', [0, -.10 - .26 * c - .22 * land - .02 * up, -.03, .18 * c + .14 * land - .10 * y, 0, 0]);
    put(p, 'spine', [.16 * c + .12 * land - .12 * up, 0, .03 * sin(a)]); put(p, 'chest', [.10 * c - .10 * up, 0, .03 * sin(a)]); put(p, 'neck', [.02 * up, 0, 0]); put(p, 'head', [-.10 * c + .10 * up + .10 * land, 0, .05 * sin(a)]);
    for (const s of [1, -1]) { const f = s > 0 ? 1 : .55; leg(p, s, .31 + .05 * y, AY + .50 * y * f, -.02 - .52 * y * f, 1.0 * y * f, .16, 0, .1 * y, .22); const q = up; const u = mixv([.50, -.84, -.22 - .40 * c], [.88, .46, .08], q), v = mixv([.12, -.62, .60], [.34 + .14 * sin(a + s), .94, .06], q); arm(p, s, u, v, v, mixv([-.9, 0, .2], [-.35, 0, .94], q), lerp(.5, .95, q), .6); put(p, 'clav' + side(s), [.30 * up, 0]); }
    face(p, { jaw: .06 + .18 * up, bl: .05 * up, br: .05 * up, dl: .45 * up, dr: .45 * up, ll: .12 * up, lr: .12 * up }); put(p, 'ear', [.05, -.04, 0, .05, -.04, 0]); put(p, 'tail', [.25 * up, 0, .05, .6, 2.4]); put(p, 'ball', [-.75, BALLR, .55, 0, 0]);
  }
};
/* 盖在上面的动作：只动一部分，返回要盖住哪些部位 */
export const OVER = {
  wave(p, t, o) {                                                    // 右手举起来挥
    const q = sin(t * TAU * 1.75), r = sin(t * TAU * 1.75 - .7);
    put(p, 'clavR', [.24, .02]); arm(p, -1, [.97, .16, .14], [.46 + .30 * q, .86, .14], [.30 + .52 * r, .95, .06], [-.10 + .3 * r, -.06, 1], -.10, -.2);
    put(p, 'spine', [-.02, 0, .035 + .012 * q]); put(p, 'chest', [-.03, -.04, .04 + .015 * q]); put(p, 'neck', [0, .02, -.05]); put(p, 'head', [-.03, .04, -.10 + .025 * sin(t * TAU * .875)]);
    face(p, { jaw: .11 + .03 * sin(t * 9), bl: .045, br: .045, dl: .42, dr: .42, ll: .10, lr: .10 }); put(p, 'ear', [.06, -.03, 0, .06, -.03, 0]); return MASK.upperR;
  },
  talk(p, t, o) {                                                    // 说话：嘴一张一合，手跟着比划
    const v = o.voice ?? (.5 + .5 * sin(t * 2.3)) * (.35 + .65 * abs(sin(t * 8.7) * .7 + sin(t * 13.1 + 1) * .3)), g = sin(t * 2.6), h = sin(t * 1.3 + .6);
    put(p, 'clavR', [.06, .06]); const F = chestOf(p); hold(p, -1, F, [-F.Pc[0] + .70 + .12 * g, F.Pc[1] + .02 + .12 * abs(g) + .05 * h, F.Pc[2] + .56 + .05 * h], [.80, -.55, -.35], [.46 + .22 * g, .74 + .10 * h, .42], [-.30, .30, .90], -.10 + .16 * h, -.1);
    put(p, 'neck', [.02 * g, .03 * h, .02 * h]); put(p, 'head', [-.03 + .05 * sin(t * 5.2) * v, .05 * h, .05 * h]); face(p, { jaw: .02 + .17 * v, bl: .035 * max(0, g), br: .035 * max(0, g), dl: .14, dr: .14 }); put(p, 'spine', [0, 0, 0]); put(p, 'chest', [0, 0, .015 * h]); put(p, 'ear', [.03 * g, 0, 0, .03 * h, 0, 0]); return MASK.upperR;
  },
  think(p, t, o) {                                                   // 想事情：手托下巴，眼睛往上瞟
    const g = sin(t * TAU / 2.6), w = reach([-.02, 2.545 + .008 * g, .665], [.55, -.80, .10]); put(p, 'clavR', [.10, .14]); arm(p, -1, w[0], w[1], [-.50, .70, .38], [-.30, .40, -.86], .74, .2);
    put(p, 'spine', [.03, .02, .02]); put(p, 'chest', [.03, .04, .02]); put(p, 'neck', [.0, .06, -.03]); put(p, 'head', [-.03 + .01 * g, .13, -.12 + .015 * g]); face(p, { jaw: 0, br: .055, brr: .10, bl: -.012, blr: .05, px: .42 + .10 * sin(t * 1.1), py: .52, ll: .06, lr: .0 }); put(p, 'ear', [.02, 0, 0, -.12 + .08 * max(0, sin(t * 3)), .10, 0]); return MASK.upperR;
  }
};
// 打瞌睡：眼睛闭上，头一点一点
OVER.doze = (p, t, o) => { const g = sin(t * TAU / 4.4), n = ss(.72, 1, sin(t * TAU / 9.7)); put(p, 'neck', [.12 + .05 * g, 0, .03]); put(p, 'head', [.20 + .05 * g + .14 * n, .02, .07 + .02 * g]); put(p, 'spine', [.03 + .015 * g, .03, -.04]); put(p, 'chest', [.03 + .030 * g, .04, -.04]); face(p, { ll: 1, lr: 1, dl: .92, dr: .92, bl: -.03, br: -.03, blr: -.12, brr: -.12, jaw: .02 + .02 * g }); put(p, 'ear', [-.16, .22, 0, -.16, .22, 0]); return MASK.nap; };
// 打字时低头看输入框
OVER.read = (p, t, o) => { put(p, 'neck', [.06, 0, 0]); put(p, 'head', [.02, 0, .06 * sin(t * .9)]); face(p, { py: -.62, px: .16 * sin(t * 1.7), ll: .14, lr: .14, br: .02, bl: .02 }); put(p, 'ear', [.10, -.04, 0, .10, -.04, 0]); return MASK.head; };
MASK.nap = ['spine', 'chest', 'neck', 'head', 'face', 'ear'];
MASK.upperR = ['spine', 'chest', 'neck', 'head', 'clavR', 'armR', 'face', 'ear'];

/* ---------- 解骨骼 ---------- */
export function makeMotion(model, opt = {}) {
  const bone = {}; model.traverse(o => { if (o.name) bone[o.name] = o; });
  const X = bone.Xiaotong, ball = bone.Football, H = X.userData.hand || opt.hand; const R = {}; (function walk(o, p) { const q = o.name === 'root' ? [0, 0, 0] : add(p, o.position.toArray()); R[o.name] = q; o.children.forEach(c => walk(c, q)); })(bone.root, [0, 0, 0]);
  const D = (a, b) => sub(R[a], R[b]), un = (a, b) => nrm(D(a, b)), set = (b, q) => bone[b].quaternion.set(q[0], q[1], q[2], q[3]);
  const M = v => [-v[0], v[1], v[2]], HF = { L: H, R: { d: M(H.d), f: M(H.f), n: M(H.n) } }, g = {};
  for (const s of ['L', 'R']) g[s] = { u0: un('fore' + s, 'arm' + s), v0: un('hand' + s, 'fore' + s), t0: un('shin' + s, 'leg' + s), s0: un('foot' + s, 'shin' + s), l1: len(D('shin' + s, 'leg' + s)), l2: len(D('foot' + s, 'shin' + s)), hip: D('leg' + s, 'hips'), cx: nrm(cross(HF[s].d, HF[s].n)), tx: nrm(cross(HF[s].f, HF[s].n)) };
  const eyeQ = {}; for (const s of ['L', 'R']) eyeQ[s] = bone['eye' + s].quaternion.toArray();
  const cur = makePose(), tmp = makePose(), tmp2 = makePose(); let time = 0;
  /* 会晃的部位：各自一根带阻尼的弹簧 */
  const spr = []; const spring = (b, w, z, gx, gy, gz, lim) => spr.push({ b, w, z, g: [gx, gy, gz], lim, a: [0, 0, 0], v: [0, 0, 0] });
  for (const [s, k] of [['L', 1], ['R', -1]]) {
    // g：身体在 x / y / z 方向加速时，各轴转多少  →  [对绕x轴, 绕y轴, 绕z轴] 的影响在 step 里展开
    spring('ear1' + s, 15, .24, [-.0, -.010 * 0, -.030], [0, 0, 0], [.030, .020 * k, 0], .5); spring('ear2' + s, 11, .20, [0, .016, -.060], [0, 0, 0], [.060, .034 * k, 0], .8); spring('tuft' + s, 17, .22, [0, 0, 0], [0, 0, .028 * k], [0, -.034 * k, 0], .4);
  }
  for (let i = 1; i <= 5; i++) spring('tail' + i, 12 - i * 1.3, .26, [0, -.016 - .006 * i, 0], [.016 + .007 * i, 0, 0], [0, .024 + .008 * i, 0], .6);
  const sprBy = Object.fromEntries(spr.map(s => [s.b, s])); let ph = null, vh = [0, 0, 0], pt = null, vt = [0, 0, 0];
  const look = { x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, ex: 0, ey: 0 }, blink = { t: 1.4, k: 0, n: 0 }, tw = { t: 2.2, s: 'L', k: 1 }; let seed = opt.seed || 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const W = {}, state = { clip: 'idle', w: {}, over: null, ow: 0, oname: null, ot: 0, runT: 0, runK: 1, shot: null, st: 0, voice: undefined, vx: 0, fun: 0 };
  for (const k in CLIPS) state.w[k] = k === 'idle' ? 1 : 0;
  const wagP = { a: 0 };

  function solve(p) {
    const c = k => OFF[k], P = (k, n) => p.subarray(OFF[k], OFF[k] + (n || CH[k])); let o = P('root'); const sq = 1 + o[6];
    bone.root.position.set(o[0], o[1], o[2]); set('root', qe(o[3], o[4], o[5])); bone.root.scale.set(1 / sqrt(sq), sq, 1 / sqrt(sq));
    o = P('hips'); const Ph = add(R.hips, [o[0], o[1], o[2]]), Qh = qe(o[3], o[4], o[5]); bone.hips.position.set(...Ph); set('hips', Qh);
    o = P('spine'); const qs = qe(o[0], o[1], o[2]), Qs = qmul(Qh, qs); set('spine', qs); o = P('chest'); const qc = qe(o[0], o[1], o[2]), Qc = qmul(Qs, qc); set('chest', qc);
    o = P('neck'); const l = look, qn = qe(o[0] - l.y * .20, o[1] + l.x * .26, o[2]), Qn = qmul(Qc, qn); set('neck', qn); o = P('head'); const qh = qe(o[0] - l.y * .26, o[1] + l.x * .40, o[2] - l.x * .05), Qd = qmul(Qn, qh); set('head', qh);
    const Pc = add(add(Ph, qrot(Qh, D('spine', 'hips'))), qrot(Qs, D('chest', 'spine'))), Phd = add(add(Pc, qrot(Qc, D('neck', 'chest'))), qrot(Qn, D('head', 'neck'))); W.head = Phd; W.Qd = Qd; W.Qh = Qh; W.hips = Ph;
    for (const s of ['L', 'R']) {
      const G = g[s], h = HF[s], k = s === 'L' ? 1 : -1; o = P('clav' + s); const qk = qe(0, -o[1] * k, o[0] * k); set('clav' + s, qk);
      o = P('arm' + s); const u = nrm([o[0], o[1], o[2]]), v = nrm([o[3], o[4], o[5]]), d = nrm([o[6], o[7], o[8]]); let n = [o[9], o[10], o[11]]; const qa = qft(G.u0, u), qf = qmul(qft(qrot(qa, G.v0), v), qa), qw = qbasis(h.d, h.n, d, n);
      // 手腕的拧转分一半给前臂，袖口的毛不会绞起来
      const lw = qmul(qinv(qf), qw), tv = dot([lw[0], lw[1], lw[2]], G.v0), ta = 2 * Math.atan2(tv, lw[3]), hf = ((ta + PI) % TAU + TAU) % TAU - PI, qf2 = qmul(qf, qax(G.v0, hf * .5));
      set('arm' + s, qmul(qinv(qk), qa)); set('fore' + s, qmul(qinv(qa), qf2)); set('hand' + s, qmul(qinv(qf2), qw)); set('fin1' + s, qax(G.cx, o[12] * 1.25)); set('fin2' + s, qax(G.cx, o[12] * 1.45)); set('thumb' + s, qmul(qax(G.tx, o[13] * .7), qax(h.n, k * o[13] * .8)));
      o = P('leg' + s); const J = add(Ph, qrot(Qh, G.hip)), A = [o[0], o[1], o[2]], dv = sub(A, J), Ld = clamp(len(dv), .30, G.l1 + G.l2 - .003), dh = nrm(dv), al = acos(clamp((G.l1 ** 2 + Ld * Ld - G.l2 ** 2) / (2 * G.l1 * Ld), -1, 1)); const f = [sin(o[7]), 0, cos(o[7])]; let pl = sub(f, mul(dh, dot(f, dh))); pl = nrm(pl); const t1 = add(mul(dh, cos(al)), mul(pl, sin(al))), s1 = nrm(sub(mul(dh, Ld), mul(t1, G.l1))), ql = qmul(qft(qrot(Qh, G.t0), t1), Qh), qm = qmul(qft(qrot(ql, G.s0), s1), ql), qo = qe(o[3], o[4], o[5]);
      set('leg' + s, qmul(qinv(Qh), ql)); set('shin' + s, qmul(qinv(ql), qm)); set('foot' + s, qmul(qinv(qm), qo)); set('toe' + s, qax([1, 0, 0], o[6]));
    }
    o = P('face'); const bk = blink.k; set('jaw', qax([1, 0, 0], o[0] * 1.05)); set('snout', qax([1, 0, 0], -o[1] - o[0] * .10));
    for (const [s, k, i] of [['L', 1, 0], ['R', -1, 1]]) {
      const r = o[3 + i * 2], a = o[4 + i * 2], up = clamp(max(o[7 + i], bk)), dn = clamp(max(o[9 + i], bk * .92)), B = bone['brow' + s]; const b0 = D('brow' + s, 'head'); B.position.set(b0[0], b0[1] + r - bk * .02, b0[2] + r * -.18); set('brow' + s, qax([0, 0, 1], a * k));
      set('lidU' + s, qax([1, 0, 0], up * 1.27)); set('lidD' + s, qax([1, 0, 0], -dn * 1.0)); const px = clamp(o[11] + l.ex, -1, 1), py = clamp(o[12] + l.ey, -1, 1); set('pup' + s, qe(-py * .36, px * .42 , 0)); const sc = o[13]; bone['pup' + s].scale.set(1, 1, 1); W['ps' + s] = sc;
    }
    o = P('ear'); set('ear1L', qe(o[0] + sprBy.ear1L.a[0], o[2] + sprBy.ear1L.a[1], -o[1] + sprBy.ear1L.a[2])); set('ear1R', qe(o[3] + sprBy.ear1R.a[0], -o[5] + sprBy.ear1R.a[1], o[4] + sprBy.ear1R.a[2]));
    for (const s of ['L', 'R']) { const e = sprBy['ear2' + s].a, i = s === 'L' ? 0 : 3; set('ear2' + s, qe(e[0] + o[i] * .8, e[1], e[2])); const q = sprBy['tuft' + s].a; set('tuft' + s, qe(q[0], q[1], q[2])); }
    o = P('tail'); for (let i = 1; i <= 5; i++) { const q = sprBy['tail' + i].a, w = o[3] * sin(wagP.a - i * .62) * (.30 + .16 * i); set('tail' + i, qe((i === 1 ? o[0] : o[2] * i * .5) + q[0], (i === 1 ? o[1] : o[1] * .3) + w * .55 + q[1], w * .15 + q[2])); }
    if (ball) { o = P('ball'); ball.position.set(o[0], o[1], o[2]); ball.quaternion.set(...qe(o[3], 0, o[4])); }
  }
  function physics(dt) {
    const w0 = bone.root.position, rq = bone.root.quaternion.toArray(), wp = v => add(qrot(rq, [v[0], v[1] * bone.root.scale.y, v[2]]), [w0.x, w0.y, w0.z]);
    const h = wp(W.head), t = wp(W.hips), clampv = (v, m) => { const l = len(v); return l > m ? mul(v, m / l) : v; };
    let ah = [0, 0, 0], at = [0, 0, 0]; if (ph && dt > 0) { const nv = mul(sub(h, ph), 1 / dt), nt = mul(sub(t, pt), 1 / dt); ah = clampv(mul(sub(nv, vh), 1 / dt), 60); at = clampv(mul(sub(nt, vt), 1 / dt), 60); vh = nv; vt = nt; } ph = h; pt = t;
    const lh = qrot(qinv(qmul(rq, W.Qd)), ah), lt = qrot(qinv(qmul(rq, W.Qh)), at), n = max(1, Math.ceil(dt / .008)), e = dt / n;
    for (const s of spr) { const a = s.b[0] === 't' && s.b[1] === 'a' ? lt : lh; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const f = a[0] * s.g[0][k] + a[1] * s.g[1][k] + a[2] * s.g[2][k]; s.v[k] += (-s.w * s.w * s.a[k] - 2 * s.z * s.w * s.v[k] + f * s.w * s.w * .16) * e; s.a[k] = clamp(s.a[k] + s.v[k] * e, -s.lim, s.lim); } }
  }
  function alive(dt) {                                               // 眨眼、耳朵抖一下、眼神
    blink.t -= dt; if (blink.t <= 0) { blink.n = blink.n ? 0 : (rnd() < .22 ? 1 : 0); blink.t = blink.n ? .26 : 1.8 + rnd() * 3.4; blink.s = 0; } if (blink.s !== undefined) { blink.s += dt / .19; blink.k = blink.s < 1 ? ss(0, .35, blink.s) * (1 - ss(.45, 1, blink.s)) : 0; if (blink.s >= 1) blink.s = undefined; }
    tw.t -= dt; if (tw.t <= 0) { tw.t = 2.4 + rnd() * 4.5; const e = sprBy['ear1' + (rnd() < .5 ? 'L' : 'R')], f = sprBy['ear2' + e.b.slice(-1)]; e.v[0] -= 5 + rnd() * 3; f.v[0] -= 7; }
    const l = look, k = 38, c = 9.5; l.vx += ((l.tx - l.x) * k - l.vx * c) * dt; l.vy += ((l.ty - l.y) * k - l.vy * c) * dt; l.x += l.vx * dt; l.y += l.vy * dt; const q = 1 - exp(-dt * 16); l.ex += (clamp((l.tx - l.x) * 1.1 + l.tx * .45, -1, 1) - l.ex) * q; l.ey += (clamp((l.ty - l.y) * 1.1 + l.ty * .4, -1, 1) - l.ey) * q;
  }
  const api = {
    bone, pose: cur, state, look, solve, physics,
    // 走一帧。dt 秒
    update(dt) {
      dt = min(dt, .06); time += dt; const s = state; const speed = 1 - exp(-dt * (s.rate || 7));
      for (const k in s.w) { const to = (s.shot ? s.shot.name : s.clip) === k ? 1 : 0; s.w[k] += (to - s.w[k]) * (s.shot ? 1 - exp(-dt * 22) : speed); if (abs(to - s.w[k]) < .002) s.w[k] = to; }
      s.runT += dt * (s.runHz ?? 1.38); if (s.shot) { s.shot.t += dt / s.shot.dur; if (s.shot.t >= 1) { const d = s.shot.done; s.shot = null; d && d(); } }
      let sum = 0; cur.fill(0); let tail = 0;
      for (const k in s.w) { const w = s.w[k]; if (w <= 0) continue; CLIPS[k](tmp, s.at && s.at[k] !== undefined ? s.at[k] : k === 'run' ? s.runT : k === 'cheer' ? (s.shot ? s.shot.t : s.lastShot ?? 1) : time, { k: s.runK, vx: s.vx }); sum += w; blend(cur, tmp, w / sum); tail += w * (tmp[OFF.tail + 4] || 0); if (k === 'cheer' && s.shot) s.lastShot = s.shot.t; }
      if (s.oname) { s.ot += dt; const to = s.over === s.oname ? 1 : 0; s.ow += (to - s.ow) * (1 - exp(-dt * (to ? 8.5 : 11))); if (!to && s.ow < .03) { s.ow = 0; s.ot = 0; s.oname = s.over; } else { tmp2.set(cur); const m = OVER[s.oname](tmp2, s.ot, { voice: s.voice }); lay(cur, tmp2, ss(0, 1, s.ow), m, s.w.lean > .5); } }
      wagP.a = s.w.run > .5 ? s.runT * TAU * 1 : wagP.a + dt * TAU * (cur[OFF.tail + 4] || 0) * .62;
      alive(dt); solve(cur); physics(dt); return api;
    },
    play(name, o = {}) { state.clip = name; Object.assign(state, o); return api; },
    over(name) { const s = state; s.over = name || null; if (name && !s.oname) { s.oname = name; s.ot = 0; } return api; },
    shot(name, dur = 1.5, done, from = 0) { state.shot = { name, t: from, dur, done }; state.lastShot = from; return api; },
    lookAt(x, y) { look.tx = clamp(x, -1, 1); look.ty = clamp(y, -1, 1); return api; },
    nudge(x = 0, y = 0, z = 0) { for (const s of spr) { s.v[0] += y * s.g[1][0] * 30 + z * s.g[2][0] * 30; s.v[1] += x * s.g[0][1] * 30 + z * s.g[2][1] * 30; s.v[2] += x * s.g[0][2] * 30 + y * s.g[1][2] * 30; } return api; },
    // 直接摆到某个动作的某一刻（给截图、演讲页用）
    set(name, t, o = {}) { blink.k = o.blink || 0; CLIPS[name](cur, t, { k: 1, ...o }); if (o.over) { tmp2.set(cur); const m = OVER[o.over](tmp2, o.ot ?? t, o); lay(cur, tmp2, o.ow ?? 1, m, name === 'lean'); } wagP.a = name === 'run' ? t * TAU : t * TAU * (cur[OFF.tail + 4] || 0) * .62; solve(cur); return api; }
  };
  return api;
}

/* 小通身上的材质：绒毛边缘透一点天光，眼睛、鼻头、鞋子带一块窗光。只给 MeshStandardMaterial 打补丁 */
export function dress(m) {
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{
    vec3 nn = normalize(normal), vv = normalize(vViewPosition), up = (viewMatrix * vec4(0., 1., 0., 0.)).xyz; float ndv = clamp(dot(nn, vv), 0., 1.), sky = dot(nn, up) * .5 + .5, fz = smoothstep(.5, .75, roughnessFactor);
    outgoingLight += diffuseColor.rgb * mix(vec3(.55, .62, .72), vec3(1., .97, .92), sky) * pow(1. - ndv, 2.6) * .62 * fz * (.35 + .65 * sky);
    float ry = dot(reflect(-vv, nn), up); outgoingLight += vec3(1., .98, .94) * smoothstep(.35, .55, ry) * smoothstep(.98, .80, ry) * (1. - fz) * (.10 + .5 * pow(1. - ndv, 4.)); }
  #include <opaque_fragment>`); };
  return m;
}
