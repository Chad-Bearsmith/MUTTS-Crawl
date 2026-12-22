// Offline designer's reference. Recreate each sample from the reported seed.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { draft, generateBuild } from '../../src/rules/starters.ts'
import { party, stepParty } from '../../src/rules/party.ts'
import { rollEffects } from '../../src/rules/conditions.ts'
import { bonus, otherBonus } from '../../src/journey/goods.ts'
import { tagText } from '../../src/tagText.ts'
import { notes, highCards } from '../review42/gallery.mjs'
const adaptive = process.argv.includes('--adaptive')
const mode = adaptive ? 'adaptive' : 'varied'
const src = adaptive ? '.artifacts/review42/' : '.artifacts/review41/'
const { sample, exposure, pair, results } = JSON.parse(
  readFileSync(src + (adaptive ? 'full.json' : 'census.json'), 'utf8')
)
if (adaptive) sample.push(...highCards(sample))
const descriptions = {
  ...notes,
  'Take My Place':
    'Stand between an ally and a hit. Check the remaining Threshold on both sides before redirecting it.',
  'Hold the Crossing': 'Stop incoming Damage while staying with the owner.',
  'Break the Curse': 'Defend an ally and clear a Bane in the same response.',
  'Sheltering Fold': 'Defend against Damage and leave a Boon for later rolls.',
  'Catch the Edge': 'Reinforce the owner’s Defend roll when a hit gets through the first line.',
  'Count the Beats': 'Support the owner’s Stamina roll at the start of the round.',
  'Morning Balm': 'Use the Stamina window to treat an existing wound.',
  'Second Wind': 'Answer successful Damage by healing the wounded recipient.',
  'Winter Root': 'Turn a wound into a chance to Regenerate over time.',
  'Mark the Opening': 'Reinforce the owner’s matching Attack as it resolves.',
  'Bend the Arrow': 'Save the Lucky Support roll for a shot that initially missed.',
  'Mending Refrain': 'Reward a successful shot by healing its wounded source.',
  'Steady Rhythm': 'Convert a successful shot into support for Stamina and Defend.',
  'Shake the Ash': 'A failed shot can clear a Bane and strengthen the next Attack.',
  'Take the Trail': 'Get a second chance to deal Damage when a matching shot fails.',
  'Slow Venom': 'Use a successful hit to threaten Recurring Damage.',
  'Find the Seam':
    'Follow an initially successful shot by exposing that target to the same Damage type.',
  'Scatter Dust': 'Blind the recipient of a successful shot.',
  'Pluck the Thread': 'Strip a Boon and weaken the target of a matching shot.',
  'Follow the Song': 'Compel the target after a successful shot. It costs the target 1 AP to comply.',
  'Hook and Haul': 'Move the target after a hit to change the distance for the next exchange.',
  'Fill the Stores': 'Supply the named reserve this owner can spend, while also helping Stamina.',
  'Crack the Shell':
    'Before the owner strikes, strip a Boon, open a matching weakness and undermine Defend.',
  'Silken Snare': 'Hold a foe in place and apply Recurring Damage. The owner can move out of reach.',
  'Drown the Shout': 'Weaken both the enemy’s Attack and its Stamina roll.',
  'Chase the Wounded': 'Let the owner draw first blood, then spend the partner’s AP to pursue.',
  'Field Dressing': 'Treat a wounded ally without spending the owner’s AP.',
  'Stand Together': 'Prepare an ally for both an incoming hit and the next Stamina roll.',
  'Ride the Wake': 'Reposition the owner and strengthen their next Attack.',
  'Break the Current': 'Heal a wounded ally after a hit and pull them out of danger.',
  'Answer in Kind': 'Strike back at the source of successful Damage against another target.',
  'Turn the Blade': 'Punish the source when a Damage attempt against another target fails.',
  'Spoil the Aim': 'Answer an initially successful Damage attempt by weakening its source.',
  'Watch the Nest': 'Counter when the Independent itself is targeted.',
  'March in Time': 'Use a successful shot to protect the shooter and help Stamina.',
  'Guide the Flame': 'Strengthen the owner’s shot at its target.',
  Flare: 'Turn a near miss into a hit with Shared Support.',
  'Tow Line': 'Pull a wounded owner away from danger and heal them.',
  'Return the Breath': 'Recover after landing the matching shot.',
  'Binding Song': 'Heal the shooter and clear a Bane when the shot lands.',
  'Sea Wall': 'Give the owner cover and a change of position.',
  'Lock the Gate': 'Guard the owner in the same Zone.',
}
const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const tags = (a) => a.map((t) => '<span>' + esc(tagText(t)) + '</span>').join(' ')
const cards = sample
  .sort((a, b) =>
    adaptive && !!notes[a.role] !== !!notes[b.role]
      ? notes[a.role]
        ? -1
        : 1
      : a.key === b.key
        ? a.plan.localeCompare(b.plan) || a.own - b.own || a.role.localeCompare(b.role)
        : a.key === 'starter'
          ? -1
          : 1
  )
  .map((x) => {
    assert.equal(draft(x.seed)[x.choice].plan, x.plan)
    let s = party(generateBuild(x.seed, x.choice, false, mode), x.seed)
    s.partners = mode
    if (x.key === 'reward') {
      const table = { kind: 'Independent', relief: false, seed: x.ticket, tier: x.tier }
      const first = bonus(s, table)
      s = stepParty(s, x.alternate ? otherBonus(s, table, first) : first)
    }
    const u = s.field.at(-1),
      p = s.build.independent.at(-1).skills[0]
    assert.equal(u.body.name, x.body)
    assert.deepEqual(u.body.labels, x.bodyTags)
    assert.deepEqual(p.labels, x.skill)
    assert.equal(p.name, x.role)
    assert.deepEqual(
      s.build.independent.at(-1).flaws.map((f) => [f.name, f.points, f.magnitude, ...f.labels.slice(1)]),
      x.flaws
    )
    assert(descriptions[x.role])
    const shared = u.catalog.filter((c) => c.inherited).map((c) => c.purchase.name)
    const mod = rollEffects(u.conditions, [p.name, ...p.labels], true)
    const attack = s.build.skills.find((t) => t.fn === 'Action' && t.labels.includes('Attack'))
    const head = x.key === 'starter' ? 'Starting Build' : x.tier + ' Reward'
    const note = x.own ? 'Own AP × ' + x.own : x.skill.includes('Innate') ? 'Innate' : '1 free per round'
    const add = mod.delta
      ? ' ' + (mod.delta >= 0 ? '+ ' : '− ') + Math.abs(mod.delta) + ' from conditions'
      : ''
    return (
      '<article data-new="' +
      (notes[x.role] ? 'new' : '') +
      '" data-bp="' +
      x.points +
      '" data-flaws="' +
      x.flaws.length +
      '" data-growth="' +
      (x.flaws.some((f) => f.slice(3).some((l) => /^\d+ (When|On) /.test(l))) ? 'growing' : 'fixed') +
      '" data-source="' +
      x.key +
      '" data-ap="' +
      x.own +
      '"><header><b>' +
      (adaptive && notes[x.role] ? 'New · ' : '') +
      esc(head) +
      '</b><strong>' +
      note +
      '</strong></header><h2>' +
      esc(x.body) +
      '</h2><p class="owner">' +
      esc(x.plan) +
      ' · ' +
      esc(attack.name) +
      '</p><p>' +
      descriptions[x.role] +
      '</p><h3>' +
      esc(x.role) +
      ' · ' +
      x.total +
      add +
      '</h3><div>' +
      tags(x.skill) +
      '</div><details' +
      (adaptive ? ' open' : '') +
      '><summary>Body, Flaws and owner</summary><h4>' +
      x.points +
      ' BP · Body Total ' +
      x.bodyTotal +
      ' · Threshold ' +
      u.threshold +
      '</h4>' +
      tags(x.bodyTags) +
      x.flaws
        .map(
          ([name, fp, m, ...rest]) =>
            '<h4>' + esc(name) + ' · ' + fp + ' FP · Magnitude ' + m + '</h4>' + tags(rest)
        )
        .join('') +
      (adaptive ? '<details><summary>Owner Skills</summary>' : '') +
      '<h4>' +
      esc(attack.name) +
      ' · Owner’s Attack</h4>' +
      tags(attack.labels) +
      (adaptive
        ? s.build.skills
            .filter((sk) => sk !== attack && sk.fn !== 'Independent')
            .map((sk) => '<h4>' + esc(sk.name) + '</h4>' + tags(sk.labels))
            .join('')
        : '') +
      (shared.length ? '<p>Shared Skills include ' + esc(shared.join(', ')) + '.</p>' : '') +
      (adaptive ? '</details>' : '') +
      '<small>Seed ' +
      x.seed +
      ' · Build ' +
      (1 + x.choice) +
      (x.ticket !== undefined
        ? ' · Reward seed ' + x.ticket + ' · ' + (x.alternate ? 'Alternate' : 'First card')
        : '') +
      '</small></details></article>'
    )
  })
