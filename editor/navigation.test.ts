import { test, assert } from 'orca/testing'
import { resolveAnchor, slug } from './navigation'

test('resolves encoded and shortened links without guessing between two headings', () => {
  const id = slug('Résumé (draft) – Notes')
  assert.equal(resolveAnchor('r%C3%A9sum%C3%A9-draft', [id]), id)
  assert.equal(resolveAnchor('part', ['part-one', 'part-two']), undefined)
  assert.equal(resolveAnchor('%', [id]), undefined)
  assert.equal(resolveAnchor('heading-1', ['heading', 'heading-1']), 'heading-1')
})
