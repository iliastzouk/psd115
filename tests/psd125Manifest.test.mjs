/**
 * PSD125 — Κοινωνική Ψυχολογία: δομή, μορφή εξέτασης, πηγές και πληρότητα του υλικού.
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { psd125 } from '../content/courses/psd125/index.js'
import { weeks } from '../content/courses/psd125/units/index.js'
import { COURSES } from '../content/courses/index.js'
import { PPT_DECK_REGISTRY } from '../content/courses/slideDeckRegistry.js'
import { checkCourseContent } from '../src/core/content/courseContract.js'

const UNIT_IDS = Array.from({ length: 13 }, (_, i) => `w${String(i + 1).padStart(2, '0')}`)
/** Τι επιτρέπεται να στηρίζει μια απάντηση (docs/psd125-sources.md). */
const SOURCE = /\((?:[^()]|\([^()]*\))*(?:Παρουσίαση (?:\d+ης εβδομάδας|«[^»]+»), διαφ\. \d|Οδηγός Μελέτης, σελ\. \d|βασική θεωρία)(?:[^()]|\([^()]*\))*\)$/
const mcq = psd125.study.quizQuestions.filter((question) => question.type === 'mcq')

describe('PSD125 · manifest', () => {
  test('περνά το γενικό συμβόλαιο και είναι ενεργό μάθημα', () => {
    assert.deepEqual(checkCourseContent(psd125), [])
    assert.ok(COURSES.includes(psd125))
  })
  test('13 εβδομάδες στη σειρά του Οδηγού, με μοναδικούς τίτλους θεμάτων', () => {
    assert.deepEqual(psd125.units.map((unit) => unit.id), UNIT_IDS)
    assert.deepEqual([...new Set(psd125.topics.map((topic) => topic.unit))], UNIT_IDS)
    assert.equal(new Set(psd125.topics.map((topic) => topic.title)).size, psd125.topics.length)
  })
  test('κανένα id δεν συμπίπτει με άλλο μάθημα', () => {
    const ids = (course) => [...course.study.flashcards, ...course.study.quizQuestions, ...course.study.categories, ...course.topics].map((item) => item.id)
    const other = new Set(COURSES.filter((course) => course !== psd125).flatMap(ids))
    assert.deepEqual(ids(psd125).filter((id) => other.has(id)), [])
  })
  test('δημόσιο site: κανένα πρόσωπο του μαθήματος και κανένα στοιχείο επικοινωνίας', () => {
    assert.doesNotMatch(JSON.stringify(psd125), /(?:κύριος|κύριε|κυρία|κ\.|Δρ\.?) +[Α-ΩΆ-Ώ]|euc\.ac\.cy|bbcollab|[\w.]+@[\w-]+\.\w+/)
  })
})

describe('PSD125 · εξέταση', () => {
  test('άγνωστη ημερομηνία και μορφή, κλειστές σημειώσεις, όλη η ύλη μέσα', () => {
    const { units, closedNotes, formatAnnounced, mock, guidance } = psd125.exam
    assert.deepEqual(Object.keys(units), UNIT_IDS)
    assert.ok(UNIT_IDS.every((unit) => units[unit].scope === 'in' && units[unit].reading))
    assert.deepEqual([closedNotes, formatAnnounced, 'earliestDate' in psd125.exam], [true, false, false], 'η ημερομηνία είναι πια στο registry')
    assert.ok(mock.mcq > 0 && mock.tf > 0 && !('minutes' in mock))
    assert.ok(guidance.some((line) => line.includes('Δεν έχουμε δει ανακοίνωση για εξαιρέσεις')))
  })
  test('και οι 13 εβδομάδες έχουν πλήρες υλικό και διαφάνειες', () => {
    assert.deepEqual(UNIT_IDS.filter((unit) => psd125.exam.units[unit].material !== 'full'), [])
    assert.deepEqual(Object.keys(psd125.slides.decks).sort(), UNIT_IDS)
  })
  test('3η εβδομάδα: οι διαφάνειες 2–19 έχουν όλες θέμα', () => {
    const used = new Set(Object.keys(weeks.w03.topics).flatMap((id) => psd125.slides.byTopic[id]))
    assert.deepEqual([...used].sort((a, b) => a - b), Array.from({ length: 18 }, (_, i) => i + 2))
  })
})

describe('PSD125 · υλικό ανά εβδομάδα', () => {
  for (const unit of UNIT_IDS) {
    test(`${unit}: επαρκές υλικό και πηγή σε κάθε απάντηση`, () => {
      const topics = psd125.topics.filter((topic) => topic.unit === unit)
      assert.deepEqual(Object.keys(weeks[unit].topics), topics.map((topic) => topic.id))
      for (const { id, lesson } of topics) {
        const topic = weeks[unit].topics[id]
        assert.ok(topic.flashcards.length >= 6 && topic.quizQuestions.length >= 5 && topic.examQuestions.length >= 1, `${id}: ${topic.flashcards.length}/${topic.quizQuestions.length}/${topic.examQuestions.length}`)
        assert.ok(lesson.sections.length && lesson.progressChecklist.length && lesson.traps.length && lesson.pptRange, id)
        for (const section of topic.sections) assert.match(section.body, SOURCE, section.id)
        for (const card of topic.flashcards) assert.match(card.back, SOURCE, card.id)
        for (const question of topic.quizQuestions) {
          assert.match(question.explanation, SOURCE, question.id)
          assert.equal(new Set(question.options).size, question.type === 'mcq' ? 4 : 2, question.id)
        }
        for (const question of topic.examQuestions) assert.match(question.idealAnswer, SOURCE, question.id)
        for (const item of [...topic.flashcards, ...topic.quizQuestions, ...topic.examQuestions, ...topic.sections, ...topic.traps]) assert.ok(item.id.startsWith(`soc-${unit}-`), item.id)
      }
      const answers = topics.flatMap(({ id }) => weeks[unit].topics[id].quizQuestions).filter((question) => question.type === 'tf').map((question) => question.correctIndex)
      const share = answers.filter((answer) => answer === 0).length / answers.length
      assert.ok(share >= 0.35 && share <= 0.65, `ισορροπία Σωστό / Λάθος: ${share}`)
    })
  }
  test('η σωστή επιλογή δεν προδίδεται από το μήκος της', () => {
    const longest = mcq.filter((question) => question.options.every((option, i) => i === question.correctIndex || option.length < question.options[question.correctIndex].length))
    assert.ok(longest.length / mcq.length <= 0.35, `${longest.length} από ${mcq.length}`)
  })
  test('διαφάνειες: κάθε θέμα δείχνει σε υπαρκτές διαφάνειες της δικής του εβδομάδας', () => {
    for (const unit of UNIT_IDS) {
      const deck = PPT_DECK_REGISTRY[psd125.slides.decks[unit]]
      assert.ok(deck, unit)
      for (const id of Object.keys(weeks[unit].topics)) {
        if (weeks[unit].topics[id].source.startsWith('Οδηγός Μελέτης')) continue // χωρίς διαφάνεια στην πηγή του
        const numbers = psd125.slides.byTopic[id]
        assert.ok(numbers?.length && numbers.every((n) => n >= 1 && n <= deck.totalSlides), id)
      }
    }
  })
})
