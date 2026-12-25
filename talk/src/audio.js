// 声音：每页一段配乐（循环时让尾音叠过去），音效按画面时刻触发，转场各有自己的声音
import { bytes } from './lib.js';
import LEN from './cues.json';
const MV = { deep: .62, dawn: .62, map: .55, play: .50, night: .62, think: .62, river: .62, tong: .56, sea: .62, wave: .66, home: .66 }, TIMES = { home: 2 };
const PENTA = [0, 2, 4, 7, 9, 12, 14], semi = i => Math.pow(2, PENTA[i % 7] / 12), VARY = { pluck: semi, thump: i => .84 * semi(i), pop: i => .94 + .03 * i, stampS: i => .92 + .025 * i, card: i => .94 + .05 * i, brush: i => .92 + .05 * i, tick: () => .97 + Math.random() * .06 };
const FXN = 'fly boing knock creak plunge wind riser boom patter bell pluck swell whoosh unroll tick thump flip pop ticks slide flips glitch ask pen stampS stampL cards brush water cheer dribble blip blip2 kick card roar crash shimmer lock theme t_fade t_day t_rain t_page t_strike t_in t_out t_flash t_shatter t_stamp'.split(' ');
const TD = { day: 1.9, rain: 2.2, page: 1.7, strike: 1.8, in: 2.2, out: 1.9, flash: 1.8, shatter: 1.5, stamp: 2.4, fade: .8 }, LONG = { wind: 0, patter: 0, glitch: 0, ticks: 0, cards: 0, water: 0, cheer: 0, shimmer: 0, dribble: 0, roar: 1, plunge: 1, riser: 1 }; // 1：允许跨到下一拍
let ac = null, master, bus, fx, muted = false, vol = 1, duck = 1, cur = null, want = null, live = [], stamp = 0;
const raw = new Map(), off = () => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 44100);
const load = n => { let p = raw.get(n); if (!p) { p = bytes('snd/' + n + '.mp3').then(b => (ac || off()).decodeAudioData(b)).catch(() => null); raw.set(n, p); } return p; };
const ramp = (p, v, d, t = ac.currentTime) => { p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(v, t + d); };
const parse = (m, b) => { if (!m) return null; const s = Array.isArray(m) ? m[Math.min(b, m.length - 1)] : m; if (!s) return null; const [n, d] = s.split('@'); return { n: n === '-' ? null : n, d: d && (!Array.isArray(m) || b < m.length) ? +d : 0 }; };
function drop(tk, d) { if (!tk) return; tk.dead = true; ramp(tk.g.gain, 0, d); const s = tk.src; setTimeout(() => { s.forEach(x => { try { x.stop(); } catch { } }); tk.g.disconnect(); }, d * 1000 + 200); }
function music(n, delay, fast) {
  if (cur && cur.n === n) return; const at = ac.currentTime + delay, old = cur; cur = null; if (old) { if (delay > .5 && !fast) { const w = stamp; setTimeout(() => drop(old, 1.0), Math.max(0, delay - .5) * 1000); } else drop(old, 1.2); } if (!n) return;
  const g = ac.createGain(); g.gain.value = 0; g.connect(bus); const tk = cur = { n, g, src: [], k: 0 };
  load('m_' + n).then(b => { if (!b || tk.dead) return; let t = Math.max(ac.currentTime + .04, at); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(MV[n] ?? .6, t + (n === 'wave' ? 2.4 : .9)); const put = () => { const s = ac.createBufferSource(); s.buffer = b; s.connect(g); s.start(t); tk.src.push(s); tk.k++; t += LEN[n]; }; put(); tk.next = () => { if (!tk.dead && t - ac.currentTime < 2 && tk.k < (TIMES[n] || 1e9)) put(); }; });
}
const keepMusic = () => { const L = [...raw.keys()].filter(k => k.startsWith('m_')); if (L.length > 4) for (const k of L.slice(0, L.length - 4)) if (!cur || k !== 'm_' + cur.n) raw.delete(k); };
export const AU = {
  // 开场就把音效解好码，第一下就能响
  async prep() { await Promise.all(FXN.map(load)); },
  wake() { if (ac) { if (ac.state === 'suspended' && !document.hidden) ac.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { ac = new C({ latencyHint: 'interactive' }); } catch { return; } const lim = ac.createDynamicsCompressor(); lim.threshold.value = -7; lim.knee.value = 6; lim.ratio.value = 10; lim.attack.value = .003; lim.release.value = .22; lim.connect(ac.destination); master = ac.createGain(); master.gain.value = muted ? 0 : 1; master.connect(lim); bus = ac.createGain(); bus.gain.value = .76 * vol * duck; bus.connect(master); fx = ac.createGain(); fx.gain.value = .75; fx.connect(master); setInterval(() => { cur?.next?.(); live = live.filter(x => !x.end); }, 400); document.addEventListener('visibilitychange', () => { if (document.hidden) ac.suspend(); else ac.resume(); }); if (want) { const [s, b] = want; want = null; AU.page(s, b, 1, true); } },
  mute(v) { muted = v; if (ac) ramp(master.gain, v ? 0 : 1, .25); },
  vol(d) { vol = Math.max(0, Math.min(2, +(vol + d).toFixed(2))); if (ac) ramp(bus.gain, .76 * vol * duck, .2); return Math.round(vol * 100); },
  duck(v) { duck = v; if (ac) ramp(bus.gain, .76 * vol * duck, .6); },
  page(s, b, dir = 1, first = false) { if (!ac) { want = [s, b]; return; } stamp++; const m = parse(s.mus, b); music(m ? m.n : null, dir < 0 || first ? .05 : m ? m.d : 0, dir < 0); keepMusic(); for (const x of live) if (x.n in LONG && (dir < 0 || !LONG[x.n] || stamp - x.stamp > 1)) { ramp(x.g.gain, 0, .5); try { x.s.stop(ac.currentTime + .6); } catch { } } },
  // 下一页的配乐提前解码
  ahead(s) { if (!ac || !s) return; const L = Array.isArray(s.mus) ? s.mus : [s.mus]; L.forEach(x => { const m = parse(x, 0); m && m.n && load('m_' + m.n); }); },
  trans(m, d) { AU.sfx('t_' + m, 1, null, Math.max(.8, Math.min(1.3, (TD[m] || d) / d))); },
  sfx(n, gain = 1, arg, rate) { if (!ac || ac.state !== 'running') return; const st = stamp, t = ac.currentTime; load(n).then(b => { if (!b || ac.currentTime - t > .35) return; const s = ac.createBufferSource(), g = ac.createGain(), x = { n, s, g, stamp: st, end: false }; s.buffer = b; s.playbackRate.value = rate || (VARY[n] ? VARY[n](arg || 0) : 1); g.gain.value = gain; let o = g; if (n === 'card' && ac.createStereoPanner) { o = ac.createStereoPanner(); o.pan.value = -.6 + .4 * (arg || 0); g.connect(o); } s.connect(g); o.connect(fx); s.onended = () => { x.end = true; }; s.start(); live.push(x); if (n === 'crash') live.filter(q => q.n === 'roar').forEach(q => { ramp(q.g.gain, 0, .7); }); }); },
  state: () => ({ on: !!ac, st: ac?.state, music: cur?.n || null, loops: cur?.k || 0, live: live.filter(x => !x.end).map(x => x.n), vol, duck, gain: cur ? +cur.g.gain.value.toFixed(3) : 0, t: ac ? +ac.currentTime.toFixed(2) : 0, dec: [...raw.keys()].filter(k => k.startsWith('m_')) }), node: () => ({ ac, master }),
};
