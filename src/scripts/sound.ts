/** One very short 8-bit "coin" blip. Off by default; toggled from the header. */
let ctx: AudioContext | null = null;
export function soundOn(): boolean {
  try { return localStorage.getItem('ocd-sound') === '1'; } catch { return false; }
}
export function setSound(on: boolean) {
  try { localStorage.setItem('ocd-sound', on ? '1' : '0'); } catch { /* ignore */ }
}
export function coin() {
  if (!soundOn()) return;
  try {
    ctx ??= new AudioContext();
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(988, t);
    o.frequency.setValueAtTime(1319, t + 0.07);
    g.gain.setValueAtTime(0.04, t);
    g.gain.setValueAtTime(0, t + 0.2);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + 0.2);
  } catch { /* audio unavailable */ }
}

/** Tiny select blip. */
export function tick() {
  if (!soundOn()) return;
  try {
    ctx ??= new AudioContext();
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(660, t);
    g.gain.setValueAtTime(0.03, t);
    g.gain.setValueAtTime(0, t + 0.05);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + 0.05);
  } catch { /* audio unavailable */ }
}