const starter = exposure.starter[1],
  reward = exposure.reward[1] + exposure.reward[2]
const pct = (n, d = 12000) => ((100 * n) / d).toFixed(1) + '%'
writeFileSync(
  process.argv.slice(2).find((t) => t !== '--adaptive') ?? src + 'review.html',
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MUTTS Crawl · Independent Skills</title>
<style>
*{box-sizing:border-box}body{background:#191728;color:#fff0cf;margin:0;font:16px/1.5 system-ui,sans-serif}main{max-width:1250px;margin:auto;padding:clamp(15px,3vw,40px)}.intro{max-width:75ch}h1,h2{font:700 2rem/1.1 Georgia,serif;margin:12px 0 4px}h1{font-size:clamp(2rem,5vw,3.7rem)}h3,h4{font-size:1rem;color:#ffd08a;margin:15px 0 6px}b,small,label,.owner{color:#d6cde2}b,strong,small{font-size:.85rem}strong,a{color:#8aead5}p{margin:8px 0}.owner{margin-top:0;font-size:.94rem}nav,header{display:flex;gap:10px;align-items:center;justify-content:space-between}nav{flex-wrap:wrap;justify-content:start;margin:24px auto 12px}select,input{color:#fff2dd;background:#343049;font:inherit;border:1px solid #82728b;padding:9px 11px;border-radius:5px;max-width:100%}label{display:grid;gap:4px;max-width:100%;font-size:.89rem}input{width:18em}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(335px,100%),1fr));gap:15px;margin:15px auto 30px;align-items:start}article[hidden]{display:none}article{padding:20px;background:#29243b;border:1px solid #524865;border-top:3px solid #a07c6a;border-radius:7px;overflow-wrap:anywhere}article[data-ap="1"],article[data-ap="2"]{border-top-color:#6cb9b0}span{display:inline-block;background:#3a334e;color:#f5e6ff;font-size:.85em;padding:3px 7px;margin:1px 0;border-radius:3px}summary{color:#94e4db;cursor:pointer}details{margin:16px 0 0;border-top:1px solid #514558;padding-top:10px}small{display:block;margin:14px 0}footer{padding-bottom:18px}
</style><main><strong>MUTTS CRAWL &nbsp; / &nbsp; BUILD REVIEW ${adaptive ? 42 : 41}</strong><h1>Independent Skills${adaptive ? ' &amp; Flaws' : ''}</h1><p class="intro">Eight starting partnerships and ${results.reward.role} Reward roles. ${adaptive ? 'Review all 49 opening combinations and 48 Reward roles, with 14 new roles listed first. There are also nine 2 AP variants and eight 300 BP examples.' : 'Browse one generated example per starting pairing and Reward role, plus seven higher-tier examples with 2 AP.'} ${adaptive ? 'Use the filters to compare growth and Flaw budgets.' : 'Open a card to check its owner, Threshold, Flaws and seed.'}</p><p class="intro"><strong>Autonomous and Self-Directed</strong> appeared on ${pct(starter)} of starting Independents and ${pct(reward)} of Reward cards. ${pct(pair, 6000)} of the two-card Independent offers included at least one. Each pool contained 12,000 samples.</p>
<nav>${adaptive ? '<label>Archetype<select id="new"><option value="">All roles</option><option value="new">New roles</option></select></label><label>Flaws<select id="growth"><option value="">All Flaws</option><option value="growing">With growth</option><option value="fixed">Without growth</option></select></label><label>Flaw budget<select id="bp"><option value="">All budgets</option><option value="100">100 FP</option><option value="125">125 FP</option><option value="175">175 FP</option><option value="300">300 FP</option></select></label>' : ''}<label>Source<select id="src"><option value="">All sources</option><option value="starter">Starting Build</option><option value="reward">Reward</option></select></label><label>AP model<select id="ap"><option value="">All AP models</option><option value="0">Reaction</option><option value="1">Autonomous 1</option><option value="2">Autonomous 2</option></select></label><label>Find a partner, Build or Tag<input type="search" id="query" placeholder="Wisp, Stamina, Hinder…"></label></nav><b id="count" aria-live="polite"></b><section>${cards.join('')}</section><footer>Designer review · Offline examples · Existing Journeys keep their original generation rules.<small>MUTTS rules and Tag data by Chad Bearsmith. Crawl adaptations under <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>.</small></footer></main><script>
const all=[...document.querySelectorAll('article')], get=id=>document.getElementById(id).value
function update(){
let shown=0
for(const a of all){
 a.hidden=['new','growth','bp'].some(k=>document.getElementById(k)&&get(k)&&get(k)!==a.dataset[k])||(get('src')&&get('src')!==a.dataset.source)||(get('ap')&&get('ap')!==a.dataset.ap)||!a.textContent.toLowerCase().includes(get('query').trim().toLowerCase())
 if(!a.hidden)shown++
}
document.getElementById('count').textContent=shown+' of '+all.length+' examples'
}
document.querySelector('nav').addEventListener('input',update);update()
</script></html>`
)
console.log(cards.length, 'examples verified')
