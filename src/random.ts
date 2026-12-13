export function random(s: { rng: number }, max: number) {
  // Mulberry32. Each consumer owns a separate seeded stream.
  let x = (s.rng = (s.rng + 0x6d2b79f5) >>> 0)
  x = Math.imul(x ^ (x >>> 15), x | 1)
  x ^= x + Math.imul(x ^ (x >>> 7), x | 61)
  return Math.floor((((x ^ (x >>> 14)) >>> 0) / 4294967296) * max)
}
