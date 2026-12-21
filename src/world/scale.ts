export const width = 384,
  height = 256
export const regions = [
  'Windmill Hills',
  'Reedwater',
  'Glass Vale',
  'Westering',
  'Bellfen',
  'Orchard Reach',
  'Amber Downs',
  'Ash Hollow',
]
export const townCount = regions.length * 2
export const arrivalsFor = (clears: number) => Math.min(regions.length * 2, Math.floor(clears / 2))
export const tile = (x: number, y: number) => y * width + x
export const tx = (p: number) => p % width
export const ty = (p: number) => Math.floor(p / width)
