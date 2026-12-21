import { expect, it } from 'vitest'
it('deliberately fails to prove CI catches failing tests', () => { expect(true).toBe(false) })
