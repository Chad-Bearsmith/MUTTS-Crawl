import type { Journey } from './journey.ts'

// Only the public form name belongs in the collection. Never read Enemy builds.
export function recordCreatures(known: string[], battle?: Journey['battle']) {
  if (!battle) return known
  const names = new Set(known)
  for (const id of Object.keys(battle.tiers)) names.add(battle.cast[id].form.name)
  return names.size === known.length ? known : [...names].sort()
}

export function readBestiary(data: string): string[] {
  const names: unknown = JSON.parse(data)?.creatures
  if (!Array.isArray(names) || !names.every((n) => typeof n === 'string' && n.length > 0))
    throw Error('Invalid Bestiary')
  return [...new Set<string>(names)].sort()
}
