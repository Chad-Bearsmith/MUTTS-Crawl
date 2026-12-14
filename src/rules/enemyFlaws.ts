// Flaw Rules and the designer's full Enemy funding decision. Choose only
// vulnerabilities with a source in this battle. One penalty per roll family.
// Every combatant can be wounded, use its primary attack and roll Stamina.
import { makeFlaw, type Flaw } from './flaws.ts'
import { quote, type Binding } from './library.ts'
import { stream } from './construction.ts'
type Profile = { attack: string; damage: string }
export function enemyFlaws(seed: number, points: number, profile: Profile): Flaw[] {
  const r = stream(seed)
  const weaknesses: { name: string; bane: Binding }[] = [
    {
      name: 'Fractured Focus',
      bane: r.pick<Binding>([{ id: 'bane.blind' }, { id: 'flaw-bane.hinder-x', x: profile.attack }]),
    },
    { name: 'Frayed Nerves', bane: { id: 'flaw-bane.misfortune-x', x: profile.attack } },
    { name: 'Short Wind', bane: { id: 'bane.misfortune-x-universal-or-category', x: 'Stamina' } },
    { name: 'Unsteady Guard', bane: { id: 'bane.hinder-x-universal-or-category', x: 'Defend' } },
    { name: 'Leaking Spark', bane: { id: 'bane.recurring-x', x: profile.damage } },
  ]
  // Keep the Bellwater subset on notices supported by both engines. Larger
  // opponents also have distinct pressure on repeated turns and defenses.
  if (points === 100) weaknesses.splice(2)
  const count = Math.min(weaknesses.length, Math.ceil(points / 200))
  let left = points
  return Array.from({ length: count }, (_, index) => {
    const [entry] = weaknesses.splice(r.draw(weaknesses.length), 1)
    const share = 5 * Math.floor(left / (count - index) / 5)
    left -= share
    const tags: Binding[] = []
    if (entry.bane.id === 'bane.recurring-x' || r.draw(2)) tags.push({ id: 'flaw.if-wounded' })
    const available = share - quote(entry.bane) - tags.reduce((n, b) => n + quote(b), 0)
    const n = Math.floor((available - 25) / 50)
    if (n > 0) tags.push({ id: 'flaw.n-on-damage', n })
    return makeFlaw(entry.name, share, entry.bane, tags)
  })
}
