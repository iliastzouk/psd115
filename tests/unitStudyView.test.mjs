/**
 * Generic unit study view: categories και quiz count ορίζονται από το manifest της μονάδας,
 * όχι από week-specific constants. Χρησιμοποιεί το συνθετικό demo-chapters μόνο ως test fixture.
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { deriveStudyContent } from '../src/core/content/registry.js'
import { getUnitStudyView } from '../src/core/content/unitStudyView.js'
import { demoChapters } from './fixtures/courses/demo-chapters/index.js'

const demoStudy = deriveStudyContent([demoChapters])['demo-chapters']

describe('getUnitStudyView · generic units', () => {
  test('επιστρέφει τις κατηγορίες και το πλήθος κουίζ της επιλεγμένης unit', () => {
    const expected = [
      ['ch1', ['demo-basics'], 1],
      ['ch2', ['demo-kinds'], 2],
      ['ch3', ['demo-kinds', 'demo-review'], 3],
    ]
    for (const [unitId, categoryIds, totalQuiz] of expected) {
      const view = getUnitStudyView(demoStudy, unitId)
      assert.ok(view, unitId)
      assert.deepEqual(view.categories.map((category) => category.id), categoryIds, unitId)
      assert.equal(view.totalQuiz, totalQuiz, unitId)
      assert.ok(Object.isFrozen(view), unitId)
    }
  })

  test('δεν χάνει κοινή κατηγορία που ανήκει σε δύο units', () => {
    const ch2 = getUnitStudyView(demoStudy, 'ch2')
    const ch3 = getUnitStudyView(demoStudy, 'ch3')
    assert.ok(ch2.categories.some((category) => ch3.categories.some((other) => other.id === category.id)))
    assert.equal(ch2.totalQuiz, 2)
    assert.equal(ch3.totalQuiz, 3)
  })

  test('άγνωστη unit ή μη έγκυρο study → null, όχι ψεύτικο μηδενικό scope', () => {
    assert.equal(getUnitStudyView(demoStudy, 'ch9'), null)
    assert.equal(getUnitStudyView(null, 'ch1'), null)
    assert.equal(getUnitStudyView({ units: { ch1: { categories: 'invalid' } } }, 'ch1'), null)
  })
})
