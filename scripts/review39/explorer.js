const el = (id) => document.getElementById(id)
const distinct = (data, key) => [...new Set(data.map((t) => t[key]))]
const fill = (id, values) => values.forEach((v) => el(id).add(new Option(v, v)))
const labels = {
  Scar: 'Damage sensitivity',
  Initiative: 'Initiative',
  Named: 'Named Skill',
  Bolster: 'Boon strength',
  Wounded: 'Bane strength when Wounded',
  Snare: 'Immobile',
  Glare: 'Blind',
  Recovery: 'Healing',
  Echo: 'Recurring Damage',
  Dispel: 'Losing a Boon',
  Cleanse: 'Removing Banes',
  Entangled: 'Clearing Immobile',
  Veil: 'Hidden',
  Focus: 'Specific Boost',
}
for (const [id, name] of Object.entries(labels).sort((a, b) => a[1].localeCompare(b[1])))
  el('family').add(new Option(name, id))
fill('plan', distinct(cases, 'plan').sort())
fill('role', distinct(enemies, 'role').sort())
fill('tier', distinct(enemies, 'tier'))
el('role').value = 'Kiln'
const value = (k) => el(k).value
const fields = ['family', 'band', 'plan', 'winner']
let pos = 0,
  rows = cases
function filter() {
  pos = 0
  rows = cases.filter(
    (t) =>
      fields.slice(0, 3).every((k) => value(k) === '' || String(t[k]) === value(k)) &&
      (!value('winner') ||
        (t.trials[value('winner')] && t.trials[value('winner')][0] !== t.trials[value('winner')][1]))
  )
  show()
}
function meaning(t) {
  const n = t.mag,
    mark = t.labels.at(-1)
  if (t.family === 'Scar')
    return (
      (t.labels.length > 1 ? 'While Wounded, a' : 'A') +
      ' successful ' +
      mark.slice(8) +
      ' hit deals ' +
      n +
      ' extra Damage.'
    )
  if (t.family === 'Named' || t.family === 'Initiative')
    return mark.slice(7) + ' rolls take a penalty of ' + n + '.'
  const subject = {
    Focus: 'Granting ' + mark.slice(7),
    Veil: 'Granting Hidden',
    Entangled: 'Clearing Immobile',
    Wounded: 'Receiving a Bane once Damage reaches 20% of the threshold',
    Dispel: 'An opponent removing a Boon',
    Cleanse: 'Clearing another Bane',
    Glare: 'Receiving Blind',
    Snare: 'Receiving Immobile',
    Echo: 'Receiving ' + mark.slice(8),
    Recovery: 'Using Recover without active Regenerate',
    Bolster: 'Gaining a rolled Boon at or below 80% Damage',
  }[t.family]
  return subject + (mark.startsWith('Reduce') ? ' loses ' : ' gains ') + n + ' Degrees.'
}
function show() {
  const n = rows.length
  el('count').textContent = n ? pos + 1 + ' of ' + n.toLocaleString('en-US') : 'No matches'
  el('prev').disabled = el('next').disabled = n <= 1
  if (!n) {
    el('detail').textContent = 'Try a different combination of filters.'
    return
  }
  const t = rows[pos],
    a = ['Light', 'Moderate', 'Pronounced'][t.band]
  const outcome = (w) => (w ? 'win' : 'defeat')
  const result = ([b, c], j) => (j ? 'Different foe' : 'Retry') + ' · ' + outcome(b) + ' → ' + outcome(c)
  const tag = t.labels.map((v) => '[' + v + ']').join(' ')
  el('detail').innerHTML =
    '<h3>' +
    t.name +
    '</h3><small>' +
    a +
    ' draw · ' +
    t.plan +
    ' vs ' +
    t.role +
    '</small><p class="case">' +
    tag +
    ' · Magnitude ' +
    t.mag +
    '</p><p>' +
    meaning(t) +
    '</p><p><b>' +
    t.fp +
    ' FP</b> · Full removal costs ' +
    (10 * t.fp).toLocaleString('en-US') +
    ' Wealth or one relief Reward.</p><p>' +
    t.trials.map(result).join('<br>') +
    '</p><p class="note">Without → with the Consequence · ' +
    (t.policy === 'pressure' ? 'Attack first' : 'Standard decisions') +
    ' · Defeat seed ' +
    t.seed +
    '</p>'
}
function draw() {
  el('cards').innerHTML = ['flavor', 'tactical', 'pronounced']
    .map((s, i) => {
      const t = enemies.find(
        (r) => r.tier === value('tier') && r.role === value('role') && r.style === s
      )
      return (
        '<article><h4>' +
        ['Flavorful', 'Tactical', 'Pronounced'][i] +
        '</h4><small>' +
        t.flaws.reduce((a, f) => a + f[1], 0) +
        ' FP · Seed ' +
        t.seed +
        '</small>' +
        t.flaws
          .map(
            ([name, fp, n, ...tags]) =>
              '<p><b>' +
              name +
              '</b><br>' +
              tags.map((v) => '[' + v + ']').join(' ') +
              '<small>Magnitude ' +
              n +
              ' · ' +
              fp +
              ' FP</small></p>'
          )
          .join('') +
        '</article>'
      )
    })
    .join('')
}
for (const k of fields) el(k).onchange = filter
for (const k of ['tier', 'role']) el(k).onchange = draw
el('prev').onclick = () => {
  pos = (pos + rows.length - 1) % rows.length
  show()
}
el('next').onclick = () => {
  pos = (pos + 1) % rows.length
  show()
}
el('reset').onclick = () => {
  fields.forEach((k) => (el(k).selectedIndex = 0))
  filter()
}
for (const id of ['pc', 'enemy'])
  el(id).onclick = () => {
    for (const k of ['pc', 'enemy']) el(k).setAttribute('aria-pressed', String(k === id))
    el('personal').hidden = id !== 'pc'
    el('rivals').hidden = id === 'pc'
  }
filter()
draw()
