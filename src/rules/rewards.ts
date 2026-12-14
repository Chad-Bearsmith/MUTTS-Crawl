// SRD Wealth & Rewards. Transfer the actual instances, including spent Uses,
// remaining Charges and partially depleted Static Magnitudes. A transfer
// never recalculates the price, refreshes a tracker or creates a second copy.
import { transfer } from './advancement.ts'
import { refresh, type Unit } from './runtime.ts'
import type { Build } from './build.ts'

export function handover(from: Unit, to: Unit, name: string, payer?: Unit) {
  if (
    from === to ||
    from.id === to.id ||
    (payer && (![from, to].includes(payer) || payer.defeated || from.removed || to.removed))
  )
    throw Error('Invalid transfer')
  const items = from.catalog
    .filter((i) => !i.inherited && i.purchase.purpose === 'Reward')
    .map(({ purchase: p }) => ({ id: p.name, owner: from.id, bindings: p.bindings }))
  const combat = payer
    ? {
        zones: { [from.id]: from.zone, [to.id]: to.zone },
        ap: { [payer.id]: payer.ap },
        payer: payer.id,
      }
    : undefined
  transfer(items, name, to.id, combat)
  const moved = new Set(items.filter((i) => i.owner === to.id).map((i) => i.id))
  const group = from.catalog.filter((i) => moved.has(i.purchase.name))
  if (
    group.some(
      (i) =>
        i.purchase.fn === 'Independent' ||
        i.purchase.labels.some((l) => l === 'Shared' || l === 'Shared Only')
    )
  )
    throw Error('Transfer requires rebuilding Independent ownership')
  if (to.catalog.some((i) => moved.has(i.purchase.name))) throw Error('Conflicting Skill name')
  if (payer) payer.ap = combat!.ap[payer.id]
  from.catalog = from.catalog.filter((i) => !moved.has(i.purchase.name))
  to.catalog.push(...group)
  const conditions = from.conditions.filter((c) => c.origin && moved.has(c.origin))
  from.conditions = from.conditions.filter((c) => !conditions.includes(c))
  to.conditions.push(...conditions)
  refresh(from)
  refresh(to)
}
// The combat catalog tracks transfers and permanent losses. Reconcile only
// Reward purchases, leaving ordinary Skills and Flaw funding untouched.
export function reconcileRewards(build: Build, field: Unit[]) {
  for (const u of field) {
    if (!u.allied) continue
    const list = u.body
      ? build.independent.find((i) => i.ownerSkill === u.body!.name)?.skills
      : build.skills
    if (!list) continue
    const owned = u.catalog
      .filter((i) => !i.inherited && i.purchase.purpose === 'Reward')
      .map((i) => i.purchase)
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i]
      if (
        p.purpose === 'Reward' &&
        !p.labels.includes('Shared Only') &&
        !owned.some((x) => x.name === p.name)
      )
        list.splice(i, 1)
    }
    for (const p of owned) if (!list.some((x) => x.name === p.name)) list.push(p)
  }
}
