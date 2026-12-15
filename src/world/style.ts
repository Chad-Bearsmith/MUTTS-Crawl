export const options = {
  body: ['Light', 'Broad'],
  hair: ['Pearl', 'Copper', 'Raven', 'Mint'],
  dye: ['Crimson', 'Azure', 'Fern', 'Plum'],
  trim: ['Plain', 'Gold'],
}
export type Part = keyof typeof options
export type Style = Record<Part, number>
export const parts = Object.keys(options) as Part[]
export const presets: Record<string, Style> = {
  Rowan: { body: 0, hair: 0, dye: 0, trim: 0 },
  Mariner: { body: 1, hair: 1, dye: 1, trim: 1 },
  Orchard: { body: 0, hair: 2, dye: 2, trim: 1 },
  Twilight: { body: 1, hair: 3, dye: 3, trim: 0 },
}
export function validStyle(s: Style) {
  return (
    !!s &&
    Object.keys(s).length === parts.length &&
    parts.every((k) => Number.isInteger(s[k]) && !!options[k][s[k]])
  )
}
