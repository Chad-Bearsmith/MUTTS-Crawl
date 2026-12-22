// Portable JSON for the data types in a Journey. Collections and special
// scalars use tagged arrays. A reference can only name an already completed
// value, so sharing survives an export without allowing cycles or constructors.
function invalid(): never {
  throw Error('Invalid Journey data')
}
const reserved = (k: string) => k === '__proto__' || k === 'constructor' || k === 'prototype'
export function pack(root: unknown) {
  const ids = new Map<object, number>()
  function write(v: unknown): unknown {
    if (v === undefined) return []
    if (typeof v === 'number' && !Number.isFinite(v)) return [String(v)]
    if (Object.is(v, -0)) return ['-0']
    if (v === null || typeof v === 'string' || typeof v === 'boolean' || typeof v === 'number') return v
    if (typeof v !== 'object') invalid()
    const id = ids.get(v)
    if (id !== undefined) return [id]
    let out: unknown
    if (Array.isArray(v)) {
      const a: unknown[] = ['array']
      for (let i = 0; i < v.length; i++) a.push(Object.hasOwn(v, i) ? write(v[i]) : ['hole'])
      out = a
    } else if (v instanceof Set) out = ['set', ...Array.from(v, write)]
    else if (v instanceof Map) {
      const a: unknown[] = ['map']
      for (const [k, value] of v) a.push(write(k), write(value))
      out = a
    } else {
      if (Object.getPrototypeOf(v) !== Object.prototype) invalid()
      const obj: Record<string, unknown> = {}
      for (const key of Object.keys(v)) {
        if (reserved(key)) invalid()
        obj[key] = write((v as Record<string, unknown>)[key])
      }
      out = obj
    }
    ids.set(v, ids.size)
    return out
  }
  return write(root)
}

export function unpack(root: unknown) {
  const values: unknown[] = []
  function read(v: unknown, depth = 0): unknown {
    if (depth > 128) invalid()
    if (
      v === null ||
      typeof v === 'string' ||
      typeof v === 'boolean' ||
      (typeof v === 'number' && Number.isFinite(v))
    )
      return v
    if (!v || typeof v !== 'object') invalid()
    let out: unknown
    if (Array.isArray(v)) {
      if (!v.length) return undefined
      const tag = v[0]
      if (v.length === 1) {
        if (Number.isSafeInteger(tag) && tag >= 0 && tag < values.length) return values[tag]
        if (tag === 'NaN' || tag === 'Infinity' || tag === '-Infinity' || tag === '-0')
          return Number(tag)
      }
      if (tag === 'array') {
        const a = new Array(v.length - 1)
        for (let i = 1; i < v.length; i++) {
          const x = v[i]
          if (Array.isArray(x) && x.length === 1 && x[0] === 'hole') continue
          a[i - 1] = read(x, depth + 1)
        }
        out = a
      } else if (tag === 'map' && v.length % 2 === 1) {
        const m = new Map()
        for (let i = 1; i < v.length; i += 2) m.set(read(v[i], depth + 1), read(v[i + 1], depth + 1))
        out = m
      } else if (tag === 'set') {
        const s = new Set()
        for (let i = 1; i < v.length; i++) s.add(read(v[i], depth + 1))
        out = s
      } else invalid()
    } else {
      const obj: Record<string, unknown> = {}
      for (const [k, x] of Object.entries(v)) {
        if (reserved(k)) invalid()
        obj[k] = read(x, depth + 1)
      }
      out = obj
    }
    values.push(out)
    return out
  }
  return read(root)
}

// FNV-1a over the encoded text detects accidental damage. A checksum is not
// proof of who authored a file. Direct imports also undergo schema checks.
export function checksum(text: string) {
  let value = 2166136261
  for (let i = 0; i < text.length; i++) value = Math.imul(value ^ text.charCodeAt(i), 16777619)
  return value >>> 0
}
