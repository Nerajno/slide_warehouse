import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'

const COLLECTIONS = ['decks', 'legacy', 'history', 'speaker'] as const

function parseTopLevelSchemaFields(source: string): Record<string, string[]> {
  const result: Record<string, string[]> = {}

  for (const name of COLLECTIONS) {
    const startMatch = new RegExp(`\\b${name}:\\s*defineCollection\\(\\{`).exec(source)
    if (!startMatch) {
      throw new Error(`Collection "${name}" not found in content.config.ts`)
    }

    const schemaMatch = /schema:\s*z\.object\(\{/.exec(source.slice(startMatch.index))
    if (!schemaMatch) {
      throw new Error(`schema: z.object({ ... }) not found for collection "${name}"`)
    }

    const openBrace = startMatch.index + schemaMatch.index + schemaMatch[0].length - 1
    let depth = 0
    let body = ''
    for (let i = openBrace; i < source.length; i++) {
      const ch = source[i]
      if (ch === '{') depth++
      else if (ch === '}') {
        depth--
        if (depth === 0) {
          body = source.slice(openBrace + 1, i)
          break
        }
      }
    }

    // Collect only keys sitting at depth 0 inside the collection's z.object({ ... }).
    const fields: string[] = []
    let innerDepth = 0
    for (const line of body.split(/\r?\n/)) {
      if (innerDepth === 0) {
        const keyMatch = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*:/.exec(line)
        if (keyMatch) fields.push(keyMatch[1])
      }
      for (const ch of line) {
        if (ch === '{' || ch === '(') innerDepth++
        else if (ch === '}' || ch === ')') innerDepth--
      }
    }

    result[name] = fields
  }

  return result
}

describe('docs/architecture.md', () => {
  const doc = readFileSync(resolve('docs/architecture.md'), 'utf-8')
  const configSource = readFileSync(resolve('content.config.ts'), 'utf-8')
  const schemas = parseTopLevelSchemaFields(configSource)

  it('parses all four collections from content.config.ts', () => {
    for (const name of COLLECTIONS) {
      expect(schemas[name].length, `${name} should have parsed fields`).toBeGreaterThan(0)
    }
  })

  it('documents every top-level schema field from content.config.ts', () => {
    for (const name of COLLECTIONS) {
      for (const field of schemas[name]) {
        const pattern = new RegExp(`\\b${field}\\b`)
        expect(pattern.test(doc), `Missing ${name}.${field} in docs/architecture.md`).toBe(true)
      }
    }
  })

  it('has balanced mermaid code fences', () => {
    const lines = doc.split(/\r?\n/)
    let inFence = false
    let inMermaid = false
    let mermaidCount = 0

    for (const line of lines) {
      if (/^```mermaid\s*$/.test(line)) {
        expect(inFence, 'Nested mermaid fence detected').toBe(false)
        inFence = true
        inMermaid = true
        mermaidCount++
      }
      else if (/^```\s*$/.test(line) && inFence) {
        inFence = false
        inMermaid = false
      }
      else if (/^```/.test(line) && !inFence) {
        inFence = true
      }
    }

    expect(inMermaid, 'Unclosed mermaid fence detected').toBe(false)
    expect(inFence, 'Unclosed code fence detected').toBe(false)
    expect(mermaidCount).toBeGreaterThanOrEqual(3)
  })
})
