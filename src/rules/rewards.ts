import { independentGear } from './equipment.ts'
// SRD Wealth & Rewards. Transfer the actual instances, including spent Uses,
// remaining Charges and partially depleted Static Magnitudes. A transfer
// never recalculates the price, refreshes a tracker or creates a second copy.
import { transfer } from './advancement.ts'
import { unit, refresh, type Unit } from './runtime.ts'
import type { Build } from './build.ts'

function owned(u: Unit) {
  return [...u.catalog.filter((i) => !i.inherited), ...u.held]
}
function discard(u: Unit, names: Set<string>) {
  u.catalog = u.catalog.filter((i) => !names.has(i.purchase.name))
  u.held = u.held.filter((i) => !names.has(i.purchase.name))
  u.conditions = u.conditions.filter((c) => !c.origin || !names.has(c.origin))
  u.marks = u.marks.filter((n) => !names.has(n))
}
// Rebuilding the party for a new encounter or an Upgrade must not
// replenish an exhausted copy that belonged to a single Independent.
export function retainLosses(u: Unit, prior: Unit) {
  const lost = new Set(prior.lostInherited)
  u.lostInherited = [...lost]
  discard(
    u,
    new Set(
      u.catalog.filter((i) => i.inherited && lost.has(i.purchase.name)).map((i) => i.purchase.name)
    )
  )
}

export function handover(from: Unit, to: Unit, name: string, payer?: Unit, field: Unit[] = [from, to]) {
  if (
    from === to ||
    from.id === to.id ||
    (payer && (![from, to].includes(payer) || payer.defeated || from.removed || to.removed))
  )
    throw Error('Invalid transfer')
  if ((to.body && independentGear(to.body)) || (from.body && independentGear(from.body)))
    throw Error('Independent equipment has fixed Skills')
  const items = owned(from)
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
  const group = owned(from).filter((i) => moved.has(i.purchase.name))
  const shared = group.filter((i) =>
    i.purchase.labels.some((t) => t === 'Shared' || t === 'Shared Only')
  )
  const prior = field.filter((u) => u.owner === from.id)
  const recipients = field.filter((u) => u.owner === to.id && !(u.body && independentGear(u.body)))
  if (shared.length && (to.body || !recipients.length))
    throw Error('Shared Skills require an owner with Independent Skills')
  if ([...to.catalog, ...to.held].some((i) => moved.has(i.purchase.name)))
    throw Error('Conflicting Skill name')
  // Inherited instances belong to the Independent that uses them. They
  // cannot be handed over separately, nor used to pay for another copy.
  const names = new Set(shared.map((i) => i.purchase.name))
  const copies = shared.length
    ? recipients.map((child) => {
        if (child.catalog.some((i) => names.has(i.purchase.name)))
          throw Error('Conflicting inherited name')
        const copy = unit(
          {
            id: child.id,
            zone: child.zone,
            allied: child.allied,
            damage: child.damage,
            defeated: child.defeated,
            threshold: child.threshold,
            conditions: [],
          },
          0,
          [],
          { id: to.id, body: child.body!, skills: shared.map((i) => i.purchase) }
        )
        retainLosses(copy, child)
        return { child, copy }
      })
    : []
  const conditions = from.conditions.filter((c) => c.origin && moved.has(c.origin))
  if (payer) payer.ap = combat!.ap[payer.id]
  discard(from, moved)
  for (const instance of group)
    (instance.purchase.labels.includes('Shared Only') ? to.held : to.catalog).push(instance)
  to.conditions.push(...conditions)
  if (names.size)
    for (const child of prior) {
      discard(
        child,
        new Set(
          child.catalog
            .filter((i) => i.inherited && names.has(i.purchase.name))
            .map((i) => i.purchase.name)
        )
      )
      refresh(child)
    }
  for (const { child, copy } of copies) {
    child.catalog.push(...copy.catalog)
    child.conditions.push(...copy.conditions)
    refresh(child)
  }
  refresh(from)
  refresh(to)
}
// The combat catalog tracks transfers and permanent losses. Reconcile only
// Reward purchases, leaving ordinary Skills and Flaw funding untouched.
// A permanently lost parent also loses its attachments. Remove orphaned
// inherited copies on both sides before persisting the player's purchases.
export function reconcileRewards(build: Build, field: Unit[]) {
  for (const u of field) {
    if (!u.owner) continue
    const parent = field.find((t) => t.id === u.owner)!
    const orphaned = u.catalog.filter(
      (i) =>
        i.inherited &&
        i.purchase.purpose === 'Reward' &&
        !owned(parent).some((p) => p.purchase.name === i.purchase.name)
    )
    if (orphaned.length) {
      discard(u, new Set(orphaned.map((i) => i.purchase.name)))
      refresh(u)
    }
  }

  for (const u of field) {
    if (!u.allied) continue
    const list = u.body
      ? build.independent.find((i) => i.ownerSkill === u.body!.name)?.skills
      : build.skills
    if (!list) continue
    const purchases = owned(u)
      .filter((i) => !i.inherited && i.purchase.purpose === 'Reward')
      .map((i) => i.purchase)
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i]
      if (p.purpose !== 'Reward') continue
      const current = purchases.find((x) => x.name === p.name)
      if (!current) list.splice(i, 1)
      // A spent item may have been replaced by a same-named transfer.
      else if (p.unsecured !== current.unsecured) list[i] = current
    }
    for (const p of purchases) if (!list.some((x) => x.name === p.name)) list.push(p)
  }
}
