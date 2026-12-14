// SRD 33 creation, advancement, independent purchases and rewards.
// Exercise integration into a funded build. Other tests cover individual
// effects and timing. Simply owning the Skill is not proof of resolution.
import test from 'node:test'
import assert from 'node:assert/strict'
import { allowedInCrawl } from '../src/rules/bindings.ts'
import { tags } from '../src/rules/library.ts'
import { assemble } from '../src/rules/packages.ts'
import { session, stepSession } from '../src/rules/session.ts'
import { generateSkill, type Request } from '../src/rules/construction.ts'
import {
  setup,
  combat,
  stepCombat,
  replayCombat,
  deploymentZones,
  type Input,
} from '../src/rules/combat.ts'

test('SRD 33 inventory · every enabled ID enters a package or Reward and replays through deployment', () => {
  const seen = new Set<string>()
  const context = { compulsions: ['Approach the bell'], customBanes: ['Ash'], customBoons: ['Glow'] }
  for (const [seed, t] of tags.entries()) {
    if (!allowedInCrawl(t.id)) continue
    const reward = t.contexts.includes('Reward')
    const skills: Request[] = [
      { name: 'Strike', points: 150, required: ['function.action', 'damage.fire', 'range.any'] },
      {
        name: 'Guard',
        points: 150,
        required: ['function.reaction', 'trigger.on-attack', 'opposition.defend', 'range.self-only'],
      },
      { name: 'Warmth', points: 150, required: ['function.action', 'range.any', 'boon.hidden'] },
      {
        name: 'Glimmer',
        points: 150,
        required: ['function.action', 'range.any', { id: 'boon.z-boon', z: 'Glow' }],
      },
      {
        name: 'Smolder',
        points: 150,
        required: ['function.action', 'range.any', { id: 'bane.z-bane', z: 'Ash' }],
      },
      { name: 'Ashen', points: 150, required: ['function.action', 'range.any', 'bane.blind'] },
    ]
    const bodies = ['Wisp', 'Cog']
    for (const name of bodies)
      skills.push({ name, points: 100, required: ['function.independent', 'independent.summon'] })
    const body = t.category === 'Independent' || t.id === 'function.independent'
    if (!reward && t.id !== 'function.universal') {
      skills.push({
        name: 'Test',
        points: t.contexts.includes('Flaw') && !t.contexts.includes('Skill') ? undefined : 200,
        required: [t.id],
      })
      if (body) bodies.push('Test')
    }
    const independent = bodies.map((ownerSkill) => ({
      ownerSkill,
      skills: [
        { name: 'Pulse', points: 100, required: ['function.action', 'range.any', 'damage.cold'] },
        { name: 'Crack', points: 100, purpose: 'Flaw' as const, required: ['bane.blind'] },
      ],
    }))
    try {
      const { build } = assemble(seed, {
        package: 'Flexible Legendary',
        health: 100,
        context,
        skills,
        independent,
      })
      let party = session(build, seed)
      if (reward) {
        const base = generateSkill(7, {
          purpose: 'Reward',
          name: 'Pearl',
          points: 200,
          required: ['reward-unique.transferable', 'function.action', 'range.self', 'effect.recover'],
        })
        party = stepSession(party, { type: 'awardSkill', skill: base })
        const skill = generateSkill(seed, {
          name: 'Test',
          purpose: 'Reward',
          context: { ...context, transferable: ['Pearl'], independents: bodies },
          points: 200,
          required: [t.id],
        })
        party = stepSession(party, { type: 'awardSkill', skill, context })
      }
      const spec = { ...setup(seed), player: party.build }
      const inputs: Input[] = []
      let c = combat(spec, party.field)
      while (c.stage === 'deploy') {
        const id = c.state.time.active
        const zone = deploymentZones(c)[0]
        const a: Extract<Input, { type: 'deploy' }> = {
          type: 'deploy',
          zone,
          independents: {},
          activated: {},
        }
        for (const u of c.state.field.filter((u) => (u.owner ?? u.id) === id)) {
          if (u.body)
            a.independents![u.id] = u.body.bindings.some((b) => b.id === 'independent.x-summon')
              ? null
              : zone
          a.activated![u.id] = Object.fromEntries(
            u.catalog
              .filter((i) => i.purchase.labels.includes('Activated'))
              .map((i) => [i.purchase.name, []])
          )
        }
        c = stepCombat(c, a)
        inputs.push(a)
      }
      assert.deepEqual(c, replayCombat(spec, JSON.parse(JSON.stringify(inputs)), party.field))
      if (
        c.state.field.some(
          (u) => u.allied && u.catalog.some((i) => i.purchase.bindings.some((b) => b.id === t.id))
        )
      )
        seen.add(t.id)
    } catch (e) {
      throw Error(t.id + ' seed ' + seed, { cause: e })
    }
  }
  assert.deepEqual(
    tags.filter((t) => allowedInCrawl(t.id) && !seen.has(t.id)).map((t) => t.id),
    []
  )
})
