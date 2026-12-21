import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'

const adrDir = resolve(__dirname, '../docs/adr')
const indexContent = readFileSync(resolve(adrDir, 'README.md'), 'utf8')
const mdFiles = readdirSync(adrDir)
  .filter(file => file.endsWith('.md') && file !== 'README.md')
  .sort()
const adrFiles = mdFiles.filter(file => /^000[1-9]-.*\.md$/.test(file))

describe('docs/adr', () => {
  it('lists and links every ADR file in docs/adr/README.md', () => {
    expect(mdFiles.length).toBeGreaterThan(0)
    for (const file of mdFiles) {
      expect(indexContent, `${file} should be listed in docs/adr/README.md`).toContain(file)
      expect(indexContent, `${file} should be linked in docs/adr/README.md`).toMatch(
        new RegExp(`\\(\\.\\/${file.replaceAll('.', '\\.')}\\)`),
      )
    }
  })

  it.each(adrFiles)('%s includes Status, Alternatives, and Consequences sections', (file) => {
    const content = readFileSync(resolve(adrDir, file), 'utf8')
    expect(content).toMatch(/^##\s+Status\b/m)
    expect(content).toMatch(/^##\s+Alternatives\b/m)
    expect(content).toMatch(/^##\s+Consequences\b/m)
  })
})
