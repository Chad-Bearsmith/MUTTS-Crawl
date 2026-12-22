const el = (id) => document.getElementById(id)
const plans = el('plan'),
  draws = el('draw')
let reward = false
const group = (key) => samples.filter((s) => s.key === key && s.plan === plans.value)
const list = () => group(reward ? 'rewards' : 'starts')
const roles = {
  'March in Time': 'A successful shot gives the owner Boost Stamina and Fortune Defend.',
  'Tow Line': 'After Damage lands, heal and move the ally who took the hit.',
  Flare: 'Support Sun Mark before its Damage resolves. Target the recipient of the shot.',
  'Binding Song': 'Heal the wounded attacker after a successful shot. A Bane may also be removed.',
  'Sea Wall': 'Defend the attacked ally and give them a chance to reposition.',
  'Guide the Flame':
    'Support the owner’s shot before resolution. Check Flicker’s distance to the enemy.',
  'Lock the Gate':
    'Answer an incoming attack on the owner, even after their personal free guard is spent.',
  'Return the Breath': 'When the wounded owner lands a shot, reduce the attacker’s Damage Value.',
  'Mark the Opening': 'Support the matching shot before it resolves. Measure range to the enemy.',
  'Break the Curse': 'Defend the ally and clear a Bane if one is present.',
  'Hold the Crossing': 'Stay with the owner and intercept a threatening hit before it resolves.',
  'Mending Refrain': 'After a successful shot, heal its wounded source.',
  'Morning Balm': 'Use the wounded owner’s Stamina roll to heal and optionally remove a Bane.',
}
const tag = (t) => '[' + t + ']'
function draw() {
  const i = draws.selectedIndex,
    s = list()[i]
  const rows = reward ? [s, group('alternates')[i]] : [s]
  el('prev').disabled = i === 0
  el('next').disabled = i === draws.length - 1
  el('summary').innerHTML =
    '<b>' + s.plan + ' · ' + s.shot[0] + '</b> ' + s.shot.slice(1).map(tag).join(' ')
  el('cards').innerHTML = rows
    .map((q) => {
      const job = roles[q.role]
      const flaws = q.flaws
        .map(
          ([n, fp, m, ...tags]) =>
            '<li><b>' +
            n +
            '</b> · ' +
            fp +
            ' FP · Magnitude ' +
            m +
            '<br>' +
            tags.map(tag).join(' ') +
            '</li>'
        )
        .join('')
      return (
        '<article><h4>' +
        q.body +
        '</h4><small>' +
        q.labels.map(tag).join(' ') +
        ' · ' +
        q.points +
        ' BP · Defeat Threshold ' +
        q.health +
        '</small><h5>' +
        q.role +
        ' · Total ' +
        q.total +
        (q.boost ? ' + ' + q.boost + ' from Boons' : '') +
        (q.advantage ? ' · Advantage' : '') +
        '</h5><p>' +
        job +
        '</p><p class="tags">' +
        q.skill.map(tag).join(' ') +
        '</p>' +
        (q.shared.length
          ? '<small>Shared with this Independent · ' + q.shared.join(', ') + '</small>'
          : '') +
        '<ul>' +
        flaws +
        '</ul><small>' +
        q.points +
        ' FP fund ' +
        q.points +
        ' BP on ' +
        q.body +
        '</small></article>'
      )
    })
    .join('')
  el('source').textContent =
    'Seed ' + s.seed + ' · Build ' + (s.choice + 1) + (reward ? ' · Reward draw ' + s.ticket : '')
}
function choices() {
  draws.replaceChildren(...list().map((s, i) => new Option(s.tier ?? 'Draw ' + (i + 1), i)))
  draw()
}
function setSource(toReward) {
  reward = toReward
  for (const id of ['start', 'reward'])
    el(id).setAttribute('aria-pressed', String((id === 'reward') === reward))
  const names = [
    ...new Set(samples.filter((s) => s.key === (reward ? 'rewards' : 'starts')).map((s) => s.plan)),
  ].sort()
  plans.replaceChildren(...names.map((n) => new Option(n, n)))
  plans.value = reward ? 'Mirror Monk' : 'Sun Shepherd'
  choices()
}
el('start').onclick = () => setSource(false)
el('reward').onclick = () => setSource(true)
plans.onchange = choices
draws.onchange = draw
el('prev').onclick = () => {
  draws.selectedIndex--
  draw()
}
el('next').onclick = () => {
  draws.selectedIndex++
  draw()
}
setSource(false)
