import { tags } from './catalog.ts'
import { independentTags } from './independent.ts'
import { conditions } from './rules/library.ts'
import { banes, boons, type Passive, type Skill, type Tag } from './skills.ts'

export function definition(label: string) {
  const key = label.startsWith('Autonomous ') ? 'Autonomous N' : label
  if (Object.hasOwn(independentTags, key)) {
    const t = independentTags[key as keyof typeof independentTags]
    const n = Number(label.split(' ')[1])
    return {
      cost: typeof t.cost === 'number' ? t.cost : 50 * n,
      text: t.text.replace(/\bN\b/g, String(n)),
    }
  }
  const tag = tags[key as Tag]
  const t = key as Tag
  const rules = conditionRule(t)
  const text =
    t === 'Remove Hinder Attack'
      ? tag.text.replace('(X specified Bane or Boon Tag)', 'Hinder Attack')
      : /^(Boost|Hinder|Misfortune|Fortune) (Attack|Defend|Health|Stamina)$/.test(t)
        ? 'Apply ' +
          t +
          ' with a Magnitude of Final Degrees of Success divided by 5 on a rolled Skill, or the Static Magnitude on a Passive.'
        : tag.text
  return { ...tag, text: rules ? text + ' ' + rules : text }
}
function conditionRule(t: Tag) {
  if (!banes.includes(t) && !boons.includes(t)) return ''
  const [first, x] = t.split(' ')
  if (first === 'Fortune' && x)
    return 'Advantage on [' + x + '] rolls. Each time it grants Advantage, reduce its Magnitude by 1.'
  if (first === 'Misfortune' && x)
    return (
      'Disadvantage on [' + x + '] rolls. Each time it causes Disadvantage, reduce its Magnitude by 1.'
    )
  if (t === 'Boost Health')
    return 'Increase Health by this Magnitude. The Defeat Threshold increases by three times that amount.'
  if (t === 'Boost Stamina')
    return 'Increase Stamina by this Magnitude for Initiative, AP rolls and the AP threshold.'
  if ((first === 'Hinder' || first === 'Boost') && x && x !== 'Initiative')
    return (
      'Apply a Skill Total ' +
      (first === 'Boost' ? 'Modifier' : 'Penalty') +
      ' equal to the Magnitude on [' +
      x +
      '] rolls.'
    )
  return conditions.find((c) => c.label === t)?.ruleText ?? ''
}
export function describe(k: Skill | Passive) {
  if ('magnitude' in k)
    return (
      'Always active. ' +
      k.list[1] +
      ' has Static Magnitude ' +
      k.magnitude +
      '. ' +
      conditionRule(k.list[1]) +
      ' No roll or AP required.'
    )
  const parts: string[] = []
  const distances = k.list.includes('Any')
    ? 'in any Combat Zone'
    : k.range
        .map((d) =>
          d === 0
            ? 'in your Combat Zone (including yourself)'
            : d + ' Combat Zone' + (d === 1 ? '' : 's') + ' away'
        )
        .join(' or ')
  if (k.list.includes('Oppose'))
    parts.push(
      'React to [Defend] for 1 AP. Target the defender ' +
        distances +
        ' and subtract your successful Final Degrees from their Degrees of Success before Defend resolves. After resolution this has no effect.'
    )
  else if (k.reaction)
    parts.push(
      (k.list.includes('Automatic') ? 'React automatically' : 'React') +
        (k.list.includes('Innate')
          ? ' for free'
          : k.list.includes('1 Free')
            ? ' for 1 AP or once for free until your next turn'
            : ' for 1 AP') +
        (k.list.includes('On Damage') ? ' when Damage' : ' when an Attack, Damage or a Bane') +
        ' targets you and you did not initiate it. Subtract your successful Final Degrees from the incoming Degrees of Success. After resolution this has no effect.'
    )
  else if (k.list.includes('Bolster')) parts.push('Spend 1 AP on your turn to bolster yourself.')
  else if (k.list.includes('Move'))
    parts.push(
      'Spend 1 AP to move up to your Final Degrees of Success divided by 25 Combat Zones, rounded up. Ignore intervening zones.'
    )
  else if (k.list.includes('Remove Bane'))
    parts.push(
      'Spend 1 AP to reduce one Bane on yourself by your Final Degrees of Success divided by 5, rounded up. Ignore its penalties for this attempt.'
    )
  else if (k.list.includes('Recover'))
    parts.push('Spend 1 AP on your turn to reduce your Damage Value by your Final Degrees of Success.')
  else if (k.list.includes('Remove Hinder Attack'))
    parts.push(
      'Spend 1 AP on your turn to reduce your Hinder Attack Magnitude by your Final Degrees of Success divided by 5, rounded up. Ignore its penalties for this roll.'
    )
  else
    parts.push(
      'Spend 1 AP on your turn to attack a target ' +
        distances +
        '. Apply ' +
        k.damage +
        ' Damage equal to your Final Degrees of Success.'
    )
  for (const t of k.list) {
    if (boons.includes(t) || banes.includes(t))
      parts.push(
        'Apply ' +
          t +
          '. ' +
          conditionRule(t) +
          ' Magnitude is Final Degrees of Success divided by 5, rounded up.'
      )
    else if (t === 'If Wounded') parts.push('Requires your Damage Value to be above 0.')
    else if (t === 'If Target Wounded') parts.push('Requires the target’s Damage Value to be above 0.')
    else if (t !== 'Reactive' && /^(restriction|unique)\./.test(tags[t].id))
      parts.push(tags[t].text.split(' Incompatible')[0])
  }
  return parts.join(' ')
}
export function describeIndependent(list: string[], health: number) {
  const auto = list.find((t) => t.startsWith('Autonomous '))
  return [
    'This Independent Skill has Health ' + health + ' and acts on your turn.',
    list.includes('Summon')
      ? 'Choose whether to deploy it with you. Deploy or remove it for free on your turn. Its effects are suspended while removed.'
      : 'It deploys with you.',
    auto
      ? 'It gains ' +
        auto.split(' ')[1] +
        ' AP at the beginning of your turn. Unspent AP expire at the beginning of your next turn.'
      : '',
    list.includes('Self-Directed')
      ? 'It can spend only its own AP.'
      : auto
        ? 'It can also spend your AP.'
        : 'It spends your AP.',
    list.includes('Stationary')
      ? 'It cannot move or be moved.'
      : list.includes('Anchored')
        ? 'It stays in your Combat Zone.'
        : 'It moves independently.',
  ]
    .filter(Boolean)
    .join(' ')
}
