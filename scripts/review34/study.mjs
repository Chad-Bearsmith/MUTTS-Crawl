// Evaluate two corrections only within a local in-memory Vite study.
// No writes to game files or production config. The Town Market already
// labels duplicates as Owned and prevents attempted purchases.
import { createServer } from 'vite'
import assert from 'node:assert/strict'
export async function candidate() {
  const server = await createServer({
    server: { host: '127.0.0.1', port: 4395, strictPort: true, hmr: false, watch: null },
    cacheDir: '.artifacts/review34/vite',
    logLevel: 'error',
    plugins: [
      {
        name: 'dungeon-review-only',
        enforce: 'pre',
        transform(code, id) {
          if (!id.endsWith('/exploration/Explore.tsx')) return
          assert(code.includes('const near = closest(j)'))
          assert(code.includes('<button disabled={j.party.wealth < price}'))
          return code
            .replace(
              'const near = closest(j)',
              `
      const lastObject = useRef<{level:unknown,from:number,o:Mark} | undefined>(undefined)
      const last = lastObject.current
      const level = d && here(d)
      const near = last && level && last.level===level && last.from===foot(j) &&
        usable(j,last.o) && inReach(foot(j),last.o) ? last.o : closest(j)
      useLayoutEffect(()=>{
       lastObject.current=level&&near&&near.kind!=='enemy'?{level,from:foot(j),o:near}:undefined
      })`
            )
            .replace(
              '<button disabled={j.party.wealth < price}',
              `
         j.party.build.skills.some(p=>p.name===skill.name)?<button disabled>Owned</button>:
         <button disabled={j.party.wealth < price}`
            )
        },
      },
    ],
  })
  await server.listen()
  return server
}
