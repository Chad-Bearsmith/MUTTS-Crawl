// Identical Veil purchases against the same Basic Foes. Only the player
// declaration changes. Cover both, protect the owner, or adapt after a hit.
import { draw, fight } from '../review41/fights.mjs'
const cases = []
for (let i = 0; i < 1024; i++) {
  const input = draw(i, 'adaptive')
  if (input.b.independent.at(-1).skills[0].name === 'Hide the Trail') cases.push(input)
}
for (const cover of ['both', 'owner', 'rotate', 'skip']) {
  const a = cases.map(({ b, foe, dice }) => fight(b, foe, dice, cover === 'skip', false, cover))
  console.log(cover, a.length, ...['won', 'down', 'helped'].map((k) => a.filter((r) => r[k]).length))
}
