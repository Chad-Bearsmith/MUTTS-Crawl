// Shadow the authentic seed/command histories, leaving every recorded choice in place.
// Preview each candidate on its own branch. Do not feed it into the next draw.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { journey, priorOfferGenerator, encode, advance } from '../../src/journey/journey.ts'
import { drop, item } from '../../src/journey/goods.ts'
import { rewardTier } from '../../src/encounters/groups.ts'
import { funded, upgrade, prize } from './pool.mjs'
import { powerBand } from '../../src/encounters/scaling.ts'
const [src, dir, part = '0', step = '1'] = process.argv.slice(2)
for (const [i, path] of readdirSync(src)
  .filter((f) => f.endsWith('-take.save.gz'))
  .sort()
  .entries()) {
  if (i % +step !== +part) continue
  const raw = gunzipSync(readFileSync(join(src, path))).toString()
  const { seed, choice, identity, history } = JSON.parse(raw)
  let j = journey(seed, choice, identity, undefined, priorOfferGenerator)
  const results = { seed, upgrades: 0, tags: 0, skills: 0, events: [] }
  const add = (kind, p, after, recipient) =>
    results.events.push({
      kind,
      name: p.name,
      label: p.labels.includes('Attack')
        ? 'Attack'
        : p.labels.includes('Recover')
          ? 'Recover'
          : p.labels.includes('Defend')
            ? 'Defend'
            : 'Bolster',
      recipient,
      band: powerBand(j.party.build),
      wins: j.wins,
      total: p.total,
      after: after.total,
      applied: after.labels,
    })
  for (const a of history) {
    const s = j.party
    if (a.type === 'upgrade') {
      const ref = s.pending.skill
      results.upgrades++
      const offer = upgrade(s, s.rng)
      if (offer) {
        const original = advance(j, { type: 'upgrade' })
        const after = advance({ ...j, party: offer.candidate }, offer.cmd)
        assert.deepEqual(after.party, offer.after)
        const before = item(original.party, ref),
          p = item(after.party, ref)
        assert.equal(p.total, before.total - 10)
        assert.equal(before.points, p.points)
        add('upgrade', before, p, ref.independent)
      }
    }
    const tier = a.type === 'finish' ? rewardTier(j.battle.tiers) : undefined
    j = advance(j, a)
    if (!tier || !j.offer) continue
    const table = drop(j.seed, j.wins, tier)
    if (table.kind === 'Skill') results.skills++
    if (table.kind === 'Tag') results.tags++
    const grants = [
      funded(j.party, table),
      prize(j.party, table),
      ...j.party.build.independent.map((b) => prize(j.party, table, b.ownerSkill)),
    ].filter(Boolean)
    for (const grant of grants) {
      const branch = advance(
        { ...j, otherOffers: [grant] },
        { type: 'reward', accept: true, alternate: true, recipient: grant.recipient }
      )
      if (grant.type === 'awardSkill') {
        const p = item(branch.party, { name: grant.skill.name, independent: grant.recipient })
        add('skill', p, p, grant.recipient)
      } else {
        const before = item(j.party, grant.skill),
          p = item(branch.party, grant.skill)
        assert.equal(p.total, before.total)
        assert.equal(p.points, before.points + 10)
        add('funded', before, p, grant.skill.independent)
      }
    }
  }
  assert.equal(raw, encode(j))
  console.log(seed, results.events.length)
  writeFileSync(join(dir, seed + '.offers.json'), JSON.stringify(results))
}
