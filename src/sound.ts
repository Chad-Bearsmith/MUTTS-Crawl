let ctx: AudioContext | undefined
export function unlock() {
  if (!window.AudioContext) return
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
}
export function chime(notes: number[]) {
  if (!ctx || ctx.state !== 'running') return
  for (const [i, hz] of notes.entries()) {
    const osc = ctx.createOscillator(),
      env = ctx.createGain(),
      t = ctx.currentTime + i * 0.065
    osc.type = hz < 180 ? 'triangle' : 'sine'
    osc.frequency.value = hz
    env.gain.setValueAtTime(0.0001, t)
    env.gain.exponentialRampToValueAtTime(0.12, t + 0.01)
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.42)
    osc.connect(env).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + 0.45)
  }
}
