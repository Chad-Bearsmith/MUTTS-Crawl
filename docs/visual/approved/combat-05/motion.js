// At 24 Hz. Every frame is a fresh composite of intact native frames. No roll or turn logic.
function motion(game, data) {
  const { render, turn, arrange } = game
  const rowan = 'Rowan',
    frog = 'Lantern Frog'
  const fps = 24
  const thrust = [-2, -4, -4, 2, 8, 10, 8, 5, 2, 0]
  const recoil = [0, 3, 5, 5, 3, 1, 0]
  const ease = [0, 0.025, 0.09, 0.19, 0.32, 0.48, 0.64, 0.78, 0.89, 0.96, 1]
  const sign = (s, a, b) => {
    const slots = arrange(s)
    const x = (id) => slots.find((u) => u.id === id).cx
    return Math.sign(x(b) - x(a)) || (a === rowan ? 1 : -1)
  }
  function timeline(a, b, cmd) {
    const poses = []
    const beat = (len, draw) => {
      for (let i = 0; i < len; i++) {
        const p = { offsets: {} }
        draw(p, i)
        poses.push(p)
      }
    }
    if (cmd === 'use' && b.kind === 'result') {
      const e = turn(b).events.at(-1),
        dir = sign(a, rowan, e.target)
      beat(14, (p, i) => {
        if (i < 5) p.before = true
        if (e.target !== rowan) p.offsets[rowan] = [(thrust[i] || 0) * dir, 0]
        const j = i - 5
        if (j >= 0) {
          p.offsets[e.target] = [(recoil[j] || 0) * dir, 0]
        }
      })
    } else if (cmd === 'step' && b.kind === 'aim') {
      beat(ease.length, (p, i) => {
        p.move = a
        p.t = ease[i]
        p.offsets[rowan] = [0, [0, -1, -3, -5, -6, -6, -5, -4, -2, -1, 0][i]]
      })
    } else if ((cmd === 'react' || cmd === 'again') && b.kind === 'react') {
      beat(10, (p, i) => {
        p.offsets[frog] = [-thrust[i], 0]
      })
    } else if (a.kind === 'react' && b.h !== a.h) {
      const prior = data.sets[a.n].paths[a.h]
      if (cmd === 'd' && prior.phase === 'before') {
        beat(10, (p, i) => {
          p.before = true
          p.offsets[rowan] = [[-1, -2, -3, -4, -4, -4, -3, -2, -1, 0][i], 0]
        })
      }
      if (prior.phase === 'before') {
        beat(9, (p, i) => {
          p.offsets[rowan] = [-(recoil[i] || 0), 0]
        })
      }
    }
    return poses
  }
  function sample(a, b, poses, i) {
    const pose = poses[i]
    return render(pose?.before ? a : b, pose)
  }
  return { fps, timeline, sample }
}
if (typeof module !== 'undefined') module.exports = motion
