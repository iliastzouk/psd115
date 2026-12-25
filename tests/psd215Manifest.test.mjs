/**
 * PSD215 — Εκπαιδευτική Ψυχολογία: δομή, εξεταστέα ύλη, πηγές και πληρότητα του υλικού.
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { psd215 } from '../content/courses/psd215/index.js'
import { weeks } from '../content/courses/psd215/units/index.js'
import { COURSES } from '../content/courses/index.js'
import { PPT_DECK_REGISTRY } from '../content/courses/slideDeckRegistry.js'
import { checkCourseContent } from '../src/core/content/courseContract.js'

const UNIT_IDS = Array.from({ length: 13 }, (_, i) => `w${String(i + 1).padStart(2, '0')}`)
/** Η ανακοίνωση «Ύλη Τελικής Εξέτασης». */
const OUT = ['w01', 'w08', 'w11', 'w12']
const IN = UNIT_IDS.filter((unit) => !OUT.includes(unit))
/** Τι επιτρέπεται να στηρίζει μια απάντηση (docs/psd215-sources.md). */
const SOURCE = /\((?:[^()]|\([^()]*\))*(?:Παρουσίαση \d+ης εβδομάδας, διαφ\. \d|Οδηγός Μελέτης, σελ\. \d|\d+η τηλεσυνάντηση|Ανοικτό μάθημα ΑΠΘ «Κίνητρα και Μάθηση», διαφ\. \d|βασική θεωρία)(?:[^()]|\([^()]*\))*\)$/
const mcq = psd215.study.quizQuestions.filter((question) => question.type === 'mcq')

describe('PSD215 · manifest', () => {
  test('περνά το γενικό συμβόλαιο και είναι ενεργό μάθημα', () => {
    assert.deepEqual(checkCourseContent(psd215), [])
    assert.ok(COURSES.includes(psd215))
  })
  test('13 εβδομάδες στη σειρά του Οδηγού, με μοναδικούς τίτλους θεμάτων', () => {
    assert.deepEqual(psd215.units.map((unit) => unit.id), UNIT_IDS)
    assert.deepEqual([...new Set(psd215.topics.map((topic) => topic.unit))], UNIT_IDS)
    assert.equal(new Set(psd215.topics.map((topic) => topic.title)).size, psd215.topics.length)
  })
  test('κανένα id δεν συμπίπτει με άλλο μάθημα', () => {
    const ids = (course) => [...course.study.flashcards, ...course.study.quizQuestions, ...course.study.categories, ...course.topics].map((item) => item.id)
    const other = new Set(COURSES.filter((course) => course !== psd215).flatMap(ids))
    assert.deepEqual(ids(psd215).filter((id) => other.has(id)), [])
  })
  test('δημόσιο site: κανένα πρόσωπο του μαθήματος και κανένα στοιχείο επικοινωνίας', () => {
    assert.doesNotMatch(JSON.stringify(psd215), /(?:κύριος|κύριε|κυρία|κ\.|Δρ\.?) +[Α-ΩΆ-Ώ]|euc\.ac\.cy|bbcollab|[\w.]+@[\w-]+\.\w+/)
  })
})

describe('PSD215 · εξεταστέα ύλη', () => {
  test('μέσα και έξω όπως στην ανακοίνωση, με τρία μέρη και κλειστές σημειώσεις', () => {
    const { units, closedNotes, mock, guidance } = psd215.exam
    assert.deepEqual(UNIT_IDS.filter((unit) => units[unit].scope === 'out'), OUT)
    assert.equal(closedNotes, true)
    assert.ok(mock.mcq > 0 && mock.tf > 0 && !('minutes' in mock))
    assert.ok(guidance.some((line) => line.includes('Μέρος Γ ανάπτυξης')))
  })
  test('μόνο η 7η εβδομάδα είναι μερική, και το λέει σε κάθε θέμα της', () => {
    assert.deepEqual(IN.filter((unit) => psd215.exam.units[unit].material === 'partial'), ['w07'])
    for (const { unit, id, lesson } of psd215.topics) assert.equal((lesson.sourceNote ?? '').includes('Μέρος Β'), unit === 'w07', id)
  })
  test('η συμπληρωματική πηγή του ΑΠΘ στηρίζει μόνο την 7η εβδομάδα και το λέει η σημείωση', () => {
    for (const { unit, id, lesson } of psd215.topics) {
      const used = JSON.stringify([lesson, weeks[unit]?.topics[id]]).includes('ΑΠΘ')
      assert.equal(used, unit === 'w07', id)
      if (used) assert.match(lesson.sourceNote, /ανοικτό μάθημα του ΑΠΘ/)
    }
  })
  test('εκτός ύλης: μόνο σύνοψη από τον Οδηγό, χωρίς κάρτες ή ερωτήσεις', () => {
    for (const unit of OUT) {
      const topics = psd215.topics.filter((topic) => topic.unit === unit)
      assert.equal(topics.length, 1, unit)
      assert.match(topics[0].lesson.sourceNote, /^Εκτός ύλης/)
      assert.ok(topics[0].lesson.sourcePage > 0 && !topics[0].lesson.flashcards, unit)
      assert.deepEqual(psd215.study.unitCategories[unit], [])
    }
  })
})

describe('PSD215 · υλικό ανά εβδομάδα', () => {
  for (const unit of IN) {
    test(`${unit}: επαρκές υλικό και πηγή σε κάθε απάντηση`, () => {
      const topics = psd215.topics.filter((topic) => topic.unit === unit)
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
        for (const item of [...topic.flashcards, ...topic.quizQuestions, ...topic.examQuestions, ...topic.sections, ...topic.traps]) assert.ok(item.id.startsWith(`edu-${unit}-`), item.id)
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
    for (const unit of IN) {
      const deck = PPT_DECK_REGISTRY[psd215.slides.decks[unit]]
      assert.equal(Boolean(deck), unit !== 'w07', unit)
      for (const id of Object.keys(weeks[unit].topics)) {
        const numbers = psd215.slides.byTopic[id]
        assert.equal(Boolean(numbers?.length), unit !== 'w07', id)
        if (deck) assert.ok(numbers.every((n) => n >= 1 && n <= deck.totalSlides), id)
      }
    }
  })
})
