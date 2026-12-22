import { describe, it, expect } from 'vitest'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { resolve, join } from 'node:path'

const ROOT = resolve('.')
const TOKENS_FILE = resolve(ROOT, 'assets/css/tokens.css')

function walk(dir: string, exts: string[]): string[] {
  if (!existsSync(dir)) return []
  const out: string[] = []
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) out.push(...walk(full, exts))
    else if (exts.some(ext => full.endsWith(ext))) out.push(full)
  }
  return out
}

function definedSwTokens(): Set<string> {
  const css = readFileSync(TOKENS_FILE, 'utf-8')
  const names = new Set<string>()
  for (const match of css.matchAll(/(--sw-[a-z0-9-]+)\s*:/g)) {
    names.add(match[1]!)
  }
  return names
}

describe('#145 all referenced --sw-* tokens are defined', () => {
  it('every var(--sw-*) without a fallback exists in assets/css/tokens.css', () => {
    const defined = definedSwTokens()
    const files = [
      ...walk(resolve(ROOT, 'components'), ['.vue', '.ts', '.css']),
      ...walk(resolve(ROOT, 'pages'), ['.vue', '.ts', '.css']),
      ...walk(resolve(ROOT, 'layouts'), ['.vue', '.ts', '.css']),
      ...walk(resolve(ROOT, 'assets/css'), ['.css']),
      resolve(ROOT, 'app.vue'),
      resolve(ROOT, 'error.vue'),
    ].filter(f => existsSync(f))

    const missing: string[] = []
    for (const file of files) {
      const content = readFileSync(file, 'utf-8')
      // Match var(--sw-name) without a comma fallback
      for (const match of content.matchAll(/var\(\s*(--sw-[a-z0-9-]+)\s*\)/g)) {
        const token = match[1]!
        if (!defined.has(token)) {
          missing.push(`${file.replace(ROOT + '/', '')}: ${token}`)
        }
      }
    }

    expect(missing).toEqual([])
  })
})
