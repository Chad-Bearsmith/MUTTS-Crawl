/* global cases */
const byId = (id) => document.getElementById(id)
const names = {
  Recovery: 'Slow Knitting',
  Bolster: 'Faltering Rhythm',
  Cleanse: 'Clinging Hex',
  Dispel: 'Loose Thread',
  Snare: 'Stiff Ankle',
  Veil: 'Telltale Shadow',
  Scar: 'Damage scars',
  Wounded: 'Frayed Nerves',
  Initiative: 'Jangled Nerves',
  Named: 'Named Skill setbacks',
}
const effects = {
  Recovery:
    'A Recover result of 20 heals 12. With Regenerate active, it heals all 20. A Health Roll Rest is unaffected.',
  Bolster:
    'A new Boon rolled at 20 resolves at 13, giving Magnitude 3 instead of 4. Above 80% of the Defeat Threshold the full result applies. Static Boons stay intact.',
  Cleanse:
    'A result of 20 to remove another Bane becomes 11. It removes 3 Magnitude instead of 4. Removing Clinging Hex itself still uses all 20.',
  Dispel:
    'A result of 20 to remove a Boon becomes 29. That can remove 6 Magnitude instead of 4. The Boon retains its strength until someone acts on it.',
  Snare:
    'An incoming Immobile result of 20 becomes 30. It applies Magnitude 6 instead of 4. Ordinary movement is unaffected until the Bane lands.',
  Veil: 'A new Hidden result of 20 becomes 10. That gives Magnitude 2 instead of 4. Other Boons keep their usual strength.',
  Scar: 'A matching Damage result of 20 becomes 30. Damage of the type that delivered the final blow is unchanged.',
  Wounded:
    'At or above 20% of the Defeat Threshold, a new Bane result of 20 becomes 27. That gives Magnitude 6 instead of 4.',
  Initiative: 'Subtract 10 from Initiative. A roll for ordinary Stamina keeps its normal value.',
  Named:
    'Only the named Skill takes a 10 point roll penalty. A second lasting Skill covers the same job.',
}
const magnitude = { Recovery: 8, Bolster: 7, Cleanse: 9, Dispel: 9, Wounded: 7 }
const result = (n) => (n ? 'Win' : 'Defeat')
for (const [key, name] of Object.entries(names)) byId('family').add(new Option(name, key))
for (const id of ['plan', 'tier'])
  for (const value of [...new Set(cases.map((c) => c[id]))].sort())
    byId(id).add(new Option(value, value))
const fmt = (n) => n.toLocaleString('en-US')
let i = 0
function show() {
  const filter = byId('outcome').value
  const rows = cases.filter(
    (c) =>
      ['plan', 'tier', 'family'].every((id) => !byId(id).value || byId(id).value === c[id]) &&
      (!filter ||
        (filter === 'flip' ? c.base !== c.win : filter === 'loss' ? c.base > c.win : c.win > c.base))
  )
  const r = rows[i]
  const detail = byId('detail')
  detail.replaceChildren()
  byId('prev').disabled = i === 0
  byId('next').disabled = i + 1 >= rows.length
  byId('count').textContent = r ? fmt(i + 1) + ' of ' + fmt(rows.length) : 'No matching defeats'
  byId('ratings').textContent = r
    ? 'Player wins in these retries · ' +
      rows.filter((t) => t.base).length +
      ' without a new Flaw · ' +
      rows.filter((t) => t.win).length +
      ' with it'
    : 'Try a different filter.'
  if (!r) return
  const e = r.events
  const add = (tag, text, cls = '') => {
    const item = document.createElement(tag)
    item.className = cls
    item.textContent = text
    detail.append(item)
  }
  const seen = {
    Recovery: 'The character recovered Damage using ' + e.healers?.join(' or ') + '.',
    Bolster:
      'A successful Bolster granted a temporary Boon. Boons received included ' +
      e.boons.join(', ') +
      '.',
    Cleanse: 'The character used ' + e.cleansers?.join(' or ') + ' to weaken a Bane.',
    Dispel: 'An Enemy reduced a Boon. The affected Boons included ' + e.lost?.join(', ') + '.',
    Snare: 'The character received Immobile and has an Attack that reaches at least two Zones away.',
    Veil: 'The character gained Hidden from a rolled Skill.',
    Scar: 'The final blow dealt ' + e.type + ' Damage. The scar points to another type.',
    Wounded: 'The character received ' + e.banes.join(', ') + '.',
    Named: 'The character used ' + r.tag.slice(7) + ' and has another lasting way to do the job.',
    Initiative: e.first ? 'No more specific cause was selected.' : 'The Enemy acted first.',
  }
  add('div', r.plan + ' against ' + r.role + ' · ' + r.tier, 'eyebrow')
  add('h3', r.name)
  add('p', '[' + r.tag + '] ' + (magnitude[r.family] ?? 10) + ' · 55 FP', 'case')
  add('p', seen[r.family])
  add('p', effects[r.family])
  add('b', 'Without → with the Consequence')
  add('p', 'Same foe · ' + result(r.base) + ' → ' + result(r.win))
  if (r.later)
    add('p', 'Different foe · ' + r.later[0] + ' · ' + result(r.later[1]) + ' → ' + result(r.later[2]))
  add(
    'p',
    r.set + ' · ' + (r.policy === 'pressure' ? 'Attack first' : 'Ordinary policy') + ' · Seed ' + r.seed,
    'note'
  )
}
for (const el of document.querySelectorAll('select'))
  el.addEventListener('change', () => {
    i = 0
    show()
  })
byId('reset').onclick = () => {
  for (const el of document.querySelectorAll('select')) el.value = ''
  i = 0
  show()
}
byId('prev').onclick = () => {
  i--
  show()
}
byId('next').onclick = () => {
  i++
  show()
}
cases.sort((a, b) => Number(b.family === 'Veil') - Number(a.family === 'Veil'))
show()
